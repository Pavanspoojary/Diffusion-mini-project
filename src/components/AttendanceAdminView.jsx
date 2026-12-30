import React, { useState, useLayoutEffect, useMemo, useRef } from 'react';
import QRCode from 'qrcode';
import {
  IconArrowLeft,
  IconQR,
  IconCopy,
  IconShare,
  IconDownload,
  IconNotifications
} from './Icons';
import {
  getEventAttendanceCode,
  buildAttendanceQrPayload,
  exportAttendanceCsv
} from '../utils/attendanceUtils';
import AttendancePicker from './AttendancePicker';

const demoRoster = [
  ['DEMO001', 'Maya Rao', '09:02 AM', '11:45 AM'],
  ['DEMO002', 'Arun Das', '09:05 AM', '11:50 AM'],
  ['DEMO003', 'Sara Roy', '09:08 AM'],
  ['DEMO004', 'Neel Shah', '09:12 AM']
].map(([usn, name, checkIn, checkOut]) => ({
  usn, name, checkIn, checkOut: checkOut || '—', status: checkOut ? 'Completed' : 'Checked In'
}));

export default function AttendanceAdminView({
  events = [],
  selectedEventId,
  onSelectEvent,
  currentUser,
  onBack,
  onScan,
  pastEvents = [],
  onOpenNotifications,
  unreadCount = 0,
  isHeaderHidden = false,
  onToast
}) {
  const internalEvents = useMemo(
    () => events.filter((evt) => evt.type === 'internal'),
    [events]
  );

  const [selectedPhase, setQrType] = useState('entry'); // 'entry' | 'exit'
  const qrCanvas = useRef(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [rosterQuery, setRosterQuery] = useState('');

  const student = currentUser?.roleKey === 'student';
  const myRecord = item => currentUser.usn && item.attendance?.find(row =>
    row.usn?.trim().toUpperCase() === currentUser.usn.trim().toUpperCase()
  );

  const event = useMemo(
    () => internalEvents.find((e) => e.id === selectedEventId) || internalEvents[0] || null,
    [internalEvents, selectedEventId]
  );

  const windowInfo = event?.attendanceWindow;
  const exitOnly = Boolean(windowInfo?.entry && !windowInfo.exit);
  const qrType = exitOnly ? 'exit' : selectedPhase;
  const activeCode = event ? getEventAttendanceCode(event, qrType) : '';

  useLayoutEffect(() => {
    const canvas = qrCanvas.current;
    if (!canvas || student || !event) return;
    canvas.width = 320;
    QRCode.toCanvas(canvas, buildAttendanceQrPayload(event, qrType), { width: 320, margin: 2 })
      .catch(err => console.error('QR generation error:', err));
  }, [event?.id, event?.title, event?.qrPayload, student, qrType]);

  const buildShareablePngBlob = async () => {
    const img = qrCanvas.current;
    if (!img || !event) return null;
    const canvas = document.createElement('canvas');
    canvas.width = 520;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#0f0f11';
    ctx.font = '700 22px Inter, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    const shortTitle = event.title.length > 34 ? `${event.title.slice(0, 32)}…` : event.title;
    ctx.fillText(shortTitle, canvas.width / 2, 52);

    ctx.fillStyle = '#52525c';
    ctx.font = '600 15px Inter, -apple-system, sans-serif';
    const phaseLabel = qrType === 'exit' ? 'Exit Check-Out QR' : 'Entry Check-In QR';
    ctx.fillText(`${phaseLabel} · ${event.date || ''}`, canvas.width / 2, 82);

    ctx.drawImage(img, 100, 108, 320, 320);

    ctx.fillStyle = '#f5f5f7';
    ctx.fillRect(130, 462, 260, 68);
    ctx.fillStyle = '#52525c';
    ctx.font = '600 13px Inter, -apple-system, sans-serif';
    ctx.fillText('MANUAL ATTENDANCE CODE', canvas.width / 2, 486);
    ctx.fillStyle = '#0f0f11';
    ctx.font = '800 28px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(activeCode, canvas.width / 2, 518);

    ctx.fillStyle = '#686872';
    ctx.font = '500 13px Inter, -apple-system, sans-serif';
    ctx.fillText('SMVITM Campus Hub · On-Campus Only', canvas.width / 2, 590);

    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  };

  const handleCopyCode = async () => {
    if (!activeCode) return;
    try { await navigator.clipboard.writeText(activeCode); }
    catch { onToast?.('Copy unavailable. Select the code manually.'); return; }
    setCopiedCode(true);
    onToast?.(`Copied ${activeCode}`);
    setTimeout(() => setCopiedCode(false), 1600);
  };

  const handleDownloadQr = async () => {
    if (!event) return;
    try {
      const blob = await buildShareablePngBlob();
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${event.id}-${qrType}-qr.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onToast?.('QR poster downloaded');
    } catch {
      onToast?.('Could not download QR image');
    }
  };

  const handleShareQr = async () => {
    if (!event) return;
    const phaseLabel = qrType === 'exit' ? 'Exit Check-Out' : 'Entry Check-In';
    const shareText = `${event.title} — ${phaseLabel}\nCode: ${activeCode}\nScan inside SMVITM Campus Hub (on-campus geofence required).`;
    try {
      const blob = await buildShareablePngBlob();
      if (blob && typeof File !== 'undefined' && navigator.canShare) {
        const file = new File([blob], `${event.id}-${qrType}-qr.png`, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `${event.title} QR`,
            text: shareText,
            files: [file]
          });
          return;
        }
      }
      if (navigator.share) {
        await navigator.share({ title: `${event.title} QR`, text: shareText });
        return;
      }
      await navigator.clipboard?.writeText(shareText);
      onToast?.('QR share details copied to clipboard');
    } catch (err) {
      if (err?.name !== 'AbortError') {
        navigator.clipboard?.writeText(shareText).catch(() => {});
        onToast?.('QR details copied to clipboard');
      }
    }
  };

  const showSamples = !student && !event?.attendance?.length;
  const attendanceList = showSamples ? demoRoster : event?.attendance || [];
  const checkedInCount = attendanceList.filter((r) => r.status === 'Checked In').length;
  const completedCount = attendanceList.filter((r) => r.status === 'Completed').length;

  const filteredRoster = useMemo(() => {
    const q = rosterQuery.trim().toLowerCase();
    if (!q) return attendanceList;
    return attendanceList.filter(
      (r) =>
        String(r.usn || '').toLowerCase().includes(q) ||
        String(r.name || '').toLowerCase().includes(q) ||
        String(r.status || '').toLowerCase().includes(q)
    );
  }, [attendanceList, rosterQuery]);

  const record = event && myRecord(event);
  const history = student ? (() => {
    const recorded = [...internalEvents, ...pastEvents.map(item => item.event)]
      .filter(item => item.type === 'internal' && myRecord(item));
    const hasCompletedDemo = recorded.some(item => item.id === 'evt-algorhythm-2026');
    if (hasCompletedDemo) return recorded;
    return [
      ...recorded,
      {
        id: 'evt-algorhythm-2026',
        type: 'internal',
        date: 'Nov 07, 2026',
        title: 'Algo-Rhythm 2026: Annual Cultural & Talent Fest',
        _demoRecord: {
          checkIn: '09:45 AM',
          checkOut: '04:25 PM',
          status: 'Completed'
        }
      }
    ];
  })() : [];

  return (
    <div className="attendance-page">
      <div className={`sticky-header ${isHeaderHidden ? 'header-hidden' : ''}`}>
        <div className="header-top-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button type="button" className="community-back-pill" onClick={onBack} title="Back to Events">
              <IconArrowLeft />
              <span>Back</span>
            </button>
            <div className="header-title-block">
              <h1 className="header-main-title">Attendance</h1>
              <span className="header-sub-title">{student ? 'My campus attendance' : 'On-campus event QR & live roster'}</span>
            </div>
          </div>
          {onOpenNotifications && (
            <button
              type="button"
              className="header-notif-btn"
              onClick={onOpenNotifications}
              aria-label="Notifications"
            >
              <IconNotifications style={{ width: 19, height: 19 }} />
              {unreadCount > 0 && <span className="badge-dot" style={{ top: 2, right: 2 }} />}
            </button>
          )}
        </div>
      </div>

      <div className="attendance-page-body">
        {!event ? (
          <div className="attendance-card attendance-empty-card">
            No active on-campus events found. Attendance is available only for internal on-campus events.
          </div>
        ) : (
          <>
            {/* Event Selector & QR Share Card */}
            <div className="attendance-card">
              <AttendancePicker events={internalEvents} event={event} onSelect={id => {
                if (id === event.id) return;
                setRosterQuery('');
                setCopiedCode(false);
                setQrType('entry');
                onSelectEvent(id);
              }} />
              {student ? (
                <div className="attendance-personal">
                  <div className="attendance-line">
                    <strong>{record?.status || (windowInfo?.entry ? 'Check-in unavailable' : 'Ready to check in')}</strong>
                    {record && <small>In {record.checkIn}{record.status === 'Completed' && ' · Out ' + record.checkOut}</small>}
                  </div>
                  {record?.status !== 'Completed' && <>
                    <p role="status">{windowInfo?.message}</p>
                    <button className="attendance-action-btn primary" disabled={Boolean(record ? windowInfo?.exit : windowInfo?.entry)} onClick={() => onScan(event)}>
                      <IconQR style={{ width: 18, height: 18 }} />{record ? 'Check out' : 'Check in'}
                    </button>
                  </>}
                </div>
              ) : <>
              <small role="status">{windowInfo?.message}</small>
              <div className="attendance-phase-toggle" role="tablist" aria-label="Attendance phase">
                <button
                  type="button"
                  role="tab"
                  disabled={exitOnly}
                  aria-selected={qrType === 'entry'}
                  className={`attendance-phase-btn ${qrType === 'entry' ? 'active' : ''}`}
                  onClick={() => { setCopiedCode(false); setQrType('entry'); }}
                >
                  Entry Check-In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={qrType === 'exit'}
                  className={`attendance-phase-btn ${qrType === 'exit' ? 'active' : ''}`}
                  onClick={() => { setCopiedCode(false); setQrType('exit'); }}
                >
                  Exit Check-Out
                </button>
              </div>

              <div className="attendance-qr-panel">
                <div className="attendance-qr-frame">
                  <canvas ref={qrCanvas} className="attendance-qr-image" width="320" height="320"
                    role="img" aria-label={event.title + ' ' + qrType + ' QR code'} />
                </div>

                <div className="attendance-code-chip">
                  <span className="attendance-code-label">
                    {qrType === 'exit' ? 'Exit Code' : 'Entry Code'}
                  </span>
                  <strong className="attendance-code-value">{activeCode}</strong>
                </div>

                <div className="attendance-share-row">
                  <button type="button" className="attendance-action-btn primary" onClick={handleShareQr}>
                    <IconShare style={{ width: 15, height: 15 }} />
                    <span>Share QR</span>
                  </button>
                  <button type="button" className="attendance-action-btn" onClick={handleCopyCode}>
                    <IconCopy style={{ width: 15, height: 15 }} />
                    <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
                  </button>
                  <button type="button" className="attendance-action-btn" onClick={handleDownloadQr}>
                    <IconDownload style={{ width: 15, height: 15 }} />
                    <span>Save PNG</span>
                  </button>
                </div>

                <span className="qr-helper-text">
                  Students can scan or enter this code on campus to {qrType === 'entry' ? 'check in' : 'check out'}.
                </span>
              </div>
              </>}
            </div>

            {!student && <>
            {/* Summary Stats */}
            <div className="attendance-stats-grid">
              <div className="attendance-stat-box">
                <span className="attendance-stat-value">{attendanceList.length}</span>
                <span className="attendance-stat-label">Recorded</span>
              </div>
              <div className="attendance-stat-box">
                <span className="attendance-stat-value">{checkedInCount}</span>
                <span className="attendance-stat-label">Checked In</span>
              </div>
              <div className="attendance-stat-box">
                <span className="attendance-stat-value">{completedCount}</span>
                <span className="attendance-stat-label">Completed</span>
              </div>
            </div>

            {/* Live Attendance Roster */}
            <div className="attendance-card">
              <div className="attendance-roster-top">
                <h2 className="attendance-roster-title" style={{ fontSize: 15, margin: 0 }}>
                  Live roster ({filteredRoster.length})
                </h2>
                <button
                  type="button"
                  className="btn-primary-post attendance-export-btn"
                  disabled={showSamples}
                  onClick={() => exportAttendanceCsv(event)}
                >
                  Export CSV
                </button>
              </div>

              <input
                type="search"
                className="attendance-roster-search"
                placeholder="Search by USN, name, or status..."
                value={rosterQuery}
                onChange={(e) => setRosterQuery(e.target.value)}
                aria-label="Filter attendance roster"
              />

              <div className="attendance-table-container">
                <table className="attendance-logs-table">
                  <thead>
                    <tr>
                      <th className="attendance-th-usn">USN</th>
                      <th className="attendance-th-name">Name</th>
                      <th className="attendance-th-in">Check-In</th>
                      <th className="attendance-th-out">Check-Out</th>
                      <th className="attendance-th-status">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRoster.length > 0 ? (
                      filteredRoster.map((record) => (
                        <tr key={record.usn}>
                          <td className="attendance-cell-usn">{record.usn}</td>
                          <td className="attendance-cell-name" title={record.name}>{record.name}</td>
                          <td className="attendance-cell-in">{record.checkIn}</td>
                          <td className="attendance-cell-out">{record.checkOut}</td>
                          <td className="attendance-cell-status">
                            <span className="qr-status-pill">{record.status}</span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: 18 }}>
                          {rosterQuery ? 'No matching students found.' : 'No student scans recorded yet.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            </>}
          </>
        )}
        {student && <section className="attendance-card">
          <h2 className="attendance-roster-title">Attendance history ({history.length})</h2>
          {!history.length && <p>Your entry and exit times will appear here after you check in.</p>}
          {history.map(item => {
            const row = item._demoRecord || myRecord(item);
            const complete = row.status === 'Completed';
            const expired = !item.attendanceWindow;
            return <div className="attendance-history" key={item.id}>
              <div className="attendance-line">
                <small>{item.date}</small>
                <span className="attendance-state" data-complete={complete}>
                  {complete ? 'Completed' : expired ? 'Missed checkout' : 'Checked in'}
                </span>
              </div>
              <strong>{item.title}</strong>
              <div className="attendance-times">
                <span>Check-in <b>{row.checkIn}</b></span>
                <span>Check-out <b>{complete ? row.checkOut : expired ? '—' : 'Pending'}</b></span>
              </div>
            </div>;
          })}
        </section>}
      </div>
    </div>
  );
}
