import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  AIProgressAssessment,
  AppLanguage,
  Complaint,
  ComplaintStatus,
  ContractorProfile,
  FeedbackItem,
  InspectionReport,
  InspectorProfile,
  IssueDomain,
  MunicipalSettings,
  NotificationItem,
  PortalRole,
  PriorityLevel,
  UserProfile,
} from '../types/civic';
import {
  SEED_COMPLAINTS,
  SEED_CONTRACTORS,
  SEED_FEEDBACK,
  SEED_INSPECTIONS,
  SEED_INSPECTORS,
  SEED_NOTIFICATIONS,
  SEED_SETTINGS,
  SEED_USERS,
} from '../data/seedData';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  logFirestoreError,
  stripUndefined,
  testConnection,
} from '../lib/firebase';

const STORAGE_KEY = 'civic_command_state_v2';

interface PersistedState {
  complaints: Complaint[];
  notifications: NotificationItem[];
  feedback: FeedbackItem[];
  inspections: InspectionReport[];
  users: Record<PortalRole, UserProfile>;
  settings: MunicipalSettings;
  language: AppLanguage;
}

interface NewComplaintInput {
  title: string;
  domain: IssueDomain;
  subType: string;
  customIssueType?: string;
  description: string;
  domainDetails: Record<string, string>;
  address: string;
  ward: string;
  landmark: string;
  x: number;
  y: number;
  priority: PriorityLevel;
  targetValue: number;
  unit: string;
  evidenceDataUrls: string[];
  evidenceCaptions: string[];
}

interface CivicContextValue {
  complaints: Complaint[];
  contractors: ContractorProfile[];
  inspectors: InspectorProfile[];
  notifications: NotificationItem[];
  feedback: FeedbackItem[];
  inspections: InspectionReport[];
  users: Record<PortalRole, UserProfile>;
  settings: MunicipalSettings;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  // Firebase Auth state & helpers
  authUser: User | null;
  authReady: boolean;
  authProfile: UserProfile | null;
  firebaseConnected: boolean;
  firebasePermissionWarning: string | null;
  signUpWithEmail: (name: string, email: string, password: string, role: PortalRole) => Promise<PortalRole>;
  signInWithEmail: (email: string, password: string, preferredRole: PortalRole) => Promise<PortalRole>;
  signInWithGoogle: (preferredRole: PortalRole) => Promise<PortalRole>;
  sendPasswordReset: (email: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  seedSampleDataToFirebase: () => Promise<void>;
  // UI helpers
  toast: { message: string; type: 'success' | 'info' | 'error' } | null;
  clearToast: () => void;
  showToast: (message: string, type?: 'success' | 'info' | 'error') => void;
  // Domain actions
  addComplaint: (input: NewComplaintInput, reporterRole: PortalRole) => Complaint;
  updateComplaintStatus: (id: string, status: ComplaintStatus, actorRole: PortalRole, note: string) => void;
  assignContractor: (
    complaintId: string,
    contractorId: string,
    workScope: string,
    deadline: string,
    priority: PriorityLevel
  ) => void;
  assignInspector: (
    complaintId: string,
    inspectorId: string,
    visitDate: string,
    note?: string
  ) => void;
  sendToDisputeInspection: (
    complaintId: string,
    inspectorId: string,
    visitDate: string,
    note: string,
    reason?: string
  ) => void;
  submitContractorProgress: (
    complaintId: string,
    progressAdded: number,
    unit: string,
    remarks: string,
    photoLabels: string[],
    photoDataUrl?: string,
    capturedLive?: boolean,
    photoUrls?: string[],
    photoLocations?: string[]
  ) => void;
  saveAIAssessment: (complaintId: string, assessment: AIProgressAssessment) => void;
  approveWork: (complaintId: string, note?: string) => void;
  requestMoreWork: (complaintId: string, remarks: string) => void;
  raiseDispute: (
    complaintId: string,
    citizenSummary: string,
    citizenEstimatedPercent?: number,
    citizenPhotoDataUrl?: string,
    citizenPhotoLocation?: string
  ) => void;
  submitInspectionReport: (
    complaintId: string,
    data: {
      siteVisited: boolean;
      workConditionChecked: boolean;
      photosUploaded: boolean;
      verifiedProgress: number;
      finalDecision: string;
      remarks: string;
      photoCount: number;
      livePhotoDataUrl?: string;
      livePhotoUrls?: string[];
      liveLocation?: string;
      liveLocations?: string[];
    }
  ) => void;
  resolveDispute: (
    complaintId: string,
    action: 'confirm' | 'reject',
    verifiedPercent: number,
    recommendation: string,
    livePhotoDataUrl?: string,
    liveLocation?: string
  ) => void;
  addFeedback: (complaintId: string, rating: number, comment: string, submittedBy: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (role: PortalRole) => void;
  updateUserProfile: (role: PortalRole, partial: Partial<UserProfile>) => void;
  updateSettings: (partial: Partial<MunicipalSettings>) => void;
  restoreSampleDispute: () => void;
  resetDemoData: () => void;
}

const CivicContext = createContext<CivicContextValue | null>(null);

function nowLabel(): string {
  return new Date().toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function defaultDepartmentForRole(role: PortalRole): string {
  if (role === 'municipality') return 'Municipal Administration';
  if (role === 'contractor') return 'Public Works Contractor';
  if (role === 'inspector') return 'Quality & Vigilance Inspection';
  return 'Citizen Member';
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('civic_command_state_v1');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (Array.isArray(parsed.complaints)) {
        return {
          complaints: parsed.complaints.length > 0 ? parsed.complaints : SEED_COMPLAINTS,
          notifications: parsed.notifications ?? SEED_NOTIFICATIONS,
          feedback: parsed.feedback ?? SEED_FEEDBACK,
          inspections: parsed.inspections ?? SEED_INSPECTIONS,
          users: parsed.users ?? (SEED_USERS as Record<PortalRole, UserProfile>),
          settings: parsed.settings ?? SEED_SETTINGS,
          language: parsed.language ?? 'en',
        };
      }
    }
  } catch {
    // Fallback to clean defaults if localStorage is unavailable
  }
  return {
    complaints: SEED_COMPLAINTS,
    notifications: SEED_NOTIFICATIONS,
    feedback: SEED_FEEDBACK,
    inspections: SEED_INSPECTIONS,
    users: SEED_USERS as Record<PortalRole, UserProfile>,
    settings: SEED_SETTINGS,
    language: 'en',
  };
}

export const CivicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authTokenReadyUid, setAuthTokenReadyUid] = useState<string | null>(null);
  const [authProfile, setAuthProfile] = useState<UserProfile | null>(null);
  const [firebaseConnected, setFirebaseConnected] = useState(false);
  const [firebasePermissionWarning, setFirebasePermissionWarning] = useState<string | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({ message, type });
  }, []);

  const permissionNoticeShownRef = React.useRef(false);
  const bootstrapAttemptedRef = React.useRef(false);
  const pendingRoleRef = React.useRef<PortalRole | null>(null);

  const reportFirestoreError = useCallback(
    (err: unknown, operationType: OperationType, path: string | null) => {
      const msg = err instanceof Error ? err.message : String(err);
      const isPerm = msg.toLowerCase().includes('permission');
      if (isPerm) {
        if (!permissionNoticeShownRef.current) {
          permissionNoticeShownRef.current = true;
          logFirestoreError(err, operationType, path);
        }
        setFirebasePermissionWarning(
          'Firestore rules in civic-command-c3449 are blocking access. Open Firebase Console → Firestore Database → Rules, paste the firestore.rules content, and click Publish (make sure the database is "(default)").'
        );
        return true;
      }
      logFirestoreError(err, operationType, path);
      return false;
    },
    []
  );

  // Safe Firestore write helper that reports permission errors clearly without crashing UI
  const persistDoc = useCallback(
    async (colName: string, docId: string, payload: Record<string, unknown>, merge = true) => {
      if (!auth.currentUser) return;
      try {
        await setDoc(doc(db, colName, docId), stripUndefined(payload), { merge });
        permissionNoticeShownRef.current = false;
        setFirebasePermissionWarning(null);
      } catch (err) {
        if (reportFirestoreError(err, OperationType.WRITE, `${colName}/${docId}`)) {
          showToast('Saved locally. Click Publish on Firestore Rules in Firebase Console to sync online.', 'error');
        }
      }
    },
    [reportFirestoreError, showToast]
  );

  // Save lightweight local cache (helps instant reload while Firebase connects)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore localStorage quota errors when multiple base64 photos exist
    }
  }, [state]);

  // Startup connection ping
  useEffect(() => {
    testConnection().then((status) => {
      setFirebaseConnected(status !== 'offline');
    });
  }, []);

  // Track each logged-in user account via Firebase Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (!user) {
        setAuthTokenReadyUid(null);
        setAuthProfile(null);
        permissionNoticeShownRef.current = false;
        setFirebasePermissionWarning(null);
        setAuthReady(true);
        return;
      }

      try {
        // Ensure a valid Firebase ID token is attached before Firestore queries run
        await user.getIdToken();
        setAuthTokenReadyUid(user.uid);

        const profileRef = doc(db, 'users', user.uid);
        let snap;
        try {
          snap = await getDoc(profileRef);
        } catch (firstErr) {
          const msg = firstErr instanceof Error ? firstErr.message : String(firstErr);
          if (msg.toLowerCase().includes('permission')) {
            // Token may have been stale right after login or rules publish; refresh once and retry
            await user.getIdToken(true);
            await new Promise((resolve) => setTimeout(resolve, 450));
            snap = await getDoc(profileRef);
          } else {
            throw firstErr;
          }
        }

        permissionNoticeShownRef.current = false;
        setFirebasePermissionWarning(null);

        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          const merged: UserProfile = {
            ...data,
            uid: user.uid,
            email: data.email || user.email || '',
            name: data.name || user.displayName || user.email?.split('@')[0] || 'Citizen',
            lastLoginAt: new Date().toISOString(),
          };
          setAuthProfile(merged);
          setState((prev) => ({
            ...prev,
            users: { ...prev.users, [merged.role]: merged },
          }));
          updateDoc(profileRef, { lastLoginAt: merged.lastLoginAt }).catch(() => {
            // Non-blocking login timestamp refresh
          });
        } else {
          // Account was created before Firestore rules were published (or doc was deleted).
          // Create the user's profile doc now so they immediately appear in Firestore /users.
          const resolvedRole: PortalRole = pendingRoleRef.current || 'citizen';
          const nowIso = new Date().toISOString();
          const newProfile: UserProfile = {
            uid: user.uid,
            role: resolvedRole,
            name: user.displayName || user.email?.split('@')[0] || 'Citizen',
            email: user.email || '',
            phone: user.phoneNumber || '',
            department: defaultDepartmentForRole(resolvedRole),
            wardOrZone: 'Tekkali',
            language: 'en',
            createdAt: nowIso,
            lastLoginAt: nowIso,
          };
          await setDoc(profileRef, stripUndefined(newProfile), { merge: true });
          setAuthProfile(newProfile);
          setState((prev) => ({
            ...prev,
            users: { ...prev.users, [resolvedRole]: newProfile },
          }));
        }

        // One-time setup for a brand-new empty Firestore database (guarded by settings/municipality)
        if (!bootstrapAttemptedRef.current) {
          bootstrapAttemptedRef.current = true;
          try {
            const settingsSnap = await getDoc(doc(db, 'settings', 'municipality'));
            if (!settingsSnap.exists()) {
              const batch = writeBatch(db);
              SEED_COMPLAINTS.forEach((c) => {
                batch.set(doc(db, 'complaints', c.id), stripUndefined(c), { merge: true });
              });
              SEED_INSPECTIONS.forEach((ins) => {
                batch.set(doc(db, 'inspections', ins.id), stripUndefined(ins), { merge: true });
              });
              SEED_NOTIFICATIONS.forEach((n) => {
                batch.set(doc(db, 'notifications', n.id), stripUndefined(n), { merge: true });
              });
              SEED_FEEDBACK.forEach((f) => {
                batch.set(doc(db, 'feedback', f.id), stripUndefined(f), { merge: true });
              });
              batch.set(
                doc(db, 'settings', 'municipality'),
                stripUndefined(SEED_SETTINGS),
                { merge: true }
              );
              await batch.commit();
              showToast('Initial civic data synced to your Firestore database!', 'success');
            }
          } catch (seedErr) {
            reportFirestoreError(seedErr, OperationType.WRITE, 'initial-seed');
          }
        }
      } catch (err) {
        reportFirestoreError(err, OperationType.GET, `users/${user.uid}`);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, [reportFirestoreError, showToast]);

  // Real-time Firestore listeners (active once user & ID token are ready)
  useEffect(() => {
    if (!authReady || !authUser || authTokenReadyUid !== authUser.uid) return;

    const unsubComplaints = onSnapshot(
      query(collection(db, 'complaints'), limit(100)),
      (snap) => {
        setFirebaseConnected(true);
        permissionNoticeShownRef.current = false;
        setFirebasePermissionWarning(null);
        if (!snap.empty) {
          const items = snap.docs
            .map((d) => d.data() as Complaint)
            .sort((a, b) => (b.id || '').localeCompare(a.id || ''));
          setState((prev) => ({ ...prev, complaints: items }));
        }
      },
      (err) => {
        reportFirestoreError(err, OperationType.LIST, 'complaints');
      }
    );

    const unsubInspections = onSnapshot(
      query(collection(db, 'inspections'), limit(100)),
      (snap) => {
        if (!snap.empty) {
          const items = snap.docs
            .map((d) => d.data() as InspectionReport)
            .sort((a, b) => (b.id || '').localeCompare(a.id || ''));
          setState((prev) => ({ ...prev, inspections: items }));
        }
      },
      (err) => {
        reportFirestoreError(err, OperationType.LIST, 'inspections');
      }
    );

    const unsubNotifications = onSnapshot(
      query(collection(db, 'notifications'), limit(100)),
      (snap) => {
        if (!snap.empty) {
          const items = snap.docs
            .map((d) => d.data() as NotificationItem)
            .sort((a, b) => (b.id || '').localeCompare(a.id || ''));
          setState((prev) => ({ ...prev, notifications: items }));
        }
      },
      (err) => {
        reportFirestoreError(err, OperationType.LIST, 'notifications');
      }
    );

    const unsubFeedback = onSnapshot(
      query(collection(db, 'feedback'), limit(100)),
      (snap) => {
        if (!snap.empty) {
          const items = snap.docs
            .map((d) => d.data() as FeedbackItem)
            .sort((a, b) => (b.id || '').localeCompare(a.id || ''));
          setState((prev) => ({ ...prev, feedback: items }));
        }
      },
      (err) => {
        reportFirestoreError(err, OperationType.LIST, 'feedback');
      }
    );

    const unsubSettings = onSnapshot(
      doc(db, 'settings', 'municipality'),
      (snap) => {
        if (snap.exists()) {
          setState((prev) => ({
            ...prev,
            settings: { ...prev.settings, ...(snap.data() as Partial<MunicipalSettings>) },
          }));
        }
      },
      (err) => {
        reportFirestoreError(err, OperationType.GET, 'settings/municipality');
      }
    );

    return () => {
      unsubComplaints();
      unsubInspections();
      unsubNotifications();
      unsubFeedback();
      unsubSettings();
    };
  }, [authReady, authUser, authTokenReadyUid, reportFirestoreError]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  const upsertUserProfileDoc = useCallback(
    async (user: User, role: PortalRole, explicitName?: string): Promise<UserProfile> => {
      const ref = doc(db, 'users', user.uid);
      let existing: UserProfile | null = null;
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) existing = snap.data() as UserProfile;
      } catch (err) {
        reportFirestoreError(err, OperationType.GET, `users/${user.uid}`);
      }

      const nowIso = new Date().toISOString();
      const profile: UserProfile = {
        uid: user.uid,
        role: existing?.role || role,
        name: explicitName?.trim() || existing?.name || user.displayName || user.email?.split('@')[0] || 'User',
        email: user.email || existing?.email || '',
        phone: existing?.phone || user.phoneNumber || '',
        department: existing?.department || defaultDepartmentForRole(existing?.role || role),
        wardOrZone: existing?.wardOrZone || 'Tekkali',
        language: existing?.language || state.language,
        createdAt: existing?.createdAt || nowIso,
        lastLoginAt: nowIso,
      };

      try {
        await setDoc(ref, stripUndefined(profile), { merge: true });
        permissionNoticeShownRef.current = false;
        setFirebasePermissionWarning(null);
      } catch (err) {
        reportFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
      }
      setAuthProfile(profile);
      setState((prev) => ({
        ...prev,
        users: { ...prev.users, [profile.role]: profile },
      }));
      return profile;
    },
    [reportFirestoreError, state.language]
  );

  const signUpWithEmail = async (
    name: string,
    email: string,
    password: string,
    role: PortalRole
  ): Promise<PortalRole> => {
    pendingRoleRef.current = role;
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() }).catch(() => {});
      }
      const profile = await upsertUserProfileDoc(cred.user, role, name.trim());
      return profile.role;
    } finally {
      pendingRoleRef.current = null;
    }
  };

  const signInWithEmail = async (
    email: string,
    password: string,
    preferredRole: PortalRole
  ): Promise<PortalRole> => {
    pendingRoleRef.current = preferredRole;
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const profile = await upsertUserProfileDoc(cred.user, preferredRole);
      return profile.role;
    } finally {
      pendingRoleRef.current = null;
    }
  };

  const signInWithGoogle = async (preferredRole: PortalRole): Promise<PortalRole> => {
    pendingRoleRef.current = preferredRole;
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await upsertUserProfileDoc(cred.user, preferredRole);
      return profile.role;
    } finally {
      pendingRoleRef.current = null;
    }
  };

  const sendPasswordReset = async (email: string): Promise<void> => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const signOutUser = async (): Promise<void> => {
    await signOut(auth);
    setAuthProfile(null);
    showToast('Signed out successfully.', 'info');
  };

  const seedSampleDataToFirebase = async (): Promise<void> => {
    if (!auth.currentUser) {
      showToast('Please sign in first to save sample records to Firebase.', 'error');
      return;
    }
    try {
      const batch = writeBatch(db);
      SEED_COMPLAINTS.forEach((c) => {
        batch.set(doc(db, 'complaints', c.id), stripUndefined(c), { merge: true });
      });
      SEED_INSPECTIONS.forEach((ins) => {
        batch.set(doc(db, 'inspections', ins.id), stripUndefined(ins), { merge: true });
      });
      SEED_NOTIFICATIONS.forEach((n) => {
        batch.set(doc(db, 'notifications', n.id), stripUndefined(n), { merge: true });
      });
      SEED_FEEDBACK.forEach((f) => {
        batch.set(doc(db, 'feedback', f.id), stripUndefined(f), { merge: true });
      });
      batch.set(doc(db, 'settings', 'municipality'), stripUndefined(SEED_SETTINGS), { merge: true });
      await batch.commit();
      setFirebasePermissionWarning(null);
      showToast('Sample records uploaded to your Firebase Firestore!', 'success');
    } catch (err) {
      logFirestoreError(err, OperationType.WRITE, 'batch-seed');
      showToast('Could not upload sample records. Check Firestore rules in Firebase Console.', 'error');
    }
  };

  const setLanguage = (lang: AppLanguage) => {
    setState((prev) => ({ ...prev, language: lang }));
    if (auth.currentUser && authProfile) {
      persistDoc('users', auth.currentUser.uid, { language: lang });
    }
  };

  const createNotification = useCallback(
    (item: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>): NotificationItem => ({
      ...item,
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: 'Just now',
      read: false,
    }),
    []
  );

  const pushAndPersistNotification = useCallback(
    (item: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>): NotificationItem => {
      const notif = createNotification(item);
      persistDoc('notifications', notif.id, notif as unknown as Record<string, unknown>);
      return notif;
    },
    [createNotification, persistDoc]
  );

  const getActorName = (role: PortalRole): string => {
    if (authProfile && authProfile.role === role) return authProfile.name;
    return state.users[role]?.name || authUser?.displayName || 'User';
  };

  const addComplaint = (input: NewComplaintInput, reporterRole: PortalRole): Complaint => {
    const uniqueSuffix = String(Date.now()).slice(-4);
    const nextNum = 1029 + state.complaints.length;
    const newId = `URB-${nextNum}${authUser ? `-${uniqueSuffix}` : ''}`;
    const lat = (18.6 + (100 - input.y) * 0.00025).toFixed(4);
    const lng = (84.22 + input.x * 0.0003).toFixed(4);
    const reporter = getActorName(reporterRole);
    const effectiveSubType = input.customIssueType?.trim() || input.subType;
    const created: Complaint = {
      id: newId,
      title: input.title.trim() || `${input.domain}: ${effectiveSubType}`,
      domain: input.domain,
      subType: input.subType,
      customIssueType: input.customIssueType?.trim() || undefined,
      description: input.description,
      domainDetails: input.domainDetails,
      location: {
        address: input.address,
        ward: input.ward,
        landmark: input.landmark,
        city: state.settings.cityLabel,
        x: input.x,
        y: input.y,
        lat: `${lat}° N`,
        lng: `${lng}° E`,
      },
      reportedBy: reporter,
      reportedByUid: authUser?.uid,
      reportedByRole: reporterRole,
      reportedAt: nowLabel(),
      priority: input.priority,
      status: 'Pending',
      progressPercent: 0,
      targetValue: Math.max(1, input.targetValue),
      completedValue: 0,
      unit: input.unit,
      inspectionStatus: 'Not Scheduled',
      evidenceDataUrls: input.evidenceDataUrls.slice(0, 3),
      evidenceCaptions: input.evidenceCaptions,
      updates: [
        {
          id: `upd-${Date.now()}`,
          authorRole: reporterRole,
          authorName: reporter,
          authorUid: authUser?.uid,
          message: `New ${input.domain} complaint submitted (${effectiveSubType}) with ${input.evidenceDataUrls.length} live camera photo(s).`,
          timestamp: nowLabel(),
          photoLabels: input.evidenceCaptions,
          capturedLive: input.evidenceDataUrls.length > 0,
          photoDataUrl: input.evidenceDataUrls[0],
          photoUrls: input.evidenceDataUrls.slice(0, 3),
        },
      ],
    };

    const notif = pushAndPersistNotification({
      targetRoles: ['municipality', 'inspector', 'citizen'],
      title: `New ${input.domain} complaint #${newId}`,
      message: `${created.title} reported at ${input.address}.`,
      complaintId: newId,
      type: input.priority === 'Critical' || input.priority === 'High' ? 'warning' : 'info',
    });

    setState((prev) => ({
      ...prev,
      complaints: [created, ...prev.complaints],
      notifications: [notif, ...prev.notifications],
    }));

    persistDoc('complaints', created.id, created as unknown as Record<string, unknown>, false);
    showToast(`Complaint #${newId} saved to Firebase & sent to ${input.domain} queue.`, 'success');
    return created;
  };

  const updateComplaintStatus = (
    id: string,
    status: ComplaintStatus,
    actorRole: PortalRole,
    note: string
  ) => {
    const actor = getActorName(actorRole);
    let updatedDoc: Complaint | null = null;
    const notif = pushAndPersistNotification({
      targetRoles: ['citizen', 'municipality', 'contractor', 'inspector'],
      title: `Status updated for #${id}`,
      message: `Marked as ${status} by ${actor}.`,
      complaintId: id,
      type: status === 'Resolved' ? 'success' : 'info',
    });
    setState((prev) => ({
      ...prev,
      complaints: prev.complaints.map((c) => {
        if (c.id !== id) return c;
        updatedDoc = {
          ...c,
          status,
          progressPercent: status === 'Resolved' ? 100 : c.progressPercent,
          completedValue: status === 'Resolved' ? c.targetValue : c.completedValue,
          updates: [
            ...c.updates,
            {
              id: `upd-${Date.now()}`,
              authorRole: actorRole,
              authorName: actor,
              authorUid: authUser?.uid,
              message: note || `Status updated to ${status}.`,
              timestamp: nowLabel(),
              photoLabels: [],
            },
          ],
        };
        return updatedDoc;
      }),
      notifications: [notif, ...prev.notifications],
    }));
    if (updatedDoc) {
      persistDoc('complaints', id, updatedDoc as unknown as Record<string, unknown>);
    }
    showToast(`#${id} updated to ${status}.`);
  };

  const assignContractor = (
    complaintId: string,
    contractorId: string,
    workScope: string,
    deadline: string,
    priority: PriorityLevel
  ) => {
    const ctr = SEED_CONTRACTORS.find((x) => x.id === contractorId);
    if (!ctr) return;
    let updatedDoc: Complaint | null = null;
    const notif = pushAndPersistNotification({
      targetRoles: ['contractor', 'citizen', 'inspector', 'municipality'],
      title: `Work assigned - #${complaintId}`,
      message: `${ctr.name} assigned with deadline ${deadline}.`,
      complaintId,
      type: 'success',
    });
    setState((prev) => ({
      ...prev,
      complaints: prev.complaints.map((c) => {
        if (c.id !== complaintId) return c;
        updatedDoc = {
          ...c,
          status: 'Assigned',
          priority,
          workScope,
          assignedContractorId: ctr.id,
          assignedContractorName: ctr.name,
          assignedDate: new Date().toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
          deadline,
          workInstructions: c.workInstructions?.length
            ? c.workInstructions
            : [
                workScope,
                'Capture live timestamped before & after photos (gallery disabled)',
                'Record daily measurable progress in portal',
              ],
          updates: [
            ...c.updates,
            {
              id: `upd-${Date.now()}`,
              authorRole: 'municipality',
              authorName: getActorName('municipality'),
              authorUid: authUser?.uid,
              message: `Assigned to ${ctr.name}. Deadline: ${deadline}. Scope: ${workScope}`,
              timestamp: nowLabel(),
              photoLabels: [],
            },
          ],
        };
        return updatedDoc;
      }),
      notifications: [notif, ...prev.notifications],
    }));
    if (updatedDoc) {
      persistDoc('complaints', complaintId, updatedDoc as unknown as Record<string, unknown>);
    }
    showToast(`Assigned #${complaintId} to ${ctr.name}.`);
  };

  const assignInspector = (
    complaintId: string,
    inspectorId: string,
    visitDate: string,
    note?: string
  ) => {
    const insp = SEED_INSPECTORS.find((i) => i.id === inspectorId);
    if (!insp) return;
    let updatedDoc: Complaint | null = null;
    const notif = pushAndPersistNotification({
      targetRoles: ['inspector', 'municipality', 'citizen', 'contractor'],
      title: `Inspector assigned - #${complaintId}`,
      message: `${insp.name} scheduled to verify site on ${visitDate}.`,
      complaintId,
      type: 'info',
    });
    setState((prev) => ({
      ...prev,
      complaints: prev.complaints.map((c) => {
        if (c.id !== complaintId) return c;
        updatedDoc = {
          ...c,
          assignedInspectorId: insp.id,
          assignedInspectorName: insp.name,
          inspectionStatus: 'Scheduled',
          inspectionDate: visitDate,
          inspectionAssignmentNote: note?.trim() || 'Inspect work quality and verify live photo evidence.',
          updates: [
            ...c.updates,
            {
              id: `upd-${Date.now()}`,
              authorRole: 'municipality',
              authorName: getActorName('municipality'),
              authorUid: authUser?.uid,
              message: `Inspector ${insp.name} (${insp.designation}) assigned for site check on ${visitDate}. ${note?.trim() || ''}`,
              timestamp: nowLabel(),
              photoLabels: [],
            },
          ],
        };
        return updatedDoc;
      }),
      notifications: [notif, ...prev.notifications],
    }));
    if (updatedDoc) {
      persistDoc('complaints', complaintId, updatedDoc as unknown as Record<string, unknown>);
    }
    showToast(`Assigned Inspector ${insp.name} to #${complaintId}.`);
  };

  const sendToDisputeInspection = (
    complaintId: string,
    inspectorId: string,
    visitDate: string,
    note: string,
    reason?: string
  ) => {
    const insp = SEED_INSPECTORS.find((i) => i.id === inspectorId);
    if (!insp) return;
    let updatedDoc: Complaint | null = null;
    const notif = pushAndPersistNotification({
      targetRoles: ['inspector', 'municipality', 'contractor', 'citizen'],
      title: `Inspection ordered - #${complaintId}`,
      message: `${insp.name} assigned to inspect & submit verified report on ${visitDate}.`,
      complaintId,
      type: 'alert',
    });
    setState((prev) => ({
      ...prev,
      complaints: prev.complaints.map((c) => {
        if (c.id !== complaintId) return c;
        updatedDoc = {
          ...c,
          status: 'Disputed',
          assignedInspectorId: insp.id,
          assignedInspectorName: insp.name,
          inspectionStatus: 'Scheduled',
          inspectionDate: visitDate,
          inspectionAssignmentNote:
            note.trim() || 'Verify site work progress with live timestamped camera photo and submit report.',
          dispute: c.dispute
            ? {
                ...c.dispute,
                active: true,
                status: 'Open',
              }
            : {
                active: true,
                contractorClaimPercent: c.contractorClaimPercent ?? c.progressPercent,
                citizenReportSummary:
                  reason?.trim() ||
                  'Flagged by Municipality for independent Inspector verification before approval.',
                raisedBy: `${getActorName('municipality')} (Municipality)`,
                raisedAt: nowLabel(),
                inspectorReportSubmitted: false,
                status: 'Open',
              },
          updates: [
            ...c.updates,
            {
              id: `upd-${Date.now()}`,
              authorRole: 'municipality',
              authorName: getActorName('municipality'),
              authorUid: authUser?.uid,
              message: `Sent to Inspector ${insp.name} for dispute verification (Visit: ${visitDate}). ${note.trim()}`,
              timestamp: nowLabel(),
              photoLabels: [],
            },
          ],
        };
        return updatedDoc;
      }),
      notifications: [notif, ...prev.notifications],
    }));
    if (updatedDoc) {
      persistDoc('complaints', complaintId, updatedDoc as unknown as Record<string, unknown>);
    }
    showToast(`Sent #${complaintId} to Inspector ${insp.name} for live verification.`);
  };

  const submitContractorProgress = (
    complaintId: string,
    progressAdded: number,
    unit: string,
    remarks: string,
    photoLabels: string[],
    photoDataUrl?: string,
    capturedLive?: boolean,
    photoUrls?: string[],
    photoLocations?: string[]
  ) => {
    const allUrls = photoUrls && photoUrls.length > 0 ? photoUrls : photoDataUrl ? [photoDataUrl] : [];
    let updatedDoc: Complaint | null = null;
    const notif = pushAndPersistNotification({
      targetRoles: ['municipality', 'citizen', 'inspector'],
      title: `Daily progress received - #${complaintId}`,
      message: `Contractor logged +${progressAdded} ${unit} with ${allUrls.length || 0} live camera photo(s).`,
      complaintId,
      type: 'info',
    });
    setState((prev) => ({
      ...prev,
      complaints: prev.complaints.map((c) => {
        if (c.id !== complaintId) return c;
        const nextCompleted = Math.min(c.targetValue, Math.max(0, c.completedValue + progressAdded));
        const nextPercent = Math.min(100, Math.round((nextCompleted / Math.max(1, c.targetValue)) * 100));
        updatedDoc = {
          ...c,
          unit,
          completedValue: nextCompleted,
          progressPercent: nextPercent,
          contractorClaimPercent: nextPercent,
          status: 'In Progress',
          updates: [
            ...c.updates,
            {
              id: `upd-${Date.now()}`,
              authorRole: 'contractor',
              authorName: c.assignedContractorName || getActorName('contractor'),
              authorUid: authUser?.uid,
              message:
                remarks.trim() ||
                `Logged +${progressAdded} ${unit} (${nextPercent}% claimed).`,
              progressAdded,
              totalCompleted: nextCompleted,
              percentAfter: nextPercent,
              timestamp: nowLabel(),
              photoLabels,
              capturedLive,
              photoDataUrl: allUrls[0],
              photoUrls: allUrls.length > 0 ? allUrls : undefined,
              photoLocations: photoLocations && photoLocations.length > 0 ? photoLocations : undefined,
            },
          ],
        };
        return updatedDoc;
      }),
      notifications: [notif, ...prev.notifications],
    }));
    if (updatedDoc) {
      persistDoc('complaints', complaintId, updatedDoc as unknown as Record<string, unknown>);
    }
    showToast(`Daily progress saved to Firebase for #${complaintId}.`);
  };

  const saveAIAssessment = (complaintId: string, assessment: AIProgressAssessment) => {
    let updatedDoc: Complaint | null = null;
    const notif = pushAndPersistNotification({
      targetRoles: ['municipality', 'inspector', 'citizen', 'contractor'],
      title: `Progress Check Done - #${complaintId}`,
      message: `Estimated work: ${assessment.estimatedProgressPercent}% · Score: ${assessment.performanceScore}% (${assessment.verdict}).`,
      complaintId,
      type: assessment.discrepancyDetected ? 'alert' : 'success',
    });
    setState((prev) => ({
      ...prev,
      complaints: prev.complaints.map((c) => {
        if (c.id !== complaintId) return c;
        const completed = Math.round((assessment.estimatedProgressPercent / 100) * c.targetValue);
        updatedDoc = {
          ...c,
          aiAssessment: assessment,
          progressPercent: assessment.estimatedProgressPercent,
          completedValue: completed,
          status: assessment.discrepancyDetected
            ? 'Disputed'
            : assessment.estimatedProgressPercent >= 100
              ? 'Resolved'
              : c.status,
          updates: [
            ...c.updates,
            {
              id: `upd-${Date.now()}`,
              authorRole: 'inspector',
              authorName: 'Photo Progress Check',
              authorUid: authUser?.uid,
              message: `Checked progress: ${assessment.estimatedProgressPercent}% done · Work Score: ${assessment.performanceScore}% (${assessment.verdict}).`,
              timestamp: nowLabel(),
              photoLabels: [],
            },
          ],
        };
        return updatedDoc;
      }),
      notifications: [notif, ...prev.notifications],
    }));
    if (updatedDoc) {
      persistDoc('complaints', complaintId, updatedDoc as unknown as Record<string, unknown>);
    }
  };

  const approveWork = (complaintId: string, note?: string) => {
    let updatedDoc: Complaint | null = null;
    const notif = pushAndPersistNotification({
      targetRoles: ['citizen', 'contractor', 'inspector'],
      title: `Work approved - #${complaintId}`,
      message: 'Municipality approved the completed work. Feedback is now open.',
      complaintId,
      type: 'success',
    });
    setState((prev) => ({
      ...prev,
      complaints: prev.complaints.map((c) => {
        if (c.id !== complaintId) return c;
        updatedDoc = {
          ...c,
          status: 'Resolved',
          progressPercent: 100,
          completedValue: c.targetValue,
          inspectionStatus: 'Completed',
          dispute: c.dispute ? { ...c.dispute, active: false, status: 'Resolved', resolvedAt: nowLabel() } : undefined,
          updates: [
            ...c.updates,
            {
              id: `upd-${Date.now()}`,
              authorRole: 'municipality',
              authorName: getActorName('municipality'),
              authorUid: authUser?.uid,
              message: note?.trim() || 'Work approved and complaint marked Resolved.',
              timestamp: nowLabel(),
              photoLabels: [],
            },
          ],
        };
        return updatedDoc;
      }),
      notifications: [notif, ...prev.notifications],
    }));
    if (updatedDoc) {
      persistDoc('complaints', complaintId, updatedDoc as unknown as Record<string, unknown>);
    }
    showToast(`Work approved for #${complaintId}.`);
  };

  const requestMoreWork = (complaintId: string, remarks: string) => {
    let updatedDoc: Complaint | null = null;
    const notif = pushAndPersistNotification({
      targetRoles: ['contractor', 'inspector'],
      title: `More work requested - #${complaintId}`,
      message: remarks,
      complaintId,
      type: 'warning',
    });
    setState((prev) => ({
      ...prev,
      complaints: prev.complaints.map((c) => {
        if (c.id !== complaintId) return c;
        updatedDoc = {
          ...c,
          status: 'In Progress',
          updates: [
            ...c.updates,
            {
              id: `upd-${Date.now()}`,
              authorRole: 'municipality',
              authorName: getActorName('municipality'),
              authorUid: authUser?.uid,
              message: `Additional work requested: ${remarks}`,
              timestamp: nowLabel(),
              photoLabels: [],
            },
          ],
        };
        return updatedDoc;
      }),
      notifications: [notif, ...prev.notifications],
    }));
    if (updatedDoc) {
      persistDoc('complaints', complaintId, updatedDoc as unknown as Record<string, unknown>);
    }
    showToast(`Requested additional work on #${complaintId}.`, 'info');
  };

  const raiseDispute = (
    complaintId: string,
    citizenSummary: string,
    citizenEstimatedPercent?: number,
    citizenPhotoDataUrl?: string,
    citizenPhotoLocation?: string
  ) => {
    let updatedDoc: Complaint | null = null;
    const notif = pushAndPersistNotification({
      targetRoles: ['inspector', 'municipality', 'contractor'],
      title: `Dispute raised - #${complaintId}`,
      message: `Citizen flagged incomplete work: ${citizenSummary}`,
      complaintId,
      type: 'alert',
    });
    setState((prev) => ({
      ...prev,
      complaints: prev.complaints.map((c) => {
        if (c.id !== complaintId) return c;
        updatedDoc = {
          ...c,
          status: 'Disputed',
          inspectionStatus: 'Scheduled',
          dispute: {
            active: true,
            contractorClaimPercent: c.contractorClaimPercent ?? c.progressPercent,
            citizenEstimatedPercent,
            citizenReportSummary: citizenSummary,
            citizenPhotoDataUrl,
            raisedBy: `${getActorName('citizen')} (Citizen)`,
            raisedAt: nowLabel(),
            status: 'Open',
          },
          updates: [
            ...c.updates,
            {
              id: `upd-${Date.now()}`,
              authorRole: 'citizen',
              authorName: getActorName('citizen'),
              authorUid: authUser?.uid,
              message: `Dispute raised (Citizen estimates ~${citizenEstimatedPercent ?? 'incomplete'}%): ${citizenSummary}`,
              timestamp: nowLabel(),
              photoLabels: citizenPhotoDataUrl ? ['Live citizen dispute photo'] : [],
              capturedLive: Boolean(citizenPhotoDataUrl),
              photoDataUrl: citizenPhotoDataUrl,
              photoUrls: citizenPhotoDataUrl ? [citizenPhotoDataUrl] : undefined,
              photoLocations: citizenPhotoLocation ? [citizenPhotoLocation] : undefined,
            },
          ],
        };
        return updatedDoc;
      }),
      notifications: [notif, ...prev.notifications],
    }));
    if (updatedDoc) {
      persistDoc('complaints', complaintId, updatedDoc as unknown as Record<string, unknown>);
    }
    showToast(`Dispute submitted for #${complaintId}. Sent to Inspector and Municipality.`, 'info');
  };

  const submitInspectionReport: CivicContextValue['submitInspectionReport'] = (complaintId, data) => {
    const submittedAt = nowLabel();
    const allUrls =
      data.livePhotoUrls && data.livePhotoUrls.length > 0
        ? data.livePhotoUrls
        : data.livePhotoDataUrl
          ? [data.livePhotoDataUrl]
          : [];
    const newReport: InspectionReport = {
      id: `ins-${Date.now()}`,
      complaintId,
      inspectorName: getActorName('inspector'),
      inspectorUid: authUser?.uid,
      siteVisited: data.siteVisited,
      workConditionChecked: data.workConditionChecked,
      photosUploaded: data.photosUploaded,
      verifiedProgress: data.verifiedProgress,
      finalDecision: data.finalDecision,
      remarks: data.remarks,
      photoCount: Math.max(data.photoCount, allUrls.length),
      livePhotoDataUrl: allUrls[0],
      livePhotoUrls: allUrls.length > 0 ? allUrls : undefined,
      liveLocation: data.liveLocation,
      submittedAt,
    };
    let updatedDoc: Complaint | null = null;
    const notif = pushAndPersistNotification({
      targetRoles: ['municipality', 'citizen', 'contractor'],
      title: `Inspection report submitted - #${complaintId}`,
      message: `${data.finalDecision} (${data.verifiedProgress}% verified).`,
      complaintId,
      type: data.finalDecision.startsWith('Approved') ? 'success' : 'warning',
    });
    setState((prev) => ({
      ...prev,
      inspections: [newReport, ...prev.inspections],
      complaints: prev.complaints.map((c) => {
        if (c.id !== complaintId) return c;
        let nextStatus: ComplaintStatus = c.status;
        if (data.finalDecision.startsWith('Approved')) nextStatus = 'Resolved';
        else if (data.finalDecision.startsWith('Verified')) nextStatus = 'Verified';
        else if (data.finalDecision.startsWith('Work Incomplete')) nextStatus = 'In Progress';
        else if (data.finalDecision.startsWith('Escalated')) nextStatus = 'Disputed';
        const completed = Math.round((data.verifiedProgress / 100) * c.targetValue);
        updatedDoc = {
          ...c,
          status: nextStatus,
          progressPercent: data.verifiedProgress,
          completedValue: completed,
          inspectionStatus: 'Completed',
          inspectionDate: new Date().toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
          dispute: c.dispute
            ? {
                ...c.dispute,
                verifiedPercent: data.verifiedProgress,
                inspectorRecommendation: `${data.finalDecision}: ${data.remarks}`,
                inspectorReportSubmitted: true,
                inspectorLivePhotoDataUrl: allUrls[0] || c.dispute.inspectorLivePhotoDataUrl,
                inspectorLiveLocation: data.liveLocation || `${c.location.address} (${c.location.lat}, ${c.location.lng})`,
                inspectorVerifiedAt: submittedAt,
              }
            : undefined,
          updates: [
            ...c.updates,
            {
              id: `upd-${Date.now()}`,
              authorRole: 'inspector',
              authorName: `${getActorName('inspector')} (Inspector)`,
              authorUid: authUser?.uid,
              message: `${data.finalDecision} - Verified ${data.verifiedProgress}%. ${data.remarks}`,
              percentAfter: data.verifiedProgress,
              timestamp: submittedAt,
              photoLabels:
                allUrls.length > 0
                  ? allUrls.map((_, i) => `Inspector live photo #${i + 1}`)
                  : data.photoCount > 0
                    ? [`${data.photoCount} live inspection photo(s)`]
                    : [],
              capturedLive: allUrls.length > 0,
              photoDataUrl: allUrls[0],
              photoUrls: allUrls.length > 0 ? allUrls : undefined,
              photoLocations:
                data.liveLocations && data.liveLocations.length > 0
                  ? data.liveLocations
                  : data.liveLocation
                    ? [data.liveLocation]
                    : undefined,
            },
          ],
        };
        return updatedDoc;
      }),
      notifications: [notif, ...prev.notifications],
    }));
    persistDoc('inspections', newReport.id, newReport as unknown as Record<string, unknown>, false);
    if (updatedDoc) {
      persistDoc('complaints', complaintId, updatedDoc as unknown as Record<string, unknown>);
    }
    showToast(`Inspection report saved to Firebase for #${complaintId}.`);
  };

  const resolveDispute: CivicContextValue['resolveDispute'] = (
    complaintId,
    action,
    verifiedPercent,
    recommendation,
    livePhotoDataUrl,
    liveLocation
  ) => {
    const submittedAt = nowLabel();
    const targetComp = state.complaints.find((c) => c.id === complaintId);
    const resolvedLocation =
      liveLocation ||
      (targetComp
        ? `${targetComp.location.address} (${targetComp.location.lat}, ${targetComp.location.lng})`
        : 'Site Location');
    const newReport: InspectionReport = {
      id: `ins-dsp-${Date.now()}`,
      complaintId,
      inspectorName: getActorName('inspector'),
      inspectorUid: authUser?.uid,
      siteVisited: true,
      workConditionChecked: true,
      photosUploaded: Boolean(livePhotoDataUrl),
      verifiedProgress: verifiedPercent,
      finalDecision:
        action === 'confirm'
          ? verifiedPercent >= 100
            ? 'Approved - Dispute Resolved'
            : `Verified Dispute - ${verifiedPercent}% Actual Progress`
          : 'Work Incomplete - Contractor Claim Rejected',
      remarks: recommendation,
      submittedAt,
      photoCount: livePhotoDataUrl ? 1 : 0,
      livePhotoDataUrl,
      liveLocation: resolvedLocation,
    };

    let updatedDoc: Complaint | null = null;
    const notif = pushAndPersistNotification({
      targetRoles: ['municipality', 'citizen', 'contractor'],
      title: `Inspector dispute report - #${complaintId}`,
      message: `${getActorName('inspector')} verified ${verifiedPercent}% progress. Ready for Municipality review.`,
      complaintId,
      type: action === 'confirm' ? 'success' : 'alert',
    });

    setState((prev) => ({
      ...prev,
      inspections: [newReport, ...prev.inspections],
      complaints: prev.complaints.map((c) => {
        if (c.id !== complaintId) return c;
        const completed = Math.round((verifiedPercent / 100) * c.targetValue);
        updatedDoc = {
          ...c,
          progressPercent: verifiedPercent,
          completedValue: completed,
          status: action === 'confirm' && verifiedPercent >= 100 ? 'Resolved' : 'In Progress',
          inspectionStatus: 'Completed',
          dispute: c.dispute
            ? {
                ...c.dispute,
                active: false,
                verifiedPercent,
                inspectorRecommendation: recommendation,
                inspectorReportSubmitted: true,
                inspectorLivePhotoDataUrl: livePhotoDataUrl || c.dispute.inspectorLivePhotoDataUrl,
                inspectorLiveLocation: resolvedLocation,
                inspectorVerifiedAt: submittedAt,
                status: action === 'confirm' ? 'Resolved' : 'Rejected',
                resolvedAt: submittedAt,
              }
            : undefined,
          updates: [
            ...c.updates,
            {
              id: `upd-${Date.now()}`,
              authorRole: 'inspector',
              authorName: `${getActorName('inspector')} (Inspector)`,
              authorUid: authUser?.uid,
              message: `Dispute ${action === 'confirm' ? 'verified' : 'claim rejected'}: Progress set to ${verifiedPercent}%. ${recommendation}`,
              timestamp: submittedAt,
              photoLabels: livePhotoDataUrl ? ['Live inspector dispute photo'] : [],
              capturedLive: Boolean(livePhotoDataUrl),
              photoDataUrl: livePhotoDataUrl,
            },
          ],
        };
        return updatedDoc;
      }),
      notifications: [notif, ...prev.notifications],
    }));
    persistDoc('inspections', newReport.id, newReport as unknown as Record<string, unknown>, false);
    if (updatedDoc) {
      persistDoc('complaints', complaintId, updatedDoc as unknown as Record<string, unknown>);
    }
    showToast(`Inspector report saved & sent to Municipality for #${complaintId}.`);
  };

  const addFeedback = (complaintId: string, rating: number, comment: string, submittedBy: string) => {
    const comp = state.complaints.find((c) => c.id === complaintId);
    const fb: FeedbackItem = {
      id: `fb-${Date.now()}`,
      complaintId,
      complaintTitle: comp?.title || complaintId,
      rating,
      comment,
      submittedBy,
      submittedByUid: authUser?.uid,
      submittedAt: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    };
    const notif = pushAndPersistNotification({
      targetRoles: ['municipality', 'contractor'],
      title: `New citizen feedback (${rating}/5)`,
      message: `Feedback submitted for #${complaintId}: "${comment.slice(0, 60)}"`,
      complaintId,
      type: 'info',
    });
    setState((prev) => ({
      ...prev,
      feedback: [fb, ...prev.feedback],
      notifications: [notif, ...prev.notifications],
    }));
    persistDoc('feedback', fb.id, fb as unknown as Record<string, unknown>, false);
    showToast('Thank you! Your feedback has been saved to Firebase.');
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
    if (auth.currentUser) {
      updateDoc(doc(db, 'notifications', id), { read: true }).catch(() => {});
    }
  };

  const markAllNotificationsRead = (role: PortalRole) => {
    const idsToUpdate = state.notifications
      .filter((n) => n.targetRoles.includes(role) && !n.read)
      .map((n) => n.id);
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.targetRoles.includes(role) ? { ...n, read: true } : n
      ),
    }));
    if (auth.currentUser && idsToUpdate.length > 0) {
      const batch = writeBatch(db);
      idsToUpdate.forEach((id) => batch.update(doc(db, 'notifications', id), { read: true }));
      batch.commit().catch(() => {});
    }
    showToast('All notifications marked as read.', 'info');
  };

  const updateUserProfile = (role: PortalRole, partial: Partial<UserProfile>) => {
    setState((prev) => ({
      ...prev,
      users: { ...prev.users, [role]: { ...prev.users[role], ...partial } },
    }));
    if (auth.currentUser) {
      const nextProfile: UserProfile = {
        ...(authProfile || state.users[role]),
        ...partial,
        uid: auth.currentUser.uid,
        role: authProfile?.role || role,
      };
      setAuthProfile(nextProfile);
      persistDoc('users', auth.currentUser.uid, nextProfile as unknown as Record<string, unknown>);
    }
    showToast('Profile saved to Firebase successfully.');
  };

  const updateSettings = (partial: Partial<MunicipalSettings>) => {
    setState((prev) => {
      const next = { ...prev.settings, ...partial };
      persistDoc('settings', 'municipality', next as unknown as Record<string, unknown>);
      return { ...prev, settings: next };
    });
    showToast('Municipal settings updated.');
  };

  const restoreSampleDispute = () => {
    const sample = SEED_COMPLAINTS.find((c) => c.id === 'URB-1021');
    if (!sample) return;
    const notif = pushAndPersistNotification({
      targetRoles: ['municipality', 'inspector'],
      title: `Active dispute reopened - #${sample.id}`,
      message: 'College Road pothole repair claim (100% vs 50%) is ready for Inspector review.',
      complaintId: sample.id,
      type: 'alert',
    });
    setState((prev) => {
      const exists = prev.complaints.some((c) => c.id === sample.id);
      const nextComplaints = exists
        ? prev.complaints.map((c) => (c.id === sample.id ? { ...sample } : c))
        : [{ ...sample }, ...prev.complaints];
      return {
        ...prev,
        complaints: nextComplaints,
        notifications: [notif, ...prev.notifications],
      };
    });
    persistDoc('complaints', sample.id, sample as unknown as Record<string, unknown>, false);
    showToast('Restored active dispute #URB-1021 for review.', 'info');
  };

  const resetDemoData = () => {
    const fresh: PersistedState = {
      complaints: SEED_COMPLAINTS,
      notifications: SEED_NOTIFICATIONS,
      feedback: SEED_FEEDBACK,
      inspections: SEED_INSPECTIONS,
      users: SEED_USERS as Record<PortalRole, UserProfile>,
      settings: SEED_SETTINGS,
      language: state.language,
    };
    setState(fresh);
    localStorage.removeItem(STORAGE_KEY);
    if (auth.currentUser) {
      seedSampleDataToFirebase();
    } else {
      showToast('Demo records restored to defaults.', 'info');
    }
  };

  return (
    <CivicContext.Provider
      value={{
        complaints: state.complaints,
        contractors: SEED_CONTRACTORS,
        inspectors: SEED_INSPECTORS,
        notifications: state.notifications,
        feedback: state.feedback,
        inspections: state.inspections,
        users: state.users,
        settings: state.settings,
        language: state.language,
        setLanguage,
        authUser,
        authReady,
        authProfile,
        firebaseConnected,
        firebasePermissionWarning,
        signUpWithEmail,
        signInWithEmail,
        signInWithGoogle,
        sendPasswordReset,
        signOutUser,
        seedSampleDataToFirebase,
        toast,
        clearToast: () => setToast(null),
        showToast,
        addComplaint,
        updateComplaintStatus,
        assignContractor,
        assignInspector,
        sendToDisputeInspection,
        submitContractorProgress,
        saveAIAssessment,
        approveWork,
        requestMoreWork,
        raiseDispute,
        submitInspectionReport,
        resolveDispute,
        addFeedback,
        markNotificationRead,
        markAllNotificationsRead,
        updateUserProfile,
        updateSettings,
        restoreSampleDispute,
        resetDemoData,
      }}
    >
      {children}
    </CivicContext.Provider>
  );
};

export function useCivic() {
  const ctx = useContext(CivicContext);
  if (!ctx) throw new Error('useCivic must be used inside CivicProvider');
  return ctx;
}
