import { useSession } from "@tanstack/react-start/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export type AdminSession = { unlocked?: boolean; at?: number };

function sessionConfig() {
  const password = process.env["ADMIN_SESSION_SECRET"];
  if (!password) throw new Error("Admin area is not configured.");
  return {
    // The session library needs a 32+ character key. Hashing makes any secret
    // (even a short one) valid, so login can't fail on secret length.
    password: createHash("sha256").update(password, "utf8").digest("hex"),
    name: "vibescout-admin",
    maxAge: 60 * 60 * 8,
    cookie: {
      httpOnly: true,
      // Secure cookies are dropped over plain http (e.g. some browsers on localhost).
      secure: process.env["NODE_ENV"] === "production",
      sameSite: "lax" as const,
      path: "/",
    },
  };
}

export function getAdminSession() {
  return useSession<AdminSession>(sessionConfig());
}

export function passwordMatches(input: string, expected: string) {
  const a = createHash("sha256").update(input, "utf8").digest();
  const b = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(a, b);
}

/** Throws unless the caller holds a valid admin session cookie. */
export async function requireAdmin() {
  const session = await getAdminSession();
  if (!session.data.unlocked) throw new Error("FORBIDDEN");
  return session;
}

/** Service-role client. Only ever used behind requireAdmin(). */
export function adminDb() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!url || !key) throw new Error("Backend is not configured.");
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}
