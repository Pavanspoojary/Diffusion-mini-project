// sloppy-allow-file: WORD_BUDGET_EXCEEDED, AX-01
import CampusMenuButton from './CampusMenuButton';
import React, { useState } from 'react';
import {
  IconQR, IconExternal, IconMedia, IconSidebarToggle, IconNotifications,
  IconTrash, IconSearch, IconClose, IconCalendar, IconClock, IconPin, IconChevronDown
} from './Icons';
import './EventsView.css';
import { INTERNAL_GOOGLE_FORM_URL } from '../data/initialData';

export default function EventsView({
  events,
  currentUser,
  onOpenQRScanner,
  onOpenQRGenerator,
  onOpenCreateEvent,
  onOpenImage,
  searchQuery = '',
  setSearchQuery,
  isSidebarHidden,
  onToggleSidebar,
  unreadCount = 0,
  onOpenNotifications,
  isHeaderHidden = false,
  onDeleteEvent
}) {
  const [activeTab, setActiveTab] = useState('internal'); // 'internal' | 'external'
  const [confirmDeleteEvent, setConfirmDeleteEvent] = useState(null);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchTerm = searchQuery.trim().toLowerCase();
  const canCreateEvent = currentUser.roleKey !== 'student';

  const filteredEvents = events.filter((event) =>
    event.type === activeTab &&
    [event.title, event.organizer, event.venue].some((value) => value?.toLowerCase().includes(searchTerm))
  );

  return (
    <div className="events-view">
      {/* Sticky Top Header */}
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
              <h1 className="header-main-title">Events</h1>
              <span className="header-sub-title">Internal QR Attendance & External Opportunities</span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="header-notif-btn event-search-toggle"
              aria-label={isSearchOpen ? 'Close event search' : 'Search events'}
              aria-expanded={isSearchOpen}
              aria-controls="event-search"
              onClick={() => {
                if (isSearchOpen) setSearchQuery('');
                setIsSearchOpen(!isSearchOpen);
              }}
            >
              {isSearchOpen ? <IconClose /> : <IconSearch />}
            </button>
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
            {canCreateEvent && (
              <button
                type="button"
                className="btn-primary-post desktop-only"
                onClick={onOpenCreateEvent}
                style={{ fontSize: 13, padding: '6px 14px' }}
              >
                + Create Event
              </button>
            )}
          </div>
        </div>

        <div id="event-search" className="event-search" hidden={!isSearchOpen}>
          <IconSearch />
          {isSearchOpen && (
            <input
              type="search"
              aria-label="Filter events"
              placeholder="Search events, organizers, or venues"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              autoFocus
            />
          )}
        </div>

        {/* Internal vs External Tabs */}
        <div className="tabs-bar" role="group" aria-label="Event type">
          <button
            type="button"
            className={`tab-item ${activeTab === 'internal' ? 'active' : ''}`}
            aria-pressed={activeTab === 'internal'}
            onClick={() => setActiveTab('internal')}
          >
            <span className="tab-label">On campus</span>
            {activeTab === 'internal' && <div className="tab-active-indicator" />}
          </button>
          <button
            type="button"
            className={`tab-item ${activeTab === 'external' ? 'active' : ''}`}
            aria-pressed={activeTab === 'external'}
            onClick={() => setActiveTab('external')}
          >
            <span className="tab-label">External</span>
            {activeTab === 'external' && <div className="tab-active-indicator" />}
          </button>
        </div>
      </div>

      {/* Events List */}
      <section className="events-stream" aria-label="Events Feed">
        {filteredEvents.length === 0 ? (
          <div style={{ padding: '64px 24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
              {searchTerm ? 'No events match your search' : activeTab === 'internal' ? 'No campus events' : 'No external events'}
            </h3>
            <p style={{ fontSize: 14 }}>Try adjusting your search criteria or switch to another tab.</p>
          </div>
        ) : (
          filteredEvents.map((evt) => {
            const hasCheckedIn = evt.attendance?.some(
              (a) => a.usn === currentUser.usn && a.status === 'Checked In'
            );
            const canDelete =
              Boolean(currentUser) &&
              (currentUser.roleKey === 'admin' ||
                evt.creatorId === currentUser.id ||
                evt.organizer === currentUser.name ||
                ((currentUser.roleKey === 'faculty' || currentUser.roleKey === 'coordinator') && evt.type === 'internal'));

            return (
              <article key={evt.id} className="event-card">
                {/* Competition Highlight Banner */}
                {(evt.banner || evt.poster) && (
                  <button
                    type="button"
                    className={`event-highlight-banner ${!evt.banner ? 'event-poster-only' : ''}`}
                    aria-label={`View full poster flyer for ${evt.title}`}
                    title="Click to view full poster flyer in lightbox"
                    onClick={() => onOpenImage(evt.poster || evt.banner)}
                  >
                    <img
                      src={evt.banner || evt.poster}
                      alt=""
                      className="event-highlight-banner-img"
                      loading="lazy"
                    />

                    {/* Full Flyer Lightbox Action Pill */}
                    <span className="event-highlight-hint">
                      <IconMedia style={{ width: 12, height: 12 }} />
                      <span>View flyer</span>
                    </span>
                  </button>
                )}

                <div className="event-header">
                  <div className="event-heading">
                    {evt.badge && <p className="event-category">{evt.badge}</p>}
                    <h2 className="event-title">
                      {evt.title}
                    </h2>
                    <p className="event-organizer">{evt.organizer}</p>
                  </div>

                  {canDelete && onDeleteEvent && (
                    <button
                      type="button"
                      className="btn-event-delete"
                      onClick={() => setConfirmDeleteEvent(evt)}
                      aria-label="Delete event"
                      title="Delete event"
                    >
                      <IconTrash style={{ width: 14, height: 14 }} />
                      <span>Delete</span>
                    </button>
                  )}
                </div>

                {/* Event Metadata Grid */}
                <dl className="event-meta-grid">
                  {[
                    ['Date', evt.date, IconCalendar],
                    ['Time', evt.time, IconClock],
                    ['Venue', evt.venue, IconPin],
                    ['Register by', evt.deadline, IconCalendar]
                  ].filter(([, value]) => value).map(([label, value, Icon]) => (
                    <div className="event-meta-item" key={label}>
                      <Icon aria-hidden="true" />
                      <dt className="meta-label">{label}</dt>
                      <dd className="meta-value">{value}</dd>
                    </div>
                  ))}
                </dl>

                {/* Event Action Suite */}
                <div className="event-actions-bar">
                  <div className="event-action-buttons">
                    {evt.type === 'internal' ? (
                      <>
                        <a
                          href={evt.link || INTERNAL_GOOGLE_FORM_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-event-register"
                          style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                          title="Opens official Google Form in a new tab"
                        >
                          <span>Register</span>
                          <IconExternal style={{ width: 13, height: 13 }} />
                        </a>

                        {/* QR Attendance Buttons */}
                        {currentUser.roleKey === 'student' ? (
                          <button
                            type="button"
                            className="btn-qr-action"
                            onClick={() => onOpenQRScanner(evt)}
                            title="Scan QR Code at entry and exit for verified attendance"
                          >
                            <IconQR style={{ width: 16, height: 16 }} />
                            <span>{hasCheckedIn ? 'QR check-out' : 'QR check-in'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn-qr-action"
                            onClick={() => onOpenQRGenerator(evt)}
                            title="Generate event QR code and manage student attendance roster"
                          >
                            <IconQR style={{ width: 16, height: 16 }} />
                            <span>Manage attendance ({evt.attendance?.length || 0})</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <a
                        href={evt.link || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-event-register"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                      >
                        <span>Register on official site</span>
                        <IconExternal style={{ width: 14, height: 14 }} />
                      </a>
                    )}
                  </div>
                </div>

                {evt.description && (
                  <details className="event-details">
                    <summary>About this event <IconChevronDown aria-hidden="true" /></summary>
                    <p className="post-text">{evt.description}</p>
                  </details>
                )}
              </article>
            );
          })
        )}
      </section>

      {/* Delete Event Confirmation Modal */}
      {confirmDeleteEvent && (
        <div
          className="confirm-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-event-title"
          tabIndex={-1}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setConfirmDeleteEvent(null);
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDeleteEvent(null);
          }}
        >
          <div className="confirm-modal-box">
            <h3 id="confirm-delete-event-title" className="confirm-modal-title">Delete event?</h3>
            <p className="confirm-modal-desc">
              &quot;{confirmDeleteEvent.title}&quot; will be permanently removed. This action cannot be undone.
            </p>
            <div className="confirm-modal-actions">
              <button
                type="button"
                className="btn-confirm-delete"
                onClick={() => {
                  onDeleteEvent(confirmDeleteEvent.id);
                  setConfirmDeleteEvent(null);
                }}
              >
                Delete Event
              </button>
              <button
                type="button"
                className="btn-confirm-cancel"
                onClick={() => setConfirmDeleteEvent(null)}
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
