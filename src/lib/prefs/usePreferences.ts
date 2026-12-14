"use client";

import { useSyncExternalStore } from "react";
import { EMPTY_PREFS, readPrefs, subscribePrefs, type Preferences } from "./preferences";

export function usePreferences(): Preferences {
  return useSyncExternalStore(subscribePrefs, readPrefs, () => EMPTY_PREFS);
}
