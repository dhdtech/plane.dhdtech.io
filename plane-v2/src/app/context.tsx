import { createContext, useContext } from 'react';
import type { NavigateOptions } from './router';

export type PreviewState = 'ready' | 'loading' | 'empty' | 'error';

export interface AppContextValue {
  path: string;
  navigate: (path: string, options?: NavigateOptions) => void;
  previewState: PreviewState;
  setPreviewState: (state: PreviewState) => void;
  createSignal: number;
  requestCreate: () => void;
  clearCreateSignal: () => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
}

export const AppContext = createContext<AppContextValue>({
  path: '/app/home',
  navigate: () => undefined,
  previewState: 'ready',
  setPreviewState: () => undefined,
  createSignal: 0,
  requestCreate: () => undefined,
  clearCreateSignal: () => undefined,
  paletteOpen: false,
  setPaletteOpen: () => undefined,
});

export const useApp = (): AppContextValue => useContext(AppContext);
