// sloppy-allow-file: WORD_BUDGET_EXCEEDED
import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { Html5Qrcode } from 'html5-qrcode';
import { IconClose, IconQR, IconCheck, IconCamera, IconMedia, IconCopy, IconPin } from './Icons';
import { sanitizeHref } from '../utils/urlUtils';
import { attendanceStatus } from '../utils/eventTimeline';
import AttendancePicker from './AttendancePicker';
import { verifyCampusGeofence, SMVITM_CAMPUS_RADIUS_METERS, SMVITM_MAPS_URL } from '../utils/campusLocation';
import { getEventAttendanceCode, buildAttendanceQrPayload } from '../utils/attendanceUtils';

export default function QRAttendanceModal({
  isOpen,
  onClose,
  event: propEvent,
  internalEvents = [],
  currentUser,
  mode, // 'coordinator' | 'student'
  onSelectEvent,
  onRecordAttendance,
  onRegisterEvent
}) {
  const [selectedEventId, setSelectedEventId] = useState(propEvent?.id || internalEvents[0]?.id || '');
  useEffect(() => {
    if (propEvent?.id) setSelectedEventId(propEvent.id);
  }, [propEvent?.id]);

  const event =
    internalEvents.find((e) => e.id === selectedEventId) ||
    propEvent ||
    internalEvents[0] ||
    null;
  const [qrType, setQrType] = useState('entry'); // 'entry' | 'exit'
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [scanStep, setScanStep] = useState('idle'); // 'idle' | 'starting' | 'scanning' | 'success' | 'error'
  const [scanResult, setScanResult] = useState(null);
  const [scanError, setScanError] = useState('');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [locationInfo, setLocationInfo] = useState(null);
  const [isVerifyingGeo, setIsVerifyingGeo] = useState(false);

  const dialogRef = useRef(null);
  const scannerRef = useRef(null);
  const fileInputRef = useRef(null);

  // Dialog show/close handling
  useEffect(() => {
    if (isOpen && dialogRef.current) {
      dialogRef.current.showModal();
    } else if (!isOpen && dialogRef.current && dialogRef.current.open) {
      dialogRef.current.close();
    }
  }, [isOpen]);

  // Coordinator: Generate QR code when event or qrType changes
  useEffect(() => {
    if (event && isOpen && mode === 'coordinator') {
      const payload = buildAttendanceQrPayload(event, qrType);

      QRCode.toDataURL(payload, { width: 220, margin: 1, color: { dark: '#000000', light: '#ffffff' } })
        .then((url) => setQrDataUrl(url))
        .catch((err) => console.error('QR generation error:', err));
    }
  }, [event, qrType, isOpen, mode]);

  // Clean up scanner helper
  const stopScannerSafely = async () => {
    const scanner = scannerRef.current;
    if (scanner) {
      scannerRef.current = null;
      try {
        if (scanner.isScanning) await scanner.stop();
        scanner.clear();
      } catch (err) {
        console.warn('QR scanner cleanup note:', err);
      } finally {
        setIsCameraActive(false);
      }
    }
  };

  useEffect(() => () => { stopScannerSafely(); }, []);

  // Close cleanup
  useEffect(() => {
    if (!isOpen) {
      stopScannerSafely();
      setScanStep('idle');
      setScanResult(null);
      setScanError('');
      setLocationInfo(null);
      setIsVerifyingGeo(false);
    }
  }, [isOpen]);

  const canCoordinate = currentUser?.roleKey !== 'student';
  const isCoordinator = canCoordinate && mode === 'coordinator';
  const normalizedUserUsn = String(currentUser?.usn || '').trim().toUpperCase();
  const findUserAttendance = (targetEvt) =>
    targetEvt?.attendance?.find((a) => String(a.usn || '').trim().toUpperCase() === normalizedUserUsn);
  const existingAttendance = findUserAttendance(event);
  const busy = isVerifyingGeo || scanStep === 'starting' || scanStep === 'reading';
  const blocked = event?.attendanceWindow?.[existingAttendance?.checkIn ? 'exit' : 'entry'];
  useEffect(() => {
    if (blocked && isCameraActive) stopScannerSafely();
  }, [blocked, isCameraActive]);

  if (!isOpen || !event) return null;

  // Shared check-in / check-out validator + campus geofence gate
  const completeAttendanceVerification = async (targetEvent, detectedType) => {
    if (!targetEvent || targetEvent.type !== 'internal') {
      setScanError('Attendance tracking is only enabled for official internal college events.');
      return false;
    }

    if (targetEvent.id !== event.id) {
      await stopScannerSafely();
      setScanStep('error');
      setScanError('This code belongs to ' + targetEvent.title + '. Select that event first.');
      return false;
    }

    const reason = attendanceStatus(targetEvent)[detectedType];
    if (reason) {
      await stopScannerSafely();
      setScanStep('error');
      setScanError(reason);
      return false;
    }
    const targetExisting = findUserAttendance(targetEvent);
    if (detectedType === 'entry' && targetExisting?.checkIn) {
      setScanError(`Entry Check-In already recorded at ${targetExisting.checkIn}.`);
      return false;
    }
    if (detectedType === 'exit') {
      if (!targetExisting?.checkIn) {
        setScanError('Entry Check-In is required before Exit Check-Out.');
        return false;
      }
      if (targetExisting.status === 'Completed' && targetExisting.checkOut && targetExisting.checkOut !== 'In Progress') {
        setScanError(`Exit Check-Out already completed at ${targetExisting.checkOut}.`);
        return false;
      }
    }

    setIsVerifyingGeo(true);
    setScanStep('verifying_location');
    await stopScannerSafely();

    const geo = await verifyCampusGeofence();
    setIsVerifyingGeo(false);

    if (!geo.insideCampus) {
      setLocationInfo({ inside: false, formattedDistance: geo.formattedDistance });
      setScanStep('error');
      setScanError(geo.reason || 'You must be inside SMVITM campus to mark attendance.');
      return false;
    }

    setLocationInfo({ inside: true, formattedDistance: geo.formattedDistance });

    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });
    const newRecord = {
      usn: normalizedUserUsn || currentUser.usn,
      name: currentUser.name,
      checkIn: detectedType === 'entry' ? timeStr : targetExisting.checkIn,
      checkOut: detectedType === 'exit' ? timeStr : 'In Progress',
      status: detectedType === 'exit' ? 'Completed' : 'Checked In'
    };

    const saveResult = await onRecordAttendance(targetEvent.id, newRecord);
    if (!saveResult?.ok && !saveResult?.recordedLocally) {
      setScanStep('error');
      setScanError(saveResult?.error || 'Could not record attendance.');
      return false;
    }
    setScanResult({
      ...newRecord,
      actionType: detectedType,
      distanceLabel: geo.formattedDistance,
      synced: saveResult?.ok !== false
    });
    setScanStep('success');
    return true;
  };

  // Process decoded QR payload (must include verified event attendance code)
  const handleVerifyDecodedQR = async (decodedText) => {
    setScanError('');
    let parsed = null;

    try {
      parsed = JSON.parse(decodedText);
    } catch {
      parsed = null;
    }

    if (!parsed || typeof parsed !== 'object' || !parsed.eventId || !parsed.code) {
      setScanError('Invalid or forged QR code. Please scan the live coordinator QR display.');
      return;
    }

    const targetEvent = internalEvents.find((e) => e.id === parsed.eventId) || (event?.id === parsed.eventId ? event : null);
    if (!targetEvent) {
      setScanError(`QR code belongs to "${parsed.eventTitle || parsed.eventId}", which is not in active internal events.`);
      return;
    }

    const detectedType = parsed.type === 'exit' ? 'exit' : 'entry';
    const expectedCode = getEventAttendanceCode(targetEvent, detectedType);
    if (String(parsed.code).trim().toUpperCase() !== expectedCode) {
      setScanError('Verification failed: QR attendance code does not match this event.');
      return;
    }

    await completeAttendanceVerification(targetEvent, detectedType);
  };

  const handleStartCamera = async () => {
    if (scannerRef.current || isVerifyingGeo) return;
    setScanError('');
    setScanStep('starting');
    try {
      if (!navigator.mediaDevices?.getSupportedConstraints?.().facingMode) {
        throw new Error('Rear camera selection unsupported');
      }
      await new Promise(resolve => requestAnimationFrame(resolve));
      if (!dialogRef.current?.open) return;
      const scanner = new Html5Qrcode('qr-camera-viewport');
      scannerRef.current = scanner;
      let ready = false;
      await scanner.start(
        { facingMode: { exact: 'environment' } },
        { fps: 10, disableFlip: true },
        text => {
          if (!ready || scannerRef.current !== scanner) return;
          ready = false;
          handleVerifyDecodedQR(text).finally(() => { ready = true; });
        },
        () => {}
      );
      if (scannerRef.current !== scanner || !dialogRef.current?.open) {
        await scanner.stop();
        return;
      }
      const facing = scanner.getRunningTrackSettings().facingMode;
      if (facing && facing !== 'environment') throw new Error('Rear camera unavailable');
      ready = true;
      setIsCameraActive(true);
      setScanStep('scanning');
    } catch (err) {
      await stopScannerSafely();
      setScanStep('error');
      setScanError(/NotAllowedError|permission denied/i.test(String(err))
        ? 'Allow camera access in browser settings, or enter the six-digit code.'
        : 'Rear camera unavailable. Upload a QR image or enter the six-digit code.');
    }
  };

  // Scan from uploaded file / screenshot fallback
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setScanError('');
    setScanStep('reading');

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    try {
      const scanner = new Html5Qrcode('qr-file-detector');
      const decodedText = await scanner.scanFile(file, true);
      try { scanner.clear(); } catch {}
      setScanStep('idle');
      await handleVerifyDecodedQR(decodedText);
    } catch (err) {
      setScanStep('error');
      setScanError('Could not detect a valid QR code in this image. Try a clearer photo or enter the attendance code.');
    }
  };

  // Real code-based verification fallback (for devices without camera)
  const handleVerifyManualCode = async (e) => {
    e.preventDefault();
    setScanError('');
    if (!/^\d{6}$/.test(manualCode)) {
      setScanError('Enter the six-digit attendance code.');
      return;
    }
    const phase = ['entry', 'exit'].find(type => getEventAttendanceCode(event, type) === manualCode);
    if (!phase) {
      setScanError('Code does not match this event. Check the event and try again.');
      return;
    }

    const ok = await completeAttendanceVerification(event, phase);
    if (ok) {
      setManualCode('');
    }
  };

  // Export attendance CSV with formula injection protection
  const handleExportCSV = () => {
    if (!canCoordinate) return;
    const records = event.attendance || [];
    if (records.length === 0) {
      setScanError('No attendance records to export.');
      return;
    }

    const escapeCsvCell = (val) => {
      const str = String(val ?? '');
      const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
      return `"${safe.replace(/"/g, '""')}"`;
    };

    const headers = ['USN', 'Student Name', 'Check-In Timestamp', 'Check-Out Timestamp', 'Status'];
    const rows = records.map((r) => [r.usn, r.name, r.checkIn, r.checkOut, r.status].map(escapeCsvCell).join(','));
    const csvContent = [headers.map(escapeCsvCell).join(','), ...rows].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = `${event.title.replace(/[^a-zA-Z0-9_-]+/g, '_')}_Attendance_Report.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      className={isCoordinator ? 'x-modal' : 'x-modal campus-scanner'}
      aria-labelledby="scanner-title"
      onClose={() => {
        stopScannerSafely();
        onClose();
      }}
      style={{ maxWidth: 640 }}
    >
      <div className="modal-dialog-content">
        <div className="modal-header">
          <h2 id="scanner-title" className="modal-heading">
            {isCoordinator ? 'Event QR Attendance & Roster' : existingAttendance?.status === 'Completed' ? 'Attendance complete' : existingAttendance ? 'Check out' : 'Check in'}
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => {
              stopScannerSafely();
              onClose();
            }}
            aria-label="Close dialog"
          >
            <IconClose />
          </button>
        </div>

        <div className="modal-body qr-modal-body">
          <AttendancePicker events={internalEvents} event={event}
            disabled={busy || isCameraActive}
            onSelect={id => {
              setSelectedEventId(id);
              onSelectEvent(id);
              setManualCode('');
              setScanError('');
              setScanResult(null);
              setLocationInfo(null);
              setScanStep('idle');
            }} />

          <small role="status">{event.attendanceWindow?.message}</small>
          {/* Coordinator Mode */}
          {isCoordinator ? (
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              {/* Toggle Entry vs Exit QR */}
              <div style={{ display: 'inline-flex', background: 'var(--card-bg)', padding: 4, borderRadius: 9999, border: '1px solid var(--border-color)', marginBottom: 8 }}>
                <button
                  type="button"
                  className={`filter-pill ${qrType === 'entry' ? 'active' : ''}`}
                  onClick={() => setQrType('entry')}
                  style={{ border: 'none' }}
                >
                  Entry Check-In
                </button>
                <button
                  type="button"
                  className={`filter-pill ${qrType === 'exit' ? 'active' : ''}`}
                  onClick={() => setQrType('exit')}
                  style={{ border: 'none' }}
                >
                  Exit Check-Out
                </button>
              </div>

              <div className="qr-canvas-box">
                {qrDataUrl && <img src={qrDataUrl} alt="Event QR Code" className="qr-code-img" />}
              </div>

              <div className="qr-manual-code-display">
                <span className="qr-manual-code-label">
                  {qrType === 'exit' ? 'Exit Code' : 'Entry Code'}:
                </span>
                <strong className="qr-manual-code-value">{getEventAttendanceCode(event, qrType)}</strong>
                <button
                  type="button"
                  className="qr-copy-code-btn"
                  onClick={() => {
                    const code = getEventAttendanceCode(event, qrType);
                    if (navigator.clipboard) {
                      navigator.clipboard.writeText(code).catch(() => {});
                    }
                    setCopiedCode(true);
                    setTimeout(() => setCopiedCode(false), 1500);
                  }}
                >
                  <IconCopy style={{ width: 13, height: 13 }} />
                  <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <span className="qr-helper-text">
                Students can scan this QR with their camera or enter the six-digit code above.
              </span>

              {/* Attendance Roster Summary */}
              <div className="attendance-roster-section">
                <div className="attendance-roster-header">
                  <h4 className="attendance-roster-title">
                    Live Attendance Roster ({event.attendance?.length || 0} Recorded)
                  </h4>
                  <button
                    type="button"
                    className="btn-primary-post attendance-export-btn"
                    onClick={handleExportCSV}
                  >
                    Export CSV Report
                  </button>
                </div>

                <div className="attendance-table-container">
                  <table className="attendance-logs-table">
                    <colgroup>
                      <col className="attendance-col-usn" />
                      <col className="attendance-col-name" />
                      <col className="attendance-col-in" />
                      <col className="attendance-col-out" />
                      <col className="attendance-col-status" />
                    </colgroup>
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
                      {event.attendance && event.attendance.length > 0 ? (
                        event.attendance.map((record) => (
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
                          <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: 16 }}>
                            No student scans recorded yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            /* Student Mode: Real Camera Viewfinder & Attendance Verification */
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              {/* Unregistered warning notice */}
              {!existingAttendance && sanitizeHref(event.link) && !event.registrationClosed && !event.isRegistered && onRegisterEvent && (
                <div
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    borderRadius: 14,
                    backgroundColor: 'var(--card-bg)',
                    border: '1px solid var(--border-color)',
                    fontSize: 13,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 10
                  }}
                >
                  <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                    Register before checking in.
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    <a
                      href={sanitizeHref(event.link)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onRegisterEvent(event.id, { source: 'qr_modal' })}
                      className="btn-primary-post"
                      style={{ fontSize: 12, padding: '6px 12px', textDecoration: 'none', whiteSpace: 'nowrap' }}
                    >
                      Register
                    </a>
                    <button
                      type="button"
                      onClick={() => onRegisterEvent(event.id, { source: 'already_registered' })}
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        padding: '6px 12px',
                        borderRadius: 9999,
                        border: '1px solid var(--border-color)',
                        background: 'var(--bg-secondary)',
                        color: 'var(--text-primary)',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      Already registered
                    </button>
                  </div>
                </div>
              )}

              <a className="scan-location" href={SMVITM_MAPS_URL} target="_blank" rel="noopener noreferrer">
                <IconPin />{locationInfo?.inside ? 'Campus location verified' : `Location required within ${SMVITM_CAMPUS_RADIUS_METERS} m of SMVITM`}
              </a>

              {/* Success Result View */}
              {scanStep === 'success' && scanResult && (
                <div
                  style={{
                    width: '100%',
                    padding: 20,
                    borderRadius: 12,
                    backgroundColor: 'rgba(0, 186, 124, 0.1)',
                    border: '1px solid #00ba7c',
                    textAlign: 'center'
                  }}
                >
                  <div style={{ display: 'inline-flex', padding: 8, borderRadius: '50%', backgroundColor: '#00ba7c', color: '#fff', marginBottom: 8 }}>
                    <IconCheck style={{ width: 24, height: 24 }} />
                  </div>
                  <h4 style={{ fontSize: 16, fontWeight: 800, color: '#00ba7c' }}>
                    {scanResult.synced ? 'Attendance verified' : 'Saved on this device only'}
                  </h4>
                  <div style={{ marginTop: 10, fontSize: 14, color: 'var(--text-primary)', lineHeight: '20px' }}>
                    <div><strong>Student:</strong> {currentUser.name} ({scanResult.usn})</div>
                    <div><strong>Event:</strong> {event.title}</div>
                    <div><strong>Check-In:</strong> {scanResult.checkIn}</div>
                    <div><strong>Check-Out:</strong> {scanResult.checkOut}</div>
                    <div><strong>Action:</strong> {scanResult.actionType === 'exit' ? 'Exit Check-Out' : 'Entry Check-In'}</div>
                    {scanResult.distanceLabel && (
                      <div><strong>Campus GPS:</strong> Verified ({scanResult.distanceLabel} from center)</div>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn-primary-post"
                    onClick={() => {
                      stopScannerSafely();
                      onClose();
                    }}
                    style={{ marginTop: 14, fontSize: 13 }}
                  >
                    Done
                  </button>
                </div>
              )}

              {/* Active Camera Viewfinder */}
              {!blocked && scanStep !== 'success' && existingAttendance?.status !== 'Completed' && (
                <div className="scan-methods">
                  <div className="qr-scanner-wrapper" hidden={!isCameraActive && scanStep !== 'starting'}>
                    <div id="qr-camera-viewport" />
                    {isCameraActive && <div className="qr-viewfinder-frame" />}
                  </div>
                  <div className="scan-actions">
                    <button type="button" disabled={busy}
                      onClick={isCameraActive ? stopScannerSafely : handleStartCamera}>
                      <IconCamera />{isCameraActive ? 'Stop camera' : scanStep === 'starting' ? 'Opening…' : 'Scan QR'}
                    </button>
                    <button type="button" disabled={isCameraActive || busy}
                      onClick={() => fileInputRef.current?.click()}>
                      <IconMedia />{scanStep === 'reading' ? 'Reading…' : 'Upload QR'}
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={handleFileUpload}
                    />
                  </div>

                  {scanError && <p role="alert">{scanError}</p>}
                  <div className="qr-code-divider">
                    <span>or enter the six-digit code</span>
                  </div>

                  <form className="qr-code-entry-form" onSubmit={handleVerifyManualCode}>
                    <input
                      type="text"
                      className="qr-code-entry-input"
                      placeholder="Enter 6 digits"
                      inputMode="numeric"
                      value={manualCode}
                      onChange={(e) => {
                        setManualCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                        if (scanError) setScanError('');
                      }}
                      maxLength={6}
                      autoComplete="off"
                      aria-label="Attendance code"
                    />
                    <button type="submit" className="btn-primary-post qr-code-verify-btn" disabled={busy || manualCode.length !== 6}>
                      {isVerifyingGeo ? 'Checking GPS...' : 'Verify'}
                    </button>
                  </form>

                  {/* Hidden file reader target container */}
                  <div id="qr-file-detector" style={{ display: 'none' }} />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
