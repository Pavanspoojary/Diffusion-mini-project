import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  IconCalendar,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconCheck,
  IconClose
} from './Icons';
import {
  MONTH_NAMES,
  MONTH_SHORT_NAMES,
  WEEKDAY_SHORT_NAMES,
  toDateKey,
  parseDateKey,
  getDaysInMonth,
  formatDateKeyInTimeZone,
  getYearMonthInTimeZone,
  formatDateKeyLabel,
  formatRangeLabel,
  countDaysInclusive,
  formatCalendarSummary,
  isCalendarFilterActive,
  createDefaultCalendarFilter
} from '../utils/calendarUtils';

function buildCalendarGrid(year, monthIndex) {
  const firstDayOfWeek = new Date(year, monthIndex, 1).getDay();
  const daysInCurrent = getDaysInMonth(year, monthIndex);

  const prevMonth = monthIndex === 0 ? 11 : monthIndex - 1;
  const prevYear = monthIndex === 0 ? year - 1 : year;
  const daysInPrev = getDaysInMonth(prevYear, prevMonth);

  const nextMonth = monthIndex === 11 ? 0 : monthIndex + 1;
  const nextYear = monthIndex === 11 ? year + 1 : year;

  const cells = [];

  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    const day = daysInPrev - i;
    cells.push({
      year: prevYear,
      month: prevMonth,
      day,
      key: toDateKey(prevYear, prevMonth, day),
      isOutside: true
    });
  }

  for (let day = 1; day <= daysInCurrent; day++) {
    cells.push({
      year,
      month: monthIndex,
      day,
      key: toDateKey(year, monthIndex, day),
      isOutside: false
    });
  }

  const totalCells = cells.length <= 35 ? 35 : 42;
  let nextDay = 1;
  while (cells.length < totalCells) {
    cells.push({
      year: nextYear,
      month: nextMonth,
      day: nextDay,
      key: toDateKey(nextYear, nextMonth, nextDay),
      isOutside: true
    });
    nextDay++;
  }

  return cells;
}

export default function CalendarFilterDropdown({
  value,
  onChange,
  activityMap = new Map()
}) {
  const [open, setOpen] = useState(false);
  const [showMonthGrid, setShowMonthGrid] = useState(false);
  const [hoverDateKey, setHoverDateKey] = useState(null);
  const [popoverStyle, setPopoverStyle] = useState(null);

  const [viewYear, setViewYear] = useState(() => value?.year ?? new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(() => value?.month ?? new Date().getMonth());

  const triggerRef = useRef(null);
  const popoverRef = useRef(null);

  const isActive = isCalendarFilterActive(value);
  const summaryLabel = formatCalendarSummary(value);
  const todayKey = useMemo(
    () => formatDateKeyInTimeZone(Date.now(), value?.timeZone || 'local'),
    [value?.timeZone]
  );

  // Sync viewed month/year when filter changes externally (e.g. Clear)
  useEffect(() => {
    if (value?.mode === 'month') {
      setViewYear(value.year);
      setViewMonth(value.month);
    } else if ((value?.mode === 'date' || value?.mode === 'range') && value?.startDate) {
      const parsed = parseDateKey(value.startDate);
      if (parsed) {
        setViewYear(parsed.year);
        setViewMonth(parsed.month);
      }
    }
  }, [value?.mode, value?.year, value?.month, value?.startDate]);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current || typeof window === 'undefined') return;
    const rect = triggerRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    if (vw <= 640) {
      const width = Math.min(352, vw - 24);
      const left = Math.max(12, Math.round((vw - width) / 2));
      const estimatedHeight = 468;
      const top = Math.max(16, Math.round((vh - estimatedHeight) / 2));
      setPopoverStyle({
        position: 'fixed',
        top,
        left,
        width,
        zIndex: 1200
      });
      return;
    }

    const width = 336;
    const left = Math.max(12, Math.min(rect.left, vw - width - 12));
    const estimatedHeight = 470;
    const openAbove = rect.bottom + 8 + estimatedHeight > vh && rect.top > estimatedHeight;
    const top = openAbove
      ? Math.max(12, rect.top - estimatedHeight - 6)
      : Math.max(12, rect.bottom + 6);

    setPopoverStyle({
      position: 'fixed',
      top,
      left,
      width,
      zIndex: 1200
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handleReposition = () => updatePosition();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(e) {
      const clickedTrigger = triggerRef.current && triggerRef.current.contains(e.target);
      const clickedPopover = popoverRef.current && popoverRef.current.contains(e.target);
      if (!clickedTrigger && !clickedPopover) {
        setOpen(false);
        setShowMonthGrid(false);
        setHoverDateKey(null);
      }
    }

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setOpen(false);
        setShowMonthGrid(false);
        setHoverDateKey(null);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const yearOptions = useMemo(() => {
    const baseYear = new Date().getFullYear();
    const years = new Set();
    for (let y = baseYear - 4; y <= baseYear + 4; y++) {
      years.add(y);
    }
    activityMap.forEach((_, key) => {
      const parsed = parseDateKey(key);
      if (parsed) years.add(parsed.year);
    });
    years.add(viewYear);
    return Array.from(years).sort((a, b) => a - b);
  }, [activityMap, viewYear]);

  const monthActivityCounts = useMemo(() => {
    const counts = Array.from({ length: 12 }, () => ({ notices: 0, events: 0 }));
    activityMap.forEach((entry, key) => {
      const parsed = parseDateKey(key);
      if (parsed && parsed.year === viewYear) {
        counts[parsed.month].notices += entry.notices;
        counts[parsed.month].events += entry.events;
      }
    });
    return counts;
  }, [activityMap, viewYear]);

  const calendarCells = useMemo(
    () => buildCalendarGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const handleStepMonth = (delta) => {
    let nextMonth = viewMonth + delta;
    let nextYear = viewYear;
    if (nextMonth < 0) {
      nextMonth = 11;
      nextYear -= 1;
    } else if (nextMonth > 11) {
      nextMonth = 0;
      nextYear += 1;
    }
    setViewMonth(nextMonth);
    setViewYear(nextYear);
    if (value?.mode === 'month') {
      onChange({
        ...value,
        mode: 'month',
        year: nextYear,
        month: nextMonth
      });
    }
  };

  const handleSelectYear = (nextYear) => {
    setViewYear(nextYear);
    if (value?.mode === 'month') {
      onChange({
        ...value,
        mode: 'month',
        year: nextYear,
        month: viewMonth
      });
    }
  };

  const handleSelectMonthFromGrid = (monthIdx) => {
    setViewMonth(monthIdx);
    setShowMonthGrid(false);
    // Selecting a month from the month grid activates whole-month filter,
    // or if that exact month/year was already selected, toggles it off
    if (value?.mode === 'month' && value.year === viewYear && value.month === monthIdx) {
      onChange({
        ...value,
        mode: 'all',
        startDate: null,
        endDate: null
      });
    } else {
      onChange({
        ...value,
        mode: 'month',
        year: viewYear,
        month: monthIdx,
        startDate: null,
        endDate: null
      });
    }
  };

  const handleToggleWholeMonth = () => {
    const isThisMonthSelected =
      value?.mode === 'month' && value.year === viewYear && value.month === viewMonth;

    if (isThisMonthSelected) {
      onChange({
        ...value,
        mode: 'all',
        startDate: null,
        endDate: null
      });
    } else {
      onChange({
        ...value,
        mode: 'month',
        year: viewYear,
        month: viewMonth,
        startDate: null,
        endDate: null
      });
    }
  };

  const handleTodayClick = () => {
    const { year, month } = getYearMonthInTimeZone(Date.now(), value?.timeZone || 'local');
    setViewYear(year);
    setViewMonth(month);
    setShowMonthGrid(false);
    setHoverDateKey(null);

    if (value?.mode === 'date' && value.startDate === todayKey) {
      onChange({
        ...value,
        mode: 'all',
        startDate: null,
        endDate: null
      });
    } else {
      onChange({
        ...value,
        mode: 'date',
        year,
        month,
        startDate: todayKey,
        endDate: todayKey,
        timeframe: value?.timeframe === 'past' ? 'all' : value?.timeframe || 'all'
      });
    }
  };

  const handleDayClick = (cell) => {
    setHoverDateKey(null);

    if (cell.year !== viewYear || cell.month !== viewMonth) {
      setViewYear(cell.year);
      setViewMonth(cell.month);
    }

    if (value?.mode === 'date' && value.startDate) {
      if (value.startDate === cell.key) {
        // Clicking the same single selected date deselects it
        onChange({
          ...value,
          mode: 'all',
          startDate: null,
          endDate: null
        });
        return;
      }

      const start = value.startDate < cell.key ? value.startDate : cell.key;
      const end = value.startDate < cell.key ? cell.key : value.startDate;
      onChange({
        ...value,
        mode: 'range',
        year: cell.year,
        month: cell.month,
        startDate: start,
        endDate: end
      });
      return;
    }

    onChange({
      ...value,
      mode: 'date',
      year: cell.year,
      month: cell.month,
      startDate: cell.key,
      endDate: cell.key
    });
  };

  const handleClear = () => {
    const defaults = createDefaultCalendarFilter(value?.timeZone || 'local');
    setViewYear(defaults.year);
    setViewMonth(defaults.month);
    setHoverDateKey(null);
    setShowMonthGrid(false);
    onChange(defaults);
  };

  // Preview range while hovering between click 1 and click 2
  const previewBounds = useMemo(() => {
    if (value?.mode === 'range' && value.startDate && value.endDate) {
      return { start: value.startDate, end: value.endDate, isPreview: false };
    }
    if (value?.mode === 'date' && value.startDate && hoverDateKey && hoverDateKey !== value.startDate) {
      const start = value.startDate < hoverDateKey ? value.startDate : hoverDateKey;
      const end = value.startDate < hoverDateKey ? hoverDateKey : value.startDate;
      return { start, end, isPreview: true };
    }
    return null;
  }, [value?.mode, value?.startDate, value?.endDate, hoverDateKey]);

  const isWholeMonthActive =
    value?.mode === 'month' && value.year === viewYear && value.month === viewMonth;
  const isTodayActive = value?.mode === 'date' && value.startDate === todayKey;

  const statusText = useMemo(() => {
    if (value?.mode === 'month') {
      return `Showing ${MONTH_NAMES[value.month]} ${value.year} (click again to clear)`;
    }
    if (value?.mode === 'date' && value.startDate) {
      return `${formatDateKeyLabel(value.startDate, true)} — click another date for range`;
    }
    if (value?.mode === 'range' && value.startDate && value.endDate) {
      const days = countDaysInclusive(value.startDate, value.endDate);
      return `${formatRangeLabel(value.startDate, value.endDate)} (${days} days)`;
    }
    return 'Click a date, pick 2 dates for range, or select Whole Month';
  }, [value?.mode, value?.month, value?.year, value?.startDate, value?.endDate]);

  return (
    <div className="feed-filter-dropdown" ref={triggerRef}>
      <button
        type="button"
        className={`feed-filter-btn ${isActive ? 'highlighted' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <IconCalendar className="feed-filter-icon" />
        <span className="feed-filter-label">Calendar:</span>
        <span className="feed-filter-value">{summaryLabel}</span>
        {isActive ? (
          <span
            role="button"
            tabIndex={0}
            className="feed-filter-clear-x"
            aria-label="Clear calendar filter"
            title="Show all dates"
            onClick={(e) => {
              e.stopPropagation();
              handleClear();
              setOpen(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                handleClear();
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

      {open && popoverStyle && createPortal(
        <>
          <div
            className="calendar-filter-backdrop"
            onClick={() => {
              setOpen(false);
              setShowMonthGrid(false);
              setHoverDateKey(null);
            }}
            aria-hidden="true"
          />
          <div
            ref={popoverRef}
            className="calendar-filter-popover"
            style={popoverStyle}
            role="dialog"
            aria-label="Filter notices by calendar date, range, month, or year"
          >
          {/* Header: Month & Year Controls */}
          <div className="cal-header">
            <button
              type="button"
              className="cal-nav-btn"
              onClick={() => handleStepMonth(-1)}
              aria-label="Previous month"
              title="Previous month"
            >
              <IconChevronLeft className="cal-nav-icon" />
            </button>

            <div className="cal-header-selectors">
              <button
                type="button"
                className={`cal-month-trigger ${showMonthGrid ? 'active' : ''}`}
                onClick={() => setShowMonthGrid((v) => !v)}
                aria-expanded={showMonthGrid}
                title="Choose month"
              >
                <span>{MONTH_NAMES[viewMonth]}</span>
                <IconChevronDown className={`cal-mini-arrow ${showMonthGrid ? 'open' : ''}`} />
              </button>

              <div className="cal-select-wrap">
                <select
                  className="cal-year-select"
                  value={viewYear}
                  onChange={(e) => handleSelectYear(Number(e.target.value))}
                  aria-label="Select year"
                  title="Select year"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
                <IconChevronDown className="cal-select-chevron" />
              </div>
            </div>

            <button
              type="button"
              className="cal-nav-btn"
              onClick={() => handleStepMonth(1)}
              aria-label="Next month"
              title="Next month"
            >
              <IconChevronRight className="cal-nav-icon" />
            </button>
          </div>

          {/* Quick Actions Row */}
          <div className="cal-quick-row">
            <button
              type="button"
              className={`cal-quick-pill ${isWholeMonthActive ? 'active' : ''}`}
              onClick={handleToggleWholeMonth}
              title={`Filter entire ${MONTH_NAMES[viewMonth]} ${viewYear}`}
            >
              {isWholeMonthActive && <IconCheck style={{ width: 12, height: 12 }} />}
              <span>All of {MONTH_SHORT_NAMES[viewMonth]} {viewYear}</span>
            </button>

            <button
              type="button"
              className={`cal-quick-pill ${isTodayActive ? 'active' : ''}`}
              onClick={handleTodayClick}
              title="Filter today's date"
            >
              <span>Today</span>
            </button>

            {isActive && (
              <button
                type="button"
                className="cal-quick-pill cal-clear-pill"
                onClick={handleClear}
                title="Clear calendar filter"
              >
                <IconClose style={{ width: 11, height: 11 }} />
                <span>Clear</span>
              </button>
            )}
          </div>

          {/* Timeframe Filter Row */}
          <div className="cal-timeframe-row" role="group" aria-label="Timeframe filter">
            <span className="cal-sub-label">Timeframe:</span>
            {[
              { id: 'all', label: 'All' },
              { id: 'past', label: 'Past' },
              { id: 'upcoming', label: 'Upcoming' }
            ].map((tf) => (
              <button
                key={tf.id}
                type="button"
                className={`cal-tf-pill ${value?.timeframe === tf.id ? 'active' : ''}`}
                onClick={() => onChange({ ...value, timeframe: tf.id })}
              >
                {tf.label}
              </button>
            ))}
          </div>

          {/* 12-Month Grid OR Day Calendar Grid */}
          {showMonthGrid ? (
            <div className="cal-month-grid" role="listbox" aria-label={`Months in ${viewYear}`}>
              {MONTH_SHORT_NAMES.map((mName, idx) => {
                const isSelectedMonth =
                  value?.mode === 'month' && value.year === viewYear && value.month === idx;
                const isViewed = viewMonth === idx;
                const stats = monthActivityCounts[idx];
                const hasActivity = stats.notices > 0 || stats.events > 0;
                return (
                  <button
                    key={mName}
                    type="button"
                    className={`cal-month-cell ${isSelectedMonth ? 'selected' : ''} ${isViewed ? 'viewed' : ''}`}
                    onClick={() => handleSelectMonthFromGrid(idx)}
                    title={`${MONTH_NAMES[idx]} ${viewYear}${hasActivity ? ` (${stats.notices} notices, ${stats.events} events)` : ''}`}
                  >
                    <span>{mName}</span>
                    {hasActivity && (
                      <span className="cal-month-dots">
                        {stats.notices > 0 && <span className="cal-dot notice" />}
                        {stats.events > 0 && <span className="cal-dot event" />}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <>
              <div className="cal-weekdays" aria-hidden="true">
                {WEEKDAY_SHORT_NAMES.map((wd) => (
                  <div key={wd} className="cal-weekday">
                    {wd}
                  </div>
                ))}
              </div>

              <div
                className="cal-days-grid"
                onMouseLeave={() => setHoverDateKey(null)}
                role="grid"
                aria-label={`${MONTH_NAMES[viewMonth]} ${viewYear}`}
              >
                {calendarCells.map((cell) => {
                  const isToday = cell.key === todayKey;
                  const isSingleSelected =
                    value?.mode === 'date' && value.startDate === cell.key;
                  const isRangeStart =
                    previewBounds && previewBounds.start === cell.key;
                  const isRangeEnd =
                    previewBounds && previewBounds.end === cell.key;
                  const isInRange =
                    previewBounds &&
                    cell.key > previewBounds.start &&
                    cell.key < previewBounds.end;
                  const isMonthHighlight =
                    value?.mode === 'month' &&
                    cell.year === value.year &&
                    cell.month === value.month;

                  const activity = activityMap.get(cell.key);
                  const hasNotices = Boolean(activity?.notices);
                  const hasEvents = Boolean(activity?.events);

                  const tooltipParts = [formatDateKeyLabel(cell.key, true)];
                  if (hasNotices) {
                    tooltipParts.push(`${activity.notices} ${activity.notices === 1 ? 'notice' : 'notices'}`);
                  }
                  if (hasEvents) {
                    tooltipParts.push(`${activity.events} ${activity.events === 1 ? 'event' : 'events'}`);
                  }

                  const classes = [
                    'cal-day-cell',
                    cell.isOutside ? 'outside' : '',
                    isToday ? 'today' : '',
                    isSingleSelected ? 'selected-single' : '',
                    isRangeStart ? 'range-start' : '',
                    isRangeEnd ? 'range-end' : '',
                    isInRange ? (previewBounds.isPreview ? 'in-range-preview' : 'in-range') : '',
                    isMonthHighlight ? 'month-highlight' : ''
                  ]
                    .filter(Boolean)
                    .join(' ');

                  return (
                    <button
                      key={cell.key}
                      type="button"
                      className={classes}
                      onClick={() => handleDayClick(cell)}
                      onMouseEnter={() => {
                        if (value?.mode === 'date') setHoverDateKey(cell.key);
                      }}
                      title={tooltipParts.join(' · ')}
                      aria-label={tooltipParts.join(', ')}
                      aria-pressed={Boolean(isSingleSelected || isRangeStart || isRangeEnd || isMonthHighlight)}
                    >
                      <span className="cal-day-num">{cell.day}</span>
                      {(hasNotices || hasEvents) && (
                        <span className="cal-day-dots" aria-hidden="true">
                          {hasNotices && <span className="cal-dot notice" />}
                          {hasEvents && <span className="cal-dot event" />}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* Legend & Status Hint */}
          <div className="cal-status-bar">
            <span className="cal-status-text">{statusText}</span>
            <div className="cal-legend" aria-hidden="true">
              <span className="cal-legend-item">
                <span className="cal-dot notice" />
                <span>Notice</span>
              </span>
              <span className="cal-legend-item">
                <span className="cal-dot event" />
                <span>Event</span>
              </span>
            </div>
          </div>

          {/* Footer: Chronological Order & Timezone */}
          <div className="cal-footer">
            <label className="cal-footer-field">
              <span>Date order</span>
              <div className="cal-select-wrap cal-select-wrap-full">
                <select
                  className="cal-footer-select"
                  value={value?.dateSort || 'default'}
                  onChange={(e) => onChange({ ...value, dateSort: e.target.value })}
                >
                  <option value="default">Feed Sort</option>
                  <option value="desc">Latest first</option>
                  <option value="asc">Earliest first</option>
                </select>
                <IconChevronDown className="cal-select-chevron" />
              </div>
            </label>

            <label className="cal-footer-field">
              <span>Event type</span>
              <div className="cal-select-wrap cal-select-wrap-full">
                <select
                  className="cal-footer-select"
                  value={value?.eventType || 'all'}
                  onChange={(e) => onChange({ ...value, eventType: e.target.value })}
                  aria-label="Filter by event type"
                >
                  <option value="all">All</option>
                  <option value="internal">Internal</option>
                  <option value="external">External</option>
                </select>
                <IconChevronDown className="cal-select-chevron" />
              </div>
            </label>
          </div>
          </div>
        </>,
        document.body
      )}
    </div>
  );
}
