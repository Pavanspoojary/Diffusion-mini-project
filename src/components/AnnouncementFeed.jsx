// sloppy-allow-file: WORD_BUDGET_EXCEEDED
import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  IconHeart,
  IconBookmarkAction,
  IconShare,
  IconSidebarToggle,
  IconNotifications,
  VerifiedBadge,
  CommunityAvatar,
  IconChevronDown,
  IconTag,
  IconSort,
  IconCalendar,
  IconCheck,
  IconArrowLeft,
  IconCopy,
  IconWhatsApp,
  IconArticle,
  IconPin,
  IconTrash,
  IconClose,
  UserAvatar
} from './Icons';
import LinkedInComposer from './LinkedInComposer';
import CommunityHeader from './CommunityHeader';
import CalendarFilterDropdown from './CalendarFilterDropdown';
import { BRANCHES, CATEGORIES } from '../data/initialData';
import { findLecturerProfile } from '../services/dbService';
import {
  createDefaultCalendarFilter,
  isCalendarFilterActive,
  getNoticeDateRanges,
  getEventDateRange,
  matchesCalendarFilter,
  buildCalendarDayActivityMap,
  formatCalendarSummary,
  formatDateKeyInTimeZone,
  formatDateKeyLabel,
  formatTimestampInTimeZone,
  getTimeZoneDisplayLabel
} from '../utils/calendarUtils';

function formatCount(n) {
  if (!n) return '0';
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
  return String(n);
}

function FilterDropdown({ label, value, options, onChange, icon: Icon }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="feed-filter-dropdown" ref={ref}>
      <button
        type="button"
        className={`feed-filter-btn ${value !== 'All' && value !== 'Best' ? 'highlighted' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        {Icon && <Icon className="feed-filter-icon" />}
        <span className="feed-filter-label">{label}:</span>
        <span className="feed-filter-value">{value}</span>
        <IconChevronDown className={`feed-filter-arrow ${open ? 'open' : ''}`} />
      </button>

      {open && (
        <div className="feed-dropdown-menu" role="listbox">
          {options.map((opt) => {
            const isSelected = opt === value;
            return (
              <button
                key={opt}
                type="button"
                className={`feed-dropdown-option ${isSelected ? 'selected' : ''}`}
                onClick={() => {
                  onChange(opt);
                  setOpen(false);
                }}
                role="option"
                aria-selected={isSelected}
              >
                <span>{opt}</span>
                {isSelected && <IconCheck className="feed-dropdown-check" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function PostShareMenu({ item, isOpen, onClose }) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        onClose();
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const shareUrl = `${window.location.origin}/#notice-${item.id}`;
  const shareText = `[SMVITM Campus Hub] Notice from ${item.author}:\n${item.text}\n\n${shareUrl}`;

  const handleCopyLink = (e) => {
    e.stopPropagation();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => {
        setCopiedLink(false);
        onClose();
      }, 1200);
    }
  };

  const handleCopyText = (e) => {
    e.stopPropagation();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(item.text);
      setCopiedText(true);
      setTimeout(() => {
        setCopiedText(false);
        onClose();
      }, 1200);
    }
  };

  const handleWhatsApp = (e) => {
    e.stopPropagation();
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    onClose();
  };

  const handleNativeShare = (e) => {
    e.stopPropagation();
    if (navigator.share) {
      navigator.share({
        title: `${item.author} - SMVITM Notice`,
        text: item.text,
        url: shareUrl
      }).catch(() => {});
    }
    onClose();
  };

  const supportsNativeShare = typeof navigator !== 'undefined' && !!navigator.share;

  return (
    <div className="post-share-popover" ref={menuRef}>
      <button type="button" className="share-menu-item" onClick={handleCopyLink}>
        {copiedLink ? (
          <IconCheck style={{ color: '#00ba7c', width: 16, height: 16 }} />
        ) : (
          <IconCopy style={{ width: 16, height: 16 }} />
        )}
        <span>{copiedLink ? 'Link copied!' : 'Copy link'}</span>
      </button>

      <button type="button" className="share-menu-item whatsapp-item" onClick={handleWhatsApp}>
        <IconWhatsApp style={{ color: '#25D366', width: 16, height: 16 }} />
        <span>Share to WhatsApp</span>
      </button>

      {supportsNativeShare && (
        <button type="button" className="share-menu-item" onClick={handleNativeShare}>
          <IconShare style={{ width: 16, height: 16 }} />
          <span>Share via apps...</span>
        </button>
      )}

      <button type="button" className="share-menu-item" onClick={handleCopyText}>
        {copiedText ? (
          <IconCheck style={{ color: '#00ba7c', width: 16, height: 16 }} />
        ) : (
          <IconCopy style={{ width: 16, height: 16 }} />
        )}
        <span>{copiedText ? 'Text copied!' : 'Copy notice text'}</span>
      </button>
    </div>
  );
}

export default function AnnouncementFeed({
  announcements,
  onLike,
  onBookmark,
  onShare,
  onOpenImage,
  currentUser,
  onOpenCompose,
  activeBranch,
  setActiveBranch,
  activeCategory,
  setActiveCategory,
  calendarFilter: propCalendarFilter,
  setCalendarFilter: propSetCalendarFilter,
  events = [],
  onOpenEvents,
  searchQuery,
  isSidebarHidden,
  onToggleSidebar,
  joinedCommunities = [],
  onToggleJoin,
  onOpenCommunity,
  unreadCount = 0,
  onOpenNotifications,
  isHeaderHidden = false,
  onTogglePin,
  onDeleteNotice,
  lecturers = [],
  onOpenLecturer
}) {
  const canPublish = currentUser.roleKey !== 'student';
  const canManagePin = currentUser?.roleKey !== 'student';
  const [sort, setSort] = useState('Best');
  const [localCalendarFilter, setLocalCalendarFilter] = useState(() => createDefaultCalendarFilter('local'));
  const calendarFilter = propCalendarFilter || localCalendarFilter;
  const setCalendarFilter = propSetCalendarFilter || setLocalCalendarFilter;
  const [activeShareId, setActiveShareId] = useState(null);
  const [confirmDeleteNotice, setConfirmDeleteNotice] = useState(null);

  const isCalendarActive = isCalendarFilterActive(calendarFilter);

  const activeCommunity = activeBranch !== 'ALL'
    ? BRANCHES.find((b) => b.id === activeBranch)
    : null;

  const branchVisibleAnnouncements = useMemo(() => announcements.filter((item) => {
    if (activeBranch !== 'ALL') {
      return item.branch === activeBranch;
    }
    if (currentUser.roleKey === 'student' && !currentUser.canAccessAllDepts) {
      return item.branch === 'ALL' || item.branch === currentUser.branch;
    }
    return true;
  }), [announcements, activeBranch, currentUser.roleKey, currentUser.canAccessAllDepts, currentUser.branch]);

  const activityMap = useMemo(
    () => buildCalendarDayActivityMap(branchVisibleAnnouncements, activeBranch === 'ALL' ? events : [], calendarFilter.timeZone),
    [branchVisibleAnnouncements, activeBranch, events, calendarFilter.timeZone]
  );

  // Filter announcements
  const filteredAnnouncements = branchVisibleAnnouncements.filter((item) => {
    // Category filter
    if (activeCategory !== 'All' && item.category !== activeCategory) {
      return false;
    }

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchText = item.text.toLowerCase().includes(q);
      const matchAuthor = item.author.toLowerCase().includes(q);
      const matchDept = item.department.toLowerCase().includes(q);
      const matchCategory = item.category.toLowerCase().includes(q);
      if (!(matchText || matchAuthor || matchDept || matchCategory)) {
        return false;
      }
    }

    // Calendar date / range / month / timeframe filter
    if (isCalendarActive) {
      const ranges = getNoticeDateRanges(item, calendarFilter.timeZone);
      if (!matchesCalendarFilter(ranges, calendarFilter)) {
        return false;
      }
    }

    return true;
  });

  // Matching campus events when calendar filter is active
  const matchingEvents = useMemo(() => {
    if (!isCalendarActive || activeBranch !== 'ALL') return [];
    const filtered = events.filter((evt) => {
      if (activeCategory !== 'All') {
        const catLower = activeCategory.toLowerCase();
        const hay = `${evt.title} ${evt.badge || ''} ${evt.description || ''}`.toLowerCase();
        if (!hay.includes(catLower)) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchEvt =
          (evt.title || '').toLowerCase().includes(q) ||
          (evt.organizer || '').toLowerCase().includes(q) ||
          (evt.venue || '').toLowerCase().includes(q);
        if (!matchEvt) return false;
      }
      const range = getEventDateRange(evt);
      return range ? matchesCalendarFilter([range], calendarFilter) : false;
    });

    if (calendarFilter.dateSort === 'asc' || calendarFilter.dateSort === 'desc') {
      return [...filtered].sort((a, b) => {
        const ra = getEventDateRange(a)?.start || '';
        const rb = getEventDateRange(b)?.start || '';
        return calendarFilter.dateSort === 'asc'
          ? ra.localeCompare(rb)
          : rb.localeCompare(ra);
      });
    }
    return filtered;
  }, [isCalendarActive, activeBranch, events, activeCategory, searchQuery, calendarFilter]);

  // Sort
  const sortedAnnouncements = [...filteredAnnouncements].sort((a, b) => {
    if (calendarFilter.dateSort === 'asc' || calendarFilter.dateSort === 'desc') {
      const aTime = a.timestamp || 0;
      const bTime = b.timestamp || 0;
      return calendarFilter.dateSort === 'asc' ? aTime - bTime : bTime - aTime;
    }

    // Pinned / Important notices always stay on top
    const aImportant = Boolean(a.isImportant || a.important || a.tag === 'Important');
    const bImportant = Boolean(b.isImportant || b.important || b.tag === 'Important');
    if (aImportant && !bImportant) return -1;
    if (!aImportant && bImportant) return 1;

    if (sort === 'New') {
      return (b.timestamp || 0) - (a.timestamp || 0);
    }
    if (sort === 'Top') {
      return (b.reposts || 0) - (a.reposts || 0);
    }
    // Best: engagement score with reposts & replies
    const score = (p) => (p.reposts || 0) * 3 + (p.replies || 0) * 2;
    return score(b) - score(a);
  });

  const handleCloseDeleteNotice = (e) => {
    if (e.target === e.currentTarget) setConfirmDeleteNotice(null);
  };

  const handleDeleteNoticeKeyDown = (e) => {
    if (e.key === 'Escape') setConfirmDeleteNotice(null);
  };

  return (
    <div>
      {/* Reddit-style community page (only when a community is selected) */}
      {activeCommunity && (
        <CommunityHeader
          branch={activeCommunity}
          postCount={filteredAnnouncements.length}
          isJoined={joinedCommunities.includes(activeCommunity.id)}
          onToggleJoin={() => onToggleJoin && onToggleJoin(activeCommunity.id)}
          onCreatePost={canPublish ? () => onOpenCompose({ mode: 'text', branch: activeCommunity.id }) : null}
          onBack={() => {
            setActiveBranch('ALL');
            window.scrollTo({ top: 0, behavior: 'instant' });
          }}
          sort={sort}
          setSort={setSort}
        />
      )}

      {/* Sticky Header */}
      <div className={`sticky-header ${!activeCommunity && isHeaderHidden ? 'header-hidden' : ''} ${activeCommunity ? 'community-sticky-header' : ''}`}>
        {!activeCommunity && (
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
              <div className="header-title-block">
                <h1 className="header-main-title">Notices & Announcements</h1>
                {currentUser.roleKey !== 'student' && (
                  <span className="header-sub-title">
                    Official Institutional Feed
                  </span>
                )}
              </div>
            </div>

            {onOpenNotifications && (
              <button
                type="button"
                className="header-notif-btn"
                onClick={onOpenNotifications}
                title="Notifications"
                aria-label="Notifications"
              >
                <IconNotifications style={{ width: 19, height: 19 }} />
                {unreadCount > 0 && <span className="badge-dot" style={{ top: 2, right: 2 }} />}
              </button>
            )}
          </div>
        )}

        {/* Category, Sort & Calendar Dropdown Bar */}
        <div className="feed-filter-bar">
          <div className="feed-filter-group">
            <FilterDropdown
              label="Category"
              value={activeCategory}
              options={CATEGORIES}
              onChange={setActiveCategory}
              icon={IconTag}
            />
            <FilterDropdown
              label="Sort by"
              value={sort}
              options={['Best', 'New', 'Top']}
              onChange={setSort}
              icon={IconSort}
            />
            <CalendarFilterDropdown
              value={calendarFilter}
              onChange={setCalendarFilter}
              activityMap={activityMap}
            />
            {(activeCategory !== 'All' || isCalendarActive) && (
              <button
                type="button"
                className="feed-filter-clear-btn"
                onClick={() => {
                  setActiveCategory('All');
                  setCalendarFilter(createDefaultCalendarFilter(calendarFilter.timeZone));
                }}
                title="Reset active filters"
              >
                Clear filter
              </button>
            )}
          </div>
          <span className="feed-filter-count">
            {filteredAnnouncements.length} {filteredAnnouncements.length === 1 ? 'notice' : 'notices'}
            {isCalendarActive && matchingEvents.length > 0
              ? ` · ${matchingEvents.length} ${matchingEvents.length === 1 ? 'event' : 'events'}`
              : ''}
          </span>
        </div>
      </div>

      {/* Active Calendar Filter Strip (only shown when calendar filter is active) */}
      {isCalendarActive && (
        <div className="calendar-active-banner" role="status">
          <div className="calendar-active-banner-info">
            <IconCalendar style={{ width: 15, height: 15, color: 'var(--accent-color)', flexShrink: 0 }} />
            <span>
              Filtered by <strong>{formatCalendarSummary(calendarFilter)}</strong>
              <span className="calendar-active-tz"> · {getTimeZoneDisplayLabel(calendarFilter.timeZone)}</span>
            </span>
          </div>
          <button
            type="button"
            className="calendar-active-reset-btn"
            onClick={() => setCalendarFilter(createDefaultCalendarFilter(calendarFilter.timeZone))}
            title="Clear calendar filter and return to normal feed"
          >
            <IconClose style={{ width: 12, height: 12 }} />
            <span>Reset</span>
          </button>
        </div>
      )}

      {/* LinkedIn-style post starter */}
      {canPublish && (
        <LinkedInComposer currentUser={currentUser} onOpenCompose={onOpenCompose} />
      )}

      {/* Matching Campus Events for Active Calendar Period */}
      {isCalendarActive && matchingEvents.length > 0 && (
        <section className="calendar-events-strip" aria-label="Matching campus events">
          <div className="calendar-events-strip-header">
            <span className="calendar-events-strip-title">
              Events in {formatCalendarSummary(calendarFilter)} ({matchingEvents.length})
            </span>
            {onOpenEvents && (
              <button
                type="button"
                className="calendar-events-strip-link"
                onClick={onOpenEvents}
              >
                View all events
              </button>
            )}
          </div>
          <div className="calendar-events-strip-list">
            {matchingEvents.map((evt) => (
              <div key={evt.id} className="calendar-event-mini-card">
                <div className="calendar-event-mini-meta">
                  <span className={`calendar-event-badge ${evt.type === 'internal' ? 'internal' : 'external'}`}>
                    {evt.type === 'internal' ? 'Internal Event' : 'External'}
                  </span>
                  <span className="calendar-event-date">{evt.date}</span>
                </div>
                <div className="calendar-event-mini-title">{evt.title}</div>
                <div className="calendar-event-mini-sub">
                  {evt.time} · {evt.venue}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Announcements Feed Stream */}
      <section className="posts-feed" aria-label="College Announcements">
        {sortedAnnouncements.length === 0 ? (
          matchingEvents.length > 0 ? (
            <div style={{ padding: '28px 24px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13.5 }}>
              No posted notices for {formatCalendarSummary(calendarFilter)} — showing matching scheduled events above.
            </div>
          ) : (
            <div style={{ padding: '64px 24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
                {isCalendarActive
                  ? `No notices or events for ${formatCalendarSummary(calendarFilter)}`
                  : activeCommunity
                    ? `${activeCommunity.slug} has no notices yet`
                    : 'No notices match current filters'}
              </h3>
              <p style={{ fontSize: 14, marginBottom: isCalendarActive ? 14 : 0 }}>
                {isCalendarActive
                  ? 'Try another date, range, or month, or reset the calendar filter to see the full feed.'
                  : activeCommunity
                    ? (canPublish ? 'Be the first to post a notice in this community.' : 'No notices have been published in this community yet.')
                    : 'Try selecting "All Branches" or clearing your search term to see other college announcements.'}
              </p>
              {isCalendarActive && (
                <button
                  type="button"
                  className="feed-filter-clear-btn"
                  onClick={() => setCalendarFilter(createDefaultCalendarFilter(calendarFilter.timeZone))}
                >
                  Show all dates
                </button>
              )}
            </div>
          )
        ) : (
          sortedAnnouncements.map((item) => {
            const isItemImportant = Boolean(item.isImportant || item.important || item.tag === 'Important');
            const matchedLecturer = findLecturerProfile(lecturers, {
              userId: item.userId,
              handle: item.handle,
              author: item.author
            });
            const canDelete = Boolean(
              onDeleteNotice && currentUser && (
                currentUser.roleKey === 'admin' ||
                item.userId === currentUser.id ||
                item.handle === currentUser.handle ||
                item.author === currentUser.name
              )
            );
            return (
              <article key={item.id} className={`post-card ${isItemImportant ? 'is-important' : ''}`}>
                <div className="post-avatar-col">
                  <UserAvatar
                    user={matchedLecturer || item}
                    sizeClass="avatar-md"
                    onClick={matchedLecturer && onOpenLecturer ? () => onOpenLecturer(matchedLecturer.id) : undefined}
                    style={matchedLecturer && onOpenLecturer ? { cursor: 'pointer' } : undefined}
                  />
                </div>

                <div className="post-content-col">
                  {isItemImportant && (
                    <div className="post-important-badge">
                      <svg
                        viewBox="0 0 24 24"
                        width="13"
                        height="13"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                      </svg>
                      <span>IMPORTANT NOTICE</span>
                      <span className="post-important-pill">PINNED</span>
                    </div>
                  )}

                  <div className="post-header-line">
                    <div className="post-user-info">
                      {matchedLecturer && onOpenLecturer ? (
                        <button
                          type="button"
                          className="post-author-link"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenLecturer(matchedLecturer.id);
                          }}
                          title={`View ${matchedLecturer.name}'s profile`}
                        >
                          {matchedLecturer.name}
                        </button>
                      ) : (
                        <span className="post-user-name">{item.author}</span>
                      )}
                      <VerifiedBadge type={item.verifiedType} />
                      <span className="post-user-handle">{item.handle}</span>
                      {item.collaborators && item.collaborators.length > 0 && (
                        <span className="post-collab-with">
                          with <strong className="post-collab-name">{item.collaborators.map((c) => c.name).join(', ')}</strong>
                        </span>
                      )}
                      <span className="post-dot">·</span>
                      <span
                        className="post-timestamp"
                        title={formatTimestampInTimeZone(item.timestamp, calendarFilter.timeZone)}
                      >
                        {item.time}
                        {isCalendarActive && item.timestamp
                          ? ` · ${formatDateKeyLabel(formatDateKeyInTimeZone(item.timestamp, calendarFilter.timeZone))}`
                          : ''}
                      </span>
                    </div>
                  </div>

                  {/* Badges Row - Always placed below author line */}
                  <div className="post-badges-row">
                    <button
                      type="button"
                      className={`category-badge cat-${(item.category || '').toLowerCase().replace(/[^a-z0-9]/g, '')}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (setActiveCategory) setActiveCategory(item.category);
                      }}
                      title={`Filter notices by ${item.category}`}
                    >
                      {item.category}
                    </button>
                    <button
                      type="button"
                      className="reddit-sub-badge"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (item.branch === 'ALL') {
                          setActiveBranch('ALL');
                        } else if (onOpenCommunity) {
                          onOpenCommunity(item.branch);
                        } else {
                          setActiveBranch(item.branch);
                        }
                      }}
                      title={`Filter by ${item.branch === 'ALL' ? 's/all' : `s/${item.branch}`}`}
                    >
                      <CommunityAvatar id={item.branch} size={15} />
                      <span>{item.branch === 'ALL' ? 's/all' : `s/${item.branch}`}</span>
                    </button>
                  </div>

                  {item.articleTitle && (
                    <h3 className="post-article-headline">
                      {item.articleTitle}
                    </h3>
                  )}

                <div className="post-text">{item.text}</div>

                {item.linkUrl && (
                  <div style={{ margin: '6px 0' }}>
                    <a
                      href={item.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="post-link"
                      style={{ fontSize: 14, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      {item.linkLabel || 'Official Link'}: {item.linkUrl}
                    </a>
                  </div>
                )}

                {item.media && item.mediaKind === 'video' ? (
                  <div className="post-media-container post-video-container">
                    <video
                      src={item.media}
                      controls
                      playsInline
                      preload="metadata"
                      className="post-media-video"
                    />
                  </div>
                ) : item.media && item.mediaKind === 'document' ? (
                  <div className="post-doc-attachment">
                    <div className="post-doc-icon-wrap">
                      <IconArticle style={{ width: 22, height: 22 }} />
                    </div>
                    <div className="post-doc-details">
                      <span className="post-doc-title">{item.mediaName || 'Attached Document'}</span>
                      <span className="post-doc-meta">{item.mediaSize || 'File attachment'}</span>
                    </div>
                    <a
                      href={item.media}
                      download={item.mediaName || 'document'}
                      className="post-doc-download-btn"
                    >
                      Download
                    </a>
                  </div>
                ) : item.media ? (
                  <button
                    type="button"
                    className="post-media-container"
                    onClick={() => onOpenImage(item.media)}
                    aria-label="Enlarge notice attachment"
                    style={{ background: 'transparent', border: 'none', padding: 0, textAlign: 'left', cursor: 'zoom-in', width: '100%', display: 'block' }}
                  >
                    <img src={item.media} alt="Notice attachment" className="post-media-img" />
                  </button>
                ) : null}

                {/* Post action bar: Pin (Staff only), Bookmark, Share */}
                <div className="post-actions-row">
                  {canManagePin && onTogglePin && (
                    <button
                      type="button"
                      className={`x-action-btn x-pin ${isItemImportant ? 'pinned' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onTogglePin(item.id);
                      }}
                      aria-label={isItemImportant ? 'Unpin notice' : 'Pin notice'}
                      title={isItemImportant ? 'Unpin from feed top' : 'Pin notice to top'}
                    >
                      <span className="x-action-icon-wrap">
                        <IconPin filled={isItemImportant} />
                      </span>
                      <span className="x-action-count">{isItemImportant ? 'Pinned' : 'Pin'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    className={`x-action-btn x-bookmark ${item.isBookmarked ? 'bookmarked' : ''}`}
                    onClick={(e) => { e.stopPropagation(); onBookmark(item.id); }}
                    aria-label={item.isBookmarked ? 'Remove bookmark' : 'Bookmark'}
                    title={item.isBookmarked ? 'Remove bookmark' : 'Bookmark notice'}
                  >
                    <span className="x-action-icon-wrap"><IconBookmarkAction filled={item.isBookmarked} /></span>
                    <span className="x-action-count">{item.isBookmarked ? 'Saved' : 'Save'}</span>
                  </button>

                  <div style={{ position: 'relative' }}>
                    <button
                      type="button"
                      className={`x-action-btn x-share ${activeShareId === item.id ? 'active' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveShareId((prev) => (prev === item.id ? null : item.id));
                      }}
                      aria-label="Share notice"
                      aria-expanded={activeShareId === item.id}
                      title="Share notice"
                    >
                      <span className="x-action-icon-wrap"><IconShare /></span>
                      <span className="x-action-count">Share</span>
                    </button>

                    <PostShareMenu
                      item={item}
                      isOpen={activeShareId === item.id}
                      onClose={() => setActiveShareId(null)}
                    />
                  </div>

                  {/* Delete notice action (author or admin only) */}
                  {canDelete && (
                    <button
                      type="button"
                      className="x-action-btn x-delete"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmDeleteNotice(item);
                      }}
                      aria-label="Delete notice"
                      title="Delete notice"
                    >
                      <span className="x-action-icon-wrap">
                        <IconTrash />
                      </span>
                      <span className="x-action-count">Delete</span>
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })
        )}
      </section>

      {/* Delete Notice Confirmation Modal */}
      {confirmDeleteNotice && (
        <div
          role="button"
          tabIndex={0}
          className="confirm-modal-overlay"
          onClick={handleCloseDeleteNotice}
          onKeyDown={handleDeleteNoticeKeyDown}
          aria-label="Close delete notice dialog"
        >
          <div className="confirm-modal-box" role="dialog" aria-modal="true" aria-labelledby="delete-announcement-title">
            <h3 id="delete-announcement-title" className="confirm-modal-title">Delete notice?</h3>
            <p className="confirm-modal-desc">
              This notice will be permanently removed from the announcements feed. This action cannot be undone.
            </p>
            <div className="confirm-modal-actions">
              <button
                type="button"
                className="btn-confirm-delete"
                onClick={() => {
                  onDeleteNotice(confirmDeleteNotice.id);
                  setConfirmDeleteNotice(null);
                }}
              >
                Delete Notice
              </button>
              <button
                type="button"
                className="btn-confirm-cancel"
                onClick={() => setConfirmDeleteNotice(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
