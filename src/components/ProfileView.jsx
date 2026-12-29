import { supabase } from '../lib/supabase';
import CampusMenuButton from './CampusMenuButton';
import React, { useState } from 'react';
import {
  IconShield,
  IconSidebarToggle,
  IconBookmarks,
  IconGraduationCap,
  IconAppDownload,
  IconNotifications,
  CommunityAvatar,
  VerifiedBadge,
  UserAvatar
} from './Icons';
import { COMMUNITIES } from '../data/initialData';
import { canAccessCommunity } from '../utils/collegeAuth';
import LecturerProfileDetail from './LecturerProfileDetail';

function ProfilePassword({ email }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function save(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const password = fields.get('password');
    if (password !== fields.get('confirm')) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setOpen(false);
      setSaved(true);
    } catch (err) {
      setError(err.message || 'Could not save your password. Try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button type="button" className="profile-shortcut-item" aria-expanded={open}
        disabled={saving} onClick={() => {
          setSaved(false);
          setError('');
          setOpen(!open);
        }}>
        <IconShield className="profile-shortcut-icon" />
        <span>Set password</span>
        <span className="profile-shortcut-chevron" aria-hidden="true">{open ? '−' : '›'}</span>
      </button>
      {saved && <p role="status">Password saved. You can now sign in with {email} or Google.</p>}
      {open && (
        <form className="login-form" onSubmit={save}>
          <p>Set a Campus Hub password for {email}. Your Google password stays the same.</p>
          <input hidden readOnly autoComplete="username" value={email} />
          <label className="auth-input-group">
            New password
            <input className="auth-text-input" name="password" type="password" required
              minLength={8} autoComplete="new-password" placeholder="At least 8 characters" />
          </label>
          <label className="auth-input-group">
            Confirm password
            <input className="auth-text-input" name="confirm" type="password" required
              minLength={8} autoComplete="new-password" />
          </label>
          {error && <p className="login-error" role="alert">{error}</p>}
          <button className="login-submit" disabled={saving}>{saving ? 'Saving…' : 'Save password'}</button>
        </form>
      )}
    </>
  );
}

export default function ProfileView({
  currentUser,
  lecturers = [],
  announcements = [],
  onSavePhoto,
  onSaveProfile,
  isSidebarHidden,
  onToggleSidebar,
  onSelectNav,
  theme = 'light',
  onToggleTheme,
  onOpenDisplay,
  onOpenCommunity,
  onOpenFacultyDirectory,
  onOpenPwaModal,
  isAppInstalled = false,
  unreadCount = 0,
  onLogout,
  isHeaderHidden = false
}) {
  const [showAllCommunities, setShowAllCommunities] = useState(false);

  const accessibleCommunities = COMMUNITIES.filter((branch) => canAccessCommunity(currentUser, branch.id));
  const visibleCommunities = showAllCommunities ? accessibleCommunities : accessibleCommunities.slice(0, 3);
  const rawDepartment = accessibleCommunities.find((branch) => branch.id === currentUser.branch)?.code || currentUser.department || '';
  const departmentLabel = rawDepartment
    .replace(/Artificial Intelligence\s*&\s*Data Science(?:\s*Community)?/gi, 'AI & DS')
    .replace(/^AI&DS$/i, 'AI & DS');

  const activeLecturer =
    currentUser?.roleKey === 'faculty'
      ? lecturers.find(
          (l) =>
            l.id === currentUser.lecturerId ||
            l.userId === currentUser.id ||
            (l.handle && currentUser.handle && l.handle.toLowerCase() === currentUser.handle.toLowerCase())
        ) || lecturers[0] || null
      : null;

  return (
    <div className="profile-view-container">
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
            <CampusMenuButton onOpen={onToggleSidebar} />
            <div className="header-title-block">
              <h1 className="header-main-title">
                {activeLecturer ? 'Lecturer Profile' : 'Profile'}
              </h1>
              <span className="header-sub-title">
                {activeLecturer
                  ? `${activeLecturer.designation} · ${activeLecturer.department}`
                  : 'Profile credentials & portal preferences'}
              </span>
            </div>
          </div>

          {onOpenFacultyDirectory && (
            <button
              type="button"
              className="li-btn-outline desktop-only"
              style={{ padding: '6px 12px', fontSize: 12.5 }}
              onClick={onOpenFacultyDirectory}
            >
              <IconGraduationCap style={{ width: 15, height: 15 }} />
              <span>All Lecturers</span>
            </button>
          )}
          {onToggleTheme && (
            <button
              type="button"
              className="header-notif-btn campus-profile-settings theme-circle-toggle"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            >
              {theme === 'light' ? (
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
              )}
            </button>
          )}
        </div>
      </div>

      <div className="profile-content">
        {/* If logged in as a Lecturer/Faculty, show full LinkedIn-style Lecturer Profile */}
        {activeLecturer ? (
          <>
            <LecturerProfileDetail
              lecturer={activeLecturer}
              announcements={announcements}
              canEdit={
                currentUser?.roleKey === 'admin' ||
                activeLecturer.id === currentUser?.lecturerId ||
                activeLecturer.userId === currentUser?.id ||
                (activeLecturer.handle &&
                  currentUser?.handle &&
                  activeLecturer.handle.toLowerCase() === currentUser.handle.toLowerCase())
              }
              onSavePhoto={onSavePhoto}
              onSaveProfile={onSaveProfile}
              onOpenCommunity={onOpenCommunity}
              onSelectNoticeBranch={onOpenCommunity}
            />
          </>
        ) : (
          /* Standard Non-Lecturer User Profile Card */
          <div className="profile-user-card">
            <UserAvatar user={currentUser} sizeClass="avatar-lg profile-card-avatar" />
            <div className="profile-user-details">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <strong className="profile-name">{currentUser.name}</strong>
                <VerifiedBadge type={currentUser.verifiedType} />
              </div>
              <span className="profile-handle">{currentUser.handle}</span>
              <span className="profile-role-chip">
                {currentUser.role}{departmentLabel && ` · ${departmentLabel}`}
              </span>
            </div>
          </div>
        )}

        <div className="profile-quick-actions" aria-label="Profile shortcuts">
          <button
            type="button"
            className="profile-quick-action"
            onClick={() => onSelectNav('notifications')}
            aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
          >
            <span className="profile-quick-icon">
              <IconNotifications />
              {unreadCount > 0 && <span className="profile-quick-count" aria-hidden="true">{unreadCount}</span>}
            </span>
            <span>Notifications</span>
          </button>
          <button type="button" className="profile-quick-action" onClick={() => onSelectNav('bookmarks')}>
            <span className="profile-quick-icon"><IconBookmarks /></span>
            <span>Saved notices</span>
          </button>
          {onOpenFacultyDirectory && (
            <button type="button" className="profile-quick-action" onClick={onOpenFacultyDirectory}>
              <span className="profile-quick-icon"><IconGraduationCap /></span>
              <span>Faculty</span>
            </button>
          )}
        </div>

        <section className="profile-section profile-panel" aria-labelledby="profile-communities-title">
          <div className="profile-panel-heading">
            <h2 id="profile-communities-title" className="profile-section-title">Communities</h2>
            {accessibleCommunities.length > 3 && (
              <button
                type="button"
                className="profile-link-btn"
                aria-expanded={showAllCommunities}
                aria-controls="profile-community-list"
                onClick={() => setShowAllCommunities((open) => !open)}
              >
                {showAllCommunities ? 'Show less' : 'See all'}
              </button>
            )}
          </div>
          <div id="profile-community-list" className="profile-community-grid">
            <button type="button" className="profile-community-chip" onClick={() => onOpenCommunity('ALL')}>
              <CommunityAvatar id="ALL" size={32} />
              <span className="profile-comm-meta">
                <span className="profile-comm-slug">All campus</span>
                <span className="profile-comm-sub">Campus-wide notices</span>
              </span>
              <span className="profile-shortcut-chevron" aria-hidden="true">&rsaquo;</span>
            </button>
            {visibleCommunities.map((branch) => (
              <button key={branch.id} type="button" className="profile-community-chip" onClick={() => onOpenCommunity(branch.id)}>
                <CommunityAvatar id={branch.id} size={32} />
                <span className="profile-comm-meta">
                  <span className="profile-comm-slug">{branch.label}</span>
                  <span className="profile-comm-sub">{branch.id === currentUser.branch ? 'Your department' : branch.slug}</span>
                </span>
                <span className="profile-shortcut-chevron" aria-hidden="true">&rsaquo;</span>
              </button>
            ))}
          </div>
        </section>

        <section className="profile-section profile-panel" aria-labelledby="profile-preferences-title">
          <div className="profile-panel-heading">
            <h2 id="profile-preferences-title" className="profile-section-title">Preferences</h2>
          </div>
          <div className="profile-shortcuts-list">
            <ProfilePassword key={currentUser.id} email={currentUser.email} />
            {onOpenPwaModal && (
              <button type="button" className="profile-shortcut-item" onClick={onOpenPwaModal}>
                <IconAppDownload className="profile-shortcut-icon" />
                <span>{isAppInstalled ? 'App installation' : 'Install Campus Hub'}</span>
                <span className="profile-shortcut-chevron" aria-hidden="true">&rsaquo;</span>
              </button>
            )}
          </div>
        </section>

        <div className="profile-signout">
          <button type="button" className="profile-logout-btn" onClick={onLogout}>
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
