import type { Currency } from './money';
import type { Bands } from './values';

export type CardSize = 'small' | 'medium' | 'large';

/** Shared by every device, so they live in the database. */
export type Settings = {
  currency: Currency;
  store: string;
  /** Warning level for new items; null means no warning. */
  lowAt: number | null;
  bands: Bands;
  cardSize: CardSize;
  /** Places, drawers and slots; off until there is a storage system. */
  showPlaces: boolean;
  /** /api/items and /api/parts; there is no login, so off by default. */
  api: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  currency: 'EUR',
  store: 'AliExpress',
  lowAt: null,
  bands: 5,
  cardSize: 'medium',
  showPlaces: false,
  api: false,
};
