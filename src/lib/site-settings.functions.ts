import { createServerFn } from "@tanstack/react-start";
import type { SiteSettings } from "./site-settings";

/** Public: what the visitor-facing site needs (banner, maintenance, contact details). */
export const getSiteSettings = createServerFn({ method: "GET" }).handler(
  async (): Promise<SiteSettings> => {
    const { readSiteSettings } = await import("./site-settings.server");
    return readSiteSettings();
  },
);
