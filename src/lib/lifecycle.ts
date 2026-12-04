import type { CollectionStatus, UserRole } from '../types/domain';

export const TERMINAL_COLLECTION_STATUSES: ReadonlySet<CollectionStatus> = new Set([
  'completed',
  'cancelled',
  'rejected',
]);

export interface TransitionRule {
  next: CollectionStatus[];
  allowedActors: UserRole[];
}

export const COLLECTION_TRANSITIONS: Record<CollectionStatus, TransitionRule> = {
  draft: {
    next: ['requested', 'cancelled'],
    allowedActors: ['citizen', 'admin'],
  },
  requested: {
    next: ['awaiting_partner_acceptance', 'accepted', 'rejected', 'cancelled', 'disputed'],
    allowedActors: ['citizen', 'collector', 'partner', 'admin'],
  },
  awaiting_partner_acceptance: {
    next: ['accepted', 'rejected', 'cancelled', 'disputed'],
    allowedActors: ['citizen', 'partner', 'collector', 'admin'],
  },
  accepted: {
    next: ['scheduled', 'collector_assigned', 'collector_en_route', 'cancelled', 'disputed'],
    allowedActors: ['citizen', 'collector', 'partner', 'admin'],
  },
  scheduled: {
    next: ['collector_assigned', 'collector_en_route', 'cancelled', 'disputed'],
    allowedActors: ['citizen', 'collector', 'partner', 'admin'],
  },
  collector_assigned: {
    next: ['collector_en_route', 'cancelled', 'disputed'],
    allowedActors: ['citizen', 'collector', 'partner', 'admin'],
  },
  collector_en_route: {
    next: ['collection_attempted', 'items_collected', 'disputed'],
    allowedActors: ['collector', 'admin'],
  },
  collection_attempted: {
    next: ['collector_en_route', 'items_collected', 'scheduled', 'disputed', 'cancelled'],
    allowedActors: ['collector', 'citizen', 'admin'],
  },
  items_collected: {
    next: ['weight_recorded', 'material_handed_over', 'disputed'],
    allowedActors: ['collector', 'partner', 'admin'],
  },
  weight_recorded: {
    next: ['final_price_proposed', 'material_handed_over', 'disputed'],
    allowedActors: ['collector', 'partner', 'admin'],
  },
  final_price_proposed: {
    next: ['final_price_accepted', 'disputed'],
    allowedActors: ['citizen', 'admin'],
  },
  final_price_accepted: {
    next: ['awaiting_external_payment', 'material_handed_over', 'disputed'],
    allowedActors: ['citizen', 'collector', 'partner', 'admin'],
  },
  awaiting_external_payment: {
    next: ['material_handed_over', 'processing_in_progress', 'disputed'],
    allowedActors: ['citizen', 'collector', 'partner', 'admin'],
  },
  material_handed_over: {
    next: ['processing_in_progress', 'repaired', 'donated', 'reused', 'recycled', 'completed', 'disputed'],
    allowedActors: ['partner', 'collector', 'admin'],
  },
  processing_in_progress: {
    next: ['repaired', 'donated', 'reused', 'recycled', 'completed', 'disputed'],
    allowedActors: ['partner', 'admin'],
  },
  repaired: {
    next: ['completed', 'disputed'],
    allowedActors: ['partner', 'admin'],
  },
  donated: {
    next: ['completed', 'disputed'],
    allowedActors: ['partner', 'admin'],
  },
  reused: {
    next: ['completed', 'disputed'],
    allowedActors: ['partner', 'admin'],
  },
  recycled: {
    next: ['completed', 'disputed'],
    allowedActors: ['partner', 'admin'],
  },
  disputed: {
    next: ['scheduled', 'completed', 'cancelled', 'rejected'],
    allowedActors: ['admin'],
  },
  completed: {
    next: [],
    allowedActors: ['admin'],
  },
  cancelled: {
    next: [],
    allowedActors: ['admin'],
  },
  rejected: {
    next: [],
    allowedActors: ['admin'],
  },
};

export function isTerminalCollectionState(status: CollectionStatus): boolean {
  return TERMINAL_COLLECTION_STATUSES.has(status);
}

export function canTransitionCollectionState(params: {
  from: CollectionStatus;
  to: CollectionStatus;
  actorRole: UserRole;
  isOwnerCitizen?: boolean;
}): { allowed: boolean; reason?: string } {
  const { from, to, actorRole, isOwnerCitizen } = params;

  if (actorRole === 'admin') {
    return { allowed: true };
  }

  if (isTerminalCollectionState(from)) {
    return { allowed: false, reason: `State "${from}" is terminal and locked.` };
  }

  // Citizens cannot cancel after collector is en route or items are collected
  if (
    to === 'cancelled' &&
    actorRole === 'citizen' &&
    ['collector_en_route', 'items_collected', 'weight_recorded', 'material_handed_over', 'processing_in_progress'].includes(from)
  ) {
    return {
      allowed: false,
      reason: 'Cancellation is not allowed after pickup dispatch. Raise a dispute instead.',
    };
  }

  if (actorRole === 'citizen' && isOwnerCitizen === false) {
    return { allowed: false, reason: 'Only the owning citizen can perform this action.' };
  }

  const rule = COLLECTION_TRANSITIONS[from];
  if (!rule) {
    return { allowed: false, reason: `Unknown status "${from}".` };
  }
  if (!rule.next.includes(to)) {
    return { allowed: false, reason: `Transition from "${from}" to "${to}" is not permitted.` };
  }
  if (!rule.allowedActors.includes(actorRole)) {
    return { allowed: false, reason: `Role "${actorRole}" cannot transition from "${from}" to "${to}".` };
  }

  return { allowed: true };
}

export function calculateIndicativePricePaise(weightOrUnits: number, ratePaisePerUnit: number): number {
  if (!Number.isFinite(weightOrUnits) || weightOrUnits <= 0) return 0;
  if (!Number.isFinite(ratePaisePerUnit) || ratePaisePerUnit <= 0) return 0;
  return Math.round(weightOrUnits * ratePaisePerUnit);
}

export function formatInrFromPaise(paise: number): string {
  const safe = Number.isFinite(paise) ? Math.max(0, Math.round(paise)) : 0;
  const rupees = safe / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: safe % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

export function generateCollectionRefCode(seedNumber?: number): string {
  const num = seedNumber ?? Math.floor(100000 + Math.random() * 900000);
  return `RLP-JBP-${num}`;
}

export const LIFECYCLE_MILESTONES: { status: CollectionStatus; labelEn: string; labelHi: string }[] = [
  { status: 'requested', labelEn: 'Request Registered', labelHi: 'अनुरोध दर्ज' },
  { status: 'accepted', labelEn: 'Partner Accepted', labelHi: 'पार्टनर स्वीकृत' },
  { status: 'collector_en_route', labelEn: 'Collector En Route', labelHi: 'संग्रहकर्ता मार्ग में' },
  { status: 'weight_recorded', labelEn: 'Weight Verified', labelHi: 'वजन सत्यापित' },
  { status: 'final_price_accepted', labelEn: 'Price Agreed', labelHi: 'मूल्य सहमत' },
  { status: 'material_handed_over', labelEn: 'Material Handed Over', labelHi: 'सामग्री सुपुर्द' },
  { status: 'completed', labelEn: 'Outcome Documented', labelHi: 'परिणाम दर्ज' },
];

export const PICKUP_TIME_SLOTS = [
  '09:00 AM - 11:00 AM',
  '11:00 AM - 01:00 PM',
  '02:00 PM - 04:00 PM',
  '04:00 PM - 06:00 PM',
] as const;

export function pickupDateInJabalpur(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((entry) => entry.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
