// Client-side localStorage helper for app user (RUT-based) session.
import { useEffect, useState } from "react";

const KEY = "cele:appUser";

export type AppUserSession = { id: string; nickname: string; rut: string; tutorial_seen?: boolean };

export function saveSession(s: AppUserSession) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(s));
  window.dispatchEvent(new Event("cele:session"));
}

export function clearSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("cele:session"));
}

export function readSession(): AppUserSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as AppUserSession) : null;
  } catch {
    return null;
  }
}

export function useAppUser(): AppUserSession | null {
  const [s, setS] = useState<AppUserSession | null>(null);
  useEffect(() => {
    setS(readSession());
    const handler = () => setS(readSession());
    window.addEventListener("cele:session", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("cele:session", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);
  return s;
}
