/** Story data for FavoritesList; the generated stories read these exports. */
import type { Favorite, FavoriteFolder } from './FavoritesList';

export const FOLDERS: Array<FavoriteFolder> = [
  { id: 'product', name: 'Product' },
  { id: 'personal', name: 'Personal' },
];

export const FAVORITES: Array<Favorite> = [
  { id: 'website', label: 'Website Redesign', icon: 'folder', href: '#/projects/website', folderId: 'product' },
  { id: 'mobile', label: 'Mobile App', icon: 'star', href: '#/projects/mobile', folderId: 'personal' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    id: 'favorites',
    folders: FOLDERS,
    favorites: FAVORITES,
    loading: false,
    error: false,
    disabled: false,
  },
  loading: { id: 'favorites-loading', loading: true },
  error: { id: 'favorites-error', error: true },
  disabled: { id: 'favorites-disabled', disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  empty: { id: 'favorites-empty', folders: [], favorites: [] },
};
