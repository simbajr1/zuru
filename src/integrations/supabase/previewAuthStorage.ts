// Storage adapter for the Supabase auth client. Previously brokered the
// session to Lovable's editor over postMessage when running inside a Lovable
// preview iframe; outside that sandbox (i.e. everywhere this app actually
// runs now) it was already just localStorage, so that's what this is.
export function brokeredPreviewStorage() {
  if (typeof window === "undefined") return undefined;
  return localStorage;
}
