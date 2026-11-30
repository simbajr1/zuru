import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type PaymentStatus = "pending" | "paid" | "failed" | "cancelled";

export const startMpesaPayment = createServerFn({ method: "POST" })
  .validator((input: unknown) =>
    z
      .object({
        eventId: z.string().uuid().optional(),
        title: z.string().trim().min(1).max(200),
        unitAmount: z.number().int().min(1).max(150_000).optional(),
        quantity: z.number().int().min(1).max(10),
        phone: z.string().trim().min(9).max(16),
        name: z.string().trim().max(80).optional(),
      })
      .parse(input),
  )
  .handler(
    async ({
      data,
    }): Promise<{ ok: true; paymentId: string; message: string } | { ok: false; error: string }> => {
      const { normalizePhone, stkPush, mpesaConfigured } = await import("./mpesa.server");
      const { adminDb } = await import("./admin.server");

      const phone = normalizePhone(data.phone);
      if (!phone) return { ok: false, error: "Enter a valid Safaricom number, e.g. 0712 345 678." };
      if (!mpesaConfigured())
        return { ok: false, error: "M-Pesa payments aren't set up on this site yet." };

      const db = adminDb();

      // Work out the price. Admin-added events are priced from the database, never
      // from the browser. Other listings fall back to the price the page showed.
      let unit = data.unitAmount ?? 0;
      let title = data.title;
      let source: "managed" | "external" = "external";
      if (data.eventId) {
        const { data: ev } = await db
          .from("events")
          .select("id, title, price_kes, is_published")
          .eq("id", data.eventId)
          .maybeSingle();
        if (!ev || !ev.is_published) return { ok: false, error: "This event is no longer available." };
        if (ev.price_kes <= 0) return { ok: false, error: "This event is free - no payment needed." };
        unit = ev.price_kes;
        title = ev.title;
        source = "managed";
      }
      if (unit <= 0) return { ok: false, error: "Enter the ticket amount to pay." };
      const amount = unit * data.quantity;
      if (amount > 150_000) return { ok: false, error: "That total is above the M-Pesa limit of KSh 150,000." };

      // Stop people from spamming someone's phone with prompts.
      const since = new Date(Date.now() - 10 * 60_000).toISOString();
      const { count } = await db
        .from("event_payments")
        .select("id", { count: "exact", head: true })
        .eq("phone", phone)
        .eq("status", "pending")
        .gte("created_at", since);
      if ((count ?? 0) >= 3)
        return { ok: false, error: "Too many pending requests for this number. Wait a few minutes and try again." };

      const { data: row, error: insertError } = await db
        .from("event_payments")
        .insert({
          event_id: data.eventId ?? null,
          event_title: title,
          source,
          buyer_name: data.name || null,
          phone,
          quantity: data.quantity,
          amount,
        })
        .select("id")
        .single();
      if (insertError || !row) return { ok: false, error: "Could not start the payment. Please try again." };

      try {
        const res = await stkPush({
          phone,
          amount,
          reference: `VS${row.id.slice(0, 8).toUpperCase()}`,
          description: "Zuru",
        });
        await db
          .from("event_payments")
          .update({
            checkout_request_id: res.checkoutRequestId,
            merchant_request_id: res.merchantRequestId,
          })
          .eq("id", row.id);
        return { ok: true, paymentId: row.id, message: res.message };
      } catch (e) {
        await db
          .from("event_payments")
          .update({ status: "failed", result_desc: (e as Error).message.slice(0, 300) })
          .eq("id", row.id);
        return { ok: false, error: "M-Pesa couldn't send the prompt. Check the number and try again." };
      }
    },
  );

export const getPaymentStatus = createServerFn({ method: "POST" })
  .validator((input: unknown) => z.object({ paymentId: z.string().uuid() }).parse(input))
  .handler(
    async ({
      data,
    }): Promise<{
      status: PaymentStatus;
      receipt: string | null;
      amount: number;
      title: string;
      reason: string | null;
    } | null> => {
      const { adminDb } = await import("./admin.server");
      const { stkQuery, applyStkResult } = await import("./mpesa.server");
      const db = adminDb();

      const load = () =>
        db
          .from("event_payments")
          .select("status, mpesa_receipt, amount, event_title, result_desc, checkout_request_id, created_at")
          .eq("id", data.paymentId)
          .maybeSingle();

      let { data: row } = await load();
      if (!row) return null;

      // If Safaricom's callback hasn't landed yet, ask Daraja directly.
      const ageMs = Date.now() - new Date(row.created_at).getTime();
      if (row.status === "pending" && row.checkout_request_id && ageMs > 12_000) {
        const q = await stkQuery(row.checkout_request_id);
        if (q) {
          await applyStkResult(db, row.checkout_request_id, q.code, q.desc);
          ({ data: row } = await load());
          if (!row) return null;
        }
      }

      return {
        status: row.status as PaymentStatus,
        receipt: row.mpesa_receipt,
        amount: row.amount,
        title: row.event_title,
        reason: row.status === "failed" || row.status === "cancelled" ? row.result_desc : null,
      };
    },
  );
