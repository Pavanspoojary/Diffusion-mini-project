import React, { useState, useEffect, useMemo } from 'react';
import QRCode from 'qrcode';
import {
  IconArrowLeft,
  IconChevronDown,
  IconCopy,
  IconShare,
  IconDownload,
  IconNotifications,
  IconCalendar,
  IconPin
} from './Icons';
import {
  getEventAttendanceCode,
  buildAttendanceQrPayload,
  exportAttendanceCsv
} from '../utils/attendanceUtils';
import { SMVITM_MAPS_URL } from '../utils/campusLocation';
import './AttendanceAdminView.css';

export default function AttendanceAdminView({
  events = [],
  initialEventId = '',
  currentUser,
  onBack,
  onOpenNotifications,
  unreadCount = 0,
  isHeaderHidden = false,
  onToast
}) {
  const internalEvents = useMemo(
    () => events.filter((evt) => evt.type === 'internal'),
    [events]
  );

  const [selectedEventId, setSelectedEventId] = useState(
    initialEventId || internalEvents[0]?.id || ''
  );
  const [qrType, setQrType] = useState('entry'); // 'entry' | 'exit'
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [rosterQuery, setRosterQuery] = useState('');

  useEffect(() => {
    if (initialEventId && internalEvents.some((e) => e.id === initialEventId)) {
      setSelectedEventId(initialEventId);
    } else if (!internalEvents.some((e) => e.id === selectedEventId)) {
      setSelectedEventId(internalEvents[0]?.id || '');
    }
  }, [initialEventId, internalEvents, selectedEventId]);

  const event = useMemo(
    () => internalEvents.find((e) => e.id === selectedEventId) || internalEvents[0] || null,
    [internalEvents, selectedEventId]
  );

  const activeCode = event ? getEventAttendanceCode(event, qrType) : '';

  useEffect(() => {
    if (!event) {
      setQrDataUrl('');
      return;
    }
    const payload = buildAttendanceQrPayload(event, qrType);
    QRCode.toDataURL(payload, {
      width: 320,
      margin: 2,
      color: { dark: '#000000', light: '#ffffff' }
    })
      .then((url) => setQrDataUrl(url))
      .catch((err) => console.error('QR generation error:', err));
  }, [event, qrType]);

  const buildShareablePngBlob = async () => {
    if (!qrDataUrl || !event) return null;
    const img = new Image();
    img.src = qrDataUrl;
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
    });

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

  const handleCopyCode = () => {
    if (!activeCode) return;
    navigator.clipboard?.writeText(activeCode).catch(() => {});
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

  const attendanceList = event?.attendance || [];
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

  if (currentUser?.roleKey === 'student') {
    return (
      <div className="attendance-page">
        <div className="sticky-header">
          <div className="header-top-row">
            <button type="button" className="community-back-pill" onClick={onBack}>
              <IconArrowLeft />
              <span>Back</span>
            </button>
            <h1 className="header-main-title">Attendance</h1>
          </div>
        </div>
        <div className="attendance-page-body">
          <div className="attendance-card attendance-empty-card">
            Admin or faculty access required to manage event attendance.
          </div>
        </div>
      </div>
    );
  }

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
              <span className="header-sub-title">On-campus event QR &amp; live roster</span>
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
              <div className="attendance-event-picker">
                <span className="attendance-picker-label">On-campus event</span>
                <div className="attendance-select-wrap">
                  <select
                    aria-label="Select on-campus event"
                    className="attendance-event-select"
                    value={event.id}
                    onChange={(e) => setSelectedEventId(e.target.value)}
                  >
                    {internalEvents.map((evt) => (
                      <option key={evt.id} value={evt.id}>
                        {evt.title}
                      </option>
                    ))}
                  </select>
                  <IconChevronDown className="attendance-select-chevron" />
                </div>
                <div className="attendance-event-meta">
                  <span>
                    <IconCalendar style={{ width: 13, height: 13 }} />
                    {event.date}
                  </span>
                  <a
                    href={SMVITM_MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: 'inherit', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    <IconPin style={{ width: 13, height: 13 }} />
                    {event.venue}
                  </a>
                </div>
              </div>

              <div className="attendance-phase-toggle" role="tablist" aria-label="Attendance phase">
                <button
                  type="button"
                  role="tab"
                  aria-selected={qrType === 'entry'}
                  className={`attendance-phase-btn ${qrType === 'entry' ? 'active' : ''}`}
                  onClick={() => setQrType('entry')}
                >
                  Entry Check-In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={qrType === 'exit'}
                  className={`attendance-phase-btn ${qrType === 'exit' ? 'active' : ''}`}
                  onClick={() => setQrType('exit')}
                >
                  Exit Check-Out
                </button>
              </div>

              <div className="attendance-qr-panel">
                <div className="attendance-qr-frame">
                  {qrDataUrl && (
                    <img
                      src={qrDataUrl}
                      alt={`${event.title} ${qrType} QR Code`}
                      className="attendance-qr-image"
                    />
                  )}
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
                  On-campus events only. Students scan this QR or enter the 6-character code inside SMVITM campus geofence.
                </span>
              </div>
            </div>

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
                  Live Attendance Roster ({filteredRoster.length})
                </h2>
                <button
                  type="button"
                  className="btn-primary-post attendance-export-btn"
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
          </>
        )}
      </div>
    </div>
  );
}
