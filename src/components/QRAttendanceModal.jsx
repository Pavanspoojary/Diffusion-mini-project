// sloppy-allow-file: WORD_BUDGET_EXCEEDED
import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { Html5Qrcode } from 'html5-qrcode';
import { IconClose, IconQR, IconCheck, IconCamera, IconMedia, IconCopy, IconPin } from './Icons';
import { sanitizeHref } from '../utils/urlUtils';
import { verifyCampusGeofence, SMVITM_CAMPUS_RADIUS_METERS, SMVITM_MAPS_URL } from '../utils/campusLocation';

function getEventAttendanceCode(evt, type = 'entry') {
  if (!evt?.id) return '';
  const seed = `${evt.id}:${evt.qrPayload || evt.title}:${type}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = (hash >>> 0).toString(36).toUpperCase().replace(/[^A-Z0-9]/g, '').padStart(4, '0').slice(-4);
  return `${type === 'exit' ? 'EX' : 'IN'}${suffix}`;
}

export default function QRAttendanceModal({
  isOpen,
  onClose,
  event: propEvent,
  internalEvents = [],
  currentUser,
  mode, // 'coordinator' | 'student'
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
  const [cameraDevices, setCameraDevices] = useState([]);
  const [selectedCameraIdx, setSelectedCameraIdx] = useState(0);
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

  // Query available cameras on mount/open
  useEffect(() => {
    if (isOpen && mode === 'student') {
      Html5Qrcode.getCameras()
        .then((devices) => {
          if (devices && devices.length > 0) {
            setCameraDevices(devices);
          }
        })
        .catch((err) => {
          console.info('Camera discovery note:', err);
        });
    }
  }, [isOpen, mode]);

  // Coordinator: Generate QR code when event or qrType changes
  useEffect(() => {
    if (event && isOpen) {
      const activeCode = getEventAttendanceCode(event, qrType);
      const payload = JSON.stringify({
        eventId: event.id,
        eventTitle: event.title,
        type: qrType,
        code: activeCode,
        token: `${event.qrPayload || event.id}_${qrType.toUpperCase()}_${Date.now()}`
      });

      QRCode.toDataURL(payload, { width: 220, margin: 1, color: { dark: '#000000', light: '#ffffff' } })
        .then((url) => setQrDataUrl(url))
        .catch((err) => console.error('QR generation error:', err));
    }
  }, [event, qrType, isOpen]);

  // Clean up scanner helper
  const stopScannerSafely = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        await scannerRef.current.clear();
      } catch (err) {
        console.warn('QR scanner cleanup note:', err);
      } finally {
        scannerRef.current = null;
        setIsCameraActive(false);
      }
    }
  };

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

  if (!isOpen || !event) return null;

  const canCoordinate = currentUser?.roleKey !== 'student';
  const isCoordinator = canCoordinate && mode === 'coordinator';
  const normalizedUserUsn = String(currentUser?.usn || '').trim().toUpperCase();
  const findUserAttendance = (targetEvt) =>
    targetEvt?.attendance?.find((a) => String(a.usn || '').trim().toUpperCase() === normalizedUserUsn);
  const existingAttendance = findUserAttendance(event);

  // Shared check-in / check-out validator + campus geofence gate
  const completeAttendanceVerification = async (targetEvent, detectedType) => {
    if (!targetEvent || targetEvent.type !== 'internal') {
      setScanError('Attendance tracking is only enabled for official internal college events.');
      return false;
    }

    if (targetEvent.id !== event.id) {
      setSelectedEventId(targetEvent.id);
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
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newRecord = {
      usn: normalizedUserUsn || currentUser.usn,
      name: currentUser.name,
      checkIn: detectedType === 'entry' ? timeStr : targetExisting.checkIn,
      checkOut: detectedType === 'exit' ? timeStr : 'In Progress',
      status: detectedType === 'exit' ? 'Completed' : 'Checked In'
    };

    const saveResult = await onRecordAttendance(targetEvent.id, newRecord);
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

  // Start live device camera scanner
  const handleStartCamera = async (targetCameraOverride) => {
    setScanError('');
    setScanStep('starting');

    await stopScannerSafely();
    // Allow hardware camera stream to release
    await new Promise((resolve) => setTimeout(resolve, 150));

    const elementId = 'qr-camera-viewport';
    const scanner = new Html5Qrcode(elementId);
    scannerRef.current = scanner;

    const qrConfig = {
      fps: 10,
      qrbox: { width: 220, height: 220 }
    };

    // Determine target camera: explicit device ID or facing mode
    let targetCamera = targetCameraOverride;
    if (!targetCamera) {
      if (cameraDevices.length > 0 && cameraDevices[selectedCameraIdx]?.id) {
        targetCamera = cameraDevices[selectedCameraIdx].id;
      } else {
        targetCamera = { facingMode: 'environment' };
      }
    }

    try {
      await scanner.start(
        targetCamera,
        qrConfig,
        (decodedText) => {
          handleVerifyDecodedQR(decodedText);
        },
        () => {
          // Routine frame decode misses
        }
      );
      setIsCameraActive(true);
      setScanStep('scanning');

      // Refresh camera devices with permission granted
      Html5Qrcode.getCameras()
        .then((devices) => {
          if (devices && devices.length > 0) {
            setCameraDevices(devices);
          }
        })
        .catch(() => {});
    } catch (err) {
      console.warn('Primary camera start error:', err);

      // Fallback for single-webcam laptops (e.g. MacBook) where { facingMode: 'environment' } fails:
      if (typeof targetCamera === 'object' && targetCamera.facingMode === 'environment') {
        try {
          await scanner.start(
            { facingMode: 'user' },
            qrConfig,
            (decodedText) => handleVerifyDecodedQR(decodedText),
            () => {}
          );
          setIsCameraActive(true);
          setScanStep('scanning');
          Html5Qrcode.getCameras().then((devs) => devs?.length && setCameraDevices(devs)).catch(() => {});
          return;
        } catch (fallbackErr) {
          console.warn('Fallback camera start error:', fallbackErr);
        }
      }

      setIsCameraActive(false);
      setScanStep('error');
      const msg = err?.name === 'NotAllowedError'
        ? 'Camera permission denied. Allow camera access in your browser address bar.'
        : (err?.message || 'Camera is unavailable or unsupported on this device.');
      setScanError(msg);
    }
  };

  // Flip camera between available devices
  const handleFlipCamera = async () => {
    setScanError('');

    // If only 1 camera exists on the device (e.g. laptop webcam):
    if (cameraDevices.length <= 1) {
      const currentLabel = cameraDevices[0]?.label || 'Default Camera';
      setScanError(`Only 1 camera detected (${currentLabel}). Flip Camera is active on dual-camera devices like mobile phones or tablets.`);
      return;
    }

    // Multiple cameras available (phone front/back or external USB cam)
    const nextIdx = (selectedCameraIdx + 1) % cameraDevices.length;
    setSelectedCameraIdx(nextIdx);
    const nextCamera = cameraDevices[nextIdx];

    await handleStartCamera(nextCamera.id);
  };

  // Scan from uploaded file / screenshot fallback
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setScanError('');
    setScanStep('starting');

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    try {
      const scanner = new Html5Qrcode('qr-file-detector');
      const decodedText = await scanner.scanFile(file, true);
      try { scanner.clear(); } catch {}
      handleVerifyDecodedQR(decodedText);
    } catch (err) {
      setScanStep('error');
      setScanError('Could not detect a valid QR code in this image. Try a clearer photo or enter the attendance code.');
    }
  };

  // Real code-based verification fallback (for devices without camera)
  const handleVerifyManualCode = async (e) => {
    e.preventDefault();
    setScanError('');
    const normalized = manualCode.trim().toUpperCase();
    if (!normalized) {
      setScanError('Please enter the 6-character attendance code provided by the coordinator.');
      return;
    }

    const candidates = internalEvents.length > 0 ? internalEvents : (event ? [event] : []);
    let matchedEvent = null;
    let detectedType = null;

    for (const candidate of candidates) {
      if (getEventAttendanceCode(candidate, 'entry') === normalized) {
        matchedEvent = candidate;
        detectedType = 'entry';
        break;
      }
      if (getEventAttendanceCode(candidate, 'exit') === normalized) {
        matchedEvent = candidate;
        detectedType = 'exit';
        break;
      }
    }

    if (!matchedEvent || !detectedType) {
      setScanError('Invalid attendance code. Check with your event coordinator and try again.');
      return;
    }

    const ok = await completeAttendanceVerification(matchedEvent, detectedType);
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
      className="x-modal"
      onClose={() => {
        stopScannerSafely();
        onClose();
      }}
      style={{ maxWidth: 640 }}
    >
      <div className="modal-dialog-content">
        <div className="modal-header">
          <h2 className="modal-heading">
            {isCoordinator ? 'Event QR Attendance & Roster' : 'Live QR Attendance Scanner'}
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
          <div style={{ textAlign: 'center' }}>
            {internalEvents.length > 1 ? (
              <select
                aria-label="Select internal event"
                value={event.id}
                onChange={(e) => setSelectedEventId(e.target.value)}
                style={{
                  fontSize: 15,
                  fontWeight: 700,
                  padding: '6px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--border-color)',
                  background: 'var(--bg-primary)',
                  color: 'var(--text-primary)',
                  maxWidth: '100%'
                }}
              >
                {internalEvents.map((evt) => (
                  <option key={evt.id} value={evt.id}>{evt.title}</option>
                ))}
              </select>
            ) : (
              <h3 style={{ fontSize: 17, fontWeight: 700 }}>{event.title}</h3>
            )}
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
              {event.venue} · {event.date}
            </p>
          </div>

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
                Students can scan this QR with their camera or enter the 6-character code above.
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
              {!existingAttendance && !event.registrationClosed && !event.isRegistered && onRegisterEvent && (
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
                      href={sanitizeHref(event.link) || 'https://docs.google.com/forms/d/e/1FAIpQLSfPzeFRunxDAwmcZNHQDBOziyT3qCQ327DA-4tWFjiGFsvDsg/viewform?usp=publish-editor'}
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

              {/* Status & Campus Geofence Pills */}
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <span className="qr-scan-badge">
                  {existingAttendance ? `Status: ${existingAttendance.status}` : 'Not Checked In'}
                </span>
                <a
                  href={SMVITM_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="qr-scan-badge"
                  style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  title="SMVITM Campus Geofence Center"
                >
                  <IconPin style={{ width: 12, height: 12 }} />
                  <span>
                    {locationInfo?.inside
                      ? `On Campus (${locationInfo.formattedDistance})`
                      : `SMVITM Campus Only (${SMVITM_CAMPUS_RADIUS_METERS}m)`}
                  </span>
                </a>
                {existingAttendance?.checkIn && (
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    (In: {existingAttendance.checkIn}{existingAttendance.checkOut && existingAttendance.checkOut !== 'In Progress' ? ` · Out: ${existingAttendance.checkOut}` : ''})
                  </span>
                )}
              </div>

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
                    Attendance Verified Successfully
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
              {scanStep !== 'success' && (
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                  <div className="qr-scanner-wrapper">
                    {/* Viewfinder container always exists for Html5Qrcode to attach */}
                    <div id="qr-camera-viewport" style={{ opacity: isCameraActive ? 1 : 0, pointerEvents: isCameraActive ? 'auto' : 'none' }} />
                    
                    {/* Scanning laser and border crosshairs */}
                    {isCameraActive && (
                      <>
                        <div className="qr-scanner-laser" />
                        <div className="qr-viewfinder-frame" />
                      </>
                    )}
                    
                    {/* Centered inactive placeholder */}
                    {!isCameraActive && scanStep !== 'starting' && scanStep !== 'verifying_location' && (
                      <div className="qr-scanner-placeholder">
                        <div className="qr-camera-icon-badge">
                          <IconCamera style={{ width: 28, height: 28, color: 'var(--accent-color)' }} />
                        </div>
                        <p className="qr-placeholder-text">
                          Camera is inactive. Start scanning or enter the coordinator code while on SMVITM campus.
                        </p>
                      </div>
                    )}

                    {/* Starting / Verifying Location state */}
                    {(scanStep === 'starting' || scanStep === 'verifying_location') && (
                      <div className="qr-scanner-placeholder">
                        <div className="qr-camera-icon-badge" style={{ animation: 'pulse 1.5s infinite' }}>
                          {scanStep === 'verifying_location' ? (
                            <IconPin style={{ width: 28, height: 28, color: 'var(--accent-color)' }} />
                          ) : (
                            <IconCamera style={{ width: 28, height: 28, color: 'var(--accent-color)' }} />
                          )}
                        </div>
                        <p className="qr-placeholder-text">
                          {scanStep === 'verifying_location'
                            ? 'Verifying you are inside SMVITM campus...'
                            : 'Initializing camera viewfinder...'}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Scan error / camera note notice */}
                  {scanError && (
                    <div style={{ padding: '8px 14px', borderRadius: 8, backgroundColor: 'rgba(244, 33, 46, 0.1)', border: '1px solid #f4212e', color: '#f4212e', fontSize: 12, maxWidth: 360, textAlign: 'center', lineHeight: 1.4 }}>
                      {scanError}
                    </div>
                  )}

                  {/* Controls */}
                  <div className="qr-controls-row">
                    {!isCameraActive ? (
                      <button
                        type="button"
                        className="btn-primary-post qr-primary-btn"
                        onClick={() => handleStartCamera()}
                      >
                        <IconCamera style={{ width: 16, height: 16 }} />
                        <span>Start Camera</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="btn-qr-action"
                          onClick={stopScannerSafely}
                        >
                          Stop Camera
                        </button>
                        <button
                          type="button"
                          className="btn-qr-action"
                          onClick={handleFlipCamera}
                          title={cameraDevices.length > 1 ? `Switch camera (${selectedCameraIdx + 1} of ${cameraDevices.length})` : 'Only 1 camera detected'}
                        >
                          Flip {cameraDevices.length > 1 ? `(${selectedCameraIdx + 1}/${cameraDevices.length})` : 'Cam'}
                        </button>
                      </>
                    )}

                    {/* File upload scanner fallback */}
                    <button
                      type="button"
                      className="btn-qr-action qr-secondary-btn"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <IconMedia style={{ width: 15, height: 15 }} />
                      <span>Upload QR</span>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={handleFileUpload}
                    />
                  </div>

                  {/* Manual Attendance Code Fallback (No Quick Verify / Fake Entry) */}
                  <div className="qr-code-divider">
                    <span>or enter attendance code</span>
                  </div>

                  <form className="qr-code-entry-form" onSubmit={handleVerifyManualCode}>
                    <input
                      type="text"
                      className="qr-code-entry-input"
                      placeholder="Enter code (e.g. IN4K9P)"
                      value={manualCode}
                      onChange={(e) => {
                        setManualCode(e.target.value.toUpperCase());
                        if (scanError) setScanError('');
                      }}
                      maxLength={24}
                      autoComplete="off"
                      aria-label="Attendance code"
                    />
                    <button type="submit" className="btn-primary-post qr-code-verify-btn" disabled={isVerifyingGeo}>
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
