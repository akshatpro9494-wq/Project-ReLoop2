export type Language = 'en' | 'hi';

export type UserRole = 'citizen' | 'collector' | 'partner' | 'admin';

export type ServiceCategory =
  | 'recycle'
  | 'e-waste'
  | 'donate'
  | 'repair'
  | 'exchange'
  | 'sell-scrap';

export type ItemCondition =
  | 'new'
  | 'like_new'
  | 'good'
  | 'fair'
  | 'for_parts'
  | 'scrap';

export type CollectionStatus =
  | 'draft'
  | 'requested'
  | 'awaiting_partner_acceptance'
  | 'accepted'
  | 'scheduled'
  | 'collector_assigned'
  | 'collector_en_route'
  | 'collection_attempted'
  | 'items_collected'
  | 'weight_recorded'
  | 'final_price_proposed'
  | 'final_price_accepted'
  | 'awaiting_external_payment'
  | 'material_handed_over'
  | 'processing_in_progress'
  | 'repaired'
  | 'donated'
  | 'reused'
  | 'recycled'
  | 'completed'
  | 'cancelled'
  | 'rejected'
  | 'disputed';

export type ProcessingOutcome =
  | 'pending'
  | 'repaired'
  | 'donated'
  | 'reused'
  | 'recycled'
  | 'incomplete';

export type PaymentDirection = 'citizen_pays' | 'partner_pays' | 'none';

export type PaymentMethod =
  | 'upi'
  | 'card_unavailable'
  | 'netbanking_unavailable'
  | 'cash_on_pickup'
  | 'none';

export type PaymentStatus =
  | 'not_applicable'
  | 'method_selected'
  | 'initiated_externally'
  | 'reported_by_participant'
  | 'awaiting_verification'
  | 'manually_reconciled'
  | 'cancelled_or_failed'
  | 'disputed';

export type LocationSourceMode = 'geolocation' | 'map_pin' | 'manual';

export interface UserProfile {
  uid: string;
  displayName: string;
  photoUrl?: string;
  role: UserRole;
  preferredLanguage: Language;
  totalCollectedKg?: number;
  totalRecycledKg?: number;
  completedCollections?: number;
  createdAt: string;
  updatedAt: string;
}

export interface PrivateUserProfile {
  uid: string;
  email?: string;
  phone?: string;
  upiId?: string;
  maskedUpiId?: string;
  accountHolderName?: string;
  preferredPayoutMethod?: 'upi' | 'cash_on_pickup';
  updatedAt: string;
}

export interface StaffMember {
  uid: string;
  role: 'collector' | 'partner';
  partnerId: string;
  active: boolean;
  displayName?: string;
  updatedAt: string;
}

export interface SavedAddress {
  id: string;
  userId: string;
  label: string;
  city: string;
  locality: string;
  street: string;
  building?: string;
  landmark?: string;
  instructions?: string;
  lat?: number;
  lng?: number;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export type OrganizationType =
  | 'scrap_dealer'
  | 'recycler'
  | 'repair_centre'
  | 'ngo'
  | 'collector_hub';

export interface IndicativeRate {
  material: string;
  unit: 'kg' | 'unit';
  ratePaise: number;
  grade: string;
  updatedAt: string;
}

export interface Partner {
  id: string;
  ownerUid: string;
  name: string;
  organizationType: OrganizationType;
  categories: ServiceCategory[];
  serviceZones: string[];
  indicativePricing: IndicativeRate[];
  verified: boolean;
  active: boolean;
  available: boolean;
  isDemoData: boolean;
  description?: string;
  registrationNumber?: string;
  confirmedUpiVpa?: string;
  confirmedUpiName?: string;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PartnerPrivateContact {
  partnerId: string;
  ownerUid: string;
  contactEmail: string;
  contactPhone: string;
  registrationNumber?: string;
  proposedUpiVpa?: string;
  proposedUpiName?: string;
  notes?: string;
  updatedAt: string;
}

export interface Listing {
  id: string;
  ownerUid: string;
  title: string;
  description: string;
  serviceCategory: ServiceCategory;
  materialCategory: string;
  condition: ItemCondition;
  quantity: number;
  estimatedWeightKg?: number;
  indicativePricePaise: number;
  imageUrls: string[];
  generalLocality: string;
  availability: 'available' | 'reserved' | 'completed' | 'archived';
  status: 'active' | 'flagged' | 'removed';
  isDemoData: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PrivatePickupLocation {
  requestId: string;
  citizenUid: string;
  city: string;
  locality: string;
  street: string;
  building?: string;
  landmark?: string;
  instructions?: string;
  lat?: number;
  lng?: number;
  accuracyMeters?: number;
  sourceMode: LocationSourceMode;
  updatedAt: string;
}

export interface PayoutAuthorization {
  requestId: string;
  citizenUid: string;
  partnerId: string;
  recipientVpa: string;
  recipientName: string;
  amountPaise: number;
  consentGranted: boolean;
  grantedAt: string;
  updatedAt: string;
}

export interface PickupRequest {
  id: string;
  referenceCode: string;
  citizenUid: string;
  collectorUid?: string;
  partnerId: string;
  serviceCategory: ServiceCategory;
  materialCategory: string;
  itemTitle: string;
  itemDescription?: string;
  condition?: ItemCondition;
  estimatedWeightKg?: number;
  actualWeightKg?: number;
  unitCount?: number;
  indicativePricePaise: number;
  proposedPricePaise?: number;
  finalPricePaise?: number;
  paymentDirection: PaymentDirection;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  externalPaymentRef?: string;
  status: CollectionStatus;
  outcome: ProcessingOutcome;
  slotDate: string;
  slotWindow: string;
  generalLocality: string;
  photoUrls: string[];
  idempotencyKey: string;
  exclusiveSlot?: boolean;
  lastEventId?: string;
  revision: number;
  isDemoData: boolean;
  privateLocation?: PrivatePickupLocation;
  createdAt: string;
  updatedAt: string;
}

export interface PickupEvent {
  id: string;
  requestId: string;
  citizenUid: string;
  actorUid: string;
  actorRole: UserRole;
  fromStatus?: CollectionStatus;
  toStatus: CollectionStatus;
  note?: string;
  createdAt: string;
}

export interface ExternalPaymentRecord {
  id: string;
  requestId: string;
  citizenUid: string;
  partnerId: string;
  direction: 'citizen_pays' | 'partner_pays';
  method: 'upi' | 'cash_on_pickup';
  amountPaise: number;
  status: Exclude<PaymentStatus, 'not_applicable'>;
  txRef?: string;
  reconciledByUid?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  deepLink?: string;
  read: boolean;
  createdAt: string;
}

export type DisputeReasonCode =
  | 'weight_mismatch'
  | 'price_disagreement'
  | 'payment_unverified'
  | 'missed_pickup'
  | 'item_condition'
  | 'other';

export interface Dispute {
  id: string;
  requestId: string;
  reporterUid: string;
  reasonCode: DisputeReasonCode;
  description: string;
  status: 'open' | 'under_review' | 'resolved' | 'rejected';
  resolutionNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt: string;
}

export interface AppOperationalConfig {
  id: string;
  mode: 'demo' | 'live';
  liveListingsEnabled: boolean;
  liveCollectionsEnabled: boolean;
  externalUpiEnabled: boolean;
  confirmedUpiVpa: string;
  confirmedUpiName: string;
  confirmedUpiPartnerId: string;
  storageProvider: 'firebase' | 'supabase' | 'demo_local';
  geminiConfigured: boolean;
  updatedAt: string;
}

export interface LocalDraft {
  id: string;
  kind: 'listing' | 'pickup';
  payload: Record<string, unknown>;
  syncState: 'saved_locally' | 'upload_pending' | 'ready_to_submit' | 'submitting' | 'submitted' | 'submission_failed';
  errorMessage?: string;
  updatedAt: string;
}
