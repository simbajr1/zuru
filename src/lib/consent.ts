import { useCallback, useEffect, useState } from "react";

export type Consent = {
  accepted: boolean;
  location: boolean;
  at: number;
};

const KEY = "vibescout:consent:v1";
export const CONSENT_EVENT = "vibescout:consent-change";

export function readConsent(): Consent | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Consent) : null;
  } catch {
    return null;
  }
}

export function writeConsent(next: Omit<Consent, "at">) {
  if (typeof window === "undefined") return;
  const value: Consent = { ...next, at: Date.now() };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: value }));
}

export function clearConsent() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEY);
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: null }));
}

/** Removes every trace of this visitor stored on the device. */
export function eraseLocalData() {
  if (typeof window === "undefined") return 0;
  const keys: string[] = [];
  for (let i = 0; i < window.localStorage.length; i++) {
    const k = window.localStorage.key(i);
    if (k && k.startsWith("vibescout:")) keys.push(k);
  }
  keys.forEach((k) => window.localStorage.removeItem(k));
  try {
    window.sessionStorage.clear();
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: null }));
  return keys.length;
}

export function useConsent() {
  const [consent, setConsent] = useState<Consent | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setConsent(readConsent());
    setReady(true);
    const onChange = (e: Event) => setConsent((e as CustomEvent<Consent | null>).detail ?? null);
    window.addEventListener(CONSENT_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_EVENT, onChange);
  }, []);

  const update = useCallback((next: Omit<Consent, "at">) => writeConsent(next), []);

  return { consent, ready, update };
}
