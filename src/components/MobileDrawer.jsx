import React, { useEffect, useRef } from 'react';
import {
  IconClose,
  IconDisplay,
  IconBookmarks,
  IconLogout,
  CommunityAvatar,
  VerifiedBadge,
  UserAvatar
} from './Icons';
import { COMMUNITIES } from '../data/initialData';
import { canAccessCommunity } from '../utils/collegeAuth';

export default function MobileDrawer({
  isOpen,
  onClose,
  currentUser,
  onOpenDisplay,
  onSelectNav,
  activeBranch,
  onOpenCommunity,
  onLogout
}) {
  const closeButton = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement;
    closeButton.current?.focus();
    return () => previousFocus?.focus();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  const handleDialogKeyDown = (e) => {
    if (e.key === 'Escape') onClose();
    if (e.key !== 'Tab') return;
    const buttons = e.currentTarget.querySelectorAll('button');
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      className="mobile-drawer-overlay"
      onClick={handleOverlayClick}
    >
      <div
        className="mobile-drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Account navigation drawer"
        onKeyDown={handleDialogKeyDown}
      >
        {/* Drawer Header */}
        <div className="mobile-drawer-header">
          <span className="mobile-drawer-title">Account Info</span>
          <button
            type="button"
            className="mobile-drawer-close-btn"
            ref={closeButton}
            onClick={onClose}
            aria-label="Close menu"
          >
            <IconClose />
          </button>
        </div>

        {/* User Profile Card */}
        <div className="mobile-drawer-profile">
          <UserAvatar user={currentUser} sizeClass="avatar-lg" />
          <div className="mobile-drawer-user-info">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <strong className="mobile-drawer-name">{currentUser.name}</strong>
              <VerifiedBadge type={currentUser.verifiedType} />
            </div>
            <span className="mobile-drawer-handle">{currentUser.handle}</span>
            <span className="mobile-drawer-role-badge">
              {currentUser.role} · {currentUser.department}
            </span>
          </div>
        </div>

        <div className="mobile-drawer-divider" />

        {/* Communities List */}
        <div className="mobile-drawer-section">
          <span className="mobile-drawer-section-label">Branch Communities</span>
          <div className="mobile-drawer-community-list">
            <button
              type="button"
              className={`mobile-drawer-community-item ${activeBranch === 'ALL' ? 'active' : ''}`}
              onClick={() => {
                onOpenCommunity('ALL');
                onClose();
              }}
            >
              <CommunityAvatar id="ALL" size={24} />
              <div className="mobile-drawer-comm-text">
                <span className="mobile-drawer-comm-slug">s/all</span>
                <span className="mobile-drawer-comm-sub">General Feed</span>
              </div>
            </button>
            {COMMUNITIES.map((b) => {
              const hasAccess = canAccessCommunity(currentUser, b.id);
              return (
                <button
                  key={b.id}
                  type="button"
                  className={`mobile-drawer-community-item ${activeBranch === b.id ? 'active' : ''}`}
                  style={!hasAccess ? { opacity: 0.5 } : undefined}
                  onClick={() => {
                    onOpenCommunity(b.id);
                    if (hasAccess) onClose();
                  }}
                >
                  <CommunityAvatar id={b.id} size={24} />
                  <div className="mobile-drawer-comm-text">
                    <span className="mobile-drawer-comm-slug">{b.slug}</span>
                    <span className="mobile-drawer-comm-sub">{hasAccess ? b.label : `${b.label} (Locked)`}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mobile-drawer-divider" />

        {/* Quick Actions */}
        <div className="mobile-drawer-section">
          <button
            type="button"
            className="mobile-drawer-action-btn"
            onClick={() => {
              onSelectNav('bookmarks');
              onClose();
            }}
          >
            <IconBookmarks className="mobile-drawer-action-icon" />
            <span>Bookmarks</span>
          </button>

          <button
            type="button"
            className="mobile-drawer-action-btn"
            onClick={() => {
              onOpenDisplay();
              onClose();
            }}
          >
            <IconDisplay className="mobile-drawer-action-icon" />
            <span>Display & Appearance</span>
          </button>
        </div>

        <div className="mobile-drawer-divider" />

        {/* Logout */}
        <div style={{ padding: '8px 16px 24px' }}>
          <button
            type="button"
            className="mobile-drawer-logout-btn"
            onClick={() => {
              onClose();
              onLogout();
            }}
          >
            <IconLogout className="mobile-drawer-logout-icon" />
            <span>Log out @{currentUser.handle?.replace('@', '')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
