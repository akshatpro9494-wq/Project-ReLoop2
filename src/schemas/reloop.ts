import { z } from 'zod';

export const idSchema = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[a-zA-Z0-9_-]+$/, 'Identifier may only contain letters, digits, hyphens, and underscores.');

export const serviceCategorySchema = z.enum([
  'recycle',
  'e-waste',
  'donate',
  'repair',
  'exchange',
  'sell-scrap',
]);

export const organizationTypeSchema = z.enum([
  'scrap_dealer',
  'recycler',
  'repair_centre',
  'ngo',
  'collector_hub',
]);

export const itemConditionSchema = z.enum([
  'new',
  'like_new',
  'good',
  'fair',
  'for_parts',
  'scrap',
]);

export const upiIdSchema = z
  .string()
  .trim()
  .min(5, 'UPI ID is too short')
  .max(100, 'UPI ID is too long')
  .regex(/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9]{2,32}$/, 'Enter a valid UPI ID (e.g., name@bank)');

export const locationPayloadSchema = z.object({
  city: z.string().trim().min(2).max(60),
  locality: z.string().trim().min(2).max(100),
  street: z.string().trim().min(3, 'Enter street or pickup point').max(160),
  building: z.string().trim().max(120).optional(),
  landmark: z.string().trim().max(120).optional(),
  instructions: z.string().trim().max(240).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  accuracyMeters: z.number().min(0).max(50000).optional(),
  sourceMode: z.enum(['geolocation', 'map_pin', 'manual']),
});

export const listingInputSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
  description: z.string().trim().min(10, 'Add at least 10 characters describing condition and details').max(1500),
  serviceCategory: serviceCategorySchema,
  materialCategory: z.string().trim().min(2).max(60),
  condition: itemConditionSchema,
  quantity: z.number().int().min(1).max(10000),
  estimatedWeightKg: z.number().min(0).max(50000).optional(),
  indicativePricePaise: z.number().int().min(0).max(100000000),
  imageUrls: z.array(z.string().min(1).max(1000)).max(6),
  generalLocality: z.string().trim().min(2, 'Select a Jabalpur locality').max(100),
});

export const pickupRequestInputSchema = z
  .object({
    serviceCategory: serviceCategorySchema,
    materialCategory: z.string().trim().min(2).max(60),
    itemTitle: z.string().trim().min(2, 'Provide a short item summary').max(140),
    itemDescription: z.string().trim().max(1500).optional(),
    condition: itemConditionSchema.optional(),
    estimatedWeightKg: z.number().min(0).max(50000).optional(),
    unitCount: z.number().int().min(1).max(10000).optional(),
    indicativePricePaise: z.number().int().min(0).max(100000000),
    partnerId: idSchema,
    slotDate: z.string().min(8).max(20),
    slotWindow: z.string().min(3).max(40),
    paymentDirection: z.enum(['citizen_pays', 'partner_pays', 'none']),
    paymentMethod: z.enum([
      'upi',
      'card_unavailable',
      'netbanking_unavailable',
      'cash_on_pickup',
      'none',
    ]),
    photoUrls: z.array(z.string().min(1).max(1000)).max(6),
    location: locationPayloadSchema,
    idempotencyKey: z.string().min(8).max(128),
    batterySafetyConfirmed: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.serviceCategory === 'e-waste' && data.batterySafetyConfirmed !== true) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['batterySafetyConfirmed'],
        message: 'Confirm e-waste & lithium battery isolation safety guidance before booking.',
      });
    }
    if (
      data.serviceCategory === 'sell-scrap' &&
      (data.estimatedWeightKg === undefined || data.estimatedWeightKg <= 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['estimatedWeightKg'],
        message: 'Provide an estimated weight in kg for scrap pricing.',
      });
    }
    if (
      data.paymentMethod === 'card_unavailable' ||
      data.paymentMethod === 'netbanking_unavailable'
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['paymentMethod'],
        message: 'Online card and net-banking gateways are unavailable in this release. Select UPI or Cash on Pickup.',
      });
    }
  });

export const partnerApplicationSchema = z.object({
  name: z.string().trim().min(2, 'Organization name must be at least 2 characters').max(120),
  organizationType: organizationTypeSchema,
  categories: z.array(serviceCategorySchema).min(1, 'Select at least one service category').max(6),
  serviceZones: z.array(z.string().trim().min(2).max(100)).min(1, 'Select at least one Jabalpur zone').max(20),
  description: z.string().trim().min(10, 'Describe your facility and accepted materials').max(600),
  registrationNumber: z.string().trim().max(80).optional(),
  contactEmail: z.string().trim().email('Enter a valid organization contact email').max(160),
  contactPhone: z.string().trim().min(7, 'Enter a valid contact phone number').max(24),
  proposedUpiVpa: z.union([z.literal(''), upiIdSchema]).optional(),
  proposedUpiName: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(400).optional(),
});

export const staffProvisionSchema = z.object({
  uid: idSchema,
  role: z.enum(['collector', 'partner']),
  partnerId: idSchema,
  active: z.boolean(),
  displayName: z.string().trim().max(100).optional(),
});

export const operationalSettingsSchema = z.object({
  liveListingsEnabled: z.boolean(),
  liveCollectionsEnabled: z.boolean(),
  externalUpiEnabled: z.boolean(),
  confirmedUpiVpa: z.union([z.literal(''), upiIdSchema]),
  confirmedUpiName: z.string().trim().max(100),
  confirmedUpiPartnerId: z.union([z.literal(''), idSchema]),
});

export const disputeInputSchema = z.object({
  requestId: idSchema,
  reasonCode: z.enum([
    'weight_mismatch',
    'price_disagreement',
    'payment_unverified',
    'missed_pickup',
    'item_condition',
    'other',
  ]),
  description: z.string().trim().min(5, 'Provide at least 5 characters explaining the issue').max(1000),
});
