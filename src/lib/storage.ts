import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Method, Tea } from '../data/types';

const KEY = 'teatimer.v1';

export interface Prefs {
  teaId: string;
  method: Method;
  vesselMl: Record<Method, number>;
  /** Custom infusion times keyed by `${teaId}.${method}`. */
  customTimes: Record<string, number[]>;
  /** Teas the user added from an online search. */
  savedTeas: Tea[];
}

export const DEFAULT_PREFS: Prefs = {
  teaId: 'dhp',
  method: 'gongfu',
  vesselMl: { gongfu: 100, western: 400 },
  customTimes: {},
  savedTeas: [],
};

export async function loadPrefs(): Promise<Prefs> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return DEFAULT_PREFS;
    const p = JSON.parse(raw) as Partial<Prefs>;
    return { ...DEFAULT_PREFS, ...p, vesselMl: { ...DEFAULT_PREFS.vesselMl, ...p.vesselMl } };
  } catch {
    return DEFAULT_PREFS;
  }
}

export async function savePrefs(p: Prefs): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // Storage is a convenience; the app works without it.
  }
}
