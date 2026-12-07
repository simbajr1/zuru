import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_SETTINGS, type SiteSettings } from "./site-settings";

export const DEFAULT_CONTACT_EMAIL = "zurusupport@gmail.com";
export const CONTACT_PHONE = "0789986370";
export const CONTACT_PHONE_LINK = "tel:+254789986370";

const Ctx = createContext<SiteSettings>(DEFAULT_SETTINGS);

export function SiteSettingsProvider({
  value,
  children,
}: {
  value: SiteSettings;
  children: ReactNode;
}) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSiteSettings = () => useContext(Ctx);

/** The contact email the admin set, or the built-in default. */
export function useContactEmail() {
  return useContext(Ctx).contact_email || DEFAULT_CONTACT_EMAIL;
}
