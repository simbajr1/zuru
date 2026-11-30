// Shared (client + server) shape of the admin-controlled site settings.
export type SiteSettings = {
  announcement_enabled: boolean;
  announcement_text: string;
  announcement_link: string | null;
  maintenance_mode: boolean;
  maintenance_message: string;
  live_crawl_enabled: boolean;
  whatsapp_number: string | null;
  contact_email: string | null;
};

export const DEFAULT_SETTINGS: SiteSettings = {
  announcement_enabled: false,
  announcement_text: "",
  announcement_link: null,
  maintenance_mode: false,
  maintenance_message: "Zuru is getting a quick update. We will be back shortly.",
  live_crawl_enabled: true,
  whatsapp_number: null,
  contact_email: null,
};
