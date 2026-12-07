// Central place for the site's WhatsApp contact number, so it's configured
// once and every "Contact us / Reserve / Report" button stays in sync.
// The admin can change it live from /admin -> Site controls; otherwise use the
// WhatsApp QR link provided for Zuru. An explicit deployment number remains
// supported for installations that configure VITE_WHATSAPP_NUMBER.
const DEFAULT_WHATSAPP_LINK = "https://wa.me/qr/VYEDYITLOMHII1";
const ENV_NUMBER = import.meta.env["VITE_WHATSAPP_NUMBER"] || null;

let runtimeNumber: string | null = null;

/** Called by the root layout with the admin-controlled number (null = use the env default). */
export function setRuntimeWhatsappNumber(n: string | null | undefined) {
  runtimeNumber = n && /^\d{9,15}$/.test(n) ? n : null;
}

/** Builds the configured WhatsApp link; the QR fallback does not accept a prefilled message. */
export function whatsappLink(text?: string) {
  const number = runtimeNumber ?? ENV_NUMBER;
  if (!number) return DEFAULT_WHATSAPP_LINK;
  const base = `https://wa.me/${number}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
