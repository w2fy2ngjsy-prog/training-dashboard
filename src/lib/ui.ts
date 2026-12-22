import { useSyncExternalStore } from "react";
import type { Split } from "../types";

/** Tiny external store; optional localStorage persistence for drafts. */
function createStore<T>(initial: T, persistKey?: string) {
  let state = initial;
  if (persistKey) {
    try { const raw = localStorage.getItem(persistKey); if (raw) state = JSON.parse(raw); } catch { /* ignore */ }
  }
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set(next: T | ((s: T) => T)) {
      state = typeof next === "function" ? (next as (s: T) => T)(state) : next;
      if (persistKey) {
        try {
          if (state == null) localStorage.removeItem(persistKey);
          else localStorage.setItem(persistKey, JSON.stringify(state));
        } catch { /* ignore */ }
      }
      listeners.forEach((l) => l());
    },
    use(): T {
      return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state);
    },
  };
}

// ── Sheets ───────────────────────────────────────────────────
export type SheetState =
  | null
  | { kind: "log" }
  | { kind: "settings" }
  | { kind: "gymPick" }
  | { kind: "run"; id?: string }
  | { kind: "surf"; id?: string }
  | { kind: "weight"; id?: string }
  | { kind: "flex"; id?: string }
  | { kind: "mobilityEntry"; id: string }
  | { kind: "postrun"; long: boolean; evening?: boolean }
  | { kind: "goal"; id?: string }
  | { kind: "planEdit"; day?: number }
  | { kind: "pause"; id?: string }
  | { kind: "session"; day: string; id: string }
  | { kind: "exercise"; name: string }
  | { kind: "stretch"; id: string; back?: SheetState };

export const sheetStore = createStore<SheetState>(null);
export const openSheet = (s: SheetState) => sheetStore.set(s);
export const closeSheet = () => sheetStore.set(null);

// ── Gym draft (persists across reloads so a workout is never lost) ──
export interface DraftSet { kg: string; reps: string; done: boolean }
export interface GymDraft {
  id: string;
  editing: boolean;
  plan?: string;
  split: Split;
  variant: "A" | "B";
  date: string;
  startedAt: number;
  /** Kept when editing an existing session. */
  durationSec?: number;
  createdAt?: number;
  notes?: string;
  exercises: { name: string; sets: DraftSet[] }[];
}

export const draftStore = createStore<GymDraft | null>(null, "tdv2:gymDraft");
export const gymOpenStore = createStore<boolean>(false);

// ── Toast ────────────────────────────────────────────────────
export const toastStore = createStore<string | null>(null);
let toastTimer: ReturnType<typeof setTimeout> | undefined;
export function toast(msg: string) {
  toastStore.set(msg);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastStore.set(null), 2200);
}

// ── Mobility tab: which routine is shown ─────────────────────
export const mobilityTabStore = createStore<"daily" | "prehab" | "splits">("daily");

// ── Plan tab: which week is shown (null = this week) ─────────
export const planWeekStore = createStore<{ week: string; day?: string } | null>(null);
