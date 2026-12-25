import React, { useEffect, useRef } from 'react';
import { IconSearch, IconClose, CommunityAvatar } from './Icons';
import { COMMUNITIES } from '../data/initialData';
import { canAccessCommunity } from '../utils/collegeAuth';

export default function RightSidebar({
  searchQuery,
  setSearchQuery,
  events,
  onSelectEvent,
  setActiveNav,
  onSelectCategory,
  activeBranch,
  setActiveBranch,
  onOpenCommunity,
  joinedCommunities = [],
  currentUser
}) {
  const upcomingEvents = events.slice(0, 3);
  const quickTopics = ['Academic', 'Exam', 'Hackathon', 'Placement'];
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleShortcut = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  return (
    <aside className="sidebar-right" role="complementary">
      <div className="sidebar-right-inner">
        {/* Search Bar */}
        <div className={`search-input-box ${searchQuery ? 'has-query' : ''}`}>
          <IconSearch className="search-icon" />
          <input
            ref={searchInputRef}
            type="text"
            className="search-input"
            placeholder="Search notices, events, tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery ? (
            <button
              type="button"
              className="mobile-inline-search-close"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
            >
              <IconClose style={{ width: 12, height: 12 }} />
            </button>
          ) : (
            <kbd className="search-kbd-hint" aria-hidden="true">/</kbd>
          )}
        </div>

        {/* Dark Contrast Upcoming Events Card (Hot Campus Feed) */}
        <div className="widget-card widget-card-dark">
          <div className="card-header widget-card-header">
            <h2 className="widget-title widget-title-hot">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 2c.5 4-2 6.5-2 9.5a4 4 0 0 0 8 0c0-2-1-3.5-2-5 2.5 1.5 4 4.5 4 7.5a8 8 0 1 1-16 0c0-4.5 3-8.5 8-12z" />
              </svg>
              <span>Upcoming Events</span>
            </h2>
            <button
              type="button"
              className="widget-header-link widget-header-link-dark"
              onClick={() => setActiveNav('events')}
            >
              View all
            </button>
          </div>
          <div className="events-mini-list">
            {!upcomingEvents.length && <p>No upcoming events</p>}
            {upcomingEvents.map((evt) => (
              <button
                type="button"
                key={evt.id}
                onClick={() => onSelectEvent(evt)}
                className="event-mini-item event-mini-item-dark"
                aria-label={`View event details for ${evt.title}`}
              >
                <div className="event-mini-meta">
                  <span className={`event-mini-badge ${evt.type === 'internal' ? 'internal' : 'external'}`}>
                    {evt.type === 'internal' ? 'Internal' : 'External'}
                  </span>
                  <span className="event-mini-date">{evt.date}</span>
                </div>
                <div className="event-mini-title">{evt.title}</div>
                <div className="event-mini-venue">{evt.venue}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Ranked Branch Communities Card */}
        <div className="widget-card reddit-sub-card">
          <div className="card-header widget-card-header">
            <h2 className="widget-title">Communities</h2>
            {activeBranch !== 'ALL' && (
              <button
                type="button"
                className="widget-header-link"
                onClick={() => {
                  setActiveBranch('ALL');
                  setActiveNav('announcements');
                }}
              >
                Clear filter
              </button>
            )}
          </div>

          <div className="reddit-feed-list">
            {COMMUNITIES.map((b, idx) => {
              const isActive = activeBranch === b.id;
              const isJoined = joinedCommunities.includes(b.id);
              const hasAccess = canAccessCommunity(currentUser, b.id);
              return (
                <button
                  type="button"
                  key={b.id}
                  className={`reddit-community-row ${isActive ? 'active' : ''} ${!hasAccess ? 'locked' : ''}`}
                  onClick={() => {
                    if (onOpenCommunity) {
                      onOpenCommunity(b.id);
                    } else if (hasAccess) {
                      setActiveBranch(b.id);
                      setActiveNav('announcements');
                    }
                  }}
                  aria-label={hasAccess ? `Switch to ${b.slug}` : `${b.slug} (Restricted)`}
                  title={hasAccess ? `${b.label} (${b.slug})` : `${b.label} — Restricted to ${b.id} students`}
                >
                  <span className="community-rank-num">{idx + 1}</span>
                  <svg className="community-rank-trend" viewBox="0 0 12 12" width="10" height="10" fill="currentColor" aria-hidden="true">
                    <path d="M6 2l4.5 7h-9z" />
                  </svg>
                  <CommunityAvatar id={b.id} size={28} />
                  <span className="reddit-community-title">{b.slug}</span>
                  {!hasAccess ? (
                    <span className="reddit-community-locked">Locked</span>
                  ) : (
                    isJoined ? (
                      <span className="reddit-joined-mark" title="Joined">Joined</span>
                    ) : (
                      <svg className="community-open-check" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )
                  )}
                </button>
              );
            })}
          </div>

          {onSelectCategory && (
            <div className="sidebar-topic-pills" aria-label="Quick topic filters">
              {quickTopics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  className={`sidebar-topic-pill topic-${topic.toLowerCase()}`}
                  onClick={() => onSelectCategory(topic)}
                >
                  {topic}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Legal & College Footer */}
        <footer className="sidebar-footer">
          <div>SMVITM Bantakal · Dept. of AI&DS</div>
          <div>© 2026 Campus Hub. All rights reserved.</div>
        </footer>
      </div>
    </aside>
  );
}
