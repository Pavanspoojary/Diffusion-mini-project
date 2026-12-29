// sloppy-allow-file: WORD_BUDGET_EXCEEDED
import React, { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
import { attendanceStatus, partitionEvents } from './utils/eventTimeline';
import { supabase } from './lib/supabase';
import { facultyProfileFor, parseCollegeEmail, canAccessCommunity, parseBranchList } from './utils/collegeAuth';
import { cleanInstagramUrl } from './utils/urlUtils';
import { createDefaultCalendarFilter } from './utils/calendarUtils';
import LeftSidebar from './components/LeftSidebar';
import RightSidebar from './components/RightSidebar';
import { registrationLink } from './utils/urlUtils';
import { eventNotice } from './utils/eventNotice';
import AnnouncementFeed from './components/AnnouncementFeed';
import AuthPage from './components/AuthPage';
import CheckoutReminder from './components/CheckoutReminder';
import Toast from './components/Toast';
import RouteLoadingSkeleton from './components/RouteLoadingSkeleton';

const EventsView = lazy(() => import('./components/EventsView'));
const WebsitesView = lazy(() => import('./components/WebsitesView'));
const ProfileView = lazy(() => import('./components/ProfileView'));
const FacultyDirectoryView = lazy(() => import('./components/FacultyDirectoryView'));
const NotificationsView = lazy(() => import('./components/NotificationsView'));
const BookmarksView = lazy(() => import('./components/BookmarksView'));
const ComposeModal = lazy(() => import('./components/ComposeModal'));
const CreateEventModal = lazy(() => import('./components/CreateEventModal'));
const DisplayModal = lazy(() => import('./components/DisplayModal'));
const PwaInstallModal = lazy(() => import('./components/PwaInstallModal'));
const LightboxModal = lazy(() => import('./components/LightboxModal'));
const QRAttendanceModal = lazy(() => import('./components/QRAttendanceModal'));
const AttendanceAdminView = lazy(() => import('./components/AttendanceAdminView'));
const MobileDrawer = lazy(() => import('./components/MobileDrawer'));

const scheduleIdleWork = (fn) => {
  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(fn, { timeout: 600 });
    return () => window.cancelIdleCallback(id);
  }
  const timer = setTimeout(fn, 120);
  return () => clearTimeout(timer);
};
import './components/CampusMobile.css';
import {
  IconShield,
  IconAnnouncements,
  IconEvents,
  IconWebsites,
  IconNotifications,
  IconBookmarks,
  IconProfile
} from './components/Icons';
import {
  USERS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_EVENTS,
  INITIAL_WEBSITES,
  INITIAL_NOTIFICATIONS
} from './data/initialData';
import {
  fetchAnnouncements,
  createAnnouncement,
  deleteAnnouncementFromDB,
  toggleNoticeLike,
  toggleNoticeBookmark,
  clearAllNoticeBookmarks,
  toggleNoticePin,
  fetchEvents,
  createEvent,
  deleteEventFromDB,
  toggleEventRegistration,
  recordAttendanceInDB,
  fetchWebsites,
  createWebsite,
  fetchNotifications,
  createNotification,
  markNotificationReadInDB,
  markAllNotificationsReadInDB,
  subscribeToTable,
  fetchLecturers,
  saveLecturerProfile,
  loadLocalLecturers,
  saveLocalLecturers,
  syncCommunityMemberships
} from './services/dbService';

const getRouteNav = () => {
  if (typeof window === 'undefined') return 'announcements';
  const path = window.location.pathname.replace(/^\/+/, '').toLowerCase();
  const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (path === 'events' || path === 'event' || hash === 'events' || hash === 'event') return 'events';
  if (path === 'websites' || path === 'portals' || hash === 'websites') return 'websites';
  if (path === 'bookmarks' || hash === 'bookmarks') return 'bookmarks';
  if (path === 'notifications' || hash === 'notifications') return 'notifications';
  if (path === 'profile' || hash === 'profile') return 'profile';
  if (path === 'faculty' || hash === 'faculty') return 'faculty';
  if (path === 'attendance' || hash === 'attendance') return 'attendance';
  return 'announcements';
};

export default function App() {
  // Theme & Styling - default to 'light' / white theme
  const [theme, setTheme] = useState(() => {
    try {
      const explicit = localStorage.getItem('college_hub_theme_explicit');
      const saved = localStorage.getItem('college_hub_theme');
      if (explicit === 'true' && (saved === 'dark' || saved === 'dim' || saved === 'light')) {
        return saved;
      }
      return 'light';
    } catch {
      return 'light';
    }
  });
  const [color, setColor] = useState(() => document.documentElement.dataset.color || 'ink');

  // Authentication State (Supabase Auth)
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authErrorBanner, setAuthErrorBanner] = useState('');
  const freshSignIn = useRef(false);
  const redirectedUserRef = useRef(null);
  const passwordPrompt = useRef(null);
  const [openPassword, setOpenPassword] = useState(false);

  const supabaseUser = session?.user ?? null;
  const isSignedIn = Boolean(supabaseUser);
  const userEmail = supabaseUser?.email || '';
  const collegeAccess = useMemo(
    () => isSignedIn ? parseCollegeEmail(userEmail) : null,
    [isSignedIn, userEmail]
  );

  const baseUser = useMemo(() => {
    if (!collegeAccess?.isAllowed) return USERS.student;
    const displayName =
      supabaseUser.user_metadata?.full_name ||
      supabaseUser.user_metadata?.name ||
      userEmail.split('@')[0] ||
      'Campus User';

    const roleTemplate = USERS[collegeAccess.roleKey] || USERS.student;
    return {
      ...roleTemplate,
      id: supabaseUser.id,
      name: displayName,
      email: userEmail,
      usn: collegeAccess.usn || (collegeAccess.roleKey === 'faculty' ? 'FACULTY' : roleTemplate.usn),
      role: collegeAccess.role,
      roleKey: collegeAccess.roleKey,
      canAccessAllDepts: Boolean(collegeAccess.canAccessAllDepts),
      verifiedType: collegeAccess.roleKey === 'student' ? 'blue' : 'gold',
      branch: collegeAccess.branchId,
      department: collegeAccess.branch?.description || `Dept. of ${collegeAccess.branchId}`,
      handle: `@${displayName.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
      avatarChar: displayName.charAt(0).toUpperCase(),
      avatarUrl: supabaseUser.user_metadata?.avatar_url || null,
      photoUrl: null
    };
  }, [collegeAccess, supabaseUser, userEmail]);

  // Lecturer Profiles State
  const [lecturers, setLecturers] = useState(() => loadLocalLecturers());
  const [attendanceEventId, setAttendanceEventId] = useState('');
  const [focusedEventTarget, setFocusedEventTarget] = useState(null);
  const [savedEventIds, setSavedEventIds] = useState(() => {
    try {
      const saved = localStorage.getItem('college_hub_saved_events_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [selectedLecturerId, setSelectedLecturerId] = useState(null);

  const matchedActiveLecturer = useMemo(() =>
    collegeAccess?.roleKey === 'faculty' ? facultyProfileFor(lecturers, userEmail) : null,
    [lecturers, collegeAccess, userEmail]);

  const currentUser = matchedActiveLecturer
    ? {
        ...baseUser,
        lecturerId: matchedActiveLecturer.id,
        name: matchedActiveLecturer.name,
        handle: matchedActiveLecturer.handle,
        branch: matchedActiveLecturer.branch,
        department: matchedActiveLecturer.department,
        avatarChar: matchedActiveLecturer.avatarChar,
        avatarBg: matchedActiveLecturer.avatarBg,
        photoUrl: matchedActiveLecturer.photoUrl || null
      }
    : baseUser;

  // Sidebar Hideable & Mobile Drawer State
  const [isSidebarHidden, setIsSidebarHidden] = useState(() => {
    return localStorage.getItem('college_hub_sidebar_hidden') === 'true';
  });
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  // Navigation & Filtering (supports direct URL routing: /events, /websites, /bookmarks, /notifications)
  const [activeNav, setActiveNav] = useState(getRouteNav); // announcements | events | websites | notifications | bookmarks
  const [activeBranch, setActiveBranch] = useState('ALL');
  const [activeCategory, setActiveCategory] = useState('All');
  const [calendarFilter, setCalendarFilter] = useState(() => createDefaultCalendarFilter('local'));
  const [searchQuery, setSearchQuery] = useState('');

  const [membership, setMembership] = useState(null);
  const membershipRequest = useRef(0);
  const membershipBusy = useRef(false);
  const memberId = collegeAccess?.isAllowed ? supabaseUser.id : null;
  const memberships = membership?.userId === memberId ? membership : null;
  const joinedCommunities = memberships?.joined ?? [];
  const communityCounts = memberships?.counts;

  // Core Data Collections
  const [announcements, setAnnouncements] = useState(() => {
    try {
      localStorage.removeItem('college_hub_notices_v1');
      localStorage.removeItem('college_hub_notices_v2');
      const savedV4 = localStorage.getItem('college_hub_notices_v4');
      if (savedV4) {
        const parsed = JSON.parse(savedV4);
        const existingIds = new Set(parsed.map((a) => a.id));
        const missing = INITIAL_ANNOUNCEMENTS.filter((a) => !existingIds.has(a.id));
        return missing.length > 0 ? [...parsed, ...missing] : parsed;
      }
      const saved = localStorage.getItem('college_hub_notices_v3');
      if (saved && saved.includes('algorhythm')) {
        return JSON.parse(saved);
      }
      return INITIAL_ANNOUNCEMENTS;
    } catch {
      return INITIAL_ANNOUNCEMENTS;
    }
  });

  const [events, setEvents] = useState(() => {
    try {
      localStorage.removeItem('college_hub_events_v1');
      localStorage.removeItem('college_hub_events_v2');
      localStorage.removeItem('college_hub_events_v3');
      localStorage.removeItem('college_hub_events_v4');
      localStorage.removeItem('college_hub_events_v5');
      localStorage.removeItem('college_hub_events_v6');
      localStorage.removeItem('college_hub_events_v7');
      localStorage.removeItem('college_hub_events_v8');
      localStorage.removeItem('college_hub_events_v9');
      localStorage.removeItem('college_hub_events_v10');
      const savedV11 = localStorage.getItem('college_hub_events_v11');
      if (savedV11) {
        const parsed = JSON.parse(savedV11);
        const existingIds = new Set(parsed.map((e) => e.id));
        const missing = INITIAL_EVENTS.filter((e) => !existingIds.has(e.id));
        const combined = missing.length > 0 ? [...parsed, ...missing] : parsed;
        return combined.map((e) => {
          const initMatch = INITIAL_EVENTS.find((init) => init.id === e.id);
          return {
            ...e,
            poster: initMatch?.poster || e.poster,
            banner: initMatch?.banner || e.banner,
            badge: initMatch?.badge || e.badge,
            highlightTag: initMatch?.highlightTag || e.highlightTag,
            link: registrationLink(e.link)
          };
        });
      }
      return INITIAL_EVENTS;
    } catch {
      return INITIAL_EVENTS;
    }
  });

  const [eventClock, setEventClock] = useState(Date.now);
  const { active: activeEvents, past: pastEvents, nextChange } = useMemo(
    () => partitionEvents(events, Math.max(eventClock, Date.now())), [events, eventClock]
  );
  useEffect(() => {
    const refresh = () => setEventClock(Date.now());
    const timer = Number.isFinite(nextChange)
      ? setTimeout(refresh, Math.min(nextChange - Date.now(), 2147483647))
      : null;
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [nextChange, eventClock]);

  const [websites, setWebsites] = useState(() => {
    try {
      localStorage.removeItem('college_hub_websites_v8');
      localStorage.removeItem('college_hub_websites_v9');
      localStorage.removeItem('college_hub_websites_v10');
      const saved = localStorage.getItem('college_hub_websites_v11');
      if (saved) {
        const parsed = JSON.parse(saved);
        const map = new Map();
        INITIAL_WEBSITES.forEach((w) => map.set(w.id, { ...w, url: cleanInstagramUrl(w.url) }));
        parsed.forEach((w) => {
          if (w && w.id) {
            const merged = { ...map.get(w.id), ...w };
            merged.url = cleanInstagramUrl(merged.url);
            map.set(w.id, merged);
          }
        });
        return Array.from(map.values());
      }
      return INITIAL_WEBSITES;
    } catch {
      return INITIAL_WEBSITES;
    }
  });

  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem('college_hub_notifs_v1');
      return saved ? JSON.parse(saved) : INITIAL_NOTIFICATIONS;
    } catch {
      return INITIAL_NOTIFICATIONS;
    }
  });

  const [doneNotifIds, setDoneNotifIds] = useState(() => {
    try {
      const saved = localStorage.getItem('college_hub_done_notifs_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('college_hub_done_notifs_v1', JSON.stringify(doneNotifIds));
    } catch {}
  }, [doneNotifIds]);

  useEffect(() => {
    try {
      localStorage.setItem('college_hub_notifs_v1', JSON.stringify(notifications));
    } catch {}
  }, [notifications]);

  // Deduplicate realtime vs local native notifications across devices
  const notifiedIdsRef = useRef(new Set());

  // Native Web & PWA Notification Trigger (SW-first for Android Chrome & iOS PWA)
  const triggerNativeNotification = async (title, body, url = '/notices', options = {}) => {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    if (Notification.permission !== 'granted') return false;

    const notifOptions = {
      body: body || '',
      icon: '/icon-192.png',
      badge: '/smvitm-logo.png',
      vibrate: [180, 80, 180],
      tag: options.tag || undefined,
      renotify: Boolean(options.tag),
      data: { url, type: options.type || 'notice' }
    };

    try {
      if ('serviceWorker' in navigator) {
        let reg = await navigator.serviceWorker.getRegistration();
        if (!reg) {
          reg = await navigator.serviceWorker.register('/service-worker.js');
        }
        const readyReg = await navigator.serviceWorker.ready;
        await (readyReg || reg).showNotification(title, notifOptions);
        return true;
      }
      new Notification(title, notifOptions);
      return true;
    } catch (err) {
      console.info('[Notification trigger skipped]', err);
      return false;
    }
  };

  // Modal States
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [composeIntent, setComposeIntent] = useState({ mode: 'text' });
  const [isCreateEventOpen, setIsCreateEventOpen] = useState(false);
  const [isDisplayOpen, setIsDisplayOpen] = useState(false);
  const [isPwaModalOpen, setIsPwaModalOpen] = useState(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState(null);
  const [isAppInstalled, setIsAppInstalled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean(window.navigator.standalone)
    );
  });

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    const handleAppInstalled = () => {
      setIsAppInstalled(true);
      setDeferredInstallPrompt(null);
      showToast('Campus Hub installed successfully');
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleTriggerPwaInstall = async () => {
    if (deferredInstallPrompt) {
      try {
        deferredInstallPrompt.prompt();
        const { outcome } = await deferredInstallPrompt.userChoice;
        if (outcome === 'accepted') {
          setDeferredInstallPrompt(null);
          setIsAppInstalled(true);
          setIsPwaModalOpen(false);
          showToast('Installing Campus Hub...');
        }
      } catch (err) {
        setIsPwaModalOpen(true);
      }
    } else {
      setIsPwaModalOpen(true);
    }
  };
  const [lightboxImg, setLightboxImg] = useState(null);
  const [qrModal, setQrModal] = useState({ isOpen: false, event: null, mode: 'student' });
  const [toastMessage, setToastMessage] = useState('');

  // Initial Data Sync & Realtime Listeners with Supabase (only when signed in & verified)
  useEffect(() => {
    if (!isSignedIn || !collegeAccess?.isAllowed || currentUser.id !== supabaseUser.id) return;

    let isMounted = true;

    const mergeById = (seed, remote) => {
      const seedMap = new Map();
      seed.forEach((item) => {
        if (item && item.id) seedMap.set(item.id, item);
      });
      const seen = new Set();
      const merged = [];
      remote.forEach((item) => {
        if (item && item.id && !seen.has(item.id)) {
          seen.add(item.id);
          merged.push({ ...seedMap.get(item.id), ...item });
        }
      });
      seed.forEach((item) => {
        if (item && item.id && !seen.has(item.id)) {
          seen.add(item.id);
          merged.push(item);
        }
      });
      return merged;
    };

    async function loadBackendData() {
      try {
        const [noticesData, eventsData, websitesData, notifsData] = await Promise.all([
          fetchAnnouncements(currentUser.id),
          fetchEvents(currentUser.id),
          fetchWebsites(),
          fetchNotifications(currentUser.id)
        ]);

        if (isMounted) {
          if (noticesData) setAnnouncements(mergeById(INITIAL_ANNOUNCEMENTS, noticesData));
          if (eventsData) setEvents(mergeById(INITIAL_EVENTS, eventsData));
          if (websitesData) setWebsites(mergeById(INITIAL_WEBSITES, websitesData));
          if (notifsData) setNotifications(notifsData);
        }
      } catch (err) {
        console.info('[Supabase:initSync fallback]', err.message);
      }
    }

    loadBackendData();

    // Realtime channel subscriptions
    const unsubNotices = subscribeToTable('announcements', (payload) => {
      fetchAnnouncements(currentUser.id).then((data) => {
        if (isMounted && data) setAnnouncements(mergeById(INITIAL_ANNOUNCEMENTS, data));
      });
      if (isMounted && payload?.eventType === 'INSERT' && payload?.new) {
        const row = payload.new;
        const noticeId = row.id || '';
        if (String(noticeId).startsWith('notice-evt-')) return;
        const branches = parseBranchList(row.branch);
        const dedupeKey = `notice-${noticeId}`;
        const canSee =
          branches.includes('ALL') ||
          currentUser.roleKey === 'admin' ||
          branches.some((b) => canAccessCommunity(currentUser, b));
        if (noticeId && canSee && !notifiedIdsRef.current.has(dedupeKey)) {
          notifiedIdsRef.current.add(dedupeKey);
          const snippet = String(row.text || row.article_title || '').slice(0, 80);
          const scopeLabel = branches.includes('ALL')
            ? 'All Branches'
            : branches.join(', ');
          const title = row.is_important
            ? `Important Notice (${scopeLabel})`
            : `New Notice (${scopeLabel})`;
          const body = row.article_title
            ? `${row.article_title}${row.author ? ` — ${row.author}` : ''}`
            : `${row.author || 'Campus Hub'}: ${snippet}`;
          setNotifications((prev) => {
            if (prev.some((n) => n.id === `rt-${dedupeKey}`)) return prev;
            return [{
              id: `rt-${dedupeKey}`,
              type: 'notice',
              title,
              body,
              time: 'Just now',
              unread: true,
              targetNav: 'announcements'
            }, ...prev];
          });
          triggerNativeNotification(title, body, '/notices', { tag: dedupeKey, type: 'notice' });
        }
      }
    });

    const unsubEvents = subscribeToTable('events', (payload) => {
      fetchEvents(currentUser.id).then((data) => {
        if (isMounted && data) setEvents(mergeById(INITIAL_EVENTS, data));
      });
      if (isMounted && payload?.eventType === 'INSERT' && payload?.new) {
        const row = payload.new;
        const eventId = row.id || '';
        const dedupeKey = `event-${eventId}`;
        if (eventId && !notifiedIdsRef.current.has(dedupeKey)) {
          notifiedIdsRef.current.add(dedupeKey);
          const title = `New Event: ${row.title || 'Campus Event'}`;
          const body = `${row.organizer || 'Campus Hub'}${row.date ? ` · ${row.date}` : ''}${row.venue ? ` · ${row.venue}` : ''}`;
          setNotifications((prev) => {
            if (prev.some((n) => n.id === `rt-${dedupeKey}`)) return prev;
            return [{
              id: `rt-${dedupeKey}`,
              type: 'event',
              title,
              body,
              time: 'Just now',
              unread: true,
              targetId: eventId,
              targetNav: 'events'
            }, ...prev];
          });
          triggerNativeNotification(title, body, '/events', { tag: dedupeKey, type: 'event' });
        }
      }
    });

    const unsubNotifications = subscribeToTable('notifications', () => {
      fetchNotifications(currentUser.id).then((data) => {
        if (isMounted && data) setNotifications(data);
      });
    });

    const unsubAttendance = subscribeToTable('event_attendance', () => {
      fetchEvents(currentUser.id).then((data) => {
        if (isMounted && data) setEvents(mergeById(INITIAL_EVENTS, data));
      });
    });

    const unsubWebsites = subscribeToTable('websites', () => {
      fetchWebsites().then((data) => {
        if (isMounted && data) setWebsites(mergeById(INITIAL_WEBSITES, data));
      });
    });

    return () => {
      isMounted = false;
      unsubNotices();
      unsubEvents();
      unsubNotifications();
      unsubAttendance();
      unsubWebsites();
    };
  }, [isSignedIn, collegeAccess?.isAllowed, currentUser.id, supabaseUser?.id]);

  // Persist Theme & Color
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('college_hub_theme', theme);
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', theme === 'light' ? '#dcdce1' : (theme === 'dim' ? '#15202b' : '#000000'));
    }
    const metaScheme = document.querySelector('meta[name="color-scheme"]');
    if (metaScheme) {
      metaScheme.setAttribute('content', theme === 'light' ? 'light' : 'dark');
    }
    const metaAppleBar = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
    if (metaAppleBar) {
      metaAppleBar.setAttribute('content', theme === 'light' ? 'default' : 'black-translucent');
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-color', color);
    localStorage.setItem('college_hub_color', color);
  }, [color]);

  const handleToggleTheme = (event) => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    const applyTheme = () => {
      try {
        localStorage.setItem('college_hub_theme_explicit', 'true');
      } catch {}
      setTheme(nextTheme);
    };

    if (
      typeof document !== 'undefined' &&
      typeof document.startViewTransition === 'function' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const rect = event?.currentTarget?.getBoundingClientRect?.();
      const x = rect ? rect.left + rect.width / 2 : window.innerWidth - 36;
      const y = rect ? rect.top + rect.height / 2 : 36;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );
      const transition = document.startViewTransition(() => {
        applyTheme();
      });
      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`
              ]
            },
            {
              duration: 460,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)'
            }
          );
        })
        .catch(() => {});
    } else {
      applyTheme();
    }
  };

  // Persist Data (deferred to idle time so UI interactions stay 60fps)
  useEffect(() => {
    return scheduleIdleWork(() => {
      try {
        localStorage.setItem('college_hub_notices_v4', JSON.stringify(announcements));
      } catch {}
    });
  }, [announcements]);

  useEffect(() => {
    return scheduleIdleWork(() => {
      try {
        localStorage.setItem('college_hub_events_v11', JSON.stringify(events));
      } catch {}
    });
  }, [events]);

  useEffect(() => {
    return scheduleIdleWork(() => {
      try {
        localStorage.setItem('college_hub_websites_v11', JSON.stringify(websites));
      } catch {}
    });
  }, [websites]);

  // Sync URL route with activeNav
  useEffect(() => {
    const currentNav = getRouteNav();
    const targetPath = activeNav === 'announcements' ? '/notices' : `/${activeNav}`;
    if (currentNav !== activeNav && window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
  }, [activeNav]);

  // Handle browser back / forward navigation and hash changes
  useEffect(() => {
    const handleUrlChange = () => {
      const nav = getRouteNav();
      setActiveNav(nav);
    };
    window.addEventListener('popstate', handleUrlChange);
    window.addEventListener('hashchange', handleUrlChange);
    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      window.removeEventListener('hashchange', handleUrlChange);
    };
  }, []);

  // Persist Sidebar State
  useEffect(() => {
    localStorage.setItem('college_hub_sidebar_hidden', isSidebarHidden);
  }, [isSidebarHidden]);

  useEffect(() => {
    if (!memberId) {
      setMembership(null);
      return;
    }
    const refresh = () => {
      if (membershipBusy.current || document.hidden) return;
      const request = ++membershipRequest.current;
      syncCommunityMemberships().then(data => {
        if (request === membershipRequest.current) setMembership({ ...data, userId: memberId });
      }).catch(() => {
        if (request === membershipRequest.current) setMembership(prev =>
          prev?.userId === memberId ? prev : { userId: memberId, failed: true });
      });
    };
    refresh();
    const timer = activeBranch !== 'ALL' && activeNav === 'announcements'
      ? setInterval(refresh, 30000) : null;
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('online', refresh);
    return () => {
      membershipRequest.current++;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('online', refresh);
    };
  }, [memberId, activeBranch, activeNav]);

  useEffect(() => {
    if (!memberId) return;
    let current = true;
    fetchLecturers().then(rows => {
      if (current) setLecturers(rows);
    });
    const unsubscribe = subscribeToTable('lecturer_profiles', ({ new: row }) => {
      if (current && row?.profile) applyDirectoryProfile(row.profile);
    });
    return () => { current = false; unsubscribe(); };
  }, [memberId]);

  // Persist Lecturer Profiles
  useEffect(() => {
    if (!lecturers || lecturers.length === 0) return;
    return scheduleIdleWork(() => {
      saveLocalLecturers(lecturers);
    });
  }, [lecturers]);

  const handleToggleSidebar = (forceDrawer) => {
    if (forceDrawer === true || (typeof window !== 'undefined' && window.innerWidth <= 768)) {
      setIsMobileDrawerOpen((prev) => !prev);
      return;
    }
    setIsSidebarHidden((prev) => {
      const next = !prev;
      showToast(next ? 'Side navigation hidden (Press [ to restore)' : 'Side navigation visible');
      return next;
    });
  };

  // Keyboard shortcut listener ('[' to toggle sidebar)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      if (e.key === '[') {
        e.preventDefault();
        handleToggleSidebar();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Register PWA service worker with update check
  useEffect(() => {
    // Reset any temporary chunk load retry flag once successfully mounted
    sessionStorage.removeItem('chunk_load_failed');

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker
        .register('/service-worker.js')
        .then((reg) => {
          reg.update().catch(() => {});
        })
        .catch((err) => {
          console.info('Service Worker registration skipped:', err);
        });

      const handleSwMessage = (event) => {
        if (event?.data?.type === 'NOTIFICATION_NAVIGATE' && event.data.url) {
          const urlPath = String(event.data.url).toLowerCase();
          if (urlPath.includes('event')) {
            setActiveNav('events');
          } else if (urlPath.includes('website') || urlPath.includes('portal')) {
            setActiveNav('websites');
          } else {
            setActiveNav('announcements');
          }
          setIsHeaderHidden(false);
          setIsBottomNavHidden(false);
          window.scrollTo({ top: 0, behavior: 'instant' });
        }
      };

      navigator.serviceWorker.addEventListener('message', handleSwMessage);
      return () => {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      };
    }
  }, []);

  // Dismiss native pre-hydration splash once initial auth & shell state settle
  useEffect(() => {
    if (authLoading || typeof document === 'undefined') return;
    const splash = document.getElementById('app-splash');
    if (!splash) return;

    const bootAt = Number(window.__PWA_BOOT_AT__ || Date.now());
    const minVisibleMs = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 280;
    const remaining = Math.max(0, minVisibleMs - (Date.now() - bootAt));

    let removeTimer = null;
    const dismissTimer = window.setTimeout(() => {
      splash.classList.add('is-dismissing');
      const finish = () => {
        if (splash.parentNode) splash.remove();
      };
      splash.addEventListener('transitionend', finish, { once: true });
      removeTimer = window.setTimeout(finish, 340);
    }, remaining);

    return () => {
      window.clearTimeout(dismissTimer);
      if (removeTimer) window.clearTimeout(removeTimer);
    };
  }, [authLoading]);

  // Auto-hide mobile dock and top sticky header on scroll
  const [isBottomNavHidden, setIsBottomNavHidden] = useState(false);
  const [isHeaderHidden, setIsHeaderHidden] = useState(false);
  const lastScrollYRef = useRef(0);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const rawScrollY = window.scrollY || document.documentElement.scrollTop || 0;
          const currentScrollY = Math.max(0, rawScrollY);
          const diff = currentScrollY - lastScrollYRef.current;

          if (currentScrollY <= 20) {
            setIsBottomNavHidden(false);
            setIsHeaderHidden(false);
            lastScrollYRef.current = currentScrollY;
          } else if (diff >= 12) {
            // Swiping up (scrolling down feed) -> hide top bar & bottom dock
            setIsBottomNavHidden(true);
            setIsHeaderHidden(true);
            lastScrollYRef.current = currentScrollY;
          } else if (diff <= -12) {
            // Swiping down (scrolling up feed) -> reveal top bar & bottom dock
            setIsBottomNavHidden(false);
            setIsHeaderHidden(false);
            lastScrollYRef.current = currentScrollY;
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // When switching views/tabs, always restore top header and bottom nav
  useEffect(() => {
    setIsHeaderHidden(false);
    setIsBottomNavHidden(false);
    if (activeNav !== 'profile') setOpenPassword(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeNav]);

  // Toast Helper
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage('');
    }, 2800);
  };

  // --- Handlers ---
  const handleLike = async (id) => {
    const target = announcements.find((item) => item.id === id);
    const wasLiked = target ? Boolean(target.isLiked) : false;
    const currentLikes = target ? (target.likes || 0) : 0;

    // Optimistic UI update
    setAnnouncements((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const isLiked = !item.isLiked;
          return {
            ...item,
            isLiked,
            likes: Math.max(0, (item.likes || 0) + (isLiked ? 1 : -1))
          };
        }
        return item;
      })
    );

    // Persist to Supabase
    await toggleNoticeLike(id, currentUser.id, wasLiked, currentLikes);
  };

  const handleBookmark = async (id) => {
    const target = announcements.find((item) => item.id === id);
    const wasBookmarked = target ? Boolean(target.isBookmarked) : false;

    // Optimistic UI update
    setAnnouncements((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const isBookmarked = !item.isBookmarked;
          showToast(isBookmarked ? 'Notice saved to Bookmarks' : 'Removed from Bookmarks');
          return { ...item, isBookmarked };
        }
        return item;
      })
    );

    // Persist to Supabase
    await toggleNoticeBookmark(id, currentUser.id, wasBookmarked);
  };

  const handleClearAllBookmarks = async () => {
    const bookmarkedCount = announcements.filter((a) => a.isBookmarked).length;
    if (bookmarkedCount === 0 && savedEventIds.length === 0) return;

    setAnnouncements((prev) =>
      prev.map((item) => (item.isBookmarked ? { ...item, isBookmarked: false } : item))
    );
    setSavedEventIds([]);
    try {
      localStorage.removeItem('college_hub_saved_events_v1');
    } catch {}
    showToast('All bookmarks cleared');
    await clearAllNoticeBookmarks(currentUser.id);
  };

  const handleToggleSaveEvent = (eventId) => {
    if (!eventId) return;
    setSavedEventIds((prev) => {
      const exists = prev.includes(eventId);
      const next = exists ? prev.filter((id) => id !== eventId) : [...prev, eventId];
      try {
        localStorage.setItem('college_hub_saved_events_v1', JSON.stringify(next));
      } catch {}
      showToast(exists ? 'Event removed from saved' : 'Event saved');
      return next;
    });
  };

  const handleShareEvent = (evt) => {
    if (!evt) return;
    const url = `${window.location.origin}/events#event-${evt.id}`;
    if (navigator.share) {
      navigator.share({
        title: evt.title,
        text: `${evt.title}${evt.date ? ` • ${evt.date}` : ''}${evt.venue ? ` • ${evt.venue}` : ''}`,
        url
      }).catch(() => {});
      return;
    }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url)
        .then(() => showToast('Event link copied to clipboard'))
        .catch(() => showToast('Event link ready'));
    } else {
      showToast('Event link ready to share');
    }
  };

  const handleTogglePin = async (noticeId) => {
    if (currentUser.roleKey === 'student') return;
    const target = announcements.find((item) => item.id === noticeId);
    const nextPinned = target ? !(target.isImportant || target.important || target.tag === 'Important') : true;

    setAnnouncements((prev) =>
      prev.map((item) => {
        if (item.id === noticeId) {
          showToast(nextPinned ? 'Notice pinned to top of feed' : 'Notice unpinned');
          return {
            ...item,
            isImportant: nextPinned
          };
        }
        return item;
      })
    );

    await toggleNoticePin(noticeId, nextPinned);
  };

  const handleShare = (item) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(`${window.location.origin}/#notice-${item.id}`)
        .then(() => showToast('Notice link copied to clipboard'))
        .catch(() => showToast('Notice link ready'));
    } else {
      showToast('Notice link ready to share');
    }
  };

  const buildNotice = (noticeData) => ({
      id: noticeData.id || `post-${Date.now()}`,
      userId: currentUser.id,
      author: currentUser.name,
      authorRole: currentUser.role,
      handle: currentUser.handle,
      department: currentUser.department,
      verified: currentUser.verified,
      verifiedType: currentUser.verifiedType,
      avatarChar: currentUser.avatarChar,
      avatarBg: currentUser.avatarBg,
      branch: noticeData.branch,
      category: noticeData.category,
      isImportant: Boolean(noticeData.isImportant),
      time: noticeData.time || 'Just now',
      timestamp: noticeData.timestamp || Date.now(),
      articleTitle: noticeData.articleTitle || null,
      text: noticeData.text,
      media: noticeData.media,
      mediaKind: noticeData.mediaKind || null,
      mediaName: noticeData.mediaName || null,
      mediaSize: noticeData.mediaSize || null,
      linkUrl: noticeData.linkUrl || null,
      linkLabel: noticeData.linkUrl ? noticeData.linkLabel || 'Link' : null,
      comments: noticeData.comments || 'Anyone',
      collaborators: noticeData.collaborators || [],
      replies: 0,
      reposts: 0,
      likes: 0,
      views: '1',
      isLiked: false,
      isBookmarked: false
    });

  const handlePublishNotice = async (noticeData) => {
    if (currentUser.roleKey === 'student') return;
    const newNotice = buildNotice(noticeData);
    setAnnouncements(prev => [newNotice, ...prev]);
    showToast('Notice published successfully');

    // Add in-app notification
    const newNotif = {
      id: `notif-${Date.now()}`,
      type: 'notice',
      title: noticeData.isImportant
        ? `Important Notice for ${noticeData.branch === 'ALL' ? 'All Branches' : noticeData.branch}`
        : `New Notice for ${noticeData.branch === 'ALL' ? 'All Branches' : noticeData.branch}`,
      body: `${currentUser.name} (${currentUser.role}) published: ${noticeData.text.slice(0, 60)}...`,
      time: 'Just now',
      unread: true
    };
    notifiedIdsRef.current.add(`notice-${newNotice.id}`);
    setNotifications([newNotif, ...notifications]);
    triggerNativeNotification(newNotif.title, newNotif.body, '/notices', {
      tag: `notice-${newNotice.id}`,
      type: 'notice'
    });

    // Persist asynchronously
    await createAnnouncement(newNotice);
    await createNotification(newNotif);
  };

  const handleDeleteNotice = async (noticeId) => {
    const target = announcements.find((n) => n.id === noticeId);
    if (!target) return;

    const canDelete =
      currentUser.roleKey === 'admin' ||
      target.userId === currentUser.id ||
      target.handle === currentUser.handle ||
      target.author === currentUser.name;

    if (!canDelete) {
      showToast('You can only remove notices that you posted');
      return;
    }

    setAnnouncements((prev) => prev.filter((n) => n.id !== noticeId));
    showToast('Notice deleted');

    await deleteAnnouncementFromDB(noticeId);
  };

  const handleRegisterEvent = async (eventId, registrationDetails = null) => {
    const target = events.find((evt) => evt.id === eventId);
    if (!target) return;
    const wasRegistered = Boolean(target.isRegistered);
    const currentCount = target.registeredCount || 0;

    const nextIsRegistered = registrationDetails ? true : !wasRegistered;

    setEvents((prev) =>
      prev.map((evt) => {
        if (evt.id === eventId) {
          const delta = nextIsRegistered === wasRegistered ? 0 : (nextIsRegistered ? 1 : -1);
          showToast(nextIsRegistered ? 'Registration marked' : 'Registration cancelled');
          return {
            ...evt,
            isRegistered: nextIsRegistered,
            registeredCount: Math.max(0, (evt.registeredCount || 0) + delta),
            registrationDetails: nextIsRegistered ? registrationDetails : null
          };
        }
        return evt;
      })
    );

    // Persist to Supabase
    await toggleEventRegistration(eventId, currentUser, wasRegistered, currentCount);

    if (nextIsRegistered && !wasRegistered) {
      const regNotif = {
        id: `notif-${Date.now()}`,
        type: 'event',
        title: `Registered: ${target.title}`,
        body: `You are registered for ${target.title}. Access your pass in your profile.`,
        time: 'Just now',
        unread: true,
        targetId: target.id,
        targetNav: 'events'
      };
      setNotifications((prev) => [regNotif, ...prev]);
      triggerNativeNotification(regNotif.title, regNotif.body, '/events');
      createNotification(regNotif).catch(() => {});
    }
  };

  const handleRecordAttendance = async (eventId, record) => {
    if (!isSignedIn || !currentUser?.usn) {
      return { ok: false, error: 'Authenticated campus account is required.' };
    }

    const target = events.find(item => item.id === eventId);
    const phase = record.status === 'Completed' ? 'exit' : 'entry';
    const reason = attendanceStatus(target)[phase];
    if (reason) return { ok: false, error: reason };
    const dbResult = await recordAttendanceInDB(eventId, record);

    setEvents((prev) =>
      prev.map((evt) => {
        if (evt.id === eventId) {
          const currentLogs = evt.attendance || [];
          const normalizedUsn = String(record.usn || '').trim().toUpperCase();
          const existingIndex = currentLogs.findIndex(
            (a) => String(a.usn || '').trim().toUpperCase() === normalizedUsn
          );
          let updatedLogs = [...currentLogs];

          if (existingIndex >= 0) {
            updatedLogs[existingIndex] = {
              ...updatedLogs[existingIndex],
              ...record,
              usn: normalizedUsn,
              checkIn: updatedLogs[existingIndex].checkIn || record.checkIn
            };
          } else {
            updatedLogs.push({ ...record, usn: normalizedUsn });
          }

          return {
            ...evt,
            attendance: updatedLogs
          };
        }
        return evt;
      })
    );

    if (dbResult?.ok) {
      showToast(`Attendance synced for ${record.name} (${record.usn})`);
    } else {
      showToast('Recorded locally — unable to sync to server yet');
    }

    // In-app notification for student
    const timeLabel = record.status === 'Completed' ? record.checkOut : record.checkIn;
    const newNotif = {
      id: `notif-${Date.now()}`,
      type: 'attendance',
      title: record.status === 'Completed' ? 'Exit Check-Out Confirmed' : 'Entry Check-In Confirmed',
      body: `${record.status} recorded for ${record.name} at ${timeLabel}`,
      time: 'Just now',
      unread: true
    };
    setNotifications((prev) => [newNotif, ...prev]);
    triggerNativeNotification(newNotif.title, newNotif.body, '/events', {
      tag: `attendance-${record.status}-${Date.now()}`,
      type: 'attendance'
    });

    await createNotification(newNotif);
    return { ...dbResult, recordedLocally: true };
  };

  const handleCreateEvent = async (eventData) => {
    if (currentUser.roleKey === 'student') return;
    const newEvent = {
      id: `evt-${Date.now()}`,
      creatorId: currentUser.id,
      ...eventData,
      organizer: eventData.organizer || currentUser.name,
      isRegistered: false,
      qrPayload: `EVENT_${Date.now()}`,
      attendance: []
    };

    setEvents((prev) => [newEvent, ...prev]);
    const notice = buildNotice(eventNotice(newEvent));
    setAnnouncements(prev => [notice, ...prev]);
    showToast('Event published in Events and Notices');

    const newNotif = {
      id: `notif-${Date.now()}`,
      type: 'event',
      title: `New Event: ${newEvent.title}`,
      body: `${newEvent.organizer} published an event for ${newEvent.date || 'upcoming dates'}.`,
      time: 'Just now',
      unread: true,
      targetId: newEvent.id,
      targetNav: 'events'
    };
    notifiedIdsRef.current.add(`event-${newEvent.id}`);
    setNotifications((prev) => [newNotif, ...prev]);
    triggerNativeNotification(newNotif.title, newNotif.body, '/events', {
      tag: `event-${newEvent.id}`,
      type: 'event'
    });

    // Persist to Supabase
    await Promise.all([createEvent(newEvent), createAnnouncement(notice), createNotification(newNotif)]);
  };

  const handleDeleteEvent = async (eventId) => {
    const target = events.find((e) => e.id === eventId);
    if (!target) return;

    const canDelete =
      currentUser.roleKey === 'admin' ||
      target.creatorId === currentUser.id ||
      target.organizer === currentUser.name ||
      (currentUser.roleKey === 'coordinator' && target.type === 'internal');

    if (!canDelete) {
      showToast('You can only remove events that you posted');
      return;
    }

    setEvents((prev) => prev.filter((e) => e.id !== eventId));
    const noticeId = `notice-${eventId}`;
    setAnnouncements(prev => prev.filter(item => item.id !== noticeId));
    showToast('Event deleted');
    await Promise.all([deleteEventFromDB(eventId), deleteAnnouncementFromDB(noticeId)]);
  };

  const handleAddWebsite = async (websiteData) => {
    if (currentUser.roleKey === 'student') return;
    const newWeb = {
      id: `web-${Date.now()}`,
      ...websiteData
    };

    setWebsites((prev) => [newWeb, ...prev]);
    showToast('Website added to directory');

    // Persist to Supabase
    await createWebsite(newWeb);
  };

  // Hydrate & subscribe to Supabase Auth session
  useEffect(() => {
    let isMounted = true;
    localStorage.removeItem('college_hub_auth');

    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const queryParams = new URLSearchParams(window.location.search);
    const urlError =
      hashParams.get('error_description') ||
      queryParams.get('error_description') ||
      hashParams.get('error') ||
      queryParams.get('error');
    if (urlError) {
      setAuthErrorBanner(urlError.replace(/\+/g, ' '));
    }

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!isMounted) return;
        if (error) {
          setAuthErrorBanner(error.message || 'Session expired. Please sign in again.');
          setSession(null);
        } else {
          setSession(data?.session ?? null);
        }
        setAuthLoading(false);
      })
      .catch(() => {
        if (!isMounted) return;
        setSession(null);
        setAuthLoading(false);
      });

    const { data: authListener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!isMounted) return;

      if (event === 'SIGNED_IN' && !redirectedUserRef.current) freshSignIn.current = true;
      if (event === 'SIGNED_OUT') {
        freshSignIn.current = false;
        redirectedUserRef.current = null;
        localStorage.removeItem('college_hub_auth');
        localStorage.removeItem('college_hub_user_profile');
      } else if (event === 'TOKEN_REFRESHED' && !nextSession) {
        setAuthErrorBanner('Your session has expired. Please sign in again.');
      }

      setSession(nextSession ?? null);
      setAuthLoading(false);
    });

    return () => {
      isMounted = false;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isSignedIn || !supabaseUser) {
      redirectedUserRef.current = null;
      setOpenPassword(false);
      return;
    }

    if (!collegeAccess?.isAllowed) return;

    if (redirectedUserRef.current !== supabaseUser.id) {
      redirectedUserRef.current = supabaseUser.id;
      setActiveBranch('ALL');
      setSelectedLecturerId(null);
      const sharedPost = sessionStorage.getItem('sharedPost');
      sessionStorage.removeItem('sharedPost');
      if (sharedPost && !window.location.hash && /^#(notice|event)-[\w-]+$/.test(sharedPost)) {
        const path = sharedPost.startsWith('#event-') ? '/events' : '/';
        window.history.replaceState(null, '', path);
        window.location.replace(sharedPost);
        setActiveNav(getRouteNav());
      }
      if (!/^#(notice|event)-/.test(window.location.hash) && collegeAccess.roleKey === 'faculty' && (getRouteNav() === 'announcements' || freshSignIn.current)) {
        setActiveNav('profile');
      }
      freshSignIn.current = false;
      const { id, created_at, last_sign_in_at, app_metadata } = supabaseUser;
      const promptKey = `college_hub_password_prompt_${id}`;
      // Google account creation and its first sign-in have slightly different timestamps.
      const firstLogin = Math.abs(Date.parse(last_sign_in_at) - Date.parse(created_at)) < 60000
        && Math.abs(Date.now() - Date.parse(created_at)) < 600000;
      let seen = false;
      try { seen = localStorage.getItem(promptKey) === 'seen'; } catch {}
      if (collegeAccess.roleKey === 'student' && app_metadata?.provider === 'google'
        && firstLogin && !seen && passwordPrompt.current) {
        passwordPrompt.current.showModal();
        try { localStorage.setItem(promptKey, 'seen'); } catch {}
      } else {
        showToast(`Welcome, ${baseUser.name}!`);
      }
    }
  }, [isSignedIn, supabaseUser, baseUser.name, collegeAccess]);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch {}
    redirectedUserRef.current = null;
    setSession(null);
    localStorage.removeItem('college_hub_auth');
    localStorage.removeItem('college_hub_user_profile');
    showToast('Signed out of campus account');
  };

  const isVerifiedAdmin = collegeAccess?.roleKey === 'admin';

  function applyDirectoryProfile(profile) {
    setLecturers(prev => prev.some(item => item.id === profile.id)
      ? prev.map(item => item.id === profile.id ? profile : item)
      : [profile, ...prev]);
  }

  const handleSaveLecturerProfile = async (profile, create = false) => {
    if (!isVerifiedAdmin && (create || !matchedActiveLecturer || matchedActiveLecturer.id !== profile.id)) {
      throw new Error('You can only edit your own profile.');
    }
    const saved = await saveLecturerProfile(profile, create);
    applyDirectoryProfile(saved);
    showToast('Profile saved to the directory');
    if (create) setSelectedLecturerId(saved.id);
  };

  const handleSaveLecturerPhoto = (id, photoUrl) => {
    const profile = lecturers.find(item => item.id === id);
    return handleSaveLecturerProfile({ ...profile, photoUrl });
  };

  const handleOpenLecturer = (lecturerId) => {
    setSelectedLecturerId(lecturerId);
    setActiveNav('faculty');
    setIsHeaderHidden(false);
    setIsBottomNavHidden(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleMarkAllRead = async () => {
    const allIds = notifications.map((n) => n.id);
    setDoneNotifIds((prev) => Array.from(new Set([...prev, ...allIds])));
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    showToast('All notifications marked as done');
    await markAllNotificationsReadInDB();
  };

  const handleMarkNotificationDone = async (notifId) => {
    if (!notifId) return;
    setDoneNotifIds((prev) => (prev.includes(notifId) ? prev : [...prev, notifId]));
    setNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, unread: false } : n))
    );
    showToast('Marked as done');
    await markNotificationReadInDB(notifId);
  };

  const activeNotifications = useMemo(
    () => notifications.filter((n) => !doneNotifIds.includes(n.id)),
    [notifications, doneNotifIds]
  );

  const unreadCount = activeNotifications.filter((n) => n.unread).length;

  const handleSelectNotification = async (notif) => {
    if (!notif) return;
    if (notif.unread) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, unread: false } : n))
      );
      markNotificationReadInDB(notif.id).catch(() => {});
    }
    if (notif.type === 'event' || notif.type === 'attendance' || notif.targetNav === 'events') {
      setActiveNav('events');
    } else {
      setActiveNav('announcements');
    }
    setIsHeaderHidden(false);
    setIsBottomNavHidden(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleSendTestNotification = () => {
    const testNotif = {
      id: `notif-${Date.now()}`,
      type: 'notice',
      title: 'SMVITM Campus Hub',
      body: 'In-app and PWA push notifications are active on this device.',
      time: 'Just now',
      unread: true,
      targetNav: 'announcements'
    };
    setNotifications((prev) => [testNotif, ...prev]);
    triggerNativeNotification(testNotif.title, testNotif.body, '/');
    showToast('Test notification triggered');
  };

  const openCompose = (intent) => {
    if (currentUser.roleKey === 'student') return;
    setComposeIntent(intent || { mode: 'text' });
    setIsComposeOpen(true);
  };

  // Open a community page (Reddit style): only that community's posts
  const openCommunity = (branchId) => {
    if (!canAccessCommunity(currentUser, branchId)) {
      showToast(`Access restricted: You can only view your ${currentUser.branch} department community`);
      return;
    }
    setActiveBranch(branchId);
    setActiveNav('announcements');
    setIsHeaderHidden(false);
    setIsBottomNavHidden(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
    requestAnimationFrame(() => {
      window.scrollTo(0, 0);
    });
  };

  const handleToggleJoin = async (branchId) => {
    if (!memberId || !memberships || membershipBusy.current) return;
    if (!memberships.failed && joinedCommunities.includes(branchId) && currentUser?.roleKey === 'student') {
      showToast('Department membership is locked for students');
      return;
    }
    const joining = !joinedCommunities.includes(branchId);
    membershipBusy.current = true;
    ++membershipRequest.current;
    try {
      const data = memberships.failed
        ? await syncCommunityMemberships()
        : await syncCommunityMemberships(branchId, joining);
      setMembership({ ...data, userId: memberId });
      if (!memberships.failed) showToast(`${joining ? 'Joined' : 'Left'} s/${branchId}`);
    } catch {
      showToast('Could not sync membership. Please try again.');
    } finally {
      membershipBusy.current = false;
    }
  };

  if (authLoading) {
    return <div className="auth-root app-boot-backdrop" aria-busy="true" />;
  }

  if (isSignedIn && supabaseUser && collegeAccess && !collegeAccess.isAllowed) {
    return (
      <div
        className="auth-root"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          padding: 24
        }}
      >
        <div
          style={{
            maxWidth: 440,
            width: '100%',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: 16,
            padding: 28,
            textAlign: 'center'
          }}
        >
          <h2 style={{ marginBottom: 10, fontSize: 22 }}>Access Restricted</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.5, marginBottom: 12 }}>
            Signed in as <strong>{userEmail || 'unknown email'}</strong>.
          </p>
          <p style={{ color: '#f4212e', fontSize: 14, lineHeight: 1.5, marginBottom: 20 }}>
            {collegeAccess.reason}
          </p>
          <button
            type="button"
            className="btn-auth-create"
            onClick={handleLogout}
            style={{ width: '100%' }}
          >
            Sign out &amp; switch account
          </button>
        </div>
        <Toast message={toastMessage} />
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="auth-root">
        <AuthPage
          initialError={authErrorBanner}
          onClearError={() => setAuthErrorBanner('')}
        />
        <Toast message={toastMessage} />
      </div>
    );
  }

  return (
    <div className="app-layout">
      <dialog ref={passwordPrompt} className="password-welcome"
        aria-labelledby="password-welcome-title" aria-describedby="password-welcome-copy">
        <IconShield className="password-welcome-icon" />
        <h2 id="password-welcome-title">Add a password?</h2>
        <p id="password-welcome-copy">
          Sign in next time with your college email and a Campus Hub password. You can still use Google.
        </p>
        <button className="login-submit" onClick={() => {
          passwordPrompt.current.close();
          setOpenPassword(true);
          setActiveNav('profile');
        }}>Set password</button>
        <button className="password-skip" onClick={() => passwordPrompt.current.close()}>Skip for now</button>
      </dialog>
      {/* LEFT SIDEBAR (Desktop & Medium screens) */}
      <LeftSidebar
        activeNav={activeNav}
        setActiveNav={(nav) => {
          if (nav === 'faculty') setSelectedLecturerId(null);
          setActiveNav(nav);
        }}
        currentUser={currentUser}
        users={USERS}
        onOpenCompose={() => {
          if (currentUser.roleKey === 'student') return;
          if (currentUser.roleKey === 'coordinator') {
            setIsCreateEventOpen(true);
          } else {
            openCompose();
          }
        }}
        onOpenDisplay={() => setIsDisplayOpen(true)}
        unreadCount={unreadCount}
        isSidebarHidden={isSidebarHidden}
        onToggleSidebar={handleToggleSidebar}
        onLogout={handleLogout}
      />

      {/* CENTER TIMELINE FEED */}
      <main className={`timeline-container ${activeNav !== 'announcements' ? 'campus-mobile-page' : ''}`} role="main">
        <div key={activeNav} className="page-view-shell">
        <Suspense fallback={<RouteLoadingSkeleton />}>
        {activeNav === 'announcements' && (
          <AnnouncementFeed
            announcements={announcements}
            onLike={handleLike}
            onBookmark={handleBookmark}
            onShare={handleShare}
            onOpenImage={(img) => setLightboxImg(img)}
            currentUser={currentUser}
            onOpenCompose={openCompose}
            activeBranch={activeBranch}
            setActiveBranch={setActiveBranch}
            activeCategory={activeCategory}
            setActiveCategory={setActiveCategory}
            calendarFilter={calendarFilter}
            setCalendarFilter={setCalendarFilter}
            events={events}
            activeEvents={activeEvents}
            onOpenEvents={(evt) => {
              if (evt && evt.id) {
                const isPast = pastEvents.some((entry) => entry.event?.id === evt.id);
                const tab = isPast ? 'timeline' : (evt.type === 'external' ? 'external' : 'internal');
                setFocusedEventTarget({ id: evt.id, tab, seq: Date.now() });
                setIsHeaderHidden(false);
                setIsBottomNavHidden(false);
              } else {
                setFocusedEventTarget(null);
              }
              setActiveNav('events');
            }}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            isSidebarHidden={isSidebarHidden}
            onToggleSidebar={handleToggleSidebar}
            joinedCommunities={joinedCommunities}
            communityCounts={communityCounts}
            membershipFailed={memberships?.failed}
            onToggleJoin={handleToggleJoin}
            onOpenCommunity={openCommunity}
            unreadCount={unreadCount}
            onOpenNotifications={() => setActiveNav('notifications')}
            isHeaderHidden={isHeaderHidden}
            onTogglePin={handleTogglePin}
            onDeleteNotice={handleDeleteNotice}
            lecturers={lecturers}
            onOpenLecturer={handleOpenLecturer}
          />
        )}

        {activeNav === 'events' && (
          <EventsView
            events={activeEvents}
            pastEvents={pastEvents}
            currentUser={currentUser}
            onRegisterEvent={handleRegisterEvent}
            onOpenAttendance={(evt) => {
              setAttendanceEventId(evt?.id || '');
              setActiveNav('attendance');
              setIsHeaderHidden(false);
              setIsBottomNavHidden(false);
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
            onOpenCreateEvent={() => {
              if (currentUser.roleKey === 'student') return;
              setIsCreateEventOpen(true);
            }}
            onOpenImage={(img) => setLightboxImg(img)}
            onDeleteEvent={handleDeleteEvent}
            savedEventIds={savedEventIds}
            onToggleSaveEvent={handleToggleSaveEvent}
            onShareEvent={handleShareEvent}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            isSidebarHidden={isSidebarHidden}
            onToggleSidebar={handleToggleSidebar}
            unreadCount={unreadCount}
            onOpenNotifications={() => setActiveNav('notifications')}
            isHeaderHidden={isHeaderHidden}
            focusedEventTarget={focusedEventTarget}
            onClearFocusedEvent={() => setFocusedEventTarget(null)}
          />
        )}

        {activeNav === 'attendance' && (
          <AttendanceAdminView
            events={activeEvents}
            pastEvents={pastEvents}
            onScan={event => setQrModal({ isOpen: true, event, mode: 'student' })}
            selectedEventId={attendanceEventId}
            onSelectEvent={setAttendanceEventId}
            currentUser={currentUser}
            onBack={() => {
              setActiveNav('events');
              setIsHeaderHidden(false);
              setIsBottomNavHidden(false);
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
            onOpenNotifications={() => setActiveNav('notifications')}
            unreadCount={unreadCount}
            isHeaderHidden={isHeaderHidden}
            onToast={showToast}
          />
        )}

        {activeNav === 'websites' && (
          <WebsitesView
            websites={websites}
            currentUser={currentUser}
            onAddWebsite={handleAddWebsite}
            searchQuery={searchQuery}
            isSidebarHidden={isSidebarHidden}
            onToggleSidebar={handleToggleSidebar}
            unreadCount={unreadCount}
            onOpenNotifications={() => setActiveNav('notifications')}
            isHeaderHidden={isHeaderHidden}
          />
        )}

        {activeNav === 'notifications' && (
          <NotificationsView
            notifications={activeNotifications}
            onMarkAllRead={handleMarkAllRead}
            onMarkDone={handleMarkNotificationDone}
            isSidebarHidden={isSidebarHidden}
            onToggleSidebar={handleToggleSidebar}
            currentUser={currentUser}
            onBack={() => {
              setActiveNav('announcements');
              setIsHeaderHidden(false);
              setIsBottomNavHidden(false);
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
            isHeaderHidden={isHeaderHidden}
            onSelectNotification={handleSelectNotification}
            onSendTestNotification={handleSendTestNotification}
          />
        )}

        {activeNav === 'faculty' && (
          <FacultyDirectoryView
            lecturers={lecturers}
            announcements={announcements}
            currentUser={currentUser}
            selectedLecturerId={selectedLecturerId}
            onSelectLecturer={setSelectedLecturerId}
            onSavePhoto={handleSaveLecturerPhoto}
            onSaveProfile={handleSaveLecturerProfile}
            onCreateLecturer={profile => handleSaveLecturerProfile(profile, true)}
            isSidebarHidden={isSidebarHidden}
            onToggleSidebar={handleToggleSidebar}
            unreadCount={unreadCount}
            onOpenNotifications={() => setActiveNav('notifications')}
            isHeaderHidden={isHeaderHidden}
            onOpenCommunity={openCommunity}
            onBackToProfile={() => setActiveNav('profile')}
          />
        )}

        {activeNav === 'profile' && (
          <ProfileView
            openPassword={openPassword}
            currentUser={currentUser}
            lecturers={lecturers}
            activeLecturer={matchedActiveLecturer}
            directoryReady={lecturers.length > 0}
            announcements={announcements}
            onSavePhoto={handleSaveLecturerPhoto}
            onSaveProfile={handleSaveLecturerProfile}
            isSidebarHidden={isSidebarHidden}
            onToggleSidebar={handleToggleSidebar}
            onSelectNav={(nav) => setActiveNav(nav)}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onOpenDisplay={() => setIsDisplayOpen(true)}
            onOpenPwaModal={() => setIsPwaModalOpen(true)}
            isAppInstalled={isAppInstalled}
            unreadCount={unreadCount}
            onOpenCommunity={openCommunity}
            onOpenFacultyDirectory={() => {
              setSelectedLecturerId(null);
              setActiveNav('faculty');
            }}
            onLogout={handleLogout}
            isHeaderHidden={isHeaderHidden}
          />
        )}

        {activeNav === 'bookmarks' && (
          <BookmarksView
            announcements={[
              ...announcements.filter((a) => a.isBookmarked),
              ...events
                .filter((evt) => savedEventIds.includes(evt.id))
                .map((evt) => ({
                  id: `saved-evt-${evt.id}`,
                  author: evt.organizer || 'SMVITM Events',
                  handle: evt.type === 'internal' ? '@on_campus' : '@external_event',
                  department: evt.organizer || 'Campus Events',
                  verified: true,
                  verifiedType: 'blue',
                  avatarChar: (evt.organizer || 'E')[0].toUpperCase(),
                  avatarBg: evt.type === 'internal' ? '#1d9bf0' : '#00ba7c',
                  branch: 'ALL',
                  category: 'Events',
                  time: evt.date || 'Upcoming',
                  timestamp: Date.now(),
                  articleTitle: evt.title,
                  text: [
                    [evt.type === 'internal' ? 'On campus' : 'External', evt.date, evt.time].filter(Boolean).join(' · '),
                    evt.venue,
                    evt.description
                  ].filter(Boolean).join('\n'),
                  media: evt.poster || evt.banner || null,
                  mediaKind: evt.poster || evt.banner ? 'image' : null,
                  linkUrl: evt.link || null,
                  linkLabel: 'Register',
                  isBookmarked: true,
                  isSavedEvent: true,
                  eventId: evt.id
                }))
            ]}
            onBookmark={(id) => {
              if (String(id).startsWith('saved-evt-')) {
                handleToggleSaveEvent(String(id).slice(10));
                return;
              }
              handleBookmark(id);
            }}
            onShare={(item) => {
              if (item?.isSavedEvent) {
                const evt = events.find((e) => e.id === item.eventId);
                if (evt) {
                  handleShareEvent(evt);
                  return;
                }
              }
              handleShare(item);
            }}
            onOpenImage={(img) => setLightboxImg(img)}
            currentUser={currentUser}
            isSidebarHidden={isSidebarHidden}
            onToggleSidebar={handleToggleSidebar}
            onBack={() => {
              setActiveNav('announcements');
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
            onSelectNav={setActiveNav}
            isHeaderHidden={isHeaderHidden}
            onTogglePin={handleTogglePin}
            onOpenCommunity={openCommunity}
            onClearAll={handleClearAllBookmarks}
            onDeleteNotice={handleDeleteNotice}
            lecturers={lecturers}
            onOpenLecturer={handleOpenLecturer}
          />
        )}
        </Suspense>
        </div>
      </main>

      {/* RIGHT WIDGETS COLUMN */}
      <RightSidebar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        events={activeEvents}
        onSelectEvent={(evt) => {
          setAttendanceEventId(evt.id);
          setActiveNav(evt.type === 'internal' ? 'attendance' : 'events');
          window.scrollTo({ top: 0, behavior: 'instant' });
        }}
        setActiveNav={setActiveNav}
        onSelectCategory={(cat) => {
          setActiveCategory(cat);
          setActiveNav('announcements');
        }}
        activeBranch={activeBranch}
        setActiveBranch={setActiveBranch}
        onOpenCommunity={openCommunity}
        joinedCommunities={joinedCommunities}
        currentUser={currentUser}
      />

      {collegeAccess.roleKey === 'student' && currentUser.id === supabaseUser.id &&
        !qrModal.isOpen && !isMobileDrawerOpen && !isDisplayOpen && !isPwaModalOpen && !lightboxImg && (
          <CheckoutReminder
            key={currentUser.id}
            events={activeEvents}
            student={currentUser}
            onCheckout={event => {
              setAttendanceEventId(event.id);
              setActiveNav('attendance');
              setQrModal({ isOpen: true, event, mode: 'student' });
            }}
          />
        )}

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav
        className={`mobile-bottom-nav campus-bottom-nav ${isBottomNavHidden ? 'nav-hidden' : ''}`}
        aria-label="Mobile Navigation"
      >
        <button
          type="button"
          className={`mobile-nav-item ${activeNav === 'announcements' ? 'active' : ''}`}
          onClick={() => setActiveNav('announcements')}
          aria-label="Notices"
          aria-current={activeNav === 'announcements' ? 'page' : undefined}
        >
          <IconAnnouncements className="mobile-nav-icon" />
          <span className="mobile-nav-label">Notices</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-item ${activeNav === 'events' ? 'active' : ''}`}
          onClick={() => setActiveNav('events')}
          aria-label="Events"
          aria-current={activeNav === 'events' ? 'page' : undefined}
        >
          <IconEvents className="mobile-nav-icon" />
          <span className="mobile-nav-label">Events</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-item ${activeNav === 'websites' ? 'active' : ''}`}
          onClick={() => setActiveNav('websites')}
          aria-label="Campus Websites & Portals"
          title="Campus Portals"
          aria-current={activeNav === 'websites' ? 'page' : undefined}
        >
          <IconWebsites className="mobile-nav-icon" />
          <span className="mobile-nav-label">Portals</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-item ${activeNav === 'bookmarks' ? 'active' : ''}`}
          onClick={() => setActiveNav('bookmarks')}
          aria-label="Bookmarks"
          aria-current={activeNav === 'bookmarks' ? 'page' : undefined}
        >
          <IconBookmarks className="mobile-nav-icon" />
          <span className="mobile-nav-label">Saved</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-item ${['profile', 'notifications', 'faculty'].includes(activeNav) ? 'active' : ''}`}
          onClick={() => setActiveNav('profile')}
          aria-label="Profile"
          aria-current={activeNav === 'profile' ? 'page' : undefined}
        >
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <IconProfile className="mobile-nav-icon" />
            {unreadCount > 0 && <span className="badge-dot" style={{ top: -2, right: -3 }} />}
          </div>
          <span className="mobile-nav-label">Profile</span>
        </button>
      </nav>

      <Suspense fallback={null}>
        {isMobileDrawerOpen && (
          <MobileDrawer
            isOpen={isMobileDrawerOpen}
            onClose={() => setIsMobileDrawerOpen(false)}
            currentUser={currentUser}
            onOpenDisplay={() => setIsDisplayOpen(true)}
            onSelectNav={setActiveNav}
            activeBranch={activeBranch}
            onOpenCommunity={openCommunity}
            onLogout={handleLogout}
          />
        )}
      </Suspense>

      {/* MOBILE FLOATING ACTION BUTTON (Feed / Events only: Faculty, Coordinator, Admin) */}
      {currentUser.roleKey !== 'student' && (activeNav === 'announcements' || activeNav === 'events') && (
        <button
          type="button"
          className={`mobile-fab-btn ${isBottomNavHidden ? 'nav-hidden' : ''}`}
          onClick={() => {
            if (activeNav === 'events') {
              setIsCreateEventOpen(true);
            } else {
              openCompose();
            }
          }}
          aria-label={activeNav === 'events' ? 'Create event' : 'Create notice'}
        >
          <span style={{ fontSize: 24, fontWeight: 700, lineHeight: 1 }}>+</span>
        </button>
      )}

      {/* MODALS & DIALOGS (Lazy-loaded on demand) */}
      <Suspense fallback={null}>
        {isComposeOpen && (
          <ComposeModal
            isOpen={isComposeOpen}
            onClose={() => setIsComposeOpen(false)}
            currentUser={currentUser}
            onPublishNotice={handlePublishNotice}
            intent={composeIntent}
            users={USERS}
          />
        )}

        {isCreateEventOpen && (
          <CreateEventModal
            onClose={() => setIsCreateEventOpen(false)}
            currentUser={currentUser}
            onCreateEvent={handleCreateEvent}
          />
        )}

        {isDisplayOpen && (
          <DisplayModal
            isOpen={isDisplayOpen}
            onClose={() => setIsDisplayOpen(false)}
            theme={theme}
            setTheme={setTheme}
            color={color}
            setColor={(nextColor) => {
              localStorage.setItem('college_hub_color_explicit', 'true');
              setColor(nextColor);
            }}
          />
        )}

        {isPwaModalOpen && (
          <PwaInstallModal
            isOpen={isPwaModalOpen}
            onClose={() => setIsPwaModalOpen(false)}
            canInstallDirectly={Boolean(deferredInstallPrompt)}
            onInstall={handleTriggerPwaInstall}
            isAlreadyInstalled={isAppInstalled}
          />
        )}

        {!!lightboxImg && (
          <LightboxModal
            isOpen={!!lightboxImg}
            onClose={() => setLightboxImg(null)}
            imageUrl={lightboxImg}
          />
        )}

        {qrModal.isOpen && activeEvents.some(evt => evt.type === 'internal' && evt.id === qrModal.event?.id) && (
          <QRAttendanceModal
            isOpen={qrModal.isOpen}
            onClose={() => setQrModal({ isOpen: false, event: null, mode: 'student' })}
            event={activeEvents.find((evt) => evt.id === qrModal.event?.id) || qrModal.event}
            internalEvents={activeEvents.filter((evt) => evt.type === 'internal')}
            currentUser={currentUser}
            onSelectEvent={id => {
              setAttendanceEventId(id);
              setQrModal(prev => ({ ...prev, event: activeEvents.find(item => item.id === id) }));
            }}
            mode={qrModal.mode}
            onRecordAttendance={handleRecordAttendance}
            onRegisterEvent={handleRegisterEvent}
          />
        )}
      </Suspense>

      {/* FLOATING TOAST NOTIFICATION */}
      <Toast message={toastMessage} />
    </div>
  );
}
