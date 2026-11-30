import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Loader2, Smartphone, XCircle } from "lucide-react";
import { startMpesaPayment, getPaymentStatus } from "@/lib/payments.functions";
import type { LiveEvent } from "@/lib/live-events";
import { useCurrentUser } from "@/components/auth-button";

/** Pulls the first number out of a label like "KSh 1,500" or "KSh 500 - 2,000". */
export function parsePriceKes(label: string): number {
  const m = /\d[\d,]*/.exec(label ?? "");
  return m ? parseInt(m[0].replace(/,/g, ""), 10) || 0 : 0;
}

type Phase = "idle" | "sending" | "waiting" | "paid" | "failed" | "timeout";

export function MpesaPayCard({ event }: { event: LiveEvent }) {
  const start = useServerFn(startMpesaPayment);
  const check = useServerFn(getPaymentStatus);

  const knownPrice = event.priceKes ?? parsePriceKes(event.priceLabel);
  const [customAmount, setCustomAmount] = useState("");
  const unit = knownPrice > 0 ? knownPrice : Math.round(Number(customAmount) || 0);

  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const me = useCurrentUser();
  useEffect(() => {
    if (me?.name) setName((n) => n || me.name);
  }, [me?.name]);
  const [qty, setQty] = useState(1);
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState("");
  const [receipt, setReceipt] = useState<string | null>(null);
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const polls = useRef(0);

  const total = unit * qty;

  // Poll until the buyer accepts/declines the prompt on their phone.
  useEffect(() => {
    if (phase !== "waiting" || !paymentId) return;
    polls.current = 0;
    const timer = setInterval(async () => {
      polls.current += 1;
      try {
        const r = await check({ data: { paymentId } });
        if (r?.status === "paid") {
          setReceipt(r.receipt);
          setPhase("paid");
        } else if (r && (r.status === "failed" || r.status === "cancelled")) {
          setMessage(
            r.status === "cancelled"
              ? "You cancelled the M-Pesa prompt. No money was taken."
              : r.reason || "The payment didn't go through. No money was taken.",
          );
          setPhase("failed");
        }
      } catch {
        /* keep polling */
      }
      if (polls.current >= 40) setPhase("timeout"); // ~2 minutes
    }, 3000);
    return () => clearInterval(timer);
  }, [phase, paymentId, check]);

  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhase("sending");
    setMessage("");
    try {
      const res = await start({
        data: {
          eventId: event.managed ? event.id : undefined,
          title: event.title,
          unitAmount: event.managed ? undefined : unit,
          quantity: qty,
          phone,
          name: name || undefined,
        },
      });
      if (res.ok) {
        setPaymentId(res.paymentId);
        setPhase("waiting");
      } else {
        setMessage(res.error);
        setPhase("idle");
      }
    } catch {
      setMessage("Something went wrong. Please try again.");
      setPhase("idle");
    }
  };

  const reset = () => {
    setPhase("idle");
    setMessage("");
    setPaymentId(null);
  };

  return (
    <div id="pay" className="scroll-mt-24 rounded-2xl border-2 border-primary/30 bg-card p-5">
      <h2 className="flex items-center gap-2 text-base font-bold">
        <Smartphone className="h-4 w-4 text-primary" /> Pay with M-Pesa
      </h2>

      {phase === "paid" ? (
        <div className="mt-4 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-primary" />
          <p className="mt-2 font-bold">Payment received!</p>
          <p className="mt-1 text-sm text-muted-foreground">
            KSh {total.toLocaleString()} for {qty} × {event.title}
          </p>
          {receipt && (
            <p className="mt-3 rounded-lg bg-muted px-3 py-2 font-mono text-sm">
              M-Pesa code: <strong>{receipt}</strong>
            </p>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            Screenshot this and show the code at the door. You'll also get an M-Pesa SMS.
          </p>
        </div>
      ) : phase === "waiting" || phase === "timeout" ? (
        <div className="mt-4 text-center">
          {phase === "waiting" ? (
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
          ) : null}
          <p className="mt-3 text-sm font-semibold">
            {phase === "waiting"
              ? "Check your phone and enter your M-Pesa PIN"
              : "Still waiting for confirmation"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {phase === "waiting"
              ? `We sent a prompt for KSh ${total.toLocaleString()} to ${phone}.`
              : "If you paid, it can take a minute to show. If you didn't get a prompt, try again."}
          </p>
          {phase === "timeout" && (
            <button
              onClick={reset}
              className="mt-4 rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-accent"
            >
              Try again
            </button>
          )}
        </div>
      ) : (
        <form onSubmit={pay} className="mt-4 space-y-3">
          {phase === "failed" && (
            <div className="flex gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
              <XCircle className="mt-0.5 h-4 w-4 flex-none" /> {message}
            </div>
          )}

          {knownPrice === 0 && (
            <label className="block text-sm font-semibold">
              Ticket amount (KSh)
              <input
                required
                type="number"
                min={1}
                max={150000}
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm font-normal outline-none focus:border-primary"
              />
            </label>
          )}

          <label className="block text-sm font-semibold">
            Your name <span className="font-normal text-muted-foreground">(optional)</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm font-normal outline-none focus:border-primary"
            />
          </label>

          <label className="block text-sm font-semibold">
            M-Pesa phone number
            <input
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="0712 345 678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm font-normal outline-none focus:border-primary"
            />
          </label>

          <div className="flex items-center justify-between text-sm font-semibold">
            Tickets
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="grid h-8 w-8 place-items-center rounded-md border border-border hover:bg-accent"
                aria-label="Fewer tickets"
              >
                −
              </button>
              <span className="w-4 text-center">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(10, q + 1))}
                className="grid h-8 w-8 place-items-center rounded-md border border-border hover:bg-accent"
                aria-label="More tickets"
              >
                +
              </button>
            </div>
          </div>

          {phase === "idle" && message && <p className="text-sm text-destructive">{message}</p>}

          <button
            disabled={phase === "sending" || total <= 0}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
          >
            {phase === "sending" && <Loader2 className="h-4 w-4 animate-spin" />}
            Pay KSh {total.toLocaleString()}
          </button>
          <p className="text-center text-xs text-muted-foreground">
            You'll get an M-Pesa prompt on your phone. Secured by Safaricom.
          </p>
        </form>
      )}
    </div>
  );
}
