// Safaricom calls this URL (server-to-server) after the buyer accepts or
// cancels the M-Pesa prompt. The ?token= secret keeps random visitors from
// faking "paid" callbacks.
import { createFileRoute } from "@tanstack/react-router";

type CallbackItem = { Name: string; Value?: string | number };

export const Route = createFileRoute("/api/mpesa-callback")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["MPESA_CALLBACK_SECRET"];
        const token = new URL(request.url).searchParams.get("token");
        if (!secret || token !== secret) return new Response("Unauthorized", { status: 401 });

        let body: any;
        try {
          body = await request.json();
        } catch {
          return new Response("Bad request", { status: 400 });
        }
        const cb = body?.Body?.stkCallback;
        if (!cb?.CheckoutRequestID) return new Response("Bad request", { status: 400 });

        const items: CallbackItem[] = cb.CallbackMetadata?.Item ?? [];
        const receipt = items.find((i) => i.Name === "MpesaReceiptNumber")?.Value;

        const { adminDb } = await import("@/lib/admin.server");
        const { applyStkResult } = await import("@/lib/mpesa.server");
        await applyStkResult(
          adminDb(),
          String(cb.CheckoutRequestID),
          Number(cb.ResultCode),
          String(cb.ResultDesc ?? ""),
          receipt ? String(receipt) : undefined,
        );

        return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      },
    },
  },
});
