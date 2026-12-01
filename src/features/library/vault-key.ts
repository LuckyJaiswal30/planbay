"use client";

import { useSyncExternalStore } from "react";

let key: CryptoKey | null = null;
const listeners = new Set<() => void>();

/** The unlocked vault key, kept only in this tab's memory and never written anywhere. */
export const vault = {
  get: () => key,
  set(next: CryptoKey | null) {
    key = next;
    listeners.forEach((l) => l());
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
};

export const useVaultKey = () => useSyncExternalStore(vault.subscribe, vault.get, () => null);
