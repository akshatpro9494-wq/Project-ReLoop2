import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { isFirebaseConfigured } from '../lib/firebaseConfig';
import {
  formatFirebaseAuthError,
  handleFirestoreError,
  OperationType,
  type AuthErrorDetail,
} from '../lib/firebaseErrors';
import {
  DEMO_EVENTS_BY_REQUEST,
  DEMO_LISTINGS,
  DEMO_NOTIFICATIONS,
  DEMO_PARTNERS,
  DEMO_PICKUP_REQUESTS,
} from '../lib/demoData';
import { clearAllLocalDrafts } from '../lib/drafts';
import { canTransitionCollectionState, generateCollectionRefCode } from '../lib/lifecycle';
import { canTransitionPaymentStatus, isValidUpiId, maskUpiId } from '../lib/payments';
import { deletePersistedImage, setActiveStorageProvider } from '../lib/storage';
import { TRANSLATIONS, type TranslationBundle } from '../i18n/translations';
import type {
  AppNotification,
  AppOperationalConfig,
  AuditLog,
  CollectionStatus,
  Dispute,
  IndicativeRate,
  Language,
  Listing,
  OrganizationType,
  Partner,
  PartnerPrivateContact,
  PayoutAuthorization,
  PaymentMethod,
  PaymentStatus,
  PickupEvent,
  PickupRequest,
  PrivateUserProfile,
  ProcessingOutcome,
  SavedAddress,
  ServiceCategory,
  StaffMember,
  UserProfile,
  UserRole,
} from '../types/domain';

let firebase: typeof import('../lib/firebase');
let firestore: typeof import('firebase/firestore');
let authApi: typeof import('firebase/auth');

let firebaseLoad: Promise<void> | undefined;
function loadFirebase() {
  firebaseLoad ??= Promise.all([
    import('../lib/firebase'),
    import('firebase/firestore'),
    import('firebase/auth'),
  ])
    .then(([services, data, identity]) => {
      firebase = services;
      firestore = data;
      authApi = identity;
    })
    .catch((error: unknown) => {
      firebaseLoad = undefined;
      throw error;
    });
  return firebaseLoad;
}

export interface PartnerApplicationInput {
  name: string;
  organizationType: OrganizationType;
  categories: ServiceCategory[];
  serviceZones: string[];
  description: string;
  registrationNumber?: string;
  contactEmail: string;
  contactPhone: string;
  proposedUpiVpa?: string;
  proposedUpiName?: string;
  notes?: string;
  indicativePricing?: IndicativeRate[];
}

interface ReLoopContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  t: TranslationBundle;
  firebaseUser: User | null;
  authLoading: boolean;
  authError: AuthErrorDetail | null;
  clearAuthError: () => void;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  userProfile: UserProfile | null;
  privateProfile: PrivateUserProfile | null;
  effectiveRole: UserRole;
  staffPartnerId: string | null;
  staffMembers: StaffMember[];
  demoMode: boolean;
  demoPortalRole: UserRole;
  setDemoPortalRole: (role: UserRole) => void;
  operationalConfig: AppOperationalConfig;
  partners: Partner[];
  partnerContactsById: Record<string, PartnerPrivateContact>;
  listings: Listing[];
  pickupRequests: PickupRequest[];
  eventsByRequest: Record<string, PickupEvent[]>;
  payoutAuthorizationsByRequest: Record<string, PayoutAuthorization | null>;
  savedAddresses: SavedAddress[];
  savedListingIds: string[];
  toggleSavedListing: (listingId: string) => void;
  notifications: AppNotification[];
  disputes: Dispute[];
  auditLogs: AuditLog[];
  createListing: (
    input: Omit<Listing, 'id' | 'ownerUid' | 'availability' | 'status' | 'isDemoData' | 'createdAt' | 'updatedAt'>,
    listingId: string
  ) => Promise<Listing>;
  editListing: (
    listingId: string,
    changes: Pick<Listing, 'title' | 'description'> & { imageUrls?: string[] }
  ) => Promise<void>;
  updateListingAvailability: (listingId: string, availability: Listing['availability']) => Promise<void>;
  deleteListing: (listingId: string) => Promise<void>;
  createPickupRequest: (input: {
    serviceCategory: PickupRequest['serviceCategory'];
    materialCategory: string;
    itemTitle: string;
    itemDescription?: string;
    condition?: PickupRequest['condition'];
    estimatedWeightKg?: number;
    unitCount?: number;
    indicativePricePaise: number;
    partnerId: string;
    slotDate: string;
    slotWindow: string;
    paymentDirection: PickupRequest['paymentDirection'];
    paymentMethod: PaymentMethod;
    photoUrls: string[];
    idempotencyKey: string;
    location: {
      city: string;
      locality: string;
      street: string;
      building?: string;
      landmark?: string;
      instructions?: string;
      lat?: number;
      lng?: number;
      accuracyMeters?: number;
      sourceMode: 'geolocation' | 'map_pin' | 'manual';
    };
  }) => Promise<PickupRequest>;
  transitionPickupStatus: (params: {
    requestId: string;
    toStatus: CollectionStatus;
    note?: string;
    collectorUid?: string;
    actualWeightKg?: number;
    unitCount?: number;
    proposedPricePaise?: number;
    finalPricePaise?: number;
    outcome?: ProcessingOutcome;
    slotDate?: string;
    slotWindow?: string;
  }) => Promise<void>;
  reschedulePickup: (requestId: string, slotDate: string, slotWindow: string) => Promise<void>;
  updatePickupPayment: (params: {
    requestId: string;
    paymentStatus: PaymentStatus;
    externalPaymentRef?: string;
    note?: string;
  }) => Promise<void>;
  loadPayoutAuthorization: (requestId: string) => Promise<PayoutAuthorization | null>;
  grantPayoutConsent: (requestId: string) => Promise<PayoutAuthorization>;
  revokePayoutConsent: (requestId: string) => Promise<void>;
  savePayoutProfile: (input: {
    upiId: string;
    accountHolderName: string;
    preferredPayoutMethod: 'upi' | 'cash_on_pickup';
  }) => Promise<void>;
  removePayoutUpi: () => Promise<void>;
  saveAddress: (input: Omit<SavedAddress, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<SavedAddress>;
  deleteAddress: (addressId: string) => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  createDispute: (input: { requestId: string; reasonCode: Dispute['reasonCode']; description: string }) => Promise<void>;
  resolveDispute: (disputeId: string, resolutionNote: string, status: 'resolved' | 'rejected') => Promise<void>;
  submitPartnerApplication: (input: PartnerApplicationInput) => Promise<Partner>;
  verifyPartnerAdmin: (
    partnerId: string,
    verified: boolean,
    options?: { confirmedUpiVpa?: string; confirmedUpiName?: string; provisionOwnerStaff?: boolean }
  ) => Promise<void>;
  updateOperationalSettings: (patch: {
    liveListingsEnabled: boolean;
    liveCollectionsEnabled: boolean;
    externalUpiEnabled: boolean;
    confirmedUpiVpa: string;
    confirmedUpiName: string;
    confirmedUpiPartnerId: string;
  }) => Promise<void>;
  provisionStaffMember: (input: Omit<StaffMember, 'updatedAt'>) => Promise<void>;
  moderateListingAdmin: (listingId: string, status: Listing['status']) => Promise<void>;
  updatePartnerConfig: (
    partnerId: string,
    patch: Partial<Pick<Partner, 'available' | 'indicativePricing' | 'serviceZones' | 'description'>>
  ) => Promise<void>;
}

const ReLoopContext = createContext<ReLoopContextValue | null>(null);

const DEFAULT_CONFIG: AppOperationalConfig = {
  id: 'operational',
  mode: import.meta.env.VITE_APP_MODE === 'live' ? 'live' : 'demo',
  liveListingsEnabled: import.meta.env.VITE_ENABLE_LIVE_LISTINGS === 'true',
  liveCollectionsEnabled: import.meta.env.VITE_ENABLE_LIVE_COLLECTIONS === 'true',
  externalUpiEnabled: import.meta.env.VITE_ENABLE_EXTERNAL_UPI === 'true',
  confirmedUpiVpa: import.meta.env.VITE_CONFIRMED_UPI_VPA || '',
  confirmedUpiName: import.meta.env.VITE_CONFIRMED_UPI_NAME || '',
  confirmedUpiPartnerId: import.meta.env.VITE_CONFIRMED_UPI_PARTNER_ID || '',
  storageProvider: (import.meta.env.VITE_STORAGE_PROVIDER as 'firebase' | 'supabase' | 'demo_local') || 'firebase',
  geminiConfigured: false,
  updatedAt: new Date().toISOString(),
};

function makeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}_${rand}`;
}

export const ReLoopProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('reloop_lang');
      return saved === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });

  const languageRef = useRef(lang);
  useEffect(() => {
    languageRef.current = lang;
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      localStorage.setItem('reloop_lang', next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<AuthErrorDetail | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [privateProfile, setPrivateProfile] = useState<PrivateUserProfile | null>(null);
  const [staffPartnerId, setStaffPartnerId] = useState<string | null>(null);
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);
  const [authoritativeRole, setAuthoritativeRole] = useState<UserRole>('citizen');
  const [demoPortalRole, setFixtureRole] = useState<UserRole>('citizen');
  const setDemoPortalRole = useCallback((role: UserRole) => {
    if (__RELOOP_FIXTURES__) setFixtureRole(role);
  }, []);
  const [operationalConfig, setOperationalConfig] = useState<AppOperationalConfig>(DEFAULT_CONFIG);

  const [partners, setPartners] = useState<Partner[]>(__RELOOP_FIXTURES__ ? DEMO_PARTNERS : []);
  const [partnerContactsById, setPartnerContactsById] = useState<Record<string, PartnerPrivateContact>>({});
  const [listings, setListings] = useState<Listing[]>(__RELOOP_FIXTURES__ ? DEMO_LISTINGS : []);
  const [pickupRequests, setPickupRequests] = useState<PickupRequest[]>(
    __RELOOP_FIXTURES__ ? DEMO_PICKUP_REQUESTS : []
  );
  const [eventsByRequest, setEventsByRequest] = useState<Record<string, PickupEvent[]>>(
    __RELOOP_FIXTURES__ ? DEMO_EVENTS_BY_REQUEST : {}
  );
  const [payoutAuthorizationsByRequest, setPayoutAuthorizationsByRequest] = useState<
    Record<string, PayoutAuthorization | null>
  >({});
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [savedListingIds, setSavedListingIds] = useState<string[]>(() => {
    if (!__RELOOP_FIXTURES__) return [];
    try {
      const raw = localStorage.getItem('reloop_saved_listings');
      return raw ? (JSON.parse(raw) as string[]) : ['demo-listing-brass-lamp'];
    } catch {
      return [];
    }
  });
  const [notifications, setNotifications] = useState<AppNotification[]>(
    __RELOOP_FIXTURES__ ? DEMO_NOTIFICATIONS : []
  );
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const demoAudit: AuditLog[] = __RELOOP_FIXTURES__
    ? [
        {
          id: 'demo-audit-1',
          actorUid: 'demo-admin',
          action: 'DEMO_ENV_INITIALIZED',
          targetType: 'system',
          targetId: 'jabalpur-demo',
          summary: 'Initialized isolated Jabalpur demonstration catalog with synthetic partners and listings.',
          createdAt: '2026-12-01T08:00:00Z',
        },
      ]
    : [];
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(demoAudit);

  const demoMode = __RELOOP_FIXTURES__ && !firebaseUser;
  const effectiveRole: UserRole = __RELOOP_FIXTURES__ && demoMode ? demoPortalRole : authoritativeRole;

  // Fetch /api/health + Firestore /settings/operational to synchronize server and admin flags
  const syncOperationalSettings = useCallback(async () => {
    if (!isFirebaseConfigured || __RELOOP_FIXTURES__) return;
    try {
      await loadFirebase();
      const snap = await firestore.getDoc(firestore.doc(firebase.db, 'settings', 'operational'));
      if (!snap.exists()) return;
      const d = snap.data() as Record<string, unknown>;
      setOperationalConfig((prev) => ({
        ...prev,
        liveListingsEnabled:
          typeof d.liveListingsEnabled === 'boolean' ? d.liveListingsEnabled : prev.liveListingsEnabled,
        liveCollectionsEnabled:
          typeof d.liveCollectionsEnabled === 'boolean'
            ? d.liveCollectionsEnabled
            : prev.liveCollectionsEnabled,
        externalUpiEnabled:
          typeof d.externalUpiEnabled === 'boolean' ? d.externalUpiEnabled : prev.externalUpiEnabled,
        confirmedUpiVpa: typeof d.confirmedUpiVpa === 'string' ? d.confirmedUpiVpa : prev.confirmedUpiVpa,
        confirmedUpiName: typeof d.confirmedUpiName === 'string' ? d.confirmedUpiName : prev.confirmedUpiName,
        confirmedUpiPartnerId:
          typeof d.confirmedUpiPartnerId === 'string' ? d.confirmedUpiPartnerId : prev.confirmedUpiPartnerId,
        mode:
          d.liveListingsEnabled === true || d.liveCollectionsEnabled === true ? 'live' : prev.mode,
        updatedAt:
          d.updatedAt instanceof firestore.Timestamp
            ? d.updatedAt.toDate().toISOString()
            : typeof d.updatedAt === 'string'
              ? d.updatedAt
              : prev.updatedAt,
      }));
    } catch {
      // /settings/operational may not be seeded yet; keep defaults cleanly
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.readiness) return;
        const provider =
          data.readiness.storageProvider === 'supabase' || data.readiness.storageProvider === 'firebase'
            ? data.readiness.storageProvider
            : 'disabled';
        setActiveStorageProvider(provider);
        setOperationalConfig((prev) => ({
          ...prev,
          geminiConfigured: Boolean(data.readiness.geminiConfigured),
          storageProvider: provider === 'disabled' ? prev.storageProvider : provider,
          liveListingsEnabled: prev.liveListingsEnabled || Boolean(data.readiness.liveListingsEnabled),
          liveCollectionsEnabled:
            prev.liveCollectionsEnabled || Boolean(data.readiness.liveCollectionsEnabled),
          externalUpiEnabled: prev.externalUpiEnabled || Boolean(data.readiness.externalUpiConfigured),
        }));
      })
      .catch(() => {
        // Non-blocking health check
      });
    void syncOperationalSettings();
    return () => {
      active = false;
    };
  }, [syncOperationalSettings]);

  function normalizeRecord<T>(data: Record<string, unknown>): T {
    const normalized = { ...data };
    for (const field of ['createdAt', 'updatedAt', 'grantedAt']) {
      const value = normalized[field];
      if (value instanceof firestore.Timestamp) normalized[field] = value.toDate().toISOString();
    }
    return normalized as T;
  }

  const syncUserFirestoreState = useCallback(
    async (user: User, isCurrent: () => boolean) => {
      const uid = user.uid;
      const nowIso = new Date().toISOString();

      await syncOperationalSettings();
      if (!isCurrent()) return;

      // 1. Check authoritative role docs (/admins/{uid} & /staff/{uid})
      let resolvedRole: UserRole = 'citizen';
      let assignedPartner: string | null = null;
      try {
        const adminSnap = await firestore.getDoc(firestore.doc(firebase.db, 'admins', uid));
        if (adminSnap.exists()) {
          resolvedRole = 'admin';
        } else {
          const staffSnap = await firestore.getDoc(firestore.doc(firebase.db, 'staff', uid));
          if (staffSnap.exists() && staffSnap.data()?.active === true) {
            const r = staffSnap.data()?.role;
            const partnerId = staffSnap.data().partnerId;
            if ((r === 'collector' || r === 'partner') && typeof partnerId === 'string' && partnerId) {
              assignedPartner = partnerId;
              resolvedRole = r;
            }
          }
        }
      } catch {
        resolvedRole = 'citizen';
      }
      if (!isCurrent()) return;
      setAuthoritativeRole(resolvedRole);
      setStaffPartnerId(assignedPartner);

      // 2. Load or initialize /users/{uid}
      const userRef = firestore.doc(firebase.db, 'users', uid);
      try {
        const snap = await firestore.getDoc(userRef);
        if (!snap.exists()) {
          const initialProfile: UserProfile = {
            uid,
            displayName: user.displayName || 'ReLoop Citizen',
            photoUrl: user.photoURL || undefined,
            role: 'citizen',
            preferredLanguage: languageRef.current,
            totalCollectedKg: 0,
            totalRecycledKg: 0,
            completedCollections: 0,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          await firestore.setDoc(userRef, {
            ...initialProfile,
            createdAt: firestore.serverTimestamp(),
            updatedAt: firestore.serverTimestamp(),
          });
          if (isCurrent()) setUserProfile(initialProfile);
        } else {
          const data = snap.data() as Record<string, unknown>;
          if (isCurrent()) {
            setUserProfile({
              uid,
              displayName: String(data.displayName || user.displayName || 'ReLoop Citizen'),
              photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : undefined,
              role: resolvedRole,
              preferredLanguage: data.preferredLanguage === 'hi' ? 'hi' : 'en',
              totalCollectedKg: typeof data.totalCollectedKg === 'number' ? data.totalCollectedKg : 0,
              totalRecycledKg: typeof data.totalRecycledKg === 'number' ? data.totalRecycledKg : 0,
              completedCollections:
                typeof data.completedCollections === 'number' ? data.completedCollections : 0,
              createdAt:
                data.createdAt instanceof firestore.Timestamp ? data.createdAt.toDate().toISOString() : nowIso,
              updatedAt:
                data.updatedAt instanceof firestore.Timestamp ? data.updatedAt.toDate().toISOString() : nowIso,
            });
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }

      // 3. Load private profile (/users/{uid}/private/profile)
      const privRef = firestore.doc(firebase.db, 'users', uid, 'private', 'profile');
      try {
        const privSnap = await firestore.getDoc(privRef);
        if (!privSnap.exists()) {
          const initialPriv: PrivateUserProfile = {
            uid,
            email: user.email || undefined,
            preferredPayoutMethod: 'upi',
            updatedAt: nowIso,
          };
          await firestore.setDoc(privRef, {
            uid,
            ...(user.email ? { email: user.email } : {}),
            preferredPayoutMethod: 'upi',
            updatedAt: firestore.serverTimestamp(),
          });
          if (isCurrent()) setPrivateProfile(initialPriv);
        } else {
          const d = privSnap.data() as Record<string, unknown>;
          if (isCurrent()) {
            setPrivateProfile({
              uid,
              email: typeof d.email === 'string' ? d.email : undefined,
              phone: typeof d.phone === 'string' ? d.phone : undefined,
              upiId: typeof d.upiId === 'string' ? d.upiId : undefined,
              maskedUpiId: typeof d.maskedUpiId === 'string' ? d.maskedUpiId : undefined,
              accountHolderName: typeof d.accountHolderName === 'string' ? d.accountHolderName : undefined,
              preferredPayoutMethod:
                d.preferredPayoutMethod === 'cash_on_pickup' ? 'cash_on_pickup' : 'upi',
              updatedAt:
                d.updatedAt instanceof firestore.Timestamp ? d.updatedAt.toDate().toISOString() : nowIso,
            });
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}/private/profile`);
      }

      // 4. Load saved addresses
      try {
        const addrSnap = await firestore.getDocs(
          firestore.query(firestore.collection(firebase.db, 'users', uid, 'savedAddresses'), firestore.limit(20))
        );
        if (isCurrent()) setSavedAddresses(addrSnap.docs.map((d) => normalizeRecord<SavedAddress>(d.data())));
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/savedAddresses`);
      }

      // 5. Independent collection reads
      const { collection, doc, getDoc, getDocs, limit, orderBy, query, where } = firestore;
      const { db } = firebase;
      const isAdmin = resolvedRole === 'admin';
      const pickupFilters = isAdmin
        ? []
        : assignedPartner
          ? [where('partnerId', '==', assignedPartner)]
          : [where('citizenUid', '==', uid)];

      const requests = getDocs(
        query(collection(db, 'pickupRequests'), ...pickupFilters, orderBy('createdAt', 'desc'), limit(30))
      );
      const directory = getDocs(
        query(
          collection(db, 'partners'),
          where('isDemoData', '==', false),
          ...(isAdmin ? [] : [where('verified', '==', true)]),
          limit(50)
        )
      );
      const myPartnerApps = isAdmin
        ? Promise.resolve(null)
        : getDocs(query(collection(db, 'partners'), where('ownerUid', '==', uid), limit(10)));
      const catalog = getDocs(
        query(
          collection(db, 'listings'),
          where('isDemoData', '==', false),
          ...(isAdmin ? [] : [where('status', '==', 'active')]),
          limit(50)
        )
      );
      const myListings = isAdmin
        ? Promise.resolve(null)
        : getDocs(query(collection(db, 'listings'), where('ownerUid', '==', uid), limit(30)));
      const saves = getDocs(query(collection(db, 'users', uid, 'savedListings'), limit(100)));
      const inbox = getDocs(
        query(collection(db, 'notifications'), where('userId', '==', uid), orderBy('createdAt', 'desc'), limit(25))
      );
      const issues = getDocs(
        query(collection(db, 'disputes'), ...(isAdmin ? [] : [where('reporterUid', '==', uid)]), limit(30))
      );
      const audit = isAdmin
        ? getDocs(query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(50)))
        : Promise.resolve(null);
      const staffQuery = isAdmin
        ? getDocs(query(collection(db, 'staff'), limit(100)))
        : resolvedRole === 'partner' && assignedPartner
          ? getDocs(query(collection(db, 'staff'), where('partnerId', '==', assignedPartner), limit(50)))
          : Promise.resolve(null);

      const [
        requestResult,
        directoryResult,
        myPartnersResult,
        catalogResult,
        myListingsResult,
        inboxResult,
        issueResult,
        auditResult,
        savesResult,
        staffResult,
      ] = await Promise.allSettled([
        requests,
        directory,
        myPartnerApps,
        catalog,
        myListings,
        inbox,
        issues,
        audit,
        saves,
        staffQuery,
      ]);
      if (!isCurrent()) return;

      const partnerMap = new Map<string, Partner>();
      if (directoryResult.status === 'fulfilled') {
        for (const snapshot of directoryResult.value.docs) {
          const p = normalizeRecord<Partner>(snapshot.data());
          if (!p.isDemoData) partnerMap.set(p.id, { ...p, indicativePricing: p.indicativePricing ?? [] });
        }
      }
      if (myPartnersResult.status === 'fulfilled' && myPartnersResult.value) {
        for (const snapshot of myPartnersResult.value.docs) {
          const p = normalizeRecord<Partner>(snapshot.data());
          if (!p.isDemoData) partnerMap.set(p.id, { ...p, indicativePricing: p.indicativePricing ?? [] });
        }
      }
      if (partnerMap.size > 0 || directoryResult.status === 'fulfilled') {
        setPartners(Array.from(partnerMap.values()));
      }

      if (isAdmin && partnerMap.size > 0) {
        const contactEntries = await Promise.all(
          Array.from(partnerMap.keys()).map(async (pid) => {
            try {
              const cSnap = await getDoc(doc(db, 'partners', pid, 'private', 'contact'));
              return cSnap.exists()
                ? ([pid, normalizeRecord<PartnerPrivateContact>(cSnap.data())] as const)
                : null;
            } catch {
              return null;
            }
          })
        );
        if (isCurrent()) {
          const nextContacts: Record<string, PartnerPrivateContact> = {};
          for (const item of contactEntries) {
            if (item) nextContacts[item[0]] = item[1];
          }
          setPartnerContactsById(nextContacts);
        }
      }

      const listingMap = new Map<string, Listing>();
      if (catalogResult.status === 'fulfilled') {
        for (const snapshot of catalogResult.value.docs) {
          const l = normalizeRecord<Listing>(snapshot.data());
          if (!l.isDemoData) listingMap.set(l.id, l);
        }
      }
      if (myListingsResult.status === 'fulfilled' && myListingsResult.value) {
        for (const snapshot of myListingsResult.value.docs) {
          const l = normalizeRecord<Listing>(snapshot.data());
          if (!l.isDemoData) listingMap.set(l.id, l);
        }
      }
      if (listingMap.size > 0 || catalogResult.status === 'fulfilled') {
        setListings(Array.from(listingMap.values()));
      }

      if (savesResult.status === 'fulfilled') {
        setSavedListingIds(savesResult.value.docs.map((snapshot) => snapshot.id));
      }
      if (inboxResult.status === 'fulfilled') {
        setNotifications(inboxResult.value.docs.map((snapshot) => normalizeRecord<AppNotification>(snapshot.data())));
      }
      if (issueResult.status === 'fulfilled') {
        setDisputes(issueResult.value.docs.map((snapshot) => normalizeRecord<Dispute>(snapshot.data())));
      }
      if (auditResult.status === 'fulfilled' && auditResult.value) {
        setAuditLogs(auditResult.value.docs.map((snapshot) => normalizeRecord<AuditLog>(snapshot.data())));
      }
      if (staffResult.status === 'fulfilled' && staffResult.value) {
        setStaffMembers(staffResult.value.docs.map((snapshot) => normalizeRecord<StaffMember>(snapshot.data())));
      }

      if (requestResult.status === 'fulfilled') {
        const live = requestResult.value.docs
          .map((snapshot) => normalizeRecord<PickupRequest>(snapshot.data()))
          .filter((request) => !request.isDemoData);
        setPickupRequests(live);
        const details = await Promise.all(
          live.map(async (request) => {
            const canReadLocation = isAdmin || request.citizenUid === uid || request.collectorUid === uid;
            const canReadPayout =
              request.paymentDirection === 'partner_pays' &&
              request.paymentMethod === 'upi' &&
              (isAdmin || request.citizenUid === uid || (resolvedRole === 'partner' && assignedPartner === request.partnerId));
            const [location, history, payoutAuth] = await Promise.allSettled([
              canReadLocation
                ? getDoc(doc(db, 'pickupRequests', request.id, 'privateLocation', 'details'))
                : Promise.resolve(null),
              getDocs(query(collection(db, 'pickupRequests', request.id, 'events'), orderBy('createdAt', 'asc'), limit(50))),
              canReadPayout
                ? getDoc(doc(db, 'pickupRequests', request.id, 'payoutAuthorization', 'details'))
                : Promise.resolve(null),
            ]);
            const snapshot = location.status === 'fulfilled' ? location.value : null;
            const payoutSnap = payoutAuth.status === 'fulfilled' ? payoutAuth.value : null;
            return {
              request,
              location: snapshot?.exists() ? normalizeRecord<PickupRequest['privateLocation']>(snapshot.data()) : undefined,
              events: history.status === 'fulfilled' ? history.value.docs.map((entry) => normalizeRecord<PickupEvent>(entry.data())) : [],
              payout: payoutSnap?.exists() ? normalizeRecord<PayoutAuthorization>(payoutSnap.data()) : null,
            };
          })
        );
        if (!isCurrent()) return;
        setPickupRequests((current) =>
          current.map((request) => {
            const loaded = details.find((detail) => detail.request.id === request.id);
            return loaded?.location ? { ...request, privateLocation: loaded.location } : request;
          })
        );
        setEventsByRequest((current) => ({
          ...Object.fromEntries(details.map((detail) => [detail.request.id, detail.events])),
          ...current,
        }));
        setPayoutAuthorizationsByRequest(
          Object.fromEntries(details.map((detail) => [detail.request.id, detail.payout]))
        );
      }
    },
    [syncOperationalSettings]
  );

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setAuthLoading(false);
      return;
    }
    let generation = 0;
    let disposed = false;
    let unsubscribe: (() => void) | undefined;
    function onUser(user: User | null) {
      const attempt = ++generation;
      const isCurrent = () => attempt === generation;
      setFirebaseUser(user);
      setUserProfile(null);
      setPrivateProfile(null);
      setAuthoritativeRole('citizen');
      setStaffPartnerId(null);
      setStaffMembers([]);
      setPartnerContactsById({});
      setPayoutAuthorizationsByRequest({});
      setPartners(__RELOOP_FIXTURES__ && !user ? DEMO_PARTNERS : []);
      setListings(__RELOOP_FIXTURES__ && !user ? DEMO_LISTINGS : []);
      setPickupRequests(__RELOOP_FIXTURES__ && !user ? DEMO_PICKUP_REQUESTS : []);
      setEventsByRequest(__RELOOP_FIXTURES__ && !user ? DEMO_EVENTS_BY_REQUEST : {});
      setNotifications(__RELOOP_FIXTURES__ && !user ? DEMO_NOTIFICATIONS : []);
      setSavedAddresses([]);
      if (!__RELOOP_FIXTURES__) setSavedListingIds([]);
      setDisputes([]);
      setAuditLogs(user ? [] : demoAudit);
      setAuthLoading(Boolean(user));
      if (!user && !__RELOOP_FIXTURES__) {
        const { collection, getDocs, limit, query, where } = firestore;
        const { db } = firebase;
        void Promise.allSettled([
          getDocs(query(collection(db, 'partners'), where('verified', '==', true), where('isDemoData', '==', false), limit(50))),
          getDocs(query(collection(db, 'listings'), where('status', '==', 'active'), where('isDemoData', '==', false), limit(50))),
        ]).then(([directory, catalog]) => {
          if (!isCurrent()) return;
          if (directory.status === 'fulfilled') {
            setPartners(
              directory.value.docs.map((snapshot) => {
                const partner = normalizeRecord<Partner>(snapshot.data());
                return { ...partner, indicativePricing: partner.indicativePricing ?? [] };
              })
            );
          }
          if (catalog.status === 'fulfilled') {
            setListings(catalog.value.docs.map((snapshot) => normalizeRecord<Listing>(snapshot.data())));
          }
        });
      }
      if (user) {
        void syncUserFirestoreState(user, isCurrent)
          .catch((error: unknown) => {
            if (isCurrent()) setAuthError({ code: 'profile/load-failed', message: String(error) });
          })
          .finally(() => {
            if (isCurrent()) setAuthLoading(false);
          });
      }
    }
    void loadFirebase()
      .then(() => {
        const auth = firebase.auth;
        if (!disposed && auth) unsubscribe = authApi.onAuthStateChanged(auth, onUser);
      })
      .catch((error: unknown) => {
        if (disposed) return;
        setAuthError(formatFirebaseAuthError(error));
        setAuthLoading(false);
      });
    return () => {
      disposed = true;
      generation++;
      unsubscribe?.();
    };
  }, [syncUserFirestoreState]);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const signIn = useCallback(async () => {
    setAuthError(null);
    try {
      if (!isFirebaseConfigured) throw new Error('Google sign-in requires a configured Firebase project.');
      await loadFirebase();
      await firebase.signInWithGoogle();
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
      throw err;
    }
  }, []);

  const signOut = useCallback(async () => {
    if (firebase) await firebase.signOutFirebase();
    await clearAllLocalDrafts();
    if (__RELOOP_FIXTURES__) setFixtureRole('citizen');
  }, []);

  const deleteAccount = useCallback(async () => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      await firebase.reauthenticateAccount(firebaseUser);
      const { db } = firebase;
      for (const name of ['savedAddresses', 'savedListings']) {
        const colRef = firestore.collection(db, 'users', uid, name);
        while (true) {
          const page = await firestore.getDocsFromServer(firestore.query(colRef, firestore.limit(200)));
          if (page.empty) break;
          const batch = firestore.writeBatch(db);
          for (const entry of page.docs) batch.delete(entry.ref);
          await batch.commit();
        }
      }
      const batch = firestore.writeBatch(db);
      batch.delete(firestore.doc(db, 'users', uid, 'private', 'profile'));
      batch.delete(firestore.doc(db, 'users', uid));
      await batch.commit();
      await clearAllLocalDrafts();
      await authApi.deleteUser(firebaseUser);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
    }
  }, [firebaseUser]);

  function requireAccount(user: User | null) {
    if (!__RELOOP_FIXTURES__ && (!user || !user.emailVerified || firebase.auth?.currentUser?.uid !== user.uid)) {
      throw new Error('Sign in with a verified Google account to continue.');
    }
  }

  const toggleSavedListing = useCallback(
    (listingId: string) => {
      if (__RELOOP_FIXTURES__ && !firebaseUser) {
        setSavedListingIds((previous) => {
          const next = previous.includes(listingId)
            ? previous.filter((id) => id !== listingId)
            : [...previous, listingId];
          try {
            localStorage.setItem('reloop_saved_listings', JSON.stringify(next));
          } catch {
            /* optional */
          }
          return next;
        });
        return;
      }
      if (!firebaseUser) return;
      const uid = firebaseUser.uid;
      const entry = firestore.doc(firebase.db, 'users', uid, 'savedListings', listingId);
      void firestore
        .runTransaction(firebase.db, async (transaction) => {
          if ((await transaction.get(entry)).exists()) {
            transaction.delete(entry);
            return false;
          }
          transaction.set(entry, { listingId, createdAt: firestore.serverTimestamp() });
          return true;
        })
        .then((saved) => {
          if (firebase.auth?.currentUser?.uid !== uid) return;
          setSavedListingIds((previous) =>
            saved ? [...new Set([...previous, listingId])] : previous.filter((id) => id !== listingId)
          );
        })
        .catch(() =>
          setAuthError({ code: 'saved-listings/write-failed', message: 'Could not update your saved listings.' })
        );
    },
    [firebaseUser]
  );

  const createListing = useCallback<ReLoopContextValue['createListing']>(
    async (input, listingId) => {
      requireAccount(firebaseUser);
      const nowIso = new Date().toISOString();
      const id = demoMode ? makeId('demo-lst') : listingId;
      const newListing: Listing = {
        ...input,
        id,
        ownerUid: firebaseUser?.uid || 'demo-citizen-user',
        availability: 'available',
        status: 'active',
        isDemoData: demoMode,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      if (!demoMode && firebaseUser) {
        if (!operationalConfig.liveListingsEnabled) throw new Error('Live listing publication is disabled.');
        try {
          await firestore.setDoc(firestore.doc(firebase.db, 'listings', id), {
            ...newListing,
            createdAt: firestore.serverTimestamp(),
            updatedAt: firestore.serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `listings/${id}`);
        }
      }

      setListings((prev) => [newListing, ...prev]);
      return newListing;
    },
    [demoMode, firebaseUser, operationalConfig.liveListingsEnabled]
  );

  const editListing = useCallback<ReLoopContextValue['editListing']>(
    async (listingId, changes) => {
      requireAccount(firebaseUser);
      const existingListing = listings.find((item) => item.id === listingId);
      const next = {
        title: changes.title.trim(),
        description: changes.description.trim(),
        ...(changes.imageUrls ? { imageUrls: changes.imageUrls } : {}),
      };
      if (next.title.length < 3 || next.title.length > 120 || next.description.length < 10 || next.description.length > 1500) {
        throw new Error('Enter a title of 3–120 characters and a description of 10–1500 characters.');
      }
      if (!demoMode && firebaseUser && !listingId.startsWith('demo-')) {
        try {
          await firestore.updateDoc(firestore.doc(firebase.db, 'listings', listingId), {
            ...next,
            updatedAt: firestore.serverTimestamp(),
          });
          if (changes.imageUrls && existingListing) {
            const removed = existingListing.imageUrls.filter((u) => !changes.imageUrls!.includes(u));
            await Promise.allSettled(removed.map((path) => deletePersistedImage(path)));
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `listings/${listingId}`);
        }
      }
      setListings((current) =>
        current.map((listing) =>
          listing.id === listingId ? { ...listing, ...next, updatedAt: new Date().toISOString() } : listing
        )
      );
    },
    [demoMode, firebaseUser, listings]
  );

  const updateListingAvailability = useCallback(
    async (listingId: string, availability: Listing['availability']) => {
      requireAccount(firebaseUser);
      if (!demoMode && firebaseUser) {
        try {
          await firestore.updateDoc(firestore.doc(firebase.db, 'listings', listingId), {
            availability,
            updatedAt: firestore.serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `listings/${listingId}`);
        }
      }
      setListings((prev) =>
        prev.map((item) =>
          item.id === listingId ? { ...item, availability, updatedAt: new Date().toISOString() } : item
        )
      );
    },
    [demoMode, firebaseUser]
  );

  const deleteListing = useCallback(
    async (listingId: string) => {
      requireAccount(firebaseUser);
      const removed = listings.find((item) => item.id === listingId);
      if (!demoMode && firebaseUser && !listingId.startsWith('demo-')) {
        try {
          await firestore.deleteDoc(firestore.doc(firebase.db, 'listings', listingId));
          if (removed?.imageUrls.length) {
            await Promise.allSettled(removed.imageUrls.map((path) => deletePersistedImage(path)));
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `listings/${listingId}`);
        }
      }
      if (removed?.isDemoData) {
        removed.imageUrls.filter((source) => source.startsWith('blob:')).forEach((source) => URL.revokeObjectURL(source));
      }
      setListings((prev) => prev.filter((item) => item.id !== listingId));
    },
    [demoMode, firebaseUser, listings]
  );

  const createPickupRequest = useCallback<ReLoopContextValue['createPickupRequest']>(
    async (input) => {
      requireAccount(firebaseUser);
      const existing = pickupRequests.find((r) => r.idempotencyKey === input.idempotencyKey);
      if (existing) return existing;

      const nowIso = new Date().toISOString();
      const id = demoMode ? makeId('demo-req') : `req_${input.idempotencyKey}`;
      const referenceCode = generateCollectionRefCode();
      const citizenUid = firebaseUser?.uid || 'demo-citizen-user';

      const newRequest: PickupRequest = {
        id,
        referenceCode,
        citizenUid,
        partnerId: input.partnerId,
        serviceCategory: input.serviceCategory,
        materialCategory: input.materialCategory,
        itemTitle: input.itemTitle,
        itemDescription: input.itemDescription,
        condition: input.condition,
        estimatedWeightKg: input.estimatedWeightKg,
        unitCount: input.unitCount,
        indicativePricePaise: input.indicativePricePaise,
        paymentDirection: input.paymentDirection,
        paymentMethod: input.paymentMethod,
        paymentStatus: input.paymentDirection === 'none' ? 'not_applicable' : 'method_selected',
        status: 'requested',
        outcome: 'pending',
        slotDate: input.slotDate,
        slotWindow: input.slotWindow,
        generalLocality: input.location.locality,
        photoUrls: input.photoUrls,
        idempotencyKey: input.idempotencyKey,
        exclusiveSlot: !demoMode,
        revision: 1,
        isDemoData: demoMode,
        privateLocation: {
          requestId: id,
          citizenUid,
          ...input.location,
          updatedAt: nowIso,
        },
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const initialEvent: PickupEvent = {
        id: makeId('ev'),
        requestId: id,
        citizenUid,
        actorUid: citizenUid,
        actorRole: 'citizen',
        toStatus: 'requested',
        note: `Collection request registered for ${input.location.locality}, ${input.location.city}.`,
        createdAt: nowIso,
      };

      const notification: AppNotification = {
        id: makeId('notif'),
        userId: citizenUid,
        title: `Pickup registered (${referenceCode})`,
        body: `${input.itemTitle} scheduled for ${input.slotDate} (${input.slotWindow}).`,
        deepLink: `/orders/${id}`,
        read: false,
        createdAt: nowIso,
      };

      if (!demoMode && firebaseUser) {
        if (!operationalConfig.liveCollectionsEnabled) throw new Error('Live pickup booking is disabled.');
        const reqRef = firestore.doc(firebase.db, 'pickupRequests', id);
        const privLocRef = firestore.doc(firebase.db, 'pickupRequests', id, 'privateLocation', 'details');
        const evRef = firestore.doc(firebase.db, 'pickupRequests', id, 'events', initialEvent.id);
        try {
          const existingRequest = await firestore.runTransaction(firebase.db, async (tx) => {
            const stored = await tx.get(reqRef);
            if (stored.exists()) return normalizeRecord<PickupRequest>(stored.data());
            const { privateLocation: _omitPriv, ...publicPayload } = newRequest;
            tx.set(
              firestore.doc(firebase.db, 'partners', input.partnerId, 'slots', `${input.slotDate}_${input.slotWindow}`),
              { requestId: id }
            );
            tx.set(reqRef, {
              ...publicPayload,
              createdAt: firestore.serverTimestamp(),
              updatedAt: firestore.serverTimestamp(),
            });
            tx.set(privLocRef, {
              requestId: id,
              citizenUid,
              ...input.location,
              updatedAt: firestore.serverTimestamp(),
            });
            tx.set(evRef, {
              ...initialEvent,
              createdAt: firestore.serverTimestamp(),
            });
            tx.set(firestore.doc(firebase.db, 'notifications', notification.id), {
              ...notification,
              createdAt: firestore.serverTimestamp(),
            });
            return null;
          });
          if (existingRequest) {
            setPickupRequests((previous) =>
              previous.some((request) => request.id === id) ? previous : [existingRequest, ...previous]
            );
            return existingRequest;
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `pickupRequests/${id}`);
        }
      }

      setPickupRequests((prev) => [newRequest, ...prev]);
      setEventsByRequest((prev) => ({
        ...prev,
        [id]: [initialEvent],
      }));
      setNotifications((previous) => [notification, ...previous]);

      return newRequest;
    },
    [demoMode, firebaseUser, operationalConfig.liveCollectionsEnabled, pickupRequests]
  );

  const transitionPickupStatus = useCallback<ReLoopContextValue['transitionPickupStatus']>(
    async (params) => {
      requireAccount(firebaseUser);
      const current = pickupRequests.find((r) => r.id === params.requestId);
      if (!current) throw new Error('Collection request not found.');

      const actorUid = firebaseUser?.uid || `demo-${effectiveRole}-user`;
      const check = canTransitionCollectionState({
        from: current.status,
        to: params.toStatus,
        actorRole: effectiveRole,
        isOwnerCitizen: current.citizenUid === actorUid,
      });

      if (!check.allowed) {
        throw new Error(check.reason || 'Unauthorized collection state transition.');
      }

      const nowIso = new Date().toISOString();
      const nextRevision = current.revision + 1;
      const resolvedCollectorUid =
        params.collectorUid ||
        (effectiveRole === 'collector' && !current.collectorUid ? actorUid : current.collectorUid);

      const updated: PickupRequest = {
        ...current,
        status: params.toStatus,
        lastEventId: undefined,
        revision: nextRevision,
        updatedAt: nowIso,
        ...(resolvedCollectorUid ? { collectorUid: resolvedCollectorUid } : {}),
        ...(typeof params.actualWeightKg === 'number' ? { actualWeightKg: params.actualWeightKg } : {}),
        ...(typeof params.unitCount === 'number' ? { unitCount: params.unitCount } : {}),
        ...(typeof params.proposedPricePaise === 'number' ? { proposedPricePaise: params.proposedPricePaise } : {}),
        ...(typeof params.finalPricePaise === 'number' ? { finalPricePaise: params.finalPricePaise } : {}),
        ...(params.outcome ? { outcome: params.outcome } : {}),
        ...(params.slotDate ? { slotDate: params.slotDate } : {}),
        ...(params.slotWindow ? { slotWindow: params.slotWindow } : {}),
      };

      const ev: PickupEvent = {
        id: makeId('ev'),
        requestId: current.id,
        citizenUid: current.citizenUid,
        actorUid,
        actorRole: effectiveRole,
        fromStatus: current.status,
        toStatus: params.toStatus,
        note: params.note,
        createdAt: nowIso,
      };
      updated.lastEventId = ev.id;

      const staffAlert: AppNotification | null =
        effectiveRole !== 'citizen'
          ? {
              id: makeId('notif'),
              userId: current.citizenUid,
              title: `${current.referenceCode}: ${params.toStatus.replace(/_/g, ' ')}`,
              body: params.note || `Collection status updated to ${params.toStatus.replace(/_/g, ' ')}.`,
              deepLink: `/orders/${current.id}`,
              read: false,
              createdAt: nowIso,
            }
          : null;

      if (!demoMode && firebaseUser && !current.isDemoData) {
        try {
          const reqRef = firestore.doc(firebase.db, 'pickupRequests', current.id);
          const evRef = firestore.doc(firebase.db, 'pickupRequests', current.id, 'events', ev.id);
          await firestore.runTransaction(firebase.db, async (tx) => {
            if (current.exclusiveSlot && (updated.status === 'cancelled' || updated.status === 'rejected')) {
              tx.delete(
                firestore.doc(
                  firebase.db,
                  'partners',
                  current.partnerId,
                  'slots',
                  `${current.slotDate}_${current.slotWindow}`
                )
              );
            }
            tx.update(reqRef, {
              status: updated.status,
              lastEventId: ev.id,
              revision: nextRevision,
              updatedAt: firestore.serverTimestamp(),
              ...(resolvedCollectorUid && resolvedCollectorUid !== current.collectorUid
                ? { collectorUid: resolvedCollectorUid }
                : {}),
              ...(typeof updated.actualWeightKg === 'number' ? { actualWeightKg: updated.actualWeightKg } : {}),
              ...(typeof updated.unitCount === 'number' ? { unitCount: updated.unitCount } : {}),
              ...(typeof updated.proposedPricePaise === 'number'
                ? { proposedPricePaise: updated.proposedPricePaise }
                : {}),
              ...(typeof updated.finalPricePaise === 'number' ? { finalPricePaise: updated.finalPricePaise } : {}),
              ...(params.outcome ? { outcome: params.outcome } : {}),
              ...(params.slotDate ? { slotDate: params.slotDate } : {}),
              ...(params.slotWindow ? { slotWindow: params.slotWindow } : {}),
            });
            tx.set(evRef, {
              ...ev,
              createdAt: firestore.serverTimestamp(),
            });
            if (staffAlert) {
              tx.set(firestore.doc(firebase.db, 'notifications', staffAlert.id), {
                ...staffAlert,
                createdAt: firestore.serverTimestamp(),
              });
            }
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `pickupRequests/${current.id}`);
        }
      }

      setPickupRequests((prev) => prev.map((r) => (r.id === current.id ? updated : r)));
      setEventsByRequest((prev) => ({
        ...prev,
        [current.id]: [...(prev[current.id] || []), ev],
      }));
      if (staffAlert && staffAlert.userId === firebaseUser?.uid) {
        setNotifications((prev) => [staffAlert, ...prev]);
      }
    },
    [demoMode, effectiveRole, firebaseUser, pickupRequests]
  );

  const reschedulePickup = useCallback<ReLoopContextValue['reschedulePickup']>(
    async (id, slotDate, slotWindow) => {
      requireAccount(firebaseUser);
      if (demoMode) {
        setPickupRequests((prev) =>
          prev.map((r) =>
            r.id === id ? { ...r, slotDate, slotWindow, revision: r.revision + 1, updatedAt: new Date().toISOString() } : r
          )
        );
        return;
      }
      if (!firebaseUser || !operationalConfig.liveCollectionsEnabled) {
        throw new Error('Rescheduling is currently unavailable.');
      }
      const { uid } = firebaseUser;
      const { db } = firebase;
      const order = firestore.doc(db, 'pickupRequests', id);
      const eventId = makeId('ev');
      try {
        const updated = await firestore.runTransaction(db, async (transaction) => {
          const snapshot = await transaction.get(order);
          if (!snapshot.exists()) throw new Error('Collection request not found.');
          const current = normalizeRecord<PickupRequest>(snapshot.data());
          if (
            current.citizenUid !== uid ||
            !current.exclusiveSlot ||
            !['requested', 'awaiting_partner_acceptance', 'accepted', 'scheduled', 'collection_attempted'].includes(
              current.status
            )
          ) {
            throw new Error('This pickup can no longer be rescheduled.');
          }
          if (slotDate === current.slotDate && slotWindow === current.slotWindow) return current;
          const previousSlot = firestore.doc(
            db,
            'partners',
            current.partnerId,
            'slots',
            `${current.slotDate}_${current.slotWindow}`
          );
          const replacement = firestore.doc(db, 'partners', current.partnerId, 'slots', `${slotDate}_${slotWindow}`);
          transaction.set(replacement, { requestId: id });
          transaction.delete(previousSlot);
          transaction.update(order, {
            slotDate,
            slotWindow,
            revision: current.revision + 1,
            updatedAt: firestore.serverTimestamp(),
          });
          transaction.set(firestore.doc(db, 'pickupRequests', id, 'events', eventId), {
            id: eventId,
            requestId: id,
            citizenUid: uid,
            actorUid: uid,
            actorRole: 'citizen',
            fromStatus: current.status,
            toStatus: current.status,
            note: `Pickup rescheduled to ${slotDate} (${slotWindow}).`,
            createdAt: firestore.serverTimestamp(),
          });
          return { ...current, slotDate, slotWindow, revision: current.revision + 1 };
        });
        if (firebase.auth?.currentUser?.uid !== uid) return;
        setPickupRequests((previous) =>
          previous.map((entry) =>
            entry.id === id
              ? { ...entry, slotDate: updated.slotDate, slotWindow: updated.slotWindow, revision: updated.revision }
              : entry
          )
        );
        const history = await firestore
          .getDocs(
            firestore.query(
              firestore.collection(db, 'pickupRequests', id, 'events'),
              firestore.orderBy('createdAt', 'desc'),
              firestore.limit(50)
            )
          )
          .catch(() => null);
        if (history && firebase.auth?.currentUser?.uid === uid) {
          setEventsByRequest((previous) => ({
            ...previous,
            [id]: history.docs.map((entry) => normalizeRecord<PickupEvent>(entry.data())).reverse(),
          }));
        }
      } catch (err) {
        if (err instanceof Error && !('code' in err)) throw err;
        handleFirestoreError(err, OperationType.UPDATE, `pickupRequests/${id}`);
      }
    },
    [demoMode, firebaseUser, operationalConfig.liveCollectionsEnabled]
  );

  const updatePickupPayment = useCallback<ReLoopContextValue['updatePickupPayment']>(
    async ({ requestId, paymentStatus, externalPaymentRef, note }) => {
      requireAccount(firebaseUser);
      const current = pickupRequests.find((r) => r.id === requestId);
      if (!current) throw new Error('Collection request not found.');

      const check = canTransitionPaymentStatus({
        from: current.paymentStatus,
        to: paymentStatus,
        actorRole: effectiveRole,
      });
      if (!check.allowed) {
        throw new Error(check.reason || 'Unauthorized payment status transition.');
      }

      const nowIso = new Date().toISOString();
      const nextRevision = current.revision + 1;
      const actorUid = firebaseUser?.uid || `demo-${effectiveRole}-user`;

      const event: PickupEvent | undefined = note
        ? {
            id: makeId('ev'),
            requestId,
            citizenUid: current.citizenUid,
            actorUid,
            actorRole: effectiveRole,
            fromStatus: current.status,
            toStatus: current.status,
            note,
            createdAt: nowIso,
          }
        : undefined;

      const notif: AppNotification | null =
        effectiveRole !== 'citizen'
          ? {
              id: makeId('notif'),
              userId: current.citizenUid,
              title: `${current.referenceCode}: Payment ${paymentStatus.replace(/_/g, ' ')}`,
              body: note || `Payment state updated to ${paymentStatus.replace(/_/g, ' ')}.`,
              deepLink: `/orders/${requestId}`,
              read: false,
              createdAt: nowIso,
            }
          : null;

      if (!demoMode && firebaseUser && !current.isDemoData) {
        const amount = current.finalPricePaise;
        if (
          !Number.isSafeInteger(amount) ||
          !amount ||
          amount <= 0 ||
          current.paymentDirection === 'none' ||
          !['upi', 'cash_on_pickup'].includes(current.paymentMethod)
        ) {
          throw new Error('An agreed amount and payment method are required.');
        }
        const { db } = firebase;
        const order = firestore.doc(db, 'pickupRequests', requestId);
        const record = firestore.doc(db, 'externalPaymentRecords', requestId);
        try {
          await firestore.runTransaction(db, async (transaction) => {
            const snapshot = await transaction.get(order);
            const existingPayment = await transaction.get(record);
            if (!snapshot.exists() || snapshot.data().revision !== current.revision) {
              throw new Error('The order has changed. Reload its details before updating the payment.');
            }
            transaction.update(order, {
              paymentStatus,
              ...(externalPaymentRef ? { externalPaymentRef } : {}),
              revision: nextRevision,
              updatedAt: firestore.serverTimestamp(),
            });
            transaction.set(
              record,
              {
                id: requestId,
                requestId,
                citizenUid: current.citizenUid,
                partnerId: current.partnerId,
                direction: current.paymentDirection,
                method: current.paymentMethod,
                amountPaise: amount,
                status: paymentStatus,
                ...(existingPayment.exists() ? {} : { createdAt: firestore.serverTimestamp() }),
                ...(externalPaymentRef ? { txRef: externalPaymentRef } : {}),
                ...(paymentStatus === 'manually_reconciled' ? { reconciledByUid: actorUid } : {}),
                updatedAt: firestore.serverTimestamp(),
              },
              { merge: true }
            );
            if (event) {
              transaction.set(firestore.doc(db, 'pickupRequests', requestId, 'events', event.id), {
                ...event,
                createdAt: firestore.serverTimestamp(),
              });
            }
            if (notif) {
              transaction.set(firestore.doc(db, 'notifications', notif.id), {
                ...notif,
                createdAt: firestore.serverTimestamp(),
              });
            }
          });
        } catch (err) {
          if (err instanceof Error && !('code' in err)) throw err;
          handleFirestoreError(err, OperationType.UPDATE, `pickupRequests/${requestId}`);
        }
      }

      setPickupRequests((prev) =>
        prev.map((r) =>
          r.id === requestId
            ? {
                ...r,
                paymentStatus,
                ...(externalPaymentRef ? { externalPaymentRef } : {}),
                revision: nextRevision,
                updatedAt: nowIso,
              }
            : r
        )
      );

      if (event) {
        setEventsByRequest((previous) => ({ ...previous, [requestId]: [...(previous[requestId] || []), event] }));
      }
      if (notif && notif.userId === firebaseUser?.uid) {
        setNotifications((prev) => [notif, ...prev]);
      }
    },
    [demoMode, effectiveRole, firebaseUser, pickupRequests]
  );

  const loadPayoutAuthorization = useCallback<ReLoopContextValue['loadPayoutAuthorization']>(
    async (requestId) => {
      if (demoMode) {
        return payoutAuthorizationsByRequest[requestId] ?? null;
      }
      if (!firebaseUser) return null;
      try {
        await loadFirebase();
        const snap = await firestore.getDoc(
          firestore.doc(firebase.db, 'pickupRequests', requestId, 'payoutAuthorization', 'details')
        );
        const authDoc = snap.exists() ? normalizeRecord<PayoutAuthorization>(snap.data()) : null;
        setPayoutAuthorizationsByRequest((prev) => ({ ...prev, [requestId]: authDoc }));
        return authDoc;
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `pickupRequests/${requestId}/payoutAuthorization/details`);
      }
    },
    [demoMode, firebaseUser, payoutAuthorizationsByRequest]
  );

  const grantPayoutConsent = useCallback<ReLoopContextValue['grantPayoutConsent']>(
    async (requestId) => {
      requireAccount(firebaseUser);
      const order = pickupRequests.find((r) => r.id === requestId);
      if (!order) throw new Error('Collection request not found.');
      if (order.paymentDirection !== 'partner_pays' || order.paymentMethod !== 'upi') {
        throw new Error('Payout UPI consent only applies to scrap UPI payouts.');
      }
      if (!order.finalPricePaise || order.finalPricePaise <= 0) {
        throw new Error('Final price must be agreed before sharing your UPI payout ID.');
      }
      const savedVpa = privateProfile?.upiId?.trim() || '';
      if (!isValidUpiId(savedVpa)) {
        throw new Error('Save a valid private UPI ID in UPI Payout Settings first.');
      }
      const nowIso = new Date().toISOString();
      const recipientName =
        privateProfile?.accountHolderName?.trim() || userProfile?.displayName || 'ReLoop Citizen';
      const uid = firebaseUser?.uid || order.citizenUid;
      const payload: PayoutAuthorization = {
        requestId,
        citizenUid: uid,
        partnerId: order.partnerId,
        recipientVpa: savedVpa,
        recipientName,
        amountPaise: order.finalPricePaise,
        consentGranted: true,
        grantedAt: nowIso,
        updatedAt: nowIso,
      };
      if (!demoMode && firebaseUser && !order.isDemoData) {
        try {
          await firestore.setDoc(
            firestore.doc(firebase.db, 'pickupRequests', requestId, 'payoutAuthorization', 'details'),
            {
              ...payload,
              grantedAt: firestore.serverTimestamp(),
              updatedAt: firestore.serverTimestamp(),
            }
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `pickupRequests/${requestId}/payoutAuthorization/details`);
        }
      }
      setPayoutAuthorizationsByRequest((prev) => ({ ...prev, [requestId]: payload }));
      return payload;
    },
    [demoMode, firebaseUser, pickupRequests, privateProfile, userProfile]
  );

  const revokePayoutConsent = useCallback<ReLoopContextValue['revokePayoutConsent']>(
    async (requestId) => {
      requireAccount(firebaseUser);
      if (!demoMode && firebaseUser && !requestId.startsWith('demo-')) {
        try {
          await firestore.deleteDoc(
            firestore.doc(firebase.db, 'pickupRequests', requestId, 'payoutAuthorization', 'details')
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `pickupRequests/${requestId}/payoutAuthorization/details`);
        }
      }
      setPayoutAuthorizationsByRequest((prev) => ({ ...prev, [requestId]: null }));
    },
    [demoMode, firebaseUser]
  );

  const savePayoutProfile = useCallback<ReLoopContextValue['savePayoutProfile']>(
    async ({ upiId, accountHolderName, preferredPayoutMethod }) => {
      requireAccount(firebaseUser);
      if (upiId && !isValidUpiId(upiId)) {
        throw new Error('Enter a valid UPI ID (e.g., name@bank).');
      }
      const cleanUpi = upiId.trim();
      if (preferredPayoutMethod === 'upi' && !cleanUpi) throw new Error('Enter a UPI ID to select UPI payouts.');
      const masked = cleanUpi ? maskUpiId(cleanUpi) : undefined;
      const nowIso = new Date().toISOString();
      const uid = firebaseUser?.uid || 'demo-citizen-user';

      if (!demoMode && firebaseUser) {
        try {
          await firestore.setDoc(
            firestore.doc(firebase.db, 'users', uid, 'private', 'profile'),
            {
              uid,
              ...(cleanUpi
                ? { upiId: cleanUpi, maskedUpiId: masked, accountHolderName: accountHolderName.trim() }
                : {}),
              preferredPayoutMethod,
              updatedAt: firestore.serverTimestamp(),
            },
            { merge: true }
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${uid}/private/profile`);
        }
      }

      setPrivateProfile((prev) => ({
        ...(prev || { uid, updatedAt: nowIso }),
        uid,
        ...(cleanUpi
          ? { upiId: cleanUpi, maskedUpiId: masked, accountHolderName: accountHolderName.trim() }
          : {}),
        preferredPayoutMethod,
        updatedAt: nowIso,
      }));
    },
    [demoMode, firebaseUser]
  );

  const removePayoutUpi = useCallback(async () => {
    requireAccount(firebaseUser);
    const uid = firebaseUser?.uid || 'demo-citizen-user';
    const nowIso = new Date().toISOString();
    if (!demoMode && firebaseUser) {
      try {
        await firestore.setDoc(
          firestore.doc(firebase.db, 'users', uid, 'private', 'profile'),
          {
            uid,
            preferredPayoutMethod: 'cash_on_pickup',
            upiId: firestore.deleteField(),
            maskedUpiId: firestore.deleteField(),
            accountHolderName: firestore.deleteField(),
            updatedAt: firestore.serverTimestamp(),
          },
          { merge: true }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/private/profile`);
      }
    }
    setPrivateProfile((prev) => ({
      ...(prev || { uid, updatedAt: nowIso }),
      upiId: undefined,
      maskedUpiId: undefined,
      accountHolderName: undefined,
      preferredPayoutMethod: 'cash_on_pickup',
      updatedAt: nowIso,
    }));
  }, [demoMode, firebaseUser]);

  const saveAddress = useCallback<ReLoopContextValue['saveAddress']>(
    async (input) => {
      requireAccount(firebaseUser);
      const uid = firebaseUser?.uid || 'demo-citizen-user';
      const id = makeId('addr');
      const nowIso = new Date().toISOString();
      const addr: SavedAddress = {
        ...input,
        id,
        userId: uid,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      if (!demoMode && firebaseUser) {
        try {
          await firestore.setDoc(firestore.doc(firebase.db, 'users', uid, 'savedAddresses', id), {
            ...addr,
            createdAt: firestore.serverTimestamp(),
            updatedAt: firestore.serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${uid}/savedAddresses/${id}`);
        }
      }

      setSavedAddresses((prev) => [addr, ...prev]);
      return addr;
    },
    [demoMode, firebaseUser]
  );

  const deleteAddress = useCallback(
    async (addressId: string) => {
      requireAccount(firebaseUser);
      const uid = firebaseUser?.uid || 'demo-citizen-user';
      if (!demoMode && firebaseUser) {
        try {
          await firestore.deleteDoc(firestore.doc(firebase.db, 'users', uid, 'savedAddresses', addressId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${uid}/savedAddresses/${addressId}`);
        }
      }
      setSavedAddresses((prev) => prev.filter((a) => a.id !== addressId));
    },
    [demoMode, firebaseUser]
  );

  const markNotificationRead = useCallback(
    async (notificationId: string) => {
      requireAccount(firebaseUser);
      if (!demoMode && firebaseUser && !notificationId.startsWith('demo-')) {
        try {
          await firestore.updateDoc(firestore.doc(firebase.db, 'notifications', notificationId), { read: true });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
        }
      }
      setNotifications((prev) => prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n)));
    },
    [demoMode, firebaseUser]
  );

  const createDispute = useCallback<ReLoopContextValue['createDispute']>(
    async (input) => {
      requireAccount(firebaseUser);
      const id = makeId('disp');
      const nowIso = new Date().toISOString();
      const reporterUid = firebaseUser?.uid || `demo-${effectiveRole}-user`;
      const dispute: Dispute = {
        id,
        requestId: input.requestId,
        reporterUid,
        reasonCode: input.reasonCode,
        description: input.description,
        status: 'open',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      if (!demoMode && firebaseUser) {
        try {
          await firestore.setDoc(firestore.doc(firebase.db, 'disputes', id), {
            ...dispute,
            createdAt: firestore.serverTimestamp(),
            updatedAt: firestore.serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `disputes/${id}`);
        }
      }
      setDisputes((prev) => [dispute, ...prev]);
    },
    [demoMode, effectiveRole, firebaseUser]
  );

  const resolveDispute = useCallback<ReLoopContextValue['resolveDispute']>(
    async (disputeId, resolutionNote, status) => {
      requireAccount(firebaseUser);
      if (effectiveRole !== 'admin') {
        throw new Error('Only administrators can resolve disputes.');
      }
      const nowIso = new Date().toISOString();
      const audit: AuditLog = {
        id: makeId('aud'),
        actorUid: firebaseUser?.uid || 'demo-admin',
        action: `DISPUTE_${status.toUpperCase()}`,
        targetType: 'dispute',
        targetId: disputeId,
        summary: resolutionNote,
        createdAt: nowIso,
      };
      if (!demoMode && firebaseUser) {
        try {
          const batch = firestore.writeBatch(firebase.db);
          batch.update(firestore.doc(firebase.db, 'disputes', disputeId), {
            status,
            resolutionNote,
            updatedAt: firestore.serverTimestamp(),
          });
          batch.set(firestore.doc(firebase.db, 'auditLogs', audit.id), {
            ...audit,
            createdAt: firestore.serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `disputes/${disputeId}`);
        }
      }
      setDisputes((prev) =>
        prev.map((d) => (d.id === disputeId ? { ...d, status, resolutionNote, updatedAt: nowIso } : d))
      );
      setAuditLogs((prev) => [audit, ...prev]);
    },
    [demoMode, effectiveRole, firebaseUser]
  );

  const submitPartnerApplication = useCallback<ReLoopContextValue['submitPartnerApplication']>(
    async (input) => {
      requireAccount(firebaseUser);
      const nowIso = new Date().toISOString();
      const uid = firebaseUser?.uid || 'demo-citizen-user';
      const partnerId = makeId(demoMode ? 'demo-partner' : 'partner');

      const newPartner: Partner = {
        id: partnerId,
        ownerUid: uid,
        name: input.name.trim(),
        organizationType: input.organizationType,
        categories: input.categories,
        serviceZones: input.serviceZones,
        indicativePricing: input.indicativePricing || [],
        description: input.description.trim(),
        ...(input.registrationNumber?.trim() ? { registrationNumber: input.registrationNumber.trim() } : {}),
        verified: false,
        active: true,
        available: true,
        isDemoData: demoMode,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const contact: PartnerPrivateContact = {
        partnerId,
        ownerUid: uid,
        contactEmail: input.contactEmail.trim(),
        contactPhone: input.contactPhone.trim(),
        ...(input.registrationNumber?.trim() ? { registrationNumber: input.registrationNumber.trim() } : {}),
        ...(input.proposedUpiVpa?.trim() ? { proposedUpiVpa: input.proposedUpiVpa.trim() } : {}),
        ...(input.proposedUpiName?.trim() ? { proposedUpiName: input.proposedUpiName.trim() } : {}),
        ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
        updatedAt: nowIso,
      };

      if (!demoMode && firebaseUser) {
        try {
          const batch = firestore.writeBatch(firebase.db);
          batch.set(firestore.doc(firebase.db, 'partners', partnerId), {
            ...newPartner,
            createdAt: firestore.serverTimestamp(),
            updatedAt: firestore.serverTimestamp(),
          });
          batch.set(firestore.doc(firebase.db, 'partners', partnerId, 'private', 'contact'), {
            ...contact,
            updatedAt: firestore.serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `partners/${partnerId}`);
        }
      }

      setPartners((prev) => [newPartner, ...prev]);
      setPartnerContactsById((prev) => ({ ...prev, [partnerId]: contact }));
      return newPartner;
    },
    [demoMode, firebaseUser]
  );

  const verifyPartnerAdmin = useCallback<ReLoopContextValue['verifyPartnerAdmin']>(
    async (partnerId, verified, options) => {
      requireAccount(firebaseUser);
      if (effectiveRole !== 'admin') {
        throw new Error('Only administrators can verify or suspend partners.');
      }
      const targetPartner = partners.find((p) => p.id === partnerId);
      const nowIso = new Date().toISOString();
      const confirmedUpiVpa = options?.confirmedUpiVpa?.trim();
      const confirmedUpiName = options?.confirmedUpiName?.trim();
      if (confirmedUpiVpa && !isValidUpiId(confirmedUpiVpa)) {
        throw new Error('Enter a valid confirmed merchant UPI VPA (@bank).');
      }

      const audit: AuditLog = {
        id: makeId('aud'),
        actorUid: firebaseUser?.uid || 'demo-admin',
        action: verified ? 'PARTNER_VERIFIED' : 'PARTNER_SUSPENDED',
        targetType: 'partner',
        targetId: partnerId,
        summary: `Partner ${partnerId} verification set to ${verified}${confirmedUpiVpa ? ` with confirmed merchant UPI ${confirmedUpiVpa}` : ''}.`,
        createdAt: nowIso,
      };

      let provisionedStaff: StaffMember | null = null;
      if (verified && options?.provisionOwnerStaff && targetPartner?.ownerUid) {
        provisionedStaff = {
          uid: targetPartner.ownerUid,
          role: 'partner',
          partnerId,
          active: true,
          displayName: targetPartner.name,
          updatedAt: nowIso,
        };
      }

      if (!demoMode && firebaseUser && !partnerId.startsWith('demo-')) {
        try {
          const batch = firestore.writeBatch(firebase.db);
          batch.update(firestore.doc(firebase.db, 'partners', partnerId), {
            verified,
            ...(confirmedUpiVpa ? { confirmedUpiVpa } : {}),
            ...(confirmedUpiName ? { confirmedUpiName } : {}),
            updatedAt: firestore.serverTimestamp(),
          });
          if (provisionedStaff) {
            batch.set(firestore.doc(firebase.db, 'staff', provisionedStaff.uid), {
              ...provisionedStaff,
              updatedAt: firestore.serverTimestamp(),
            });
          }
          batch.set(firestore.doc(firebase.db, 'auditLogs', audit.id), {
            ...audit,
            createdAt: firestore.serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `partners/${partnerId}`);
        }
      }

      setPartners((prev) =>
        prev.map((p) =>
          p.id === partnerId
            ? {
                ...p,
                verified,
                ...(confirmedUpiVpa ? { confirmedUpiVpa } : {}),
                ...(confirmedUpiName ? { confirmedUpiName } : {}),
                updatedAt: nowIso,
              }
            : p
        )
      );
      if (provisionedStaff) {
        setStaffMembers((prev) => [
          provisionedStaff!,
          ...prev.filter((s) => s.uid !== provisionedStaff!.uid),
        ]);
      }
      setAuditLogs((prev) => [audit, ...prev]);
    },
    [demoMode, effectiveRole, firebaseUser, partners]
  );

  const updateOperationalSettings = useCallback<ReLoopContextValue['updateOperationalSettings']>(
    async (patch) => {
      requireAccount(firebaseUser);
      if (effectiveRole !== 'admin') {
        throw new Error('Only administrators can update operational settings.');
      }
      if (patch.confirmedUpiVpa && !isValidUpiId(patch.confirmedUpiVpa)) {
        throw new Error('Confirmed merchant UPI VPA must be valid (e.g., merchant@bank).');
      }
      const nowIso = new Date().toISOString();
      const audit: AuditLog = {
        id: makeId('aud'),
        actorUid: firebaseUser?.uid || 'demo-admin',
        action: 'OPERATIONAL_SETTINGS_UPDATED',
        targetType: 'settings',
        targetId: 'operational',
        summary: `Flags: listings=${patch.liveListingsEnabled}, collections=${patch.liveCollectionsEnabled}, externalUPI=${patch.externalUpiEnabled}.`,
        createdAt: nowIso,
      };
      if (!demoMode && firebaseUser) {
        try {
          const batch = firestore.writeBatch(firebase.db);
          batch.set(firestore.doc(firebase.db, 'settings', 'operational'), {
            id: 'operational',
            liveListingsEnabled: patch.liveListingsEnabled,
            liveCollectionsEnabled: patch.liveCollectionsEnabled,
            externalUpiEnabled: patch.externalUpiEnabled,
            confirmedUpiVpa: patch.confirmedUpiVpa.trim(),
            confirmedUpiName: patch.confirmedUpiName.trim(),
            confirmedUpiPartnerId: patch.confirmedUpiPartnerId.trim(),
            updatedAt: firestore.serverTimestamp(),
          });
          batch.set(firestore.doc(firebase.db, 'auditLogs', audit.id), {
            ...audit,
            createdAt: firestore.serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'settings/operational');
        }
      }
      setOperationalConfig((prev) => ({
        ...prev,
        ...patch,
        mode: patch.liveListingsEnabled || patch.liveCollectionsEnabled ? 'live' : prev.mode,
        updatedAt: nowIso,
      }));
      setAuditLogs((prev) => [audit, ...prev]);
    },
    [demoMode, effectiveRole, firebaseUser]
  );

  const provisionStaffMember = useCallback<ReLoopContextValue['provisionStaffMember']>(
    async (input) => {
      requireAccount(firebaseUser);
      if (effectiveRole !== 'admin') {
        throw new Error('Only administrators can provision staff roles.');
      }
      const nowIso = new Date().toISOString();
      const record: StaffMember = {
        uid: input.uid.trim(),
        role: input.role,
        partnerId: input.partnerId.trim(),
        active: input.active,
        ...(input.displayName?.trim() ? { displayName: input.displayName.trim() } : {}),
        updatedAt: nowIso,
      };
      const audit: AuditLog = {
        id: makeId('aud'),
        actorUid: firebaseUser?.uid || 'demo-admin',
        action: 'STAFF_PROVISIONED',
        targetType: 'staff',
        targetId: record.uid,
        summary: `Assigned ${record.role} (${record.active ? 'active' : 'inactive'}) for partner ${record.partnerId}.`,
        createdAt: nowIso,
      };
      if (!demoMode && firebaseUser) {
        try {
          const batch = firestore.writeBatch(firebase.db);
          batch.set(firestore.doc(firebase.db, 'staff', record.uid), {
            ...record,
            updatedAt: firestore.serverTimestamp(),
          });
          batch.set(firestore.doc(firebase.db, 'auditLogs', audit.id), {
            ...audit,
            createdAt: firestore.serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `staff/${record.uid}`);
        }
      }
      setStaffMembers((prev) => [record, ...prev.filter((s) => s.uid !== record.uid)]);
      setAuditLogs((prev) => [audit, ...prev]);
    },
    [demoMode, effectiveRole, firebaseUser]
  );

  const moderateListingAdmin = useCallback<ReLoopContextValue['moderateListingAdmin']>(
    async (listingId, status) => {
      requireAccount(firebaseUser);
      if (effectiveRole !== 'admin') {
        throw new Error('Only administrators can moderate listings.');
      }
      const nowIso = new Date().toISOString();
      const audit: AuditLog = {
        id: makeId('aud'),
        actorUid: firebaseUser?.uid || 'demo-admin',
        action: 'LISTING_MODERATED',
        targetType: 'listing',
        targetId: listingId,
        summary: `Listing ${listingId} status changed to ${status}.`,
        createdAt: nowIso,
      };
      if (!demoMode && firebaseUser && !listingId.startsWith('demo-')) {
        try {
          const batch = firestore.writeBatch(firebase.db);
          batch.update(firestore.doc(firebase.db, 'listings', listingId), {
            status,
            updatedAt: firestore.serverTimestamp(),
          });
          batch.set(firestore.doc(firebase.db, 'auditLogs', audit.id), {
            ...audit,
            createdAt: firestore.serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `listings/${listingId}`);
        }
      }
      setListings((prev) => prev.map((l) => (l.id === listingId ? { ...l, status, updatedAt: nowIso } : l)));
      setAuditLogs((prev) => [audit, ...prev]);
    },
    [demoMode, effectiveRole, firebaseUser]
  );

  const updatePartnerConfig = useCallback<ReLoopContextValue['updatePartnerConfig']>(
    async (partnerId, patch) => {
      requireAccount(firebaseUser);
      const nowIso = new Date().toISOString();
      if (!demoMode && firebaseUser && !partnerId.startsWith('demo-')) {
        try {
          await firestore.updateDoc(firestore.doc(firebase.db, 'partners', partnerId), {
            ...patch,
            updatedAt: firestore.serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `partners/${partnerId}`);
        }
      }
      setPartners((prev) => prev.map((p) => (p.id === partnerId ? { ...p, ...patch, updatedAt: nowIso } : p)));
    },
    [demoMode, firebaseUser]
  );

  const value = useMemo<ReLoopContextValue>(
    () => ({
      lang,
      setLang,
      t: TRANSLATIONS[lang],
      firebaseUser,
      authLoading,
      authError,
      clearAuthError,
      signIn,
      signOut,
      deleteAccount,
      userProfile,
      privateProfile,
      effectiveRole,
      staffPartnerId,
      staffMembers,
      demoMode,
      demoPortalRole,
      setDemoPortalRole,
      operationalConfig,
      partners,
      partnerContactsById,
      listings,
      pickupRequests,
      eventsByRequest,
      payoutAuthorizationsByRequest,
      savedAddresses,
      savedListingIds,
      toggleSavedListing,
      notifications,
      disputes,
      auditLogs,
      createListing,
      editListing,
      updateListingAvailability,
      deleteListing,
      createPickupRequest,
      transitionPickupStatus,
      reschedulePickup,
      updatePickupPayment,
      loadPayoutAuthorization,
      grantPayoutConsent,
      revokePayoutConsent,
      savePayoutProfile,
      removePayoutUpi,
      saveAddress,
      deleteAddress,
      markNotificationRead,
      createDispute,
      resolveDispute,
      submitPartnerApplication,
      verifyPartnerAdmin,
      updateOperationalSettings,
      provisionStaffMember,
      moderateListingAdmin,
      updatePartnerConfig,
    }),
    [
      lang,
      setLang,
      firebaseUser,
      authLoading,
      authError,
      clearAuthError,
      signIn,
      signOut,
      deleteAccount,
      userProfile,
      privateProfile,
      effectiveRole,
      staffPartnerId,
      staffMembers,
      demoMode,
      demoPortalRole,
      operationalConfig,
      partners,
      partnerContactsById,
      listings,
      pickupRequests,
      eventsByRequest,
      payoutAuthorizationsByRequest,
      savedAddresses,
      savedListingIds,
      toggleSavedListing,
      notifications,
      disputes,
      auditLogs,
      createListing,
      editListing,
      updateListingAvailability,
      deleteListing,
      createPickupRequest,
      transitionPickupStatus,
      reschedulePickup,
      updatePickupPayment,
      loadPayoutAuthorization,
      grantPayoutConsent,
      revokePayoutConsent,
      savePayoutProfile,
      removePayoutUpi,
      saveAddress,
      deleteAddress,
      markNotificationRead,
      createDispute,
      resolveDispute,
      submitPartnerApplication,
      verifyPartnerAdmin,
      updateOperationalSettings,
      provisionStaffMember,
      moderateListingAdmin,
      updatePartnerConfig,
    ]
  );

  return <ReLoopContext.Provider value={value}>{children}</ReLoopContext.Provider>;
};

export function useReLoop() {
  const ctx = useContext(ReLoopContext);
  if (!ctx) throw new Error('useReLoop must be used inside ReLoopProvider');
  return ctx;
}
