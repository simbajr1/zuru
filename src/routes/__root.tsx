import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportRuntimeError } from "../lib/error-reporting";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ParallaxBackground } from "@/components/parallax-background";
import { ConsentBanner } from "@/components/consent-banner";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { getSiteSettings } from "@/lib/site-settings.functions";
import { DEFAULT_SETTINGS, type SiteSettings } from "@/lib/site-settings";
import { SiteSettingsProvider } from "@/lib/site-settings-context";
import { setRuntimeWhatsappNumber } from "@/lib/whatsapp";
import { SiteBanner, MaintenanceScreen } from "@/components/site-banner";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportRuntimeError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold text-foreground">This page didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong. Try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Admin-controlled settings (banner, maintenance, contact details). Never
  // blocks the site: any failure falls back to the defaults.
  loader: async (): Promise<{ settings: SiteSettings }> => {
    try {
      return { settings: await getSiteSettings() };
    } catch {
      return { settings: DEFAULT_SETTINGS };
    }
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Zuru | Discover events in Kenya" },
      {
        name: "description",
        content:
          "Find concerts, workshops, festivals, sports and more happening near you in Kenya.",
      },
      { property: "og:title", content: "Zuru | Discover events in Kenya" },
      {
        property: "og:description",
        content: "Discover, filter and share events happening near you across Kenya.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "preconnect",
        href: "https://fonts.googleapis.com",
      },
      {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossOrigin: "",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700;800&display=swap",
      },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/brand-mark.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const { settings } = Route.useLoaderData();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  setRuntimeWhatsappNumber(settings.whatsapp_number);

  // /admin stays reachable during maintenance so the switch can be turned off.
  const bypass = pathname.startsWith("/admin");
  if (settings.maintenance_mode && !bypass) {
    return <MaintenanceScreen message={settings.maintenance_message} />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <SiteSettingsProvider value={settings}>
        <ParallaxBackground />
        <div className="flex min-h-screen flex-col">
          {settings.maintenance_mode && (
            <div className="bg-destructive px-4 py-2 text-center text-xs font-semibold text-white">
              Maintenance mode is ON. Visitors cannot see the site.
            </div>
          )}
          {settings.announcement_enabled && settings.announcement_text && !bypass && (
            <SiteBanner text={settings.announcement_text} link={settings.announcement_link} />
          )}
          <SiteHeader />
          <main className="flex-1">
            <Outlet />
          </main>
          <SiteFooter />
        </div>
        <WhatsAppButton />
        <ConsentBanner />
      </SiteSettingsProvider>
    </QueryClientProvider>
  );
}
