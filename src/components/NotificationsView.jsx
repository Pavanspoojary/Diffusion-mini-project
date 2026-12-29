import React, { useState, useEffect } from 'react';
import {
  IconAnnouncements,
  IconEvents,
  IconCheck,
  IconSidebarToggle,
  IconArrowLeft
} from './Icons';

export default function NotificationsView({
  notifications = [],
  onMarkAllRead,
  onMarkDone,
  isSidebarHidden,
  onToggleSidebar,
  currentUser,
  onBack,
  isHeaderHidden = false,
  onSelectNotification,
  onSendTestNotification
}) {
  const [permission, setPermission] = useState(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission;
    }
    return 'unsupported';
  });
  const [isRequesting, setIsRequesting] = useState(false);
  const [permMessage, setPermMessage] = useState('');

  const isIos = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);
  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches || Boolean(window.navigator.standalone));
  const needsIosInstall = isIos && !isStandalone;

  useEffect(() => {
    const syncPermission = () => {
      if (typeof window !== 'undefined' && 'Notification' in window) {
        setPermission(Notification.permission);
      }
    };
    document.addEventListener('visibilitychange', syncPermission);
    window.addEventListener('focus', syncPermission);
    return () => {
      document.removeEventListener('visibilitychange', syncPermission);
      window.removeEventListener('focus', syncPermission);
    };
  }, []);

  const handleRequestPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermMessage('Notifications are not supported in this browser.');
      return;
    }
    setIsRequesting(true);
    setPermMessage('');
    try {
      const res = await Notification.requestPermission();
      setPermission(res);
      if (res === 'granted') {
        if (onSendTestNotification) onSendTestNotification();
      } else if (res === 'denied') {
        setPermMessage('Permission denied. Allow notifications in browser site settings.');
      }
    } catch (e) {
      console.warn('Notification permission error', e);
      setPermMessage('Could not request permission. Try enabling in browser settings.');
    } finally {
      setIsRequesting(false);
    }
  };

  const getNotifIcon = (type) => {
    switch (type) {
      case 'notice':
        return <IconAnnouncements style={{ width: 18, height: 18, color: 'var(--accent-color)' }} />;
      case 'event':
        return <IconEvents style={{ width: 18, height: 18, color: '#f91880' }} />;
      default:
        return <IconCheck style={{ width: 18, height: 18, color: '#00ba7c' }} />;
    }
  };

  const unreadCount = notifications.filter((n) => n.unread).length;

  const visibleNotifications = notifications.filter((n, idx, arr) => {
    const key = `${n.title}|${n.body}`;
    return arr.findIndex((other) => `${other.title}|${other.body}` === key) === idx;
  });

  return (
    <div>
      {/* Sticky Header */}
      <div className={`sticky-header ${isHeaderHidden ? 'header-hidden' : ''}`}>
        <div className="header-top-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {isSidebarHidden && (
              <button
                type="button"
                className="sidebar-hide-btn desktop-only"
                onClick={onToggleSidebar}
                title="Show side navigation (Press [)"
                aria-label="Show side navigation"
              >
                <IconSidebarToggle style={{ width: 18, height: 18 }} />
              </button>
            )}

            {onBack && (
              <button
                type="button"
                className="community-back-pill"
                onClick={onBack}
                title="Back to Notices"
              >
                <IconArrowLeft />
                <span>Back</span>
              </button>
            )}

            <div className="header-title-block">
              <h1 className="header-main-title">Notifications</h1>
              <span className="header-sub-title">Important academic circulars and event deadlines</span>
            </div>
          </div>

          {visibleNotifications.length > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              style={{
                fontSize: 13,
                color: 'var(--accent-color)',
                fontWeight: 600,
                cursor: 'pointer',
                background: 'transparent',
                border: 'none',
                padding: '6px 10px',
                borderRadius: 9999
              }}
            >
              Mark all done
            </button>
          )}
        </div>
      </div>

      {/* PWA / Device Notification Control Card */}
      <div className="campus-device-alerts" style={{ padding: '16px 20px 0' }}>
        <div
          style={{
            padding: '14px 16px',
            borderRadius: 14,
            background: 'var(--card-bg)',
            border: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ flex: 1, minWidth: 220 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
                  Device &amp; PWA Notifications
                </span>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 10,
                    background: permission === 'granted' ? 'rgba(0, 186, 124, 0.12)' : (permission === 'denied' ? 'rgba(244, 33, 46, 0.12)' : 'rgba(127, 105, 211, 0.12)'),
                    color: permission === 'granted' ? '#00ba7c' : (permission === 'denied' ? '#f4212e' : 'var(--text-primary)'),
                    border: `1px solid ${permission === 'granted' ? 'rgba(0, 186, 124, 0.25)' : (permission === 'denied' ? 'rgba(244, 33, 46, 0.25)' : 'rgba(127, 105, 211, 0.25)')}`
                  }}
                >
                  {permission === 'granted'
                    ? 'Active'
                    : permission === 'denied'
                      ? 'Blocked'
                      : needsIosInstall
                        ? 'Install App'
                        : 'Off'}
                </span>
              </div>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                {permMessage
                  ? permMessage
                  : permission === 'granted'
                    ? 'Mobile alerts are enabled for new notices and events on this device.'
                    : permission === 'denied'
                      ? 'Notifications are blocked by your browser. Re-enable them in device or site settings.'
                      : needsIosInstall
                        ? 'On iPhone/iPad, tap Share → Add to Home Screen, then open Campus Hub to enable mobile alerts.'
                        : 'Enable device alerts to receive instant campus notices and event updates.'}
              </p>
            </div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
              {permission !== 'granted' && permission !== 'unsupported' && !needsIosInstall && (
                <button
                  type="button"
                  className="btn-primary-post"
                  onClick={handleRequestPermission}
                  disabled={isRequesting}
                  style={{ padding: '7px 16px', fontSize: 13, minHeight: 36, borderRadius: 9999 }}
                >
                  {isRequesting ? 'Enabling…' : 'Enable alerts'}
                </button>
              )}
              {permission === 'granted' && onSendTestNotification && (
                <button
                  type="button"
                  onClick={onSendTestNotification}
                  style={{
                    padding: '6px 14px',
                    fontSize: 13,
                    borderRadius: 20,
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-secondary)',
                    color: 'var(--text-primary)',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Test alert
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <section className="notifications-stream" aria-label="Notifications List" style={{ marginTop: 12 }}>
        {notifications.length === 0 ? (
          <div style={{ padding: '64px 24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
              No notifications yet
            </h3>
            <p style={{ fontSize: 14 }}>You are up to date on all notices and event alerts.</p>
          </div>
        ) : (
          visibleNotifications.map((n) => (
            <div
              key={n.id}
              className={`campus-notification-row ${n.unread ? 'is-unread' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => onSelectNotification?.(n)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectNotification?.(n);
                }
              }}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 14,
                padding: '14px 20px',
                borderBottom: '1px solid var(--border-color)',
                backgroundColor: n.unread ? 'var(--bg-hover-subtle)' : 'transparent',
                cursor: 'pointer',
                transition: 'background-color 0.15s ease'
              }}
            >
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                {getNotifIcon(n.type)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>
                      {n.title}
                    </span>
                    {n.unread && (
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          backgroundColor: 'var(--accent-color)'
                        }}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{n.time}</span>
                    {onMarkDone && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onMarkDone(n.id);
                        }}
                        title="Mark as done"
                        aria-label="Mark notification as done"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '3px 9px',
                          minHeight: 26,
                          borderRadius: 9999,
                          border: '1px solid var(--border-color)',
                          background: 'var(--bg-primary)',
                          color: 'var(--text-primary)',
                          fontSize: 11.5,
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        <IconCheck style={{ width: 12, height: 12 }} />
                        <span>Done</span>
                      </button>
                    )}
                  </div>
                </div>
                <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4, lineHeight: '18px' }}>
                  {n.body}
                </p>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
