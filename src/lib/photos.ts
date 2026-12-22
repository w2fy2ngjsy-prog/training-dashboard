// Own photos per exercise, kept on this device in IndexedDB (never in the repo).
// Keyed by illustration key, so the same movement in two routines shares a photo.
import { useSyncExternalStore } from "react";

const DB_NAME = "tdv2-photos", STORE = "photos";
const urls = new Map<string, string>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => { resolve(req ? req.result : undefined); db.close(); };
    t.onerror = () => { reject(t.error); db.close(); };
  });
}

async function all(): Promise<[string, Blob][]> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const out: [string, Blob][] = [];
    const req = db.transaction(STORE).objectStore(STORE).openCursor();
    req.onsuccess = () => {
      const c = req.result;
      if (c) { out.push([String(c.key), c.value as Blob]); c.continue(); } else { resolve(out); db.close(); }
    };
    req.onerror = () => { reject(req.error); db.close(); };
  });
}

function show(key: string, blob: Blob | null) {
  const old = urls.get(key);
  if (old) URL.revokeObjectURL(old);
  if (blob) urls.set(key, URL.createObjectURL(blob)); else urls.delete(key);
}

let loaded: Promise<void> | null = null;
export function loadPhotos() {
  loaded ??= all().then((list) => { list.forEach(([k, b]) => show(k, b)); emit(); }).catch(() => {});
  return loaded;
}

/** Shrink to max 1200 px JPEG so a dozen photos stay small. */
async function shrink(file: Blob): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((res) => c.toBlob((b) => res(b ?? file), "image/jpeg", 0.85));
  } catch { return file; } finally { URL.revokeObjectURL(url); }
}

export async function setPhoto(key: string, file: Blob) {
  const blob = await shrink(file);
  await tx("readwrite", (s) => s.put(blob, key));
  show(key, blob); emit();
}

export async function removePhoto(key: string) {
  await tx("readwrite", (s) => s.delete(key));
  show(key, null); emit();
}

export function usePhoto(key: string | undefined): string | undefined {
  return useSyncExternalStore(
    (l) => { listeners.add(l); loadPhotos(); return () => listeners.delete(l); },
    () => (key ? urls.get(key) : undefined),
  );
}

const toDataUrl = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(b); });

/** For the backup file: { artKey: data URL }. */
export async function exportPhotos(): Promise<Record<string, string>> {
  try { return Object.fromEntries(await Promise.all((await all()).map(async ([k, b]) => [k, await toDataUrl(b)] as const))); }
  catch { return {}; }
}

/** Replace all photos with the ones from a backup. */
export async function importPhotos(map: Record<string, string>) {
  const entries = await Promise.all(Object.entries(map).filter(([, v]) => typeof v === "string" && v.startsWith("data:image/"))
    .map(async ([k, v]) => [k, await (await fetch(v)).blob()] as const));
  await tx("readwrite", (s) => s.clear());
  for (const [k, b] of entries) await tx("readwrite", (s) => s.put(b, k));
  for (const k of [...urls.keys()]) show(k, null);
  entries.forEach(([k, b]) => show(k, b));
  emit();
}
