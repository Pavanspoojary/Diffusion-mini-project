import CampusMenuButton from './CampusMenuButton';
import React, { useState } from 'react';
import {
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

export default function ProfileView({
  currentUser,
  lecturers = [],
  announcements = [],
  onSwitchLecturer,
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
  const [showLecturerSwitcher, setShowLecturerSwitcher] = useState(false);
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

            {/* Switch Specific Lecturer Account */}
            {lecturers.length > 1 && onSwitchLecturer && (
              <div className="profile-section" style={{ paddingTop: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span className="profile-section-title" style={{ marginBottom: 0 }}>
                    Switch Lecturer Profile ({lecturers.length})
                  </span>
                  <button
                    type="button"
                    className="profile-link-btn"
                    onClick={() => setShowLecturerSwitcher((v) => !v)}
                  >
                    {showLecturerSwitcher ? 'Hide list' : 'Choose lecturer'}
                  </button>
                </div>

                {showLecturerSwitcher && (
                  <div className="profile-lecturer-switch-grid">
                    {lecturers.map((lec) => {
                      const isSelected = lec.id === activeLecturer.id;
                      return (
                        <button
                          key={lec.id}
                          type="button"
                          className={`profile-role-chip-btn ${isSelected ? 'active' : ''}`}
                          onClick={() => onSwitchLecturer(lec)}
                        >
                          <UserAvatar
                            user={lec}
                            sizeClass="avatar-xs"
                            style={{ width: 26, height: 26, fontSize: 11 }}
                          />
                          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                            <span style={{ fontSize: 12.5, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {lec.name}
                            </span>
                            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                              {lec.branch} · {lec.designation}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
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
