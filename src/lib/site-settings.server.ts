import { adminDb } from "./admin.server";
import { DEFAULT_SETTINGS, type SiteSettings } from "./site-settings";

const COLUMNS =
  "announcement_enabled, announcement_text, announcement_link, maintenance_mode, maintenance_message, live_crawl_enabled, whatsapp_number, contact_email";

let memo: { at: number; value: SiteSettings } | null = null;

/** Reads the settings row. Never throws: if the table/env is missing it returns safe defaults. */
export async function readSiteSettings(opts?: { fresh?: boolean }): Promise<SiteSettings> {
  if (!opts?.fresh && memo && Date.now() - memo.at < 15_000) return memo.value;
  try {
    const { data, error } = await adminDb().from("site_settings").select(COLUMNS).eq("id", 1).maybeSingle();
    if (error || !data) return DEFAULT_SETTINGS;
    const value = { ...DEFAULT_SETTINGS, ...data } as SiteSettings;
    memo = { at: Date.now(), value };
    return value;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function clearSettingsMemo() {
  memo = null;
}
