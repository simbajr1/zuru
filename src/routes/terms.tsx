import { createFileRoute, Link } from "@tanstack/react-router";
import { useContactEmail } from "@/lib/site-settings-context";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service | Zuru" },
      {
        name: "description",
        content:
          "The rules for using Zuru: event listings, accuracy, ticket purchases, submissions and liability.",
      },
      { property: "og:title", content: "Terms of Service | Zuru" },
      {
        property: "og:description",
        content: "The rules for using Zuru's Kenyan event discovery service.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  const email = useContactEmail();
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 md:px-8 md:py-16">
      <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Terms of Service</h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated 4 September 2026</p>

      <Section title="Using Zuru">
        Zuru helps you find events happening across Kenya. By using the site you agree to these
        terms and to our{" "}
        <Link to="/privacy" className="font-semibold text-primary hover:underline">
          Privacy Policy
        </Link>
        . If you do not agree, please stop using the service.
      </Section>

      <Section title="Listings are discovered, not guaranteed">
        Listings are gathered automatically from public web pages, ticketing platforms and public
        social posts, then summarised by AI. Dates, times, venues, prices and line-ups can change or
        be reported incorrectly at the source. Always confirm details with the organiser before
        travelling or paying.
      </Section>

      <Section title="Tickets and payments">
        Prices shown on listings may change and should be confirmed with the organiser. Where Zuru
        provides an in-app payment option, payment and refund terms are set by the event organiser.
      </Section>

      <Section title="Submitting an event">
        If you submit an event, you confirm you have the right to share the details and images, that
        the information is accurate, and that you allow us to publish and adapt it for listing
        purposes. We may edit, decline or remove any submission.
      </Section>

      <Section title="Acceptable use">
        <ul className="list-disc space-y-2 pl-5">
          <li>Do not scrape, resell or bulk-copy listings from Zuru.</li>
          <li>Do not submit misleading, unlawful, hateful or fraudulent content.</li>
          <li>Do not attempt to disrupt, overload or gain unauthorised access to the service.</li>
        </ul>
      </Section>

      <Section title="Availability">
        The service is provided as-is. Features may change and availability can be interrupted,
        including when the sources we crawl are unavailable or rate limited.
      </Section>

      <Section title="Liability">
        To the extent permitted by law, Zuru is not liable for losses arising from reliance on a
        listing, from dealings with an organiser or ticketing platform, or from events being
        cancelled, postponed or misdescribed.
      </Section>

      <Section title="Contact">
        Questions about these terms:{" "}
        <a href={`mailto:${email}`} className="font-semibold text-primary hover:underline">
          {email}
        </a>
        . These terms are governed by the laws of Kenya.
      </Section>
    </article>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-9">
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mt-2 space-y-3 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}
