import type {
  AppOperationalConfig,
  Partner,
  PaymentDirection,
  PaymentStatus,
  PayoutAuthorization,
  PickupRequest,
  UserRole,
} from '../types/domain';

const UPI_REGEX = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9]{2,32}$/;

export function isValidUpiId(upiId: string): boolean {
  return UPI_REGEX.test(upiId.trim());
}

export function maskUpiId(upiId: string): string {
  const clean = upiId.trim();
  const atIndex = clean.indexOf('@');
  if (atIndex <= 0) return '***';
  const local = clean.slice(0, atIndex);
  const handle = clean.slice(atIndex);
  if (local.length <= 2) {
    return `${local[0] ?? '*'}***${handle}`;
  }
  return `${local.slice(0, 2)}${'*'.repeat(Math.min(5, Math.max(2, local.length - 2)))}${handle}`;
}

export interface UpiInitiationResult {
  enabled: boolean;
  uri: string | null;
  reason?: string;
}

export function buildExternalUpiDeepLink(params: {
  externalUpiEnabled: boolean;
  confirmedVpa: string;
  recipientName: string;
  amountPaise: number;
  transactionRef: string;
  note: string;
  isDemoOrder: boolean;
}): UpiInitiationResult {
  if (params.isDemoOrder) {
    return {
      enabled: false,
      uri: null,
      reason: 'External UPI initiation is disabled for fictional demonstration orders.',
    };
  }
  if (!params.externalUpiEnabled) {
    return {
      enabled: false,
      uri: null,
      reason: 'External UPI initiation is currently disabled in operational configuration.',
    };
  }
  const cleanVpa = params.confirmedVpa.trim();
  if (!isValidUpiId(cleanVpa)) {
    return {
      enabled: false,
      uri: null,
      reason: 'No confirmed, valid UPI VPA (@bank) is configured for this payment.',
    };
  }
  if (!Number.isInteger(params.amountPaise) || params.amountPaise <= 0) {
    return {
      enabled: false,
      uri: null,
      reason: 'Agreed amount must be greater than ₹0 before initiating UPI.',
    };
  }

  const amountRupees = (params.amountPaise / 100).toFixed(2);
  const query = new URLSearchParams({
    pa: cleanVpa,
    pn: params.recipientName.trim() || 'ReLoop Verified Participant',
    tr: params.transactionRef.trim(),
    tn: params.note.trim().slice(0, 80) || 'ReLoop Collection Payment',
    am: amountRupees,
    cu: 'INR',
  });

  return {
    enabled: true,
    uri: `upi://pay?${query.toString()}`,
  };
}

export interface ResolvedOrderUpi {
  enabled: boolean;
  direction: PaymentDirection;
  confirmedVpa: string;
  recipientName: string;
  amountPaise: number;
  reason?: string;
}

export function resolveRecipientUpiForOrder(params: {
  order: Pick<
    PickupRequest,
    'id' | 'partnerId' | 'paymentDirection' | 'paymentMethod' | 'finalPricePaise' | 'isDemoData'
  >;
  partner?: Partner | null;
  operationalConfig: AppOperationalConfig;
  payoutAuthorization?: PayoutAuthorization | null;
}): ResolvedOrderUpi {
  const { order, partner, operationalConfig, payoutAuthorization } = params;

  if (order.paymentDirection === 'none' || order.paymentMethod !== 'upi') {
    return {
      enabled: false,
      direction: order.paymentDirection,
      confirmedVpa: '',
      recipientName: '',
      amountPaise: 0,
      reason: 'This collection does not use external UPI payment.',
    };
  }

  if (order.isDemoData) {
    return {
      enabled: false,
      direction: order.paymentDirection,
      confirmedVpa: '',
      recipientName: '',
      amountPaise: 0,
      reason: 'External UPI initiation is disabled for fictional demonstration orders.',
    };
  }

  if (!operationalConfig.externalUpiEnabled) {
    return {
      enabled: false,
      direction: order.paymentDirection,
      confirmedVpa: '',
      recipientName: '',
      amountPaise: 0,
      reason: 'External UPI initiation is currently disabled in operational configuration.',
    };
  }

  const amountPaise = order.finalPricePaise ?? 0;
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    return {
      enabled: false,
      direction: order.paymentDirection,
      confirmedVpa: '',
      recipientName: '',
      amountPaise: 0,
      reason: 'Final agreed amount (> ₹0) is required before initiating external UPI.',
    };
  }

  if (order.paymentDirection === 'partner_pays') {
    if (!payoutAuthorization || !payoutAuthorization.consentGranted) {
      return {
        enabled: false,
        direction: 'partner_pays',
        confirmedVpa: '',
        recipientName: '',
        amountPaise,
        reason: 'Citizen must explicitly grant payout UPI consent on this order before partner payout initiation.',
      };
    }
    if (!isValidUpiId(payoutAuthorization.recipientVpa)) {
      return {
        enabled: false,
        direction: 'partner_pays',
        confirmedVpa: '',
        recipientName: '',
        amountPaise,
        reason: 'Citizen payout authorization does not contain a valid UPI VPA.',
      };
    }
    return {
      enabled: true,
      direction: 'partner_pays',
      confirmedVpa: payoutAuthorization.recipientVpa.trim(),
      recipientName: payoutAuthorization.recipientName.trim() || 'ReLoop Citizen',
      amountPaise,
    };
  }

  // Direction B: citizen_pays -> partner confirmed UPI (per-partner or global operational fallback)
  if (partner?.verified && partner.confirmedUpiVpa && isValidUpiId(partner.confirmedUpiVpa)) {
    return {
      enabled: true,
      direction: 'citizen_pays',
      confirmedVpa: partner.confirmedUpiVpa.trim(),
      recipientName: partner.confirmedUpiName?.trim() || partner.name || 'ReLoop Verified Partner',
      amountPaise,
    };
  }

  const globalAllowedForPartner =
    !operationalConfig.confirmedUpiPartnerId ||
    operationalConfig.confirmedUpiPartnerId === order.partnerId;

  if (globalAllowedForPartner && isValidUpiId(operationalConfig.confirmedUpiVpa)) {
    return {
      enabled: true,
      direction: 'citizen_pays',
      confirmedVpa: operationalConfig.confirmedUpiVpa.trim(),
      recipientName:
        operationalConfig.confirmedUpiName.trim() ||
        partner?.name ||
        'ReLoop Verified Partner',
      amountPaise,
    };
  }

  return {
    enabled: false,
    direction: 'citizen_pays',
    confirmedVpa: '',
    recipientName: partner?.name || '',
    amountPaise,
    reason: 'No admin-confirmed merchant UPI VPA (@bank) is configured for this partner.',
  };
}

export function buildUpiPaymentDetailsSummary(params: {
  direction: 'citizen_pays' | 'partner_pays';
  recipientName: string;
  confirmedVpa: string;
  amountPaise: number;
  transactionRef: string;
}): string {
  const rupees = (params.amountPaise / 100).toFixed(2);
  const label =
    params.direction === 'partner_pays'
      ? 'Partner Scrap Payout to Citizen'
      : 'Citizen Service Payment to Partner';
  return [
    `ReLoop External UPI (${label})`,
    `Payee Name: ${params.recipientName}`,
    `UPI ID (VPA): ${params.confirmedVpa}`,
    `Amount: INR ${rupees}`,
    `Reference: ${params.transactionRef}`,
  ].join('\n');
}

const PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  not_applicable: ['method_selected'],
  method_selected: ['initiated_externally', 'reported_by_participant', 'manually_reconciled', 'cancelled_or_failed', 'disputed'],
  initiated_externally: ['reported_by_participant', 'awaiting_verification', 'manually_reconciled', 'cancelled_or_failed', 'disputed'],
  reported_by_participant: ['awaiting_verification', 'manually_reconciled', 'disputed', 'cancelled_or_failed'],
  awaiting_verification: ['manually_reconciled', 'disputed', 'cancelled_or_failed'],
  manually_reconciled: [],
  cancelled_or_failed: ['method_selected'],
  disputed: ['awaiting_verification', 'manually_reconciled', 'cancelled_or_failed'],
};

export function canTransitionPaymentStatus(params: {
  from: PaymentStatus;
  to: PaymentStatus;
  actorRole: UserRole;
}): { allowed: boolean; reason?: string } {
  const { from, to, actorRole } = params;

  if (to === 'manually_reconciled' && actorRole !== 'partner' && actorRole !== 'admin') {
    return {
      allowed: false,
      reason: 'Citizens and collectors cannot self-verify payments. Only an authorized partner or admin can record manual reconciliation.',
    };
  }

  if (actorRole === 'admin') {
    return { allowed: true };
  }

  const allowedNext = PAYMENT_TRANSITIONS[from] ?? [];
  if (!allowedNext.includes(to)) {
    return { allowed: false, reason: `Payment state cannot move directly from "${from}" to "${to}".` };
  }

  return { allowed: true };
}

