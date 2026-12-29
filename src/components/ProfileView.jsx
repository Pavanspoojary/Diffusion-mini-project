import { supabase } from '../lib/supabase';
import CampusMenuButton from './CampusMenuButton';
import React, { useState } from 'react';
import {
  IconShield,
  IconChevronDown,
  IconCheck,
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

function PasswordField({ name, label, ...props }) {
  const [visible, setVisible] = useState(false);
  const id = 'profile-' + name;
  return (
    <div className="auth-input-group">
      <label htmlFor={id}>{label}</label>
      <div className="password-entry">
        <input id={id} className="auth-text-input" name={name} type={visible ? 'text' : 'password'}
          required autoComplete={name === 'current' ? 'current-password' : 'new-password'} {...props} />
        <button className="auth-show-pass-btn" type="button" onClick={() => setVisible(!visible)}
          aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}>
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
    </div>
  );
}

function ProfilePassword({ email, openPassword }) {
  const [open, setOpen] = useState(false);
  const [changing, setChanging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  React.useEffect(() => {
    if (!openPassword) return;
    setOpen(true);
    const frame = requestAnimationFrame(() => {
      const input = document.getElementById('profile-password');
      input?.focus({ preventScroll: true });
      input?.closest('.profile-password')?.scrollIntoView({ block: 'center' });
    });
    return () => cancelAnimationFrame(frame);
  }, [openPassword]);

  function toggle() {
    setSaved(false);
    setError('');
    setOpen(!open);
  }

  async function save(event) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const password = fields.get('password');
    if (!/[a-z]/i.test(password) || !/[0-9]/.test(password) || password.length < 8) {
      setError('Use at least 8 characters with a letter and a number.');
      form.elements.password.focus();
      return;
    }
    if (password !== fields.get('confirm')) {
      setError('Passwords do not match.');
      form.elements.confirm.focus();
      return;
    }
    setError('');
    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password,
        ...(changing && { current_password: fields.get('current') })
      });
      if (error) throw error;
      setOpen(false);
      setChanging(true);
      setSaved(true);
    } catch (err) {
      if (err.code?.startsWith('current_password') || /current password/i.test(err.message)) {
        setChanging(true);
        setError(changing ? 'Check your current Campus Hub password.' : 'You already have a password. Enter it above to make changes.');
      } else if (err.code === 'reauthentication_needed' || err.status === 401) {
        setError('Sign out and sign in again with Google, then retry this change.');
      } else {
        setError(err.message || 'Could not save your password. Try again.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="profile-password">
      <button type="button" className="password-toggle" aria-expanded={open}
        disabled={saving} onClick={toggle}>
        <IconShield className="profile-shortcut-icon" />
        <span>{changing ? 'Change password' : 'Set password'}</span>
        <IconChevronDown className="password-chevron" aria-hidden="true" />
      </button>
      {saved && <p role="status"><IconCheck /> Password saved. Sign in with email or Google.</p>}
      {open && (
        <form className="login-form" onSubmit={save} onInput={() => setError('')}>
          <div className="password-account">
            <strong>{email}</strong>
            <p>Your Google password stays the same.</p>
          </div>
          <input hidden readOnly name="username" autoComplete="username" value={email} />
          <fieldset disabled={saving}>
            {changing && <PasswordField name="current" label="Current password" autoFocus />}
            <PasswordField name="password" label="New password" aria-describedby="password-hint" />
            <p id="password-hint">At least 8 characters, including a letter and a number.</p>
            <PasswordField name="confirm" label="Confirm new password" />
            {error && <p className="login-error" role="alert">{error}</p>}
            <div className="password-actions">
              <button type="button" onClick={toggle}>Cancel</button>
              <button className="login-submit" type="submit">{saving ? 'Saving…' : 'Save password'}</button>
            </div>
            <button type="button" className="profile-link-btn" onClick={() => {
              setError('');
              setChanging(!changing);
            }}>
              {changing ? 'Setting your first password?' : 'Already have a password?'}
            </button>
          </fieldset>
        </form>
      )}
    </div>
  );
}

export default function ProfileView({
  openPassword = false,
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
            <ProfilePassword key={currentUser.id} email={currentUser.email} openPassword={openPassword} />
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
