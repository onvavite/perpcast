"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AppState, defaultState, loadState, saveState } from "./storage";
import { checkLiquidations } from "./trading";
import { AssetSymbol } from "./markets";

/**
 * Module-level store: a single AppState shared by every component on the page,
 * persisted to localStorage. SSR-safe — returns default state on the server
 * and hydrates on first client read.
 */

let state: AppState = defaultState();
let hydrated = false;
const listeners = new Set<() => void>();
let marks: Partial<Record<AssetSymbol, number>> = {};

function emit() {
  for (const l of listeners) l();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function getSnapshot(): AppState {
  return state;
}

function getServerSnapshot(): AppState {
  return defaultState();
}

export function initStore() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  state = loadState();
}

export function getState(): AppState {
  return state;
}

export function setState(fn: (prev: AppState) => AppState) {
  initStore();
  state = fn(state);
  saveState(state);
  emit();
}

export function setMarks(m: Partial<Record<AssetSymbol, number>>) {
  initStore();
  marks = { ...marks, ...m };
  // Liquidation check runs on every price tick.
  const next = checkLiquidations(state, marks);
  if (next !== state) {
    state = next;
    saveState(state);
    emit();
  }
}

export function useAppState() {
  // Hydration from localStorage happens in an effect, NOT during render:
  // the server prerenders defaultState() and the first client render must
  // render exactly the same, otherwise React throws hydration error #418.
  // (The balance chip had exactly this bug: module-level `hydrated` was
  // already true on the client's first render but false on the server.)
  const [hydratedState, setHydratedState] = useState(hydrated);
  useEffect(() => {
    initStore();
    setHydratedState(hydrated);
  }, []);
  const s = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return {
    state: s,
    update: (fn: (prev: AppState) => AppState) => setState(fn),
    hydrated: hydratedState,
  };
}
