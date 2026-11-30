// Safaricom Daraja (M-Pesa Express / STK push) helpers. Server-only.
import type { adminDb } from "./admin.server";

type Db = ReturnType<typeof adminDb>;

const env = (k: string) => process.env[k];

export function mpesaConfigured() {
  return !!(
    env("MPESA_CONSUMER_KEY") &&
    env("MPESA_CONSUMER_SECRET") &&
    env("MPESA_SHORTCODE") &&
    env("MPESA_PASSKEY") &&
    env("MPESA_CALLBACK_SECRET") &&
    env("SITE_URL")
  );
}

function baseUrl() {
  return env("MPESA_ENV") === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";
}

/** 07XX / 01XX / +2547XX / 2547XX  ->  2547XXXXXXXX. Returns null if invalid. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/[\s\-()]/g, "").replace(/^\+/, "");
  const m = /^(?:254|0)?([17]\d{8})$/.exec(digits);
  return m ? `254${m[1]}` : null;
}

let tokenCache: { token: string; expires: number } | null = null;

async function getToken(): Promise<string> {
  if (tokenCache && tokenCache.expires > Date.now() + 10_000) return tokenCache.token;
  const auth = Buffer.from(`${env("MPESA_CONSUMER_KEY")}:${env("MPESA_CONSUMER_SECRET")}`).toString(
    "base64",
  );
  const res = await fetch(`${baseUrl()}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
  });
  if (!res.ok) throw new Error(`M-Pesa auth failed (${res.status}). Check your Daraja keys.`);
  const json = (await res.json()) as { access_token: string; expires_in: string };
  tokenCache = {
    token: json.access_token,
    expires: Date.now() + Number(json.expires_in || 3599) * 1000,
  };
  return json.access_token;
}

/** Daraja timestamp: YYYYMMDDHHmmss in Nairobi time (UTC+3). */
function timestamp() {
  return new Date(Date.now() + 3 * 3600_000).toISOString().replace(/\D/g, "").slice(0, 14);
}

function password(ts: string) {
  return Buffer.from(`${env("MPESA_SHORTCODE")}${env("MPESA_PASSKEY")}${ts}`).toString("base64");
}

export type StkPushResult = { checkoutRequestId: string; merchantRequestId: string; message: string };

export async function stkPush(opts: {
  phone: string;
  amount: number;
  reference: string;
  description: string;
}): Promise<StkPushResult> {
  const token = await getToken();
  const ts = timestamp();
  const shortcode = env("MPESA_SHORTCODE")!;
  const callback = `${env("SITE_URL")!.replace(/\/+$/, "")}/api/mpesa-callback?token=${encodeURIComponent(
    env("MPESA_CALLBACK_SECRET")!,
  )}`;
  const res = await fetch(`${baseUrl()}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: shortcode,
      Password: password(ts),
      Timestamp: ts,
      TransactionType: env("MPESA_TRANSACTION_TYPE") || "CustomerPayBillOnline",
      Amount: opts.amount,
      PartyA: opts.phone,
      // For Till (Buy Goods) set MPESA_TILL_NUMBER; for Paybill it's the shortcode.
      PartyB: env("MPESA_TILL_NUMBER") || shortcode,
      PhoneNumber: opts.phone,
      CallBackURL: callback,
      AccountReference: opts.reference.slice(0, 12),
      TransactionDesc: opts.description.slice(0, 13),
    }),
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, string>;
  if (!res.ok || json["ResponseCode"] !== "0") {
    throw new Error(json["errorMessage"] || json["ResponseDescription"] || "M-Pesa request failed.");
  }
  return {
    checkoutRequestId: json["CheckoutRequestID"]!,
    merchantRequestId: json["MerchantRequestID"]!,
    message: json["CustomerMessage"] || "Check your phone for the M-Pesa prompt.",
  };
}

/** Asks Daraja for the outcome of an STK push. Returns null while it's still processing. */
export async function stkQuery(
  checkoutRequestId: string,
): Promise<{ code: number; desc: string } | null> {
  try {
    const token = await getToken();
    const ts = timestamp();
    const res = await fetch(`${baseUrl()}/mpesa/stkpushquery/v1/query`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        BusinessShortCode: env("MPESA_SHORTCODE"),
        Password: password(ts),
        Timestamp: ts,
        CheckoutRequestID: checkoutRequestId,
      }),
    });
    if (!res.ok) return null; // "transaction is being processed" comes back as an error
    const json = (await res.json()) as Record<string, string>;
    if (json["ResultCode"] === undefined) return null;
    return { code: Number(json["ResultCode"]), desc: json["ResultDesc"] ?? "" };
  } catch {
    return null;
  }
}

/** Idempotently records the outcome of a payment (from the callback or a status query). */
export async function applyStkResult(
  db: Db,
  checkoutRequestId: string,
  code: number,
  desc: string,
  receipt?: string,
) {
  const { data: row } = await db
    .from("event_payments")
    .select("id, status")
    .eq("checkout_request_id", checkoutRequestId)
    .maybeSingle();
  if (!row) return;
  if (row.status === "paid" && code !== 0) return; // never downgrade a confirmed payment
  const status = code === 0 ? "paid" : code === 1032 ? "cancelled" : "failed";
  await db
    .from("event_payments")
    .update({ status, result_desc: desc, ...(receipt ? { mpesa_receipt: receipt } : {}) })
    .eq("id", row.id);
}
