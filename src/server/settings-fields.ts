import { z } from 'zod';

import { CURRENCIES } from '@/core/money';

export const SettingsFields = z.object({
  currency: z.enum(CURRENCIES),
  store: z.string().trim().max(120),
  lowAt: z.int().min(0).max(1_000_000).nullable(),
  bands: z.union([z.literal(0), z.literal(4), z.literal(5)]),
  cardSize: z.enum(['small', 'medium', 'large']),
  showPlaces: z.boolean(),
  api: z.boolean(),
});
