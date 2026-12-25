'use client';

import { createContext, use } from 'react';

import { type Category, withOwn } from '@/core/categories';
import { DEFAULT_SETTINGS, type Settings } from '@/core/settings';
import type { FullItem } from '@/core/types';

const AppData = createContext<{
  items: FullItem[];
  categories: Category[];
  settings: Settings;
}>({ items: [], categories: withOwn([]), settings: DEFAULT_SETTINGS });

/** Filled by the layout once; pages do not send the list again. */
export const AppDataProvider = AppData.Provider;

export const useItems = () => use(AppData).items;

/** The built-in categories and the person's own ones. */
export const useCategories = () => use(AppData).categories;

export const useSettings = () => use(AppData).settings;
