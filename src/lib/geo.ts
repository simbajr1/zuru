import { useCallback, useEffect, useState } from "react";
import { CONSENT_EVENT, readConsent } from "./consent";

export const CITY_KEY = "vibescout:city";
export const CITY_EVENT = "vibescout:city-change";

export type Town = { name: string; lat: number; lon: number };

/** Major Kenyan towns used for on-device reverse geocoding (no external API). */
export const TOWNS: Town[] = [
  { name: "Nairobi", lat: -1.2921, lon: 36.8219 },
  { name: "Mombasa", lat: -4.0435, lon: 39.6682 },
  { name: "Kisumu", lat: -0.0917, lon: 34.768 },
  { name: "Nakuru", lat: -0.3031, lon: 36.08 },
  { name: "Eldoret", lat: 0.5143, lon: 35.2698 },
  { name: "Thika", lat: -1.0333, lon: 37.0693 },
  { name: "Nyeri", lat: -0.4169, lon: 36.9514 },
  { name: "Naivasha", lat: -0.7167, lon: 36.4333 },
  { name: "Machakos", lat: -1.5177, lon: 37.2634 },
  { name: "Kakamega", lat: 0.2827, lon: 34.7519 },
  { name: "Meru", lat: 0.0463, lon: 37.6559 },
  { name: "Nanyuki", lat: 0.0068, lon: 37.0723 },
  { name: "Malindi", lat: -3.2192, lon: 40.1169 },
  { name: "Diani", lat: -4.2767, lon: 39.5926 },
  { name: "Kitale", lat: 1.0157, lon: 35.0062 },
  { name: "Garissa", lat: -0.4536, lon: 39.6461 },
  { name: "Kericho", lat: -0.3689, lon: 35.2863 },
  { name: "Bungoma", lat: 0.5635, lon: 34.5606 },
  { name: "Embu", lat: -0.5389, lon: 37.4575 },
  { name: "Kisii", lat: -0.6817, lon: 34.7667 },
];

function distanceKm(aLat: number, aLon: number, b: Town) {
  const R = 6371;
  const dLat = ((b.lat - aLat) * Math.PI) / 180;
  const dLon = ((b.lon - aLon) * Math.PI) / 180;
  const la1 = (aLat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function nearestTown(lat: number, lon: number) {
  let best = TOWNS[0];
  let bestD = Infinity;
  for (const t of TOWNS) {
    const d = distanceKm(lat, lon, t);
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  return { town: best.name, km: Math.round(bestD) };
}

export function readCity(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(CITY_KEY);
}

export function setCity(city: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CITY_KEY, city);
  window.dispatchEvent(new CustomEvent(CITY_EVENT, { detail: city }));
}

export type LocationState = {
  city: string | null;
  detected: string | null;
  status: "idle" | "locating" | "ready" | "denied" | "unsupported" | "needs-consent";
};

/**
 * Detects the visitor's nearest Kenyan town from the device location
 * (only after privacy consent for location) and keeps it in sync with the
 * city chosen in the header.
 */
export function useAutoLocation() {
  const [state, setState] = useState<LocationState>({
    city: null,
    detected: null,
    status: "idle",
  });

  const locate = useCallback((force = false) => {
    if (typeof window === "undefined") return;
    const consent = readConsent();
    if (!consent?.location) {
      setState((s) => ({ ...s, status: "needs-consent" }));
      return;
    }
    if (!("geolocation" in navigator)) {
      setState((s) => ({ ...s, status: "unsupported" }));
      return;
    }
    if (!force && window.sessionStorage.getItem("vibescout:geo-done")) {
      return;
    }
    setState((s) => ({ ...s, status: "locating" }));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { town } = nearestTown(pos.coords.latitude, pos.coords.longitude);
        window.sessionStorage.setItem("vibescout:geo-done", "1");
        setCity(town);
        setState({ city: town, detected: town, status: "ready" });
      },
      () => {
        window.sessionStorage.setItem("vibescout:geo-done", "1");
        setState((s) => ({ ...s, status: "denied" }));
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 10 * 60 * 1000 },
    );
  }, []);

  useEffect(() => {
    const saved = readCity();
    setState((s) => ({ ...s, city: saved }));
    const onCity = (e: Event) =>
      setState((s) => ({ ...s, city: (e as CustomEvent<string>).detail, status: "ready" }));
    const onConsent = () => locate(true);
    window.addEventListener(CITY_EVENT, onCity);
    window.addEventListener(CONSENT_EVENT, onConsent);
    locate();
    return () => {
      window.removeEventListener(CITY_EVENT, onCity);
      window.removeEventListener(CONSENT_EVENT, onConsent);
    };
  }, [locate]);


  return { ...state, locate };
}

/** Turns a city into a radar query focused on that town. */
export function cityQuery(city: string | null) {
  if (!city || city === "All Kenya") {
    return "events, parties, beach parties, club nights, concerts and festivals this weekend across Kenya - Nairobi, Kisumu, Mombasa, Diani, Nakuru, Eldoret";
  }
  return `events, parties, beach parties, club nights, concerts and festivals happening this week and this weekend in ${city}, Kenya`;
}
