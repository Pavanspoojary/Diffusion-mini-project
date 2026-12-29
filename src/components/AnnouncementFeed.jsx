// sloppy-allow-file: WORD_BUDGET_EXCEEDED
import { shareUrlFor, whatsappMessage } from '../utils/noticeShare';
import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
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
  IconClock,
  IconMapPin,
  IconChevronRight,
  IconCheck,
  IconArrowLeft,
  IconCopy,
  IconWhatsApp,
  IconArticle,
  IconPin,
  IconTrash,
  IconClose,
  IconSearch,
  UserAvatar
} from './Icons';
import LinkedInComposer from './LinkedInComposer';
import CommunityHeader from './CommunityHeader';
import CalendarFilterDropdown from './CalendarFilterDropdown';
import { BRANCHES, CATEGORY_MENU } from '../data/initialData';
import { findLecturerProfile } from '../services/dbService';
import { parseBranchList } from '../utils/collegeAuth';
import { sanitizeHref } from '../utils/urlUtils';
import './NoticeFeed.css';
import {
  createDefaultCalendarFilter,
  isCalendarFilterActive,
  getNoticeDateRanges,
  getEventDateRange,
  parseDateKey,
  MONTH_SHORT_NAMES,
  matchesCalendarFilter,
  buildCalendarDayActivityMap,
  formatCalendarSummary,
  formatDateKeyInTimeZone,
  formatTimestampInTimeZone,
  formatRelativeTime,
  getTimeZoneDisplayLabel
} from '../utils/calendarUtils';

function ExpandableNoticeText({ text }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isTruncated, setIsTruncated] = useState(false);
  const textRef = useRef(null);

  useEffect(() => {
    const el = textRef.current;
    if (!el || isExpanded) return;

    const checkOverflow = () => {
      setIsTruncated(el.scrollHeight > el.clientHeight + 2);
    };
    checkOverflow();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(checkOverflow);
      ro.observe(el);
      return () => ro.disconnect();
    }
  }, [text, isExpanded]);

  return (
    <>
      <div
        ref={textRef}
        className={`post-text unstop-card-body ${!isExpanded ? 'notice-body-preview' : ''}`}
      >
        {text}
      </div>
      {(isTruncated || isExpanded) && (
        <button
          type="button"
          className="notice-read-more mobile-only"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((prev) => !prev)}
        >
          {isExpanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </>
  );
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

  const isFilterActive = value !== 'All' && value !== 'New';
  const defaultOption = options.includes('All') ? 'All' : (options.includes('New') ? 'New' : options[0]);

  return (
    <div className="feed-filter-dropdown" ref={ref}>
      <button
        type="button"
        className={`feed-filter-btn ${isFilterActive ? 'highlighted' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        {Icon && <Icon className="feed-filter-icon" />}
        <span className="feed-filter-label">{label}:</span>
        <span className="feed-filter-value">{value}</span>
        {isFilterActive ? (
          <span
            role="button"
            tabIndex={0}
            className="feed-filter-clear-x"
            aria-label={`Reset ${label} filter`}
            title={`Show ${defaultOption}`}
            onClick={(e) => {
              e.stopPropagation();
              onChange(defaultOption);
              setOpen(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                onChange(defaultOption);
                setOpen(false);
              }
            }}
          >
            <IconClose />
          </span>
        ) : (
          <IconChevronDown className={`feed-filter-arrow ${open ? 'open' : ''}`} />
        )}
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

function formatCategoryValue(value) {
  if (!value || value === 'All') return 'All';
  if (value.includes('::')) return value.split('::')[1];
  return value;
}

function CategoryFilterDropdown({ label, value, options, onChange, icon: Icon }) {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(null);
  const ref = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
        setHovered(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const displayValue = formatCategoryValue(value);
  const isHighlighted = value !== 'All';

  return (
    <div className="feed-filter-dropdown" ref={ref}>
      <button
        type="button"
        className={`feed-filter-btn ${isHighlighted ? 'highlighted' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        {Icon && <Icon className="feed-filter-icon" />}
        <span className="feed-filter-label">{label}:</span>
        <span className="feed-filter-value">{displayValue}</span>
        {isHighlighted ? (
          <span
            role="button"
            tabIndex={0}
            className="feed-filter-clear-x"
            aria-label="Clear category filter"
            title="Show all categories"
            onClick={(e) => {
              e.stopPropagation();
              onChange('All');
              setOpen(false);
              setHovered(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                onChange('All');
                setOpen(false);
                setHovered(null);
              }
            }}
          >
            <IconClose />
          </span>
        ) : (
          <IconChevronDown className={`feed-filter-arrow ${open ? 'open' : ''}`} />
        )}
      </button>

      {open && (
        <div className="feed-dropdown-menu category-dropdown-menu" role="listbox">
          {options.map((opt) => {
            const hasChildren = Array.isArray(opt.children) && opt.children.length > 0;
            const isSelected = value === opt.label || (value && value.startsWith(opt.label + '::'));
            const isHovered = hovered === opt.label;

            return (
              <div
                key={opt.label}
                className={`category-menu-item-wrap ${hasChildren ? 'has-children' : ''}`}
                onMouseEnter={() => setHovered(opt.label)}
                onMouseLeave={() => setHovered((prev) => (prev === opt.label ? null : prev))}
              >
                <button
                  type="button"
                  className={`feed-dropdown-option ${isSelected ? 'selected' : ''}`}
                  onClick={() => {
                    if (!hasChildren) {
                      onChange(opt.label);
                      setOpen(false);
                      setHovered(null);
                    } else {
                      // For parent categories with children, toggle submenu on click for touch devices
                      setHovered((prev) => (prev === opt.label ? null : opt.label));
                    }
                  }}
                  role="option"
                  aria-selected={isSelected}
                  title={hasChildren ? `${opt.label} (hover for options)` : opt.label}
                >
                  <span>{opt.label}</span>
                  {hasChildren ? (
                    <IconChevronDown className="category-submenu-arrow" />
                  ) : (
                    isSelected && <IconCheck className="feed-dropdown-check" />
                  )}
                </button>

                {hasChildren && isHovered && (
                  <div className="category-submenu" role="listbox" aria-label={`${opt.label} options`}>
                    <div className="category-submenu-title">{opt.label}</div>
                    {opt.children.map((child) => {
                      const childValue = `${opt.label}::${child}`;
                      const childSelected = value === childValue;
                      return (
                        <button
                          key={childValue}
                          type="button"
                          className={`feed-dropdown-option ${childSelected ? 'selected' : ''}`}
                          onClick={() => {
                            onChange(childValue);
                            setOpen(false);
                            setHovered(null);
                          }}
                          role="option"
                          aria-selected={childSelected}
                        >
                          <span>{child}</span>
                          {childSelected && <IconCheck className="feed-dropdown-check" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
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

  const shareUrl = shareUrlFor(item, window.location.origin);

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
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(whatsappMessage(item, shareUrl))}`;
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
  activeEvents = events,
  onOpenEvents,
  searchQuery,
  setSearchQuery,
  isSidebarHidden,
  onToggleSidebar,
  joinedCommunities = [],
  communityCounts,
  membershipFailed,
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
  const [sort, setSort] = useState('New');
  const [localCalendarFilter, setLocalCalendarFilter] = useState(() => createDefaultCalendarFilter('local'));
  const calendarFilter = propCalendarFilter || localCalendarFilter;
  const setCalendarFilter = propSetCalendarFilter || setLocalCalendarFilter;
  const [activeShareId, setActiveShareId] = useState(null);
  const [confirmDeleteNotice, setConfirmDeleteNotice] = useState(null);
  const [areMobileFiltersOpen, setAreMobileFiltersOpen] = useState(false);
  const [expandedNotices, setExpandedNotices] = useState({});
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const isCalendarActive = isCalendarFilterActive(calendarFilter);

  const activeCommunity = activeBranch !== 'ALL'
    ? BRANCHES.find((b) => b.id === activeBranch)
    : null;

  const branchVisibleAnnouncements = useMemo(() => announcements.filter((item) => {
    const branches = parseBranchList(item.branch);
    if (activeBranch !== 'ALL') {
      return branches.includes(activeBranch);
    }
    if (currentUser.roleKey === 'student' && !currentUser.canAccessAllDepts) {
      return branches.includes('ALL') || branches.includes(currentUser.branch);
    }
    return true;
  }), [announcements, activeBranch, currentUser.roleKey, currentUser.canAccessAllDepts, currentUser.branch]);

  const activityMap = useMemo(
    () => buildCalendarDayActivityMap(branchVisibleAnnouncements, activeBranch === 'ALL' ? events : [], calendarFilter.timeZone),
    [branchVisibleAnnouncements, activeBranch, events, calendarFilter.timeZone]
  );

  function matchesCategoryFilter(item) {
    if (!activeCategory || activeCategory === 'All') return true;

    // Subcategory selection: "Parent::Child"
    if (activeCategory.includes('::')) {
      const [parent, child] = activeCategory.split('::');
      const parentLower = (parent || '').toLowerCase();
      const childLower = (child || '').toLowerCase();
      const hay = `${item.category || ''} ${item.articleTitle || ''} ${item.text || ''} ${item.department || ''} ${item.author || ''} ${item.linkLabel || ''}`.toLowerCase();

      if (parentLower === 'semester' || parentLower === 'semesters') {
        if (childLower.startsWith('all')) return hay.includes('semester') || /\b[1-8](st|nd|rd|th)?\s*sem/.test(hay);
        const m = childLower.match(/^(\d)/);
        if (m) {
          const n = m[1];
          const ord = { '1': '1st', '2': '2nd', '3': '3rd', '4': '4th', '5': '5th', '6': '6th', '7': '7th', '8': '8th' }[n];
          return hay.includes(`${n}th sem`) || hay.includes(`${n}st sem`) || hay.includes(`${n}nd sem`) || hay.includes(`${n}rd sem`) || hay.includes(`${ord} semester`) || hay.includes(`semester ${n}`) || hay.includes(`sem ${n}`) || hay.includes(`${n} semester`);
        }
        return hay.includes(childLower);
      }

      if (parentLower === 'branch') {
        if (childLower.startsWith('all')) return true;
        const tokens = childLower
          .replace(/&/g, ' ')
          .replace(/engineering/g, ' ')
          .replace(/[^a-z0-9\s]/g, ' ')
          .split(/\s+/)
          .filter((t) => t.length > 2 && !['and', 'the'].includes(t));
        const branchCode = (item.branch || '').toLowerCase();
        if (childLower.includes('artificial intelligence') && childLower.includes('data science')) {
          return hay.includes('ai&ds') || hay.includes('ai & ds') || hay.includes('data science') || branchCode === 'ai&ds' || branchCode === 'aids';
        }
        if (childLower.includes('artificial intelligence') && childLower.includes('machine learning')) {
          return hay.includes('ai-ml') || hay.includes('ai & ml') || hay.includes('machine learning') || branchCode === 'ai-ml' || branchCode === 'aiml';
        }
        if (childLower.includes('computer science')) {
          return hay.includes('computer science') || branchCode === 'cs' || branchCode === 'cse';
        }
        if (childLower.includes('electronics') && childLower.includes('communication')) {
          return hay.includes('electronics') && hay.includes('communication') || branchCode === 'ec' || branchCode === 'ece' || branchCode === 'e&c';
        }
        if (childLower === 'electronics engineering' || (childLower.includes('electronics') && !childLower.includes('communication'))) {
          return (hay.includes('electronics') && !hay.includes('communication')) || branchCode === 'ee' || branchCode === 'eee';
        }
        if (childLower.includes('mechanical')) return hay.includes('mechanical') || branchCode === 'mech' || branchCode === 'me';
        if (childLower.includes('civil')) return hay.includes('civil') || branchCode === 'civil';
        return tokens.some((t) => hay.includes(t) || branchCode.includes(t));
      }

      if (parentLower === 'club') {
        if (childLower.startsWith('all')) return (item.category || '').toLowerCase() === 'club' || hay.includes('club');
        return hay.includes(childLower);
      }

      // Generic fallback for any other parent
      return hay.includes(childLower) || (item.category || '').toLowerCase() === parentLower;
    }

    // Top-level category (supports comma-separated multi-select categories)
    const itemCats = String(item.category || '')
      .split(',')
      .map((c) => c.trim().toLowerCase())
      .filter(Boolean);
    return itemCats.includes(activeCategory.toLowerCase());
  }

  // Filter announcements
  const filteredAnnouncements = branchVisibleAnnouncements.filter((item) => {
    // Category filter
    if (!matchesCategoryFilter(item)) {
      return false;
    }

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchText = item.text.toLowerCase().includes(q) || item.articleTitle?.toLowerCase().includes(q);
      const matchAuthor = item.author.toLowerCase().includes(q);
      const matchDept = item.department.toLowerCase().includes(q);
      const matchCategory = (item.category || '').toLowerCase().includes(q);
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
      if (calendarFilter?.eventType === 'internal' && evt.type !== 'internal') return false;
      if (calendarFilter?.eventType === 'external' && evt.type !== 'external') return false;
      if (activeCategory !== 'All') {
        const catLower = formatCategoryValue(activeCategory).toLowerCase();
        const hay = `${evt.title} ${evt.badge || ''} ${evt.description || ''} ${evt.organizer || ''}`.toLowerCase();
        const parent = activeCategory.includes('::') ? activeCategory.split('::')[0].toLowerCase() : activeCategory.toLowerCase();

        if (parent === 'semester' || parent === 'semesters') {
          // semesters rarely map to events; only match if text says semester
          const semMatch = catLower.startsWith('all') ? hay.includes('semester') : hay.includes(catLower.split(' ')[0]);
          if (!semMatch) return false;
        } else if (parent === 'branch') {
          if (!catLower.startsWith('all')) {
            const tokens = catLower.replace(/&/g, ' ').replace(/engineering/g, ' ').split(/\s+/).filter((t) => t.length > 2 && !['and', 'the'].includes(t));
            if (!tokens.some((t) => hay.includes(t))) return false;
          }
        } else if (parent === 'club') {
          if (!catLower.startsWith('all')) {
            if (!hay.includes(catLower) && !hay.includes('club')) return false;
          } else {
            if (!hay.includes('club') && !hay.includes('fest') && !hay.includes('cultural')) {
              // allow "all clubs" to be permissive only when event looks club-like; fallback to no filter
            }
          }
        } else {
          if (!hay.includes(catLower)) return false;
        }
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

  const [fragment, setFragment] = useState(() => window.location.hash);
  useEffect(() => {
    const syncFragment = () => setFragment(window.location.hash);
    syncFragment();
    window.addEventListener('hashchange', syncFragment);
    return () => window.removeEventListener('hashchange', syncFragment);
  }, []);

  const sharedId = sortedAnnouncements.find(item => fragment === `#notice-${item.id}`)?.id;
  useEffect(() => {
    if (!sharedId) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById(`notice-${sharedId}`)?.scrollIntoView({ block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [sharedId]);

  const selectSort = (nextSort) => {
    setSort(nextSort);
    if (calendarFilter.dateSort !== 'default') {
      setCalendarFilter({ ...calendarFilter, dateSort: 'default' });
    }
  };

  const handleCloseDeleteNotice = (e) => {
    if (e.target === e.currentTarget) setConfirmDeleteNotice(null);
  };

  const handleDeleteNoticeKeyDown = (e) => {
    if (e.key === 'Escape') setConfirmDeleteNotice(null);
  };

  return (
    <div className="notice-feed">
      {/* Reddit-style community page (only when a community is selected) */}
      {activeCommunity && (
        <CommunityHeader
          branch={activeCommunity}
          postCount={filteredAnnouncements.length}
          memberCount={communityCounts ? communityCounts[activeCommunity.id] ?? 0 : null}
          membershipFailed={membershipFailed}
          isJoined={joinedCommunities.includes(activeCommunity.id)}
          isJoinLocked={currentUser?.roleKey === 'student' && !membershipFailed && joinedCommunities.includes(activeCommunity.id)}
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flexShrink: 0 }}>
              <button
                type="button"
                className="mobile-notices-brand-trigger mobile-only"
                onClick={() => onToggleSidebar && onToggleSidebar(true)}
                aria-label="Switch community or open menu"
              >
                <span className="mobile-notices-logo-circle">
                  <img
                  src="/smvitm-logo.png"
                  alt="SMVITM"
                  width={26}
                  height={26}
                  loading="eager"
                  decoding="async"
                  fetchPriority="high"
                  className="smvitm-brand-logo"
                />
                </span>
                <span className="mobile-notices-title-text">Notices</span>
                <IconChevronDown className="mobile-notices-chevron" />
              </button>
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
              <div className="header-title-block desktop-only">
                <h1 className="header-main-title">Notices & Announcements</h1>
                {currentUser.roleKey !== 'student' && (
                  <span className="header-sub-title">
                    Official Institutional Feed
                  </span>
                )}
              </div>
            </div>

            {setSearchQuery && (
              <div className={`search-input-box mobile-inline-search-box mobile-only ${searchQuery ? 'has-query' : ''}`}>
                <IconSearch className="search-icon" />
                <input
                  type="search"
                  className="search-input"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery.trim() && (
                  <span className="search-match-pill" aria-label={`${filteredAnnouncements.length} results`}>
                    {filteredAnnouncements.length}
                  </span>
                )}
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="mobile-inline-search-close"
                  >
                    <IconClose style={{ width: 12, height: 12 }} />
                  </button>
                )}
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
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
          </div>
        )}

        {/* Unified Single-Row Controls Box: New/Sort ▾, Category ▾, Calendar ▾ */}
        {!activeCommunity ? (
          <div className="notices-unified-box">
            <div className="notices-unified-controls" role="group" aria-label="Notice feed controls">
              <div className="notices-primary-sort-wrap">
                <FilterDropdown
                  label="Sort"
                  value={sort}
                  options={['New', 'Best', 'Top']}
                  onChange={selectSort}
                  icon={IconSort}
                />
              </div>

              <CategoryFilterDropdown
                label="Category"
                value={activeCategory}
                options={CATEGORY_MENU}
                onChange={setActiveCategory}
                icon={IconTag}
              />

              <CalendarFilterDropdown
                value={calendarFilter}
                onChange={setCalendarFilter}
                activityMap={activityMap}
              />
            </div>
          </div>
        ) : (
          <div id="notice-filter-bar" className="feed-filter-bar">
            <div className="feed-filter-group">
              <CategoryFilterDropdown
                label="Category"
                value={activeCategory}
                options={CATEGORY_MENU}
                onChange={setActiveCategory}
                icon={IconTag}
              />
              <FilterDropdown
                label="Sort by"
                value={sort}
                options={['Best', 'New', 'Top']}
                onChange={selectSort}
                icon={IconSort}
              />
              <CalendarFilterDropdown
                value={calendarFilter}
                onChange={setCalendarFilter}
                activityMap={activityMap}
              />
            </div>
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
            {(activeCategory !== 'All' || isCalendarActive) && (
              <span className="feed-filter-count">
                {filteredAnnouncements.length} {filteredAnnouncements.length === 1 ? 'notice' : 'notices'}
                {isCalendarActive && matchingEvents.length > 0
                  ? ` · ${matchingEvents.length} ${matchingEvents.length === 1 ? 'event' : 'events'}`
                  : ''}
              </span>
            )}
          </div>
        )}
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

      {/* Campus Highlights Strip (Trending Events & Featured Campus Cards) */}
      {!activeCommunity && !isCalendarActive && !searchQuery.trim() && activeEvents.length > 0 && (
        <section className="campus-highlights-section" aria-label="Campus Highlights">
          <div className="campus-highlights-header">
            <div className="campus-highlights-title-row">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                <polyline points="17 6 23 6 23 12" />
              </svg>
              <span>Campus Highlights</span>
            </div>
            {onOpenEvents && (
              <button
                type="button"
                className="campus-highlights-more"
                onClick={() => onOpenEvents()}
              >
                Explore all events
              </button>
            )}
          </div>
          <div className="campus-highlights-grid">
            {activeEvents.slice(0, 3).map((evt) => (
              <button
                key={evt.id}
                type="button"
                className="campus-highlight-card"
                onClick={() => onOpenEvents && onOpenEvents(evt)}
              >
                <div className="campus-highlight-media">
                  {(evt.banner || evt.poster) ? (
                    <img
                      src={evt.banner || evt.poster}
                      alt={evt.title}
                      loading="lazy"
                    />
                  ) : (
                    <div className="campus-highlight-fallback" />
                  )}
                  <span className={`campus-highlight-pill ${evt.type === 'internal' ? 'internal' : 'external'}`}>
                    {evt.type === 'internal' ? 'Internal' : 'External'}
                  </span>
                </div>
                <div className="campus-highlight-body">
                  <div className="campus-highlight-title">{evt.title}</div>
                  <div className="campus-highlight-meta">{evt.date} · {evt.venue}</div>
                </div>
              </button>
            ))}
          </div>
        </section>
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
                onClick={() => onOpenEvents()}
              >
                View all events
              </button>
            )}
          </div>
          <div className="calendar-events-strip-list">
            {matchingEvents.map((evt) => (
              <button
                type="button"
                key={evt.id}
                className="calendar-event-mini-card"
                onClick={() => onOpenEvents && onOpenEvents(evt)}
              >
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
              </button>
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
          sortedAnnouncements.map((item, idx) => {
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
            const authorNode = matchedLecturer && onOpenLecturer ? (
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
            );

            return (
              <article key={item.id} id={`notice-${item.id}`} aria-current={sharedId === item.id ? 'true' : undefined} className={`post-card unstop-notice-card ${isItemImportant ? 'is-important' : ''}`}>
                {/* Top Row: Title + Author Left, Rounded-Square Avatar Right */}
                <div className="unstop-card-top">
                  <div className="unstop-card-head-left">
                    {item.articleTitle ? (
                      <>
                        <h3 className="unstop-card-title">{item.articleTitle}</h3>
                        <div className="unstop-card-subtitle">
                          {authorNode}
                          <VerifiedBadge type={item.verifiedType} />
                          <span className="post-user-handle">{item.handle}</span>
                          {item.collaborators && item.collaborators.length > 0 && (
                            <span className="post-collab-with">
                              · with <strong className="post-collab-name">{item.collaborators.map((c) => c.name).join(', ')}</strong>
                            </span>
                          )}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="unstop-card-title unstop-card-title-author">
                          {authorNode}
                          <VerifiedBadge type={item.verifiedType} />
                        </div>
                        <div className="unstop-card-subtitle">
                          <span className="post-user-handle">{item.handle}</span>
                          {item.collaborators && item.collaborators.length > 0 && (
                            <span className="post-collab-with">
                              · with <strong className="post-collab-name">{item.collaborators.map((c) => c.name).join(', ')}</strong>
                            </span>
                          )}
                        </div>
                      </>
                    )}
                    <span className="notice-mobile-byline mobile-only" title={formatTimestampInTimeZone(item.timestamp, calendarFilter.timeZone)}>
                      <span>{item.handle || item.department}</span>
                      {(item.timestamp || item.time) && (
                        <span> · {item.timestamp ? formatRelativeTime(item.timestamp, item.time, nowTick) : item.time}</span>
                      )}
                    </span>
                  </div>

                  <div className="unstop-card-logo-box">
                    <UserAvatar
                      user={matchedLecturer || item}
                      sizeClass="avatar-md unstop-card-avatar"
                      onClick={matchedLecturer && onOpenLecturer ? () => onOpenLecturer(matchedLecturer.id) : undefined}
                      style={matchedLecturer && onOpenLecturer ? { cursor: 'pointer' } : undefined}
                    />
                  </div>
                </div>

                {/* Structured Metadata Rows (Unstop-style icon + label) */}
                <div className="unstop-card-meta-list">
                  <div className="unstop-card-meta-row">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                    <span>
                      {parseBranchList(item.branch).includes('ALL')
                        ? 'All Departments (s/all)'
                        : `Department · ${parseBranchList(item.branch).map((b) => `s/${b}`).join(', ')}`}
                    </span>
                  </div>
                  <div className="unstop-card-meta-row">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                    <span>{item.category || 'General'} · {item.timestamp ? formatRelativeTime(item.timestamp, item.time, nowTick) : item.time}</span>
                  </div>
                </div>

                {/* Notice Body */}
                {(() => {
                  const linkedEvent = item.id?.startsWith('notice-')
                    ? events.find((e) => e.id === item.id.slice(7))
                    : null;

                  const range = getEventDateRange(linkedEvent);
                  const day = range && range.start === range.end && parseDateKey(range.start);

                  return (
                    <div className={`notice-card-content ${item.media && item.mediaKind !== 'video' && item.mediaKind !== 'document' ? 'notice-has-image' : ''}`}>
                      <div className="notice-card-copy">
                        {item.articleTitle && <h3 className="notice-mobile-title mobile-only">{item.articleTitle}</h3>}

                        {linkedEvent ? (
                          <>
                            {linkedEvent.description && <ExpandableNoticeText text={linkedEvent.description} />}
                            <div className="event-notice-summary">
                              <div className="event-notice-schedule">
                                {day && (
                                  <time className="event-notice-date" dateTime={range.start}>
                                    {MONTH_SHORT_NAMES[day.month]}
                                    <strong>{day.day}</strong>
                                    {day.year}
                                  </time>
                                )}
                                <div className="event-notice-details">
                                  {!day && linkedEvent.date && <strong><IconCalendar aria-hidden="true" />{linkedEvent.date}</strong>}
                                  {linkedEvent.time && <strong><IconClock aria-hidden="true" />{linkedEvent.time}</strong>}
                                  {linkedEvent.venue && <span><IconMapPin aria-hidden="true" />{linkedEvent.venue}</span>}
                                  {linkedEvent.organizer && <small>By {linkedEvent.organizer}</small>}
                                </div>
                              </div>
                              <div className="event-notice-actions">
                                <div>
                                  <strong>{linkedEvent.type === 'internal' ? 'On campus' : 'External'}</strong>
                                  {linkedEvent.deadline && linkedEvent.deadline !== 'Registration open' && (
                                    <small>Register by {linkedEvent.deadline}</small>
                                  )}
                                </div>
                                {onOpenEvents && (
                                  <button
                                    type="button"
                                    className="event-notice-open-btn"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onOpenEvents(linkedEvent);
                                    }}
                                  >
                                    View event <IconChevronRight aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </>
                        ) : (
                          <>
                            <ExpandableNoticeText text={item.text} />

                            {sanitizeHref(item.linkUrl) && (
                              <div className="notice-card-link" style={{ margin: '6px 0' }}>
                                <a
                                  href={sanitizeHref(item.linkUrl)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="post-link"
                                  style={{ fontSize: 13.5, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                                >
                                  {item.linkLabel || 'Official Link'}<span className="notice-link-url">: {item.linkUrl}</span>
                                </a>
                              </div>
                            )}
                          </>
                        )}
                      </div>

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
                        href={sanitizeHref(item.media, { allowDataMedia: true }) || '#'}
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
                      <picture>
                        {item.media === '/events/algo-rhythm-2026.jpg' && (
                          <source media="(max-width: 768px)" srcSet="/events/algo-highlight-banner.jpg" />
                        )}
                        <img
                          src={item.media}
                          alt={item.mediaName || 'Notice attachment'}
                          className="post-media-img"
                          loading={idx === 0 ? 'eager' : 'lazy'}
                          decoding="async"
                          fetchPriority={idx === 0 ? 'high' : 'auto'}
                        />
                      </picture>
                    </button>
                  ) : null}
                    </div>
                  );
                })()}

                {/* Bottom Divider + Footer Row: Tags left, Save/Share actions right */}
                <div className="unstop-card-footer">
                  <div className="unstop-card-pills-left">
                    <button
                      type="button"
                      className={`unstop-pill-neutral category-badge cat-${(item.category || '').toLowerCase().replace(/[^a-z0-9]/g, '')}`}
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
                      className="unstop-pill-neutral reddit-sub-badge"
                      onClick={(e) => {
                        e.stopPropagation();
                        const branches = parseBranchList(item.branch);
                        const primary = branches[0] || 'ALL';
                        if (primary === 'ALL') {
                          setActiveBranch('ALL');
                        } else if (onOpenCommunity) {
                          onOpenCommunity(primary);
                        } else {
                          setActiveBranch(primary);
                        }
                      }}
                      title={`Filter by ${parseBranchList(item.branch).map((b) => (b === 'ALL' ? 's/all' : `s/${b}`)).join(', ')}`}
                    >
                      <CommunityAvatar id={parseBranchList(item.branch)[0] || 'ALL'} size={15} />
                      <span>
                        {parseBranchList(item.branch).includes('ALL')
                          ? 's/all'
                          : parseBranchList(item.branch).length === 1
                            ? `s/${parseBranchList(item.branch)[0]}`
                            : `s/${parseBranchList(item.branch)[0]} +${parseBranchList(item.branch).length - 1}`}
                      </span>
                    </button>
                    {isItemImportant && (
                      <span className="unstop-pill-highlight is-pinned">
                        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <circle cx="12" cy="12" r="10" />
                          <line x1="12" y1="8" x2="12" y2="12" />
                          <line x1="12" y1="16" x2="12.01" y2="16" />
                        </svg>
                        <span>Pinned Notice</span>
                      </span>
                    )}
                  </div>

                  <div className="post-actions-row unstop-card-actions">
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
                      </button>

                      <PostShareMenu
                        item={item}
                        isOpen={activeShareId === item.id}
                        onClose={() => setActiveShareId(null)}
                      />
                    </div>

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
