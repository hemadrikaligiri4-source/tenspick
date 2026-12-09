import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  ROLES,
  PERSONAS,
  DEFAULT_HANDOVER_CHECKLIST,
  INITIAL_PROJECTS,
  INITIAL_DELIVERABLES,
  SERVICE_DELIVERABLES_TEMPLATES,
  INITIAL_FEEDBACK_ITEMS,
  INITIAL_MILESTONE_CHECKINS,
  INITIAL_FINAL_FEEDBACK,
  INITIAL_MESSAGES,
  INITIAL_FILES,
  INITIAL_INVOICES,
  INITIAL_TICKETS,
  INITIAL_MEETINGS,
  LEGAL_POLICIES,
  INITIAL_ADMIN_METRICS,
  INITIAL_TESTIMONIALS,
} from '../data/initialData';
import {
  pullAllFromSheets,
  seedAllToSheets,
  upsertRowToSheets,
  deleteRowFromSheets,
  loginViaSheets,
  registerViaSheets,
  changePasswordViaSheets,
  validateAppsScriptUrl,
  uploadFileToDrive,
  createCalendarEventInSheets,
  formatFileSize,
} from '../services/googleSheetsApi';

const PortalContext = createContext(null);

const STORAGE_KEYS = {
  currentUserId: 'tenspick_current_user_id',
  onboarding: 'tenspick_onboarding_done',
  sheetsUrl: 'tenspick_sheets_url',
  users: 'tenspick_users',
  projects: 'tenspick_projects',
  deliverables: 'tenspick_deliverables',
  feedbackItems: 'tenspick_feedback',
  milestoneCheckins: 'tenspick_checkins',
  finalFeedbacks: 'tenspick_final_feedbacks',
  messages: 'tenspick_messages',
  files: 'tenspick_files',
  invoices: 'tenspick_invoices',
  tickets: 'tenspick_tickets',
  meetings: 'tenspick_meetings',
  testimonials: 'tenspick_testimonials',
  portalFeedbacks: 'tenspick_portal_feedbacks',
};

const INITIAL_USERS = PERSONAS.map((p) => ({
  ...p,
  password: p.password || 'tenspick123',
  billingAddress: p.billingAddress || '',
  notifyOnUpload: p.notifyOnUpload !== undefined ? p.notifyOnUpload : true,
  notifyOnWhatsApp: p.notifyOnWhatsApp !== undefined ? p.notifyOnWhatsApp : true,
  notifyWeeklyDigest: p.notifyWeeklyDigest !== undefined ? p.notifyWeeklyDigest : true,
}));

// Clear old demo localStorage data once when upgrading to clean production schema v2
if (typeof window !== 'undefined' && !localStorage.getItem('tenspick_schema_v2')) {
  Object.values(STORAGE_KEYS).forEach((k) => {
    if (k !== STORAGE_KEYS.sheetsUrl) {
      localStorage.removeItem(k);
    }
  });
  localStorage.removeItem('tenspick_persona');
  localStorage.setItem('tenspick_schema_v2', 'true');
}

function readStored(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

export const PortalProvider = ({ children }) => {
  // Route detection: /admin or #/admin is the separate Admin Portal URL
  const checkIsAdminRoute = () =>
    typeof window !== 'undefined' &&
    (window.location.pathname.startsWith('/admin') ||
      window.location.hash.startsWith('#/admin'));

  const [isAdminRoute, setIsAdminRoute] = useState(checkIsAdminRoute);

  useEffect(() => {
    const onRouteChange = () => setIsAdminRoute(checkIsAdminRoute());
    window.addEventListener('popstate', onRouteChange);
    window.addEventListener('hashchange', onRouteChange);
    return () => {
      window.removeEventListener('popstate', onRouteChange);
      window.removeEventListener('hashchange', onRouteChange);
    };
  }, []);

  const navigateToAdmin = () => {
    window.history.pushState({}, '', '/admin');
    setIsAdminRoute(true);
    setActiveTab('admin');
  };

  const navigateToPortal = () => {
    window.history.pushState({}, '', '/');
    setIsAdminRoute(false);
    setActiveTab('dashboard');
  };

  // Users Store (synced with Google Sheets 'users' tab; passwords stripped on pull)
  const [users, setUsers] = useState(() => readStored(STORAGE_KEYS.users, INITIAL_USERS));
  const [currentUserId, setCurrentUserId] = useState(() => {
    try {
      const sess = sessionStorage.getItem('tenspick_auth_session');
      if (sess) return JSON.parse(sess).userId || '';
    } catch {
      // ignore
    }
    return '';
  });

  const currentPersona = users.find((u) => u.id === currentUserId) || {
    id: 'client-workspace',
    role: ROLES.CLIENT,
    name: 'Client Workspace',
    email: '',
    company: 'Tenspick Client',
    title: 'Client',
    avatar: '',
    canApprove: true,
  };

  // Current selected project
  const [selectedProjectId, setSelectedProjectId] = useState('');

  // Active Navigation Tab & Admin Subtab
  const [activeTab, setActiveTab] = useState(() =>
    checkIsAdminRoute() ? 'admin' : 'dashboard'
  );
  const [adminSubTab, setAdminSubTab] = useState('analytics');

  // Authentication State (requires login per session for security)
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    try {
      const sess = sessionStorage.getItem('tenspick_auth_session');
      if (!sess) return false;
      const parsed = JSON.parse(sess);
      if (checkIsAdminRoute()) {
        return parsed.role === ROLES.ADMIN || parsed.role === ROLES.PROJECT_MANAGER;
      }
      return Boolean(parsed.userId);
    } catch {
      return false;
    }
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(() => {
    return localStorage.getItem(STORAGE_KEYS.onboarding) === 'true';
  });

  // Google Sheets Real-Time Sync State
  const DEFAULT_SHEETS_URL =
    'https://script.google.com/macros/s/AKfycbya62X5L54xyWc-6hDU7GuN82rpSz0L5UKiPflRjGYUtO1A_oZHVJr60ko9UkYcBNPe/exec';
  const [sheetsUrl, setSheetsUrl] = useState(() => {
    return (
      localStorage.getItem(STORAGE_KEYS.sheetsUrl) ||
      import.meta.env.VITE_GOOGLE_SHEETS_URL ||
      DEFAULT_SHEETS_URL
    );
  });
  const [sheetsSyncStatus, setSheetsSyncStatus] = useState(() =>
    localStorage.getItem(STORAGE_KEYS.sheetsUrl) ||
    import.meta.env.VITE_GOOGLE_SHEETS_URL ||
    DEFAULT_SHEETS_URL
      ? 'connecting'
      : 'local'
  );
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [sheetsError, setSheetsError] = useState(null);
  const inFlightWritesRef = useRef(0);

  // Data Stores
  const [projects, setProjects] = useState(() =>
    readStored(STORAGE_KEYS.projects, INITIAL_PROJECTS)
  );
  const [deliverables, setDeliverables] = useState(() =>
    readStored(STORAGE_KEYS.deliverables, INITIAL_DELIVERABLES)
  );
  const [feedbackItems, setFeedbackItems] = useState(() =>
    readStored(STORAGE_KEYS.feedbackItems, INITIAL_FEEDBACK_ITEMS)
  );
  const [milestoneCheckins, setMilestoneCheckins] = useState(() =>
    readStored(STORAGE_KEYS.milestoneCheckins, INITIAL_MILESTONE_CHECKINS)
  );
  const [finalFeedbacks, setFinalFeedbacks] = useState(() =>
    readStored(STORAGE_KEYS.finalFeedbacks, INITIAL_FINAL_FEEDBACK)
  );
  const [messages, setMessages] = useState(() =>
    readStored(STORAGE_KEYS.messages, INITIAL_MESSAGES)
  );
  const [files, setFiles] = useState(() =>
    readStored(STORAGE_KEYS.files, INITIAL_FILES)
  );
  const [invoices, setInvoices] = useState(() =>
    readStored(STORAGE_KEYS.invoices, INITIAL_INVOICES)
  );
  const [tickets, setTickets] = useState(() =>
    readStored(STORAGE_KEYS.tickets, INITIAL_TICKETS)
  );
  const [meetings, setMeetings] = useState(() =>
    readStored(STORAGE_KEYS.meetings, INITIAL_MEETINGS)
  );
  const [testimonials, setTestimonials] = useState(() =>
    readStored(STORAGE_KEYS.testimonials, INITIAL_TESTIMONIALS)
  );
  const [portalFeedbacks, setPortalFeedbacks] = useState(() =>
    readStored(STORAGE_KEYS.portalFeedbacks, [])
  );

  // Notification Toasts
  const [toasts, setToasts] = useState([]);

  // Active Modals & Selected items for preview/action
  const [previewDeliverableId, setPreviewDeliverableId] = useState(null);
  const [activeActionModal, setActiveActionModal] = useState(null);
  const [modalPayload, setModalPayload] = useState(null);

  const previewDeliverable =
    deliverables.find((d) => d.id === previewDeliverableId) || null;

  const setPreviewDeliverable = (delOrNull) => {
    setPreviewDeliverableId(delOrNull ? delOrNull.id : null);
  };

  // Synchronize all stores to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.currentUserId, currentUserId);
  }, [currentUserId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.projects, JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.deliverables, JSON.stringify(deliverables));
  }, [deliverables]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.feedbackItems, JSON.stringify(feedbackItems));
  }, [feedbackItems]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.milestoneCheckins, JSON.stringify(milestoneCheckins));
  }, [milestoneCheckins]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.finalFeedbacks, JSON.stringify(finalFeedbacks));
  }, [finalFeedbacks]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.messages, JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.files, JSON.stringify(files));
  }, [files]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.invoices, JSON.stringify(invoices));
  }, [invoices]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.tickets, JSON.stringify(tickets));
  }, [tickets]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.meetings, JSON.stringify(meetings));
  }, [meetings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.testimonials, JSON.stringify(testimonials));
  }, [testimonials]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.portalFeedbacks, JSON.stringify(portalFeedbacks));
  }, [portalFeedbacks]);

  // Toast Helper
  const addToast = useCallback((title, message, type = 'info') => {
    const id = Date.now().toString() + Math.random().toString().slice(2, 6);
    setToasts((prev) => [...prev, { id, title, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Celebration animation
  const triggerCelebration = () => {
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#6C4CC4', '#8B5CF6', '#AA3BFF', '#D4AF37', '#10B981'],
      });
    } catch {
      // fallback if canvas not available
    }
  };

  // Apply pulled Google Sheets payload safely
  const applyRemoteData = useCallback((remoteData) => {
    if (!remoteData) return;
    if (Array.isArray(remoteData.users) && remoteData.users.length > 0) {
      setUsers(remoteData.users);
    }
    if (Array.isArray(remoteData.projects) && remoteData.projects.length > 0) {
      setProjects(remoteData.projects);
    }
    if (Array.isArray(remoteData.deliverables) && remoteData.deliverables.length > 0) {
      setDeliverables(remoteData.deliverables);
    }
    if (Array.isArray(remoteData.feedbackItems) && remoteData.feedbackItems.length > 0) {
      setFeedbackItems(remoteData.feedbackItems);
    }
    if (Array.isArray(remoteData.milestoneCheckins) && remoteData.milestoneCheckins.length > 0) {
      setMilestoneCheckins(remoteData.milestoneCheckins);
    }
    if (Array.isArray(remoteData.finalFeedbacks) && remoteData.finalFeedbacks.length > 0) {
      setFinalFeedbacks(remoteData.finalFeedbacks);
    }
    if (Array.isArray(remoteData.messages) && remoteData.messages.length > 0) {
      setMessages(remoteData.messages);
    }
    if (Array.isArray(remoteData.files) && remoteData.files.length > 0) {
      setFiles(remoteData.files);
    }
    if (Array.isArray(remoteData.invoices) && remoteData.invoices.length > 0) {
      setInvoices(remoteData.invoices);
    }
    if (Array.isArray(remoteData.tickets) && remoteData.tickets.length > 0) {
      setTickets(remoteData.tickets);
    }
    if (Array.isArray(remoteData.meetings) && remoteData.meetings.length > 0) {
      setMeetings(remoteData.meetings);
    }
    if (Array.isArray(remoteData.testimonials) && remoteData.testimonials.length > 0) {
      setTestimonials(remoteData.testimonials);
    }
    if (Array.isArray(remoteData.portalFeedbacks) && remoteData.portalFeedbacks.length > 0) {
      setPortalFeedbacks(remoteData.portalFeedbacks);
    }
  }, []);

  const getAllSnapshot = useCallback(
    () => ({
      users,
      projects,
      deliverables,
      feedbackItems,
      milestoneCheckins,
      finalFeedbacks,
      messages,
      files,
      invoices,
      tickets,
      meetings,
      testimonials,
      portalFeedbacks,
    }),
    [
      users,
      projects,
      deliverables,
      feedbackItems,
      milestoneCheckins,
      finalFeedbacks,
      messages,
      files,
      invoices,
      tickets,
      meetings,
      testimonials,
      portalFeedbacks,
    ]
  );

  // Background write helper for Google Sheets
  const syncRowToSheets = useCallback(
    async (sheetName, rowObj, notifyOptions = {}) => {
      if (!sheetsUrl || !rowObj) return;
      inFlightWritesRef.current += 1;
      setSheetsSyncStatus('syncing');
      try {
        await upsertRowToSheets(sheetsUrl, sheetName, rowObj, notifyOptions);
        setSheetsSyncStatus('synced');
        setLastSyncedAt(new Date().toLocaleTimeString());
        setSheetsError(null);
      } catch (err) {
        setSheetsSyncStatus('error');
        setSheetsError(err.message);
        addToast('Google Sheets Sync Warning', err.message, 'warning');
      } finally {
        inFlightWritesRef.current = Math.max(0, inFlightWritesRef.current - 1);
      }
    },
    [sheetsUrl, addToast]
  );

  // Pull latest state from Google Sheets
  const pullFromSheets = useCallback(
    async (targetUrl = sheetsUrl, { silent = true, seedIfEmpty = false } = {}) => {
      if (!targetUrl) return;
      if (inFlightWritesRef.current > 0) return;

      if (!silent) setSheetsSyncStatus('syncing');
      try {
        const res = await pullAllFromSheets(targetUrl);
        const snapshot = getAllSnapshot();

        if (!res.hasAnyData && seedIfEmpty) {
          await seedAllToSheets(targetUrl, snapshot, false);
        } else {
          if (seedIfEmpty) {
            const missingTabs = {};
            const coreKeys = [
              'users',
              'projects',
              'deliverables',
              'feedbackItems',
              'milestoneCheckins',
              'finalFeedbacks',
              'messages',
              'files',
              'invoices',
              'tickets',
              'meetings',
              'testimonials',
            ];
            coreKeys.forEach((key) => {
              if (!Array.isArray(res.data?.[key]) || res.data[key].length === 0) {
                if (Array.isArray(snapshot[key]) && snapshot[key].length > 0) {
                  missingTabs[key] = snapshot[key];
                }
              }
            });
            if (Object.keys(missingTabs).length > 0) {
              await seedAllToSheets(targetUrl, missingTabs, false);
            }
          }
          applyRemoteData(res.data);
        }
        setSheetsSyncStatus('synced');
        setLastSyncedAt(new Date().toLocaleTimeString());
        setSheetsError(null);
        return true;
      } catch (err) {
        setSheetsSyncStatus('error');
        setSheetsError(err.message);
        if (!silent) {
          addToast('Google Sheets Connection Failed', err.message, 'warning');
        }
        return false;
      }
    },
    [sheetsUrl, applyRemoteData, getAllSnapshot, addToast]
  );

  // Connect a Google Apps Script Web App URL
  const connectGoogleSheets = async (urlInput) => {
    const validation = validateAppsScriptUrl(urlInput);
    if (!validation.valid) {
      setSheetsError(validation.error);
      addToast('Invalid Apps Script URL', validation.error, 'warning');
      return false;
    }

    setSheetsSyncStatus('connecting');
    setSheetsError(null);
    const cleanUrl = validation.url;

    try {
      const res = await pullAllFromSheets(cleanUrl);
      const snapshot = getAllSnapshot();
      if (!res.hasAnyData) {
        await seedAllToSheets(cleanUrl, snapshot, false);
        addToast(
          'Google Sheet Initialized!',
          'Created all 13 live tabs (Users, Projects, Deliverables, Files, Invoices, etc.) in your Google Sheet.',
          'success'
        );
      } else {
        const missingTabs = {};
        Object.keys(snapshot).forEach((key) => {
          if (
            key !== 'portalFeedbacks' &&
            (!Array.isArray(res.data?.[key]) || res.data[key].length === 0) &&
            Array.isArray(snapshot[key]) &&
            snapshot[key].length > 0
          ) {
            missingTabs[key] = snapshot[key];
          }
        });
        if (Object.keys(missingTabs).length > 0) {
          await seedAllToSheets(cleanUrl, missingTabs, false);
        }
        applyRemoteData(res.data);
        addToast(
          'Connected to Google Sheets!',
          'Live data loaded from your Google Sheet. Auto-syncing every 5s.',
          'success'
        );
      }

      localStorage.setItem(STORAGE_KEYS.sheetsUrl, cleanUrl);
      setSheetsUrl(cleanUrl);
      setSheetsSyncStatus('synced');
      setLastSyncedAt(new Date().toLocaleTimeString());
      return true;
    } catch (err) {
      setSheetsSyncStatus('error');
      setSheetsError(err.message);
      addToast('Connection Failed', err.message, 'warning');
      return false;
    }
  };

  // Disconnect Google Sheets and return to local mode
  const disconnectGoogleSheets = () => {
    localStorage.removeItem(STORAGE_KEYS.sheetsUrl);
    setSheetsUrl('');
    setSheetsSyncStatus('local');
    setSheetsError(null);
    setLastSyncedAt(null);
    addToast('Disconnected', 'Switched back to local browser storage mode.', 'info');
  };

  // Force re-seed current data into Google Sheets
  const seedGoogleSheets = async () => {
    if (!sheetsUrl) return;
    inFlightWritesRef.current += 1;
    setSheetsSyncStatus('syncing');
    try {
      await seedAllToSheets(sheetsUrl, getAllSnapshot(), true);
      setSheetsSyncStatus('synced');
      setLastSyncedAt(new Date().toLocaleTimeString());
      setSheetsError(null);
      addToast('Google Sheet Populated', 'All 13 Sheet tabs refreshed with current portal data.', 'success');
    } catch (err) {
      setSheetsSyncStatus('error');
      setSheetsError(err.message);
      addToast('Seed Failed', err.message, 'warning');
    } finally {
      inFlightWritesRef.current = Math.max(0, inFlightWritesRef.current - 1);
    }
  };

  // Initial sync & 5-second near-real-time polling when Google Sheets URL is active
  useEffect(() => {
    if (!sheetsUrl) return;

    pullFromSheets(sheetsUrl, { silent: true, seedIfEmpty: true });

    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        pullFromSheets(sheetsUrl, { silent: true });
      }
    }, 5000);

    return () => clearInterval(intervalId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheetsUrl]);

  // Switch persona handler
  const switchPersona = (personaId) => {
    const found = users.find((p) => p.id === personaId);
    if (found) {
      setCurrentUserId(found.id);
      setIsAuthenticated(true);
      addToast(
        'Role Switched',
        `Now viewing portal as ${found.name} (${found.role.replace('_', ' ').toUpperCase()})`,
        'info'
      );
    }
  };

  // Registration handler (stores client account in Google Sheets 'users' tab)
  const registerUser = async ({ name, username, email, company, password }) => {
    const cleanName = (name || '').trim();
    const cleanUsername = (username || '').trim().toLowerCase();
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanCompany = (company || '').trim();

    if (!cleanName || !cleanUsername || !cleanEmail || !password || password.length < 6) {
      return {
        ok: false,
        error: 'Name, username, email, and password (min 6 characters) are required.',
      };
    }

    if (sheetsUrl) {
      try {
        const res = await registerViaSheets(sheetsUrl, {
          name: cleanName,
          username: cleanUsername,
          email: cleanEmail,
          company: cleanCompany || cleanName,
          password,
        });
        const createdUser = res.user;
        setUsers((prev) => [...prev, createdUser]);
        setCurrentUserId(createdUser.id);
        sessionStorage.setItem(
          'tenspick_auth_session',
          JSON.stringify({ userId: createdUser.id, role: createdUser.role })
        );
        setIsAuthenticated(true);
        addToast('Account Created', `Welcome to Tenspick, ${createdUser.name}!`, 'success');
        return { ok: true, user: createdUser };
      } catch (err) {
        const msg = String(err.message || '');
        if (msg.includes('Unknown POST action: register')) {
          return {
            ok: false,
            error:
              'Your Google Apps Script deployment is outdated. Paste the latest Code.gs and click Deploy -> Manage deployments -> Edit -> New version -> Deploy.',
          };
        }
        return { ok: false, error: msg || 'Registration failed.' };
      }
    }

    // Local fallback when Google Sheets URL is not configured
    const dupEmail = users.some((u) => (u.email || '').toLowerCase() === cleanEmail);
    if (dupEmail) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    const dupUsername = users.some(
      (u) => u.username && u.username.toLowerCase() === cleanUsername
    );
    if (dupUsername) {
      return { ok: false, error: 'This username is already taken.' };
    }

    const newUser = {
      id: 'usr-' + Date.now(),
      role: ROLES.CLIENT,
      name: cleanName,
      username: cleanUsername,
      email: cleanEmail,
      company: cleanCompany || cleanName,
      title: 'Client',
      avatar: '',
      canApprove: true,
      phone: '',
      whatsapp: '',
      gstNumber: '',
      password,
    };
    setUsers((prev) => [...prev, newUser]);
    setCurrentUserId(newUser.id);
    sessionStorage.setItem(
      'tenspick_auth_session',
      JSON.stringify({ userId: newUser.id, role: newUser.role })
    );
    setIsAuthenticated(true);
    addToast('Account Created', `Welcome to Tenspick, ${newUser.name}!`, 'success');
    return { ok: true, user: newUser };
  };

  // Authentication handlers (server-side verified via Apps Script when connected; supports email or username)
  const authenticateUser = async (emailOrUsername, password) => {
    const cleanId = (emailOrUsername || '').trim().toLowerCase();
    if (!cleanId || !password) {
      return { ok: false, error: 'Email/Username and password are required.' };
    }

    if (sheetsUrl) {
      try {
        const res = await loginViaSheets(sheetsUrl, cleanId, password);
        const loggedUser = res.user;
        if (
          isAdminRoute &&
          loggedUser.role !== ROLES.ADMIN &&
          loggedUser.role !== ROLES.PROJECT_MANAGER
        ) {
          return { ok: false, error: 'Access denied. Admin or Project Manager role required for /admin.' };
        }
        setUsers((prev) => {
          const exists = prev.some((u) => u.id === loggedUser.id);
          return exists ? prev.map((u) => (u.id === loggedUser.id ? loggedUser : u)) : [...prev, loggedUser];
        });
        setCurrentUserId(loggedUser.id);
        sessionStorage.setItem(
          'tenspick_auth_session',
          JSON.stringify({ userId: loggedUser.id, role: loggedUser.role })
        );
        setIsAuthenticated(true);
        setAuthModalOpen(false);
        addToast('Signed In', `Welcome back, ${loggedUser.name}.`, 'success');
        return { ok: true, user: loggedUser };
      } catch (err) {
        const msg = String(err.message || '');
        if (msg.includes('Unknown POST action: login')) {
          return {
            ok: false,
            error:
              'Your Google Apps Script deployment is outdated. Paste the latest Code.gs and click Deploy -> Manage deployments -> Edit -> New version -> Deploy.',
          };
        }
        return { ok: false, error: msg || 'Invalid email/username or password.' };
      }
    }

    // Local fallback when Google Sheets URL is not configured
    const match = users.find(
      (u) =>
        (u.email || '').toLowerCase() === cleanId ||
        (u.username && u.username.toLowerCase() === cleanId)
    );
    const expectedLocalPass = match?.password || '';
    if (!match || !expectedLocalPass || expectedLocalPass !== password) {
      return { ok: false, error: 'Invalid email/username or password.' };
    }
    if (isAdminRoute && match.role !== ROLES.ADMIN && match.role !== ROLES.PROJECT_MANAGER) {
      return { ok: false, error: 'Access denied. Admin or Project Manager role required for /admin.' };
    }
    setCurrentUserId(match.id);
    sessionStorage.setItem(
      'tenspick_auth_session',
      JSON.stringify({ userId: match.id, role: match.role })
    );
    setIsAuthenticated(true);
    setAuthModalOpen(false);
    addToast('Signed In', `Welcome back, ${match.name}.`, 'success');
    return { ok: true, user: match };
  };

  const signOut = () => {
    sessionStorage.removeItem('tenspick_auth_session');
    setCurrentUserId('');
    setSelectedProjectId('');
    setIsAuthenticated(false);
    setAuthModalOpen(false);
    addToast('Signed Out', 'You have been signed out securely.', 'info');
  };

  // Scope projects & all child collections strictly by role/user so clients only see their own data
  const isInternalStaff =
    currentPersona.role === ROLES.ADMIN ||
    currentPersona.role === ROLES.PROJECT_MANAGER ||
    currentPersona.role === ROLES.TEAM_MEMBER;

  const currentEmailLower = (currentPersona.email || '').trim().toLowerCase();
  const visibleProjects = isInternalStaff
    ? projects
    : !currentEmailLower
    ? []
    : projects.filter(
        (p) =>
          (p.clientEmail && p.clientEmail.trim().toLowerCase() === currentEmailLower) ||
          (p.clientId && p.clientId === currentPersona.id)
      );

  const visibleProjectIds = new Set(visibleProjects.map((p) => p.id));
  const visibleDeliverables = isInternalStaff
    ? deliverables
    : deliverables.filter((d) => visibleProjectIds.has(d.projectId));
  const visibleFeedbackItems = isInternalStaff
    ? feedbackItems
    : feedbackItems.filter((f) => visibleProjectIds.has(f.projectId));
  const visibleMilestoneCheckins = isInternalStaff
    ? milestoneCheckins
    : milestoneCheckins.filter((m) => visibleProjectIds.has(m.projectId));
  const visibleFinalFeedbacks = isInternalStaff
    ? finalFeedbacks
    : finalFeedbacks.filter((f) => visibleProjectIds.has(f.projectId));
  const visibleMessages = isInternalStaff
    ? messages
    : messages.filter((m) => visibleProjectIds.has(m.projectId));
  const visibleFiles = isInternalStaff
    ? files
    : files.filter((f) => visibleProjectIds.has(f.projectId));
  const visibleInvoices = isInternalStaff
    ? invoices
    : invoices.filter((inv) => visibleProjectIds.has(inv.projectId));
  const visibleTickets = isInternalStaff
    ? tickets
    : tickets.filter((t) => visibleProjectIds.has(t.projectId));
  const visibleMeetings = isInternalStaff
    ? meetings
    : meetings.filter((m) => visibleProjectIds.has(m.projectId));

  // Current active project object
  const currentProject =
    visibleProjects.find((p) => p.id === selectedProjectId) || visibleProjects[0] || null;

  // Computed live Admin Metrics from active state
  const computedAvgRating = (() => {
    if (!finalFeedbacks || finalFeedbacks.length === 0) return 0;
    let total = 0;
    let count = 0;
    finalFeedbacks.forEach((f) => {
      Object.values(f.ratings || {}).forEach((r) => {
        total += Number(r) || 0;
        count += 1;
      });
    });
    return count > 0 ? Number((total / count).toFixed(1)) : 0;
  })();

  const computedNps = (() => {
    if (!finalFeedbacks || finalFeedbacks.length === 0) return 0;
    const promoters = finalFeedbacks.filter((f) => Number(f.npsScore) >= 9).length;
    const detractors = finalFeedbacks.filter((f) => Number(f.npsScore) <= 6).length;
    return Math.round(((promoters - detractors) / finalFeedbacks.length) * 100);
  })();

  const computedOnTimeRate = (() => {
    const completed = projects.filter((p) => p.status === 'Completed');
    if (completed.length === 0) return 0;
    const onTime = completed.filter(
      (p) => !p.actualDeliveryDate || !p.expectedDate || p.actualDeliveryDate <= p.expectedDate
    ).length;
    return Math.round((onTime / completed.length) * 100);
  })();

  const computedRevenue = invoices
    .filter((i) => i.status === 'Paid')
    .reduce((sum, i) => sum + (Number(i.totalAmount) || 0), 0);

  const adminMetrics = {
    ...INITIAL_ADMIN_METRICS,
    averageRating: computedAvgRating,
    nps: computedNps,
    onTimeDeliveryRate: computedOnTimeRate,
    pendingApprovalsCount: deliverables.filter(
      (d) => d.status === 'Delivered' || d.status === 'Under Review'
    ).length,
    activeRevisionsCount: projects.reduce((sum, p) => sum + (p.revisions?.used || 0), 0),
    totalProjects: projects.length,
    completedProjects: projects.filter((p) => p.status === 'Completed').length,
    activeClients: users.filter((u) => u.role === ROLES.CLIENT).length,
    totalRevenue: computedRevenue,
  };

  // Helper: Log activity to project and sync project row to Google Sheets
  const logProjectActivity = (projectId, user, action, type, extraProjectPatch = null) => {
    let updatedProjectRow = null;
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id === projectId) {
          const newLog = {
            id: 'act-' + Date.now(),
            user,
            action,
            timestamp: new Date().toLocaleString(),
            type,
          };
          const patched = extraProjectPatch ? extraProjectPatch(p) : {};
          updatedProjectRow = {
            ...p,
            ...patched,
            activityLog: [newLog, ...(p.activityLog || [])],
          };
          return updatedProjectRow;
        }
        return p;
      })
    );

    if (updatedProjectRow) {
      syncRowToSheets('projects', updatedProjectRow);
    }
  };

  // ==========================================
  // ACTION HANDLERS (Update UI + Sync to Google Sheets / Drive)
  // ==========================================

  // 1. Approve Deliverable
  const approveDeliverable = (deliverableId, approvalNotes = '') => {
    const approverName = currentPersona.name;
    const approverRole = currentPersona.title || currentPersona.role;
    const timestamp = new Date().toLocaleString();
    const signatureHash = `SIG-VERIFIED-${approverName.slice(0, 2).toUpperCase()}-${Date.now().toString().slice(-6)}`;

    let updatedDelRow = null;
    const targetDel = deliverables.find((d) => d.id === deliverableId);

    setDeliverables((prev) =>
      prev.map((del) => {
        if (del.id === deliverableId) {
          updatedDelRow = {
            ...del,
            status: 'Approved',
            approvedBy: `${approverName} (${approverRole})`,
            approvedAt: timestamp,
            approvalSignature: signatureHash,
            comments: [
              ...(del.comments || []),
              {
                id: 'c-' + Date.now(),
                author: approverName,
                avatar: currentPersona.avatar,
                role: approverRole,
                text: `Deliverable approved. Signature: ${signatureHash}.${approvalNotes ? ` Note: ${approvalNotes}` : ''}`,
                timestamp,
              },
            ],
          };
          return updatedDelRow;
        }
        return del;
      })
    );

    if (updatedDelRow) {
      syncRowToSheets('deliverables', updatedDelRow);
    }
    if (targetDel) {
      logProjectActivity(targetDel.projectId, approverName, `Approved deliverable: ${targetDel.name}`, 'approval');
    }

    triggerCelebration();
    addToast('Deliverable Approved!', `Officially approved with verifiable signature: ${signatureHash}`, 'success');
  };

  // 2. Request Changes on Deliverable
  const requestChanges = ({
    deliverableId,
    comments,
    changeType = 'Design',
    priority = 'Medium',
    pinAnnotations = [],
  }) => {
    const targetDel = deliverables.find((d) => d.id === deliverableId);
    const newTicketId = `CR-${Math.floor(100 + Math.random() * 900)}`;

    const newFeedbackItem = {
      id: newTicketId,
      type: 'change_request',
      projectId: targetDel ? targetDel.projectId : selectedProjectId,
      deliverableId,
      deliverableName: targetDel ? targetDel.name : 'Deliverable Item',
      clientName: currentPersona.name,
      clientEmail: currentPersona.email,
      decision: 'Request changes',
      comments,
      changeType,
      priority,
      status: 'Received',
      expectedResponseDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      createdAt: new Date().toLocaleString(),
      resolutionNotes: 'Assigned to Tenspick design & development team.',
    };

    setFeedbackItems((prev) => [newFeedbackItem, ...prev]);
    syncRowToSheets('feedbackItems', newFeedbackItem);

    let updatedDelRow = null;
    setDeliverables((prev) =>
      prev.map((del) => {
        if (del.id === deliverableId) {
          updatedDelRow = {
            ...del,
            status: 'Changes Requested',
            comments: [
              ...(del.comments || []),
              {
                id: 'c-' + Date.now(),
                author: currentPersona.name,
                avatar: currentPersona.avatar,
                role: currentPersona.title || 'Client',
                text: `Changes Requested (Ticket #${newTicketId}): ${comments}`,
                timestamp: new Date().toLocaleString(),
              },
            ],
            pinAnnotations:
              pinAnnotations.length > 0
                ? [...(del.pinAnnotations || []), ...pinAnnotations]
                : del.pinAnnotations || [],
          };
          return updatedDelRow;
        }
        return del;
      })
    );

    if (updatedDelRow) {
      syncRowToSheets('deliverables', updatedDelRow);
    }

    if (targetDel) {
      logProjectActivity(
        targetDel.projectId,
        currentPersona.name,
        `Requested changes on ${targetDel.name} (Ticket #${newTicketId})`,
        'feedback',
        (proj) => ({
          revisions: {
            ...proj.revisions,
            used: (proj.revisions?.used || 0) + 1,
          },
        })
      );
    }

    addToast('Change Request Submitted', `Ticket #${newTicketId} logged and synced.`, 'warning');
  };

  // Update Change Request Ticket Status (Admin / PM)
  const updateChangeRequestStatus = (ticketId, status, resolutionNotes) => {
    let updatedRow = null;
    setFeedbackItems((prev) =>
      prev.map((fb) => {
        if (fb.id === ticketId) {
          updatedRow = {
            ...fb,
            status,
            resolutionNotes: resolutionNotes !== undefined ? resolutionNotes : fb.resolutionNotes,
          };
          return updatedRow;
        }
        return fb;
      })
    );
    if (updatedRow) {
      syncRowToSheets('feedbackItems', updatedRow);
      addToast('Change Request Updated', `Ticket #${ticketId} marked as ${status}.`, 'success');
    }
  };

  // 3. Add Inline Comment to Deliverable
  const addDeliverableComment = (deliverableId, commentText) => {
    if (!commentText.trim()) return;
    const newComment = {
      id: 'c-' + Date.now(),
      author: currentPersona.name,
      avatar: currentPersona.avatar,
      role: currentPersona.title || currentPersona.role,
      text: commentText,
      timestamp: new Date().toLocaleString(),
    };

    let updatedDelRow = null;
    setDeliverables((prev) =>
      prev.map((del) => {
        if (del.id === deliverableId) {
          updatedDelRow = {
            ...del,
            comments: [...(del.comments || []), newComment],
          };
          return updatedDelRow;
        }
        return del;
      })
    );

    if (updatedDelRow) {
      syncRowToSheets('deliverables', updatedDelRow);
    }
    addToast('Comment Posted', 'Your feedback was attached and synced.', 'info');
  };

  // 4. Add Pin Annotation to Deliverable Image Canvas
  const addPinAnnotation = (deliverableId, { x, y, text }) => {
    const newPin = {
      id: 'pin-' + Date.now(),
      x,
      y,
      author: currentPersona.name,
      text,
      timestamp: new Date().toLocaleString(),
    };

    let updatedDelRow = null;
    setDeliverables((prev) =>
      prev.map((del) => {
        if (del.id === deliverableId) {
          updatedDelRow = {
            ...del,
            pinAnnotations: [...(del.pinAnnotations || []), newPin],
          };
          return updatedDelRow;
        }
        return del;
      })
    );

    if (updatedDelRow) {
      syncRowToSheets('deliverables', updatedDelRow);
    }
    addToast('Annotation Pinned', 'Visual note placed and synced.', 'info');
  };

  // 5. Submit Milestone Check-in (1-min pulse)
  const submitMilestoneCheckin = ({ projectId, milestoneName, satisfaction, communicationClear, timelineOnTrack, worryNotes }) => {
    const newCheckin = {
      id: 'chk-' + Date.now(),
      projectId,
      milestoneName,
      clientName: currentPersona.name,
      satisfaction,
      communicationClear,
      timelineOnTrack,
      worryNotes,
      createdAt: new Date().toLocaleString(),
    };

    setMilestoneCheckins((prev) => [newCheckin, ...prev]);
    syncRowToSheets('milestoneCheckins', newCheckin);
    logProjectActivity(projectId, currentPersona.name, `Submitted 1-minute Milestone Check-in (${satisfaction} Stars)`, 'feedback');

    triggerCelebration();
    addToast('Milestone Check-in Saved', 'Thank you! Your feedback helps us keep your project on schedule.', 'success');
  };

  // 6. Submit Final Project Feedback Form
  const submitFinalFeedback = (feedbackData) => {
    const newId = 'ff-' + Math.floor(100 + Math.random() * 900);
    const hasLowRating = Object.values(feedbackData.ratings).some((rating) => Number(rating) <= 3);

    const submission = {
      id: newId,
      projectId: feedbackData.projectId,
      projectName: feedbackData.projectName,
      serviceType: feedbackData.serviceType,
      clientName: currentPersona.name,
      company: currentPersona.company,
      projectManager: feedbackData.projectManager,
      submittedAt: new Date().toLocaleString(),
      ratings: feedbackData.ratings,
      npsScore: Number(feedbackData.npsScore),
      openAnswers: feedbackData.openAnswers,
      permissions: feedbackData.permissions,
      publishedToWebsite: false,
      alertTriggered: hasLowRating,
    };

    setFinalFeedbacks((prev) => [submission, ...prev]);
    syncRowToSheets('finalFeedbacks', submission);

    if (feedbackData.permissions.canUseAsTestimonial && feedbackData.ratings.finalWorkQuality >= 4) {
      const newTestimonial = {
        id: 'test-' + Date.now(),
        clientName: currentPersona.name,
        company: currentPersona.company,
        role: currentPersona.title || 'Client',
        avatar: currentPersona.avatar,
        rating: feedbackData.ratings.finalWorkQuality,
        quote: feedbackData.openAnswers.whatDidYouLikeMost || 'Exceptional experience with Tenspick!',
        service: feedbackData.serviceType,
        published: false,
        publishedAt: new Date().toISOString().split('T')[0],
      };
      setTestimonials((prev) => [newTestimonial, ...prev]);
      syncRowToSheets('testimonials', newTestimonial);
    }

    logProjectActivity(feedbackData.projectId, currentPersona.name, 'Submitted Final Project Feedback & NPS Rating', 'feedback');

    triggerCelebration();
    addToast('Final Feedback Received!', 'Thank you for partnering with Tenspick from Spark to Scale!', 'success');

    if (hasLowRating) {
      addToast('Alert Dispatched', 'A senior Tenspick partner will personally follow up regarding your rating.', 'warning');
    }
  };

  // 7. Pay Invoice & Verification Flow
  const payInvoice = (invoiceId, paymentMethod = 'UPI / Online Gateway', transactionRef = '') => {
    let updatedInvoiceRow = null;
    const targetInv = invoices.find((i) => i.id === invoiceId);
    const isVerificationPending = Boolean(transactionRef);

    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.id === invoiceId) {
          updatedInvoiceRow = {
            ...inv,
            status: isVerificationPending ? 'Verification Pending' : 'Paid',
            paidAt: isVerificationPending ? null : new Date().toLocaleString(),
            paymentMethod,
            transactionRef: transactionRef || `DEMO-${Date.now().toString().slice(-6)}`,
          };
          return updatedInvoiceRow;
        }
        return inv;
      })
    );

    if (updatedInvoiceRow) {
      syncRowToSheets('invoices', updatedInvoiceRow);
    }
    if (targetInv) {
      logProjectActivity(
        targetInv.projectId,
        currentPersona.name,
        isVerificationPending
          ? `Submitted payment reference (${transactionRef}) for Invoice ${targetInv.invoiceNumber}`
          : `Settled Invoice ${targetInv.invoiceNumber} (₹${targetInv.totalAmount.toLocaleString()})`,
        'payment'
      );
    }

    triggerCelebration();
    addToast(
      isVerificationPending ? 'Payment Reference Submitted' : 'Payment Successful',
      isVerificationPending
        ? `UTR / Ref "${transactionRef}" saved to Google Sheets for Admin confirmation.`
        : `Invoice ${invoiceId} has been marked as Paid. Official receipt generated.`,
      'success'
    );
  };

  const verifyAndMarkInvoicePaid = (invoiceId) => {
    let updatedInvoiceRow = null;
    const targetInv = invoices.find((i) => i.id === invoiceId);

    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.id === invoiceId) {
          updatedInvoiceRow = {
            ...inv,
            status: 'Paid',
            paidAt: new Date().toLocaleString(),
          };
          return updatedInvoiceRow;
        }
        return inv;
      })
    );

    if (updatedInvoiceRow) {
      syncRowToSheets('invoices', updatedInvoiceRow);
    }
    if (targetInv) {
      logProjectActivity(
        targetInv.projectId,
        currentPersona.name,
        `Verified and marked Invoice ${targetInv.invoiceNumber} as Paid`,
        'payment'
      );
    }
    triggerCelebration();
    addToast('Invoice Verified & Paid', `Invoice ${invoiceId} marked Paid across all views.`, 'success');
  };

  const createInvoice = ({ projectId, type, amount, dueDate }) => {
    const project = projects.find((p) => p.id === projectId);
    const numAmount = Number(amount) || 0;
    const gstAmount = Math.round(numAmount * 0.18);
    const totalAmount = numAmount + gstAmount;
    const seq = Math.floor(100 + Math.random() * 900);
    const newInv = {
      id: `INV-2026-${seq}`,
      invoiceNumber: `TP-INV-2026-${seq}`,
      projectId,
      projectName: project?.name || 'Project',
      type,
      amount: numAmount,
      gstRate: 18,
      gstAmount,
      totalAmount,
      status: 'Pending',
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: dueDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      paidAt: null,
      paymentMethod: null,
      transactionRef: null,
      items: [{ description: type, quantity: 1, rate: numAmount, amount: numAmount }],
    };

    setInvoices((prev) => [newInv, ...prev]);
    syncRowToSheets('invoices', newInv);
    logProjectActivity(projectId, currentPersona.name, `Issued Invoice ${newInv.invoiceNumber} (₹${totalAmount.toLocaleString()})`, 'payment');
    addToast('Invoice Created', `${newInv.invoiceNumber} issued and synced.`, 'success');
  };

  // 8. Create & Reply to Support Tickets
  const createSupportTicket = ({ projectId, title, category, priority, description }) => {
    const newId = `TCK-${Math.floor(100 + Math.random() * 900)}`;
    const newTicket = {
      id: newId,
      projectId,
      projectName: projects.find((p) => p.id === projectId)?.name || 'Project',
      title,
      category,
      priority,
      status: 'Open',
      slaRemainingHours: 24,
      freeSupportActive: true,
      freeSupportDaysRemaining: 45,
      clientName: currentPersona.name,
      createdAt: new Date().toLocaleString(),
      description,
      assignedTo: 'Elena Rostova (Lead Dev)',
      updates: [
        {
          author: currentPersona.name,
          timestamp: new Date().toLocaleString(),
          message: description,
        },
      ],
    };

    setTickets((prev) => [newTicket, ...prev]);
    syncRowToSheets('tickets', newTicket);
    logProjectActivity(projectId, currentPersona.name, `Raised Support Ticket #${newId}: ${title}`, 'support');
    addToast('Support Ticket Created', `Ticket #${newId} logged under 24-hr SLA resolution guarantee.`, 'success');
  };

  const replySupportTicket = (ticketId, message, newStatus) => {
    let updatedRow = null;
    setTickets((prev) =>
      prev.map((tck) => {
        if (tck.id === ticketId) {
          const nextUpdates = message?.trim()
            ? [
                ...(tck.updates || []),
                {
                  author: currentPersona.name,
                  timestamp: new Date().toLocaleString(),
                  message: message.trim(),
                },
              ]
            : tck.updates || [];
          updatedRow = {
            ...tck,
            status: newStatus || tck.status,
            slaRemainingHours: newStatus === 'Resolved' ? 0 : tck.slaRemainingHours,
            updates: nextUpdates,
          };
          return updatedRow;
        }
        return tck;
      })
    );
    if (updatedRow) {
      syncRowToSheets('tickets', updatedRow);
      addToast('Support Ticket Updated', `Ticket #${ticketId} updated and synced.`, 'success');
    }
  };

  // 9. Book Meeting / Call (saves to Sheets + attempts Calendar event)
  const bookMeeting = ({ projectId, title, date, time, meetingType, notes }) => {
    const newId = 'meet-' + Date.now();
    const newMeeting = {
      id: newId,
      title,
      projectId,
      date,
      time,
      meetingType,
      status: 'Upcoming',
      host: 'Alex Rivera (Project Manager)',
      attendees: [currentPersona.name, 'Alex Rivera'],
      meetUrl: `https://meet.google.com/new`,
      notes,
    };

    setMeetings((prev) => [newMeeting, ...prev]);
    syncRowToSheets('meetings', newMeeting);
    if (sheetsUrl) {
      createCalendarEventInSheets(sheetsUrl, newMeeting).catch(() => {});
    }
    logProjectActivity(projectId, currentPersona.name, `Scheduled Call: ${title} on ${date}`, 'meeting');
    triggerCelebration();
    addToast('Call Scheduled!', `Meeting booked for ${date} (${time}) and synced.`, 'success');
  };

  // 10. Send Project Message
  const sendMessage = ({ projectId, content, attachments = [] }) => {
    if (!content.trim()) return;
    const newMsg = {
      id: 'msg-' + Date.now(),
      projectId,
      sender: `${currentPersona.name} (${currentPersona.title || currentPersona.role})`,
      senderAvatar: currentPersona.avatar,
      role: currentPersona.role === ROLES.PROJECT_MANAGER ? 'pm' : currentPersona.role === ROLES.ADMIN ? 'admin' : 'client',
      isWeeklyUpdate: false,
      content,
      timestamp: new Date().toLocaleString(),
      attachments,
    };

    setMessages((prev) => [...prev, newMsg]);
    syncRowToSheets('messages', newMsg);
    addToast('Message Sent', 'Sent to live project channel.', 'info');
  };

  // 11. Upload File (Real Google Drive upload when connected + fallback locally)
  const uploadFile = async ({ projectId, name, category, fileObj, externalUrl, size }) => {
    let finalUrl = externalUrl || '';
    let finalSize = size || (fileObj ? formatFileSize(fileObj.size) : '1.0 KB');
    let finalName = name || fileObj?.name || 'Uploaded_Document';
    let driveFileId = null;

    if (fileObj) {
      if (sheetsUrl) {
        inFlightWritesRef.current += 1;
        setSheetsSyncStatus('syncing');
        try {
          const uploadRes = await uploadFileToDrive(sheetsUrl, fileObj);
          finalUrl = uploadRes.downloadUrl || uploadRes.viewUrl;
          driveFileId = uploadRes.driveFileId;
          finalSize = formatFileSize(uploadRes.sizeBytes || fileObj.size);
        } finally {
          inFlightWritesRef.current = Math.max(0, inFlightWritesRef.current - 1);
        }
      } else {
        finalUrl = URL.createObjectURL(fileObj);
      }
    }

    const newFile = {
      id: 'f-' + Date.now(),
      projectId,
      name: finalName,
      category,
      size: finalSize,
      uploadedBy: currentPersona.name,
      uploadDate: new Date().toISOString().split('T')[0],
      secureDownloadUrl: finalUrl || `https://tenspick.com/vault/download?token=${Date.now()}`,
      driveFileId,
    };

    setFiles((prev) => [newFile, ...prev]);
    syncRowToSheets('files', newFile);
    logProjectActivity(projectId, currentPersona.name, `Uploaded document: ${finalName}`, 'upload');
    addToast(
      driveFileId ? 'Uploaded to Google Drive!' : 'File Stored in Vault',
      driveFileId
        ? `${finalName} saved to Google Drive and logged in Google Sheets.`
        : `${finalName} added to vault.`,
      'success'
    );
    return newFile;
  };

  const updateFile = (fileId, { name, category }) => {
    let updatedRow = null;
    setFiles((prev) =>
      prev.map((f) => {
        if (f.id === fileId) {
          updatedRow = {
            ...f,
            name: name !== undefined ? name.trim() : f.name,
            category: category !== undefined ? category : f.category,
          };
          return updatedRow;
        }
        return f;
      })
    );
    if (updatedRow) {
      syncRowToSheets('files', updatedRow);
      addToast('File Updated', `${updatedRow.name} updated in Google Sheets.`, 'success');
    }
  };

  const deleteFile = async (fileId) => {
    const target = files.find((f) => f.id === fileId);
    if (!target) return;
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
    if (sheetsUrl) {
      inFlightWritesRef.current += 1;
      setSheetsSyncStatus('syncing');
      try {
        await deleteRowFromSheets(sheetsUrl, 'files', fileId, target.driveFileId || null);
        setSheetsSyncStatus('synced');
        setLastSyncedAt(new Date().toLocaleTimeString());
      } catch (err) {
        setSheetsSyncStatus('error');
        setSheetsError(err.message);
        addToast('Delete Warning', err.message, 'warning');
      } finally {
        inFlightWritesRef.current = Math.max(0, inFlightWritesRef.current - 1);
      }
    }
    logProjectActivity(target.projectId, currentPersona.name, `Deleted file: ${target.name}`, 'upload');
    addToast('File Deleted', `${target.name} removed from Google Sheets & Drive.`, 'info');
  };

  // 12. PM / Admin Upload Deliverable (supports real Google Drive upload)
  const uploadDeliverable = async (deliverableData) => {
    let resolvedPreviewUrl =
      deliverableData.previewUrl ||
      'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&auto=format&fit=crop&q=80';

    if (deliverableData.fileObj) {
      if (sheetsUrl) {
        inFlightWritesRef.current += 1;
        setSheetsSyncStatus('syncing');
        try {
          const uploadRes = await uploadFileToDrive(sheetsUrl, deliverableData.fileObj);
          resolvedPreviewUrl = uploadRes.previewUrl || uploadRes.viewUrl;
        } finally {
          inFlightWritesRef.current = Math.max(0, inFlightWritesRef.current - 1);
        }
      } else {
        resolvedPreviewUrl = URL.createObjectURL(deliverableData.fileObj);
      }
    }

    const newId = 'del-' + Math.floor(100 + Math.random() * 900);
    const newDel = {
      id: newId,
      projectId: deliverableData.projectId,
      milestoneId: deliverableData.milestoneId || 'm2',
      name: deliverableData.name,
      service: deliverableData.service,
      version: deliverableData.version || 'v1',
      status: 'Delivered',
      uploadDate: new Date().toISOString().split('T')[0],
      dueDate:
        deliverableData.dueDate ||
        new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      fileType: deliverableData.fileType || 'image_prototype',
      previewUrl: resolvedPreviewUrl,
      description: deliverableData.description,
      notesFromTeam: deliverableData.notesFromTeam || 'Ready for client review.',
      approvedBy: null,
      approvedAt: null,
      approvalSignature: null,
      comments: [],
      pinAnnotations: [],
    };

    setDeliverables((prev) => [newDel, ...prev]);
    syncRowToSheets('deliverables', newDel);
    logProjectActivity(
      deliverableData.projectId,
      currentPersona.name,
      `Uploaded new deliverable: ${deliverableData.name} (${deliverableData.version})`,
      'upload'
    );
    addToast('Deliverable Published', 'Live across portal and synced to Google Sheets.', 'success');
  };

  // 13. Testimonials Management (Admin)
  const togglePublishTestimonial = (testimonialId) => {
    let updatedTestRow = null;
    setTestimonials((prev) =>
      prev.map((t) => {
        if (t.id === testimonialId) {
          updatedTestRow = { ...t, published: !t.published };
          return updatedTestRow;
        }
        return t;
      })
    );
    if (updatedTestRow) {
      syncRowToSheets('testimonials', updatedTestRow);
    }
    addToast('Testimonial Updated', 'Status updated and synced.', 'info');
  };

  // 14. Profile, Team Invites, Handover Checklist, Needs & Project Management (ALL LIVE!)
  const updateUserProfile = (patch) => {
    let updatedUser = null;
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === currentPersona.id) {
          updatedUser = { ...u, ...patch };
          return updatedUser;
        }
        return u;
      })
    );
    if (updatedUser) {
      syncRowToSheets('users', updatedUser);
      addToast('Profile Saved', 'Organization profile & preferences synced to Google Sheets.', 'success');
    }
  };

  const inviteTeamMember = ({ name, email, role = 'Client Team Member', canApprove = false }) => {
    const existing = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (existing) {
      addToast('Already Invited', `${email} is already in your workspace.`, 'warning');
      return;
    }

    const newUser = {
      id: 'user_team_' + Date.now(),
      role: ROLES.CLIENT_TEAM,
      name: name.trim(),
      email: email.trim(),
      company: currentPersona.company,
      title: role,
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      canApprove: Boolean(canApprove),
      phone: '',
      gstNumber: currentPersona.gstNumber || '',
      billingAddress: currentPersona.billingAddress || '',
      password: 'tenspick123',
      notifyOnUpload: true,
      notifyOnWhatsApp: true,
      notifyWeeklyDigest: true,
    };

    setUsers((prev) => [...prev, newUser]);
    syncRowToSheets('users', newUser, {
      notifyEmail: newUser.email,
      notifySubject: `You're invited to the ${currentPersona.company} Tenspick Client Portal`,
      notifyBody: `Hi ${newUser.name},\n\n${currentPersona.name} invited you to the Tenspick Client Portal.\nLogin email: ${newUser.email}\nTemporary password: tenspick123\n`,
    });
    addToast('Team Member Added', `${newUser.name} added to users and synced to Google Sheets.`, 'success');
  };

  const adminCreateUser = ({ name, email, role, company, title, password, canApprove }) => {
    const existing = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (existing) {
      addToast('User Already Exists', `${email} is already registered.`, 'warning');
      return false;
    }

    const newUser = {
      id: 'user_' + Date.now(),
      role: role || ROLES.CLIENT,
      name: name.trim(),
      email: email.trim(),
      company: (company || 'Client Organization').trim(),
      title: (title || role || 'Client').trim(),
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      canApprove: Boolean(canApprove),
      phone: '',
      gstNumber: '',
      billingAddress: '',
      password: password || 'tenspick123',
      notifyOnUpload: true,
      notifyOnWhatsApp: true,
      notifyWeeklyDigest: true,
    };

    setUsers((prev) => [...prev, newUser]);
    syncRowToSheets('users', newUser);
    addToast('Account Created!', `${newUser.name} (${newUser.role}) saved and synced to Google Sheets.`, 'success');
    return true;
  };

  const toggleUserApproval = (userId) => {
    let updatedUser = null;
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          updatedUser = { ...u, canApprove: !u.canApprove };
          return updatedUser;
        }
        return u;
      })
    );
    if (updatedUser) {
      syncRowToSheets('users', updatedUser);
      addToast(
        'Permissions Updated',
        `${updatedUser.name} ${updatedUser.canApprove ? 'now has' : 'no longer has'} deliverable approval rights.`,
        'info'
      );
    }
  };

  const changeUserPassword = async (newPassword) => {
    if (!newPassword || newPassword.length < 6) {
      addToast('Password Too Short', 'Please use at least 6 characters.', 'warning');
      return false;
    }
    if (sheetsUrl) {
      try {
        await changePasswordViaSheets(sheetsUrl, currentPersona.id, newPassword);
        addToast('Password Updated', 'Your new password has been saved securely.', 'success');
        return true;
      } catch (err) {
        addToast('Password Update Failed', err.message, 'warning');
        return false;
      }
    }
    updateUserProfile({ password: newPassword });
    return true;
  };

  const deleteUser = async (userId) => {
    if (userId === currentPersona.id) {
      addToast('Action Blocked', 'You cannot delete the currently signed-in account.', 'warning');
      return;
    }
    setUsers((prev) => prev.filter((u) => u.id !== userId));
    if (sheetsUrl) {
      await deleteRowFromSheets(sheetsUrl, 'users', userId).catch(() => {});
    }
    addToast('User Removed', 'Account deleted from Google Sheets.', 'info');
  };

  const deleteProject = async (projectId) => {
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    if (selectedProjectId === projectId) {
      setSelectedProjectId('');
    }
    if (sheetsUrl) {
      await deleteRowFromSheets(sheetsUrl, 'projects', projectId).catch(() => {});
    }
    addToast('Project Deleted', `${projectId} removed from Google Sheets.`, 'info');
  };

  const toggleHandoverItem = (projectId, itemId) => {
    let updatedProjectRow = null;
    let toggledLabel = '';
    let nextState = false;

    setProjects((prev) =>
      prev.map((p) => {
        if (p.id === projectId) {
          const updatedList = (p.handoverChecklist || []).map((it) => {
            if (it.id === itemId) {
              toggledLabel = it.item;
              nextState = !it.checked;
              return { ...it, checked: nextState };
            }
            return it;
          });
          const newLog = {
            id: 'act-' + Date.now(),
            user: currentPersona.name,
            action: `${nextState ? 'Completed' : 'Unchecked'} handover item: ${toggledLabel}`,
            timestamp: new Date().toLocaleString(),
            type: 'handover',
          };
          updatedProjectRow = {
            ...p,
            handoverChecklist: updatedList,
            activityLog: [newLog, ...(p.activityLog || [])],
          };
          return updatedProjectRow;
        }
        return p;
      })
    );

    if (updatedProjectRow) {
      syncRowToSheets('projects', updatedProjectRow);
      addToast('Handover Checklist Updated', 'Checklist change saved and synced.', 'success');
    }
  };

  const fulfillClientNeed = (projectId, needId) => {
    let updatedProjectRow = null;
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id === projectId) {
          const updatedNeeds = (p.clientNeeds || []).map((n) =>
            n.id === needId ? { ...n, status: n.status === 'Received' ? 'Pending' : 'Received' } : n
          );
          updatedProjectRow = {
            ...p,
            clientNeeds: updatedNeeds,
            activityLog: [
              {
                id: 'act-' + Date.now(),
                user: currentPersona.name,
                action: 'Updated client asset/access checklist item status',
                timestamp: new Date().toLocaleString(),
                type: 'update',
              },
              ...(p.activityLog || []),
            ],
          };
          return updatedProjectRow;
        }
        return p;
      })
    );
    if (updatedProjectRow) {
      syncRowToSheets('projects', updatedProjectRow);
      addToast('Requirement Updated', 'Client requirement status synced.', 'success');
    }
  };

  const createProject = ({ name, serviceType, expectedDate, summary, clientEmail = '' }) => {
    const newId = `TP-2026-${Math.floor(100 + Math.random() * 900)}`;
    const today = new Date().toISOString().split('T')[0];
    const newProject = {
      id: newId,
      name,
      clientEmail: clientEmail.trim(),
      serviceType,
      status: 'In Progress',
      progress: 10,
      startDate: today,
      expectedDate: expectedDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      actualDeliveryDate: null,
      pm: {
        name: currentPersona.name,
        role: currentPersona.title || 'Project Manager',
        email: currentPersona.email,
        phone: currentPersona.phone || '',
        whatsapp: currentPersona.whatsapp || '',
        avatar: currentPersona.avatar || '',
      },
      teamMembers: [],
      scope: {
        summary: summary || 'Custom project engagement managed through Tenspick Client Portal.',
        items: [
          { title: 'Discovery, SRS & Architecture Sign-off', status: 'In Progress' },
          { title: 'Design & Core Build Implementation', status: 'Pending' },
          { title: 'QA Testing, Launch & Handover', status: 'Pending' },
        ],
      },
      milestones: [
        { id: `m1_${newId}`, name: 'Discover and Define', status: 'In Progress', dueDate: today, completedDate: null, description: 'Scope, SRS, and initial architecture.' },
        { id: `m2_${newId}`, name: 'Design and Build', status: 'Pending', dueDate: expectedDate || today, completedDate: null, description: 'Visual mockups and full build execution.' },
        { id: `m3_${newId}`, name: 'Launch and Grow', status: 'Pending', dueDate: expectedDate || today, completedDate: null, description: 'Production rollout, training, and handover.' },
      ],
      clientNeeds: [
        { id: `cn_${newId}_1`, title: 'Brand Guidelines & Access Credentials', status: 'Pending', dueDate: today, category: 'Assets' },
      ],
      revisions: {
        included: 3,
        used: 0,
        policyNote: '3 major design revisions included in contract.',
      },
      handoverChecklist: DEFAULT_HANDOVER_CHECKLIST.map((h, i) => ({
        ...h,
        id: `hc_${newId}_${i}`,
        checked: false,
      })),
      activityLog: [
        { id: 'act-' + Date.now(), user: currentPersona.name, action: `Created project ${newId}: ${name}`, timestamp: new Date().toLocaleString(), type: 'milestone' },
      ],
    };

    setProjects((prev) => [newProject, ...prev]);
    setSelectedProjectId(newId);
    syncRowToSheets('projects', newProject);
    triggerCelebration();
    addToast('Project Created!', `${newId} created and synced to Google Sheets.`, 'success');
  };

  const updateProjectStatus = (projectId, { progress, status }) => {
    let updatedProjectRow = null;
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id === projectId) {
          updatedProjectRow = {
            ...p,
            progress: progress !== undefined ? Number(progress) : p.progress,
            status: status || p.status,
            actualDeliveryDate: status === 'Completed' ? new Date().toISOString().split('T')[0] : p.actualDeliveryDate,
            activityLog: [
              {
                id: 'act-' + Date.now(),
                user: currentPersona.name,
                action: `Updated project status to ${status || p.status} (${progress !== undefined ? progress : p.progress}%)`,
                timestamp: new Date().toLocaleString(),
                type: 'milestone',
              },
              ...(p.activityLog || []),
            ],
          };
          return updatedProjectRow;
        }
        return p;
      })
    );
    if (updatedProjectRow) {
      syncRowToSheets('projects', updatedProjectRow);
      addToast('Project Updated', `${projectId} saved and synced.`, 'success');
    }
  };

  const submitPortalFeedback = ({ type, message }) => {
    const newEntry = {
      id: 'pf-' + Date.now(),
      type,
      message,
      submittedBy: currentPersona.name,
      email: currentPersona.email,
      createdAt: new Date().toLocaleString(),
    };
    setPortalFeedbacks((prev) => [newEntry, ...prev]);
    syncRowToSheets('portalFeedbacks', newEntry);
    addToast('Portal Feedback Saved', 'Recorded in Google Sheets for the Tenspick product team.', 'success');
  };

  // Complete onboarding
  const completeOnboarding = () => {
    setHasCompletedOnboarding(true);
    setOnboardingOpen(false);
    localStorage.setItem(STORAGE_KEYS.onboarding, 'true');
    triggerCelebration();
    addToast('Welcome aboard!', 'You are all set to track your project from Spark to Scale.', 'success');
  };

  return (
    <PortalContext.Provider
      value={{
        // Auth & Persona
        users,
        currentPersona,
        switchPersona,
        PERSONAS: users,
        ROLES,
        isAuthenticated,
        setIsAuthenticated,
        isAdminRoute,
        navigateToAdmin,
        navigateToPortal,
        registerUser,
        authenticateUser,
        signOut,
        authModalOpen,
        setAuthModalOpen,
        onboardingOpen,
        setOnboardingOpen,
        hasCompletedOnboarding,
        completeOnboarding,

        // Profile & Team Management
        updateUserProfile,
        inviteTeamMember,
        adminCreateUser,
        toggleUserApproval,
        changeUserPassword,
        deleteUser,

        // Navigation
        activeTab,
        setActiveTab,
        adminSubTab,
        setAdminSubTab,
        selectedProjectId,
        setSelectedProjectId,
        currentProject,

        // Google Sheets Sync
        sheetsUrl,
        sheetsSyncStatus,
        lastSyncedAt,
        sheetsError,
        connectGoogleSheets,
        disconnectGoogleSheets,
        seedGoogleSheets,
        syncNow: () => pullFromSheets(sheetsUrl, { silent: false }),

        // Data Stores (strictly scoped to the signed-in client unless internal staff)
        projects: visibleProjects,
        allProjects: projects,
        deliverables: visibleDeliverables,
        serviceTemplates: SERVICE_DELIVERABLES_TEMPLATES,
        feedbackItems: visibleFeedbackItems,
        milestoneCheckins: visibleMilestoneCheckins,
        finalFeedbacks: visibleFinalFeedbacks,
        messages: visibleMessages,
        files: visibleFiles,
        invoices: visibleInvoices,
        tickets: visibleTickets,
        meetings: visibleMeetings,
        policies: LEGAL_POLICIES,
        adminMetrics,
        testimonials,
        portalFeedbacks,

        // Actions
        approveDeliverable,
        requestChanges,
        updateChangeRequestStatus,
        addDeliverableComment,
        addPinAnnotation,
        submitMilestoneCheckin,
        submitFinalFeedback,
        submitPortalFeedback,
        payInvoice,
        verifyAndMarkInvoicePaid,
        createInvoice,
        createSupportTicket,
        replySupportTicket,
        bookMeeting,
        sendMessage,
        uploadFile,
        updateFile,
        deleteFile,
        uploadDeliverable,
        togglePublishTestimonial,
        toggleHandoverItem,
        fulfillClientNeed,
        createProject,
        updateProjectStatus,
        deleteProject,

        // Modals & UI Controls
        previewDeliverable,
        setPreviewDeliverable,
        activeActionModal,
        setActiveActionModal,
        modalPayload,
        setModalPayload,
        toasts,
        addToast,
        removeToast,
        triggerCelebration,
      }}
    >
      {children}
    </PortalContext.Provider>
  );
};

export const usePortal = () => {
  const context = useContext(PortalContext);
  if (!context) {
    throw new Error('usePortal must be used within a PortalProvider');
  }
  return context;
};
