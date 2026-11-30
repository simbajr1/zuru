// Central place for the site's WhatsApp contact number, so it's configured
// once and every "Contact us / Reserve / Report" button stays in sync.
// The admin can change it live from /admin -> Site controls; otherwise it falls
// back to VITE_WHATSAPP_NUMBER in .env (international format, digits only,
// no leading +, e.g. 2547XXXXXXXX).
const ENV_NUMBER = import.meta.env["VITE_WHATSAPP_NUMBER"] || "254700000000";

let runtimeNumber: string | null = null;

/** Called by the root layout with the admin-controlled number (null = use the env default). */
export function setRuntimeWhatsappNumber(n: string | null | undefined) {
  runtimeNumber = n && /^\d{9,15}$/.test(n) ? n : null;
}

export const WHATSAPP_NUMBER = ENV_NUMBER;

/** Builds a wa.me deep link that opens a chat pre-filled with `text`. */
export function whatsappLink(text?: string) {
  const base = `https://wa.me/${runtimeNumber ?? ENV_NUMBER}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
