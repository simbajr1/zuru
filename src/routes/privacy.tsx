import { createFileRoute, Link } from "@tanstack/react-router";
import { useContactEmail } from "@/lib/site-settings-context";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy | Zuru" },
      {
        name: "description",
        content:
          "How Zuru handles your location, device storage and event data, and how to delete everything we hold.",
      },
      { property: "og:title", content: "Privacy Policy | Zuru" },
      {
        property: "og:description",
        content: "How Zuru handles your location and device data, and how to delete it.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  const email = useContactEmail();
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 md:px-8 md:py-16">
      <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Privacy Policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated 4 September 2026</p>

      <Section title="The short version">
        Zuru is an event discovery service for Kenya. We do not sell your data, we do not run
        advertising profiles, and we keep as little information as possible - most of what powers
        the site lives on your own device and you can erase it at any time from{" "}
        <Link to="/your-data" className="font-semibold text-primary hover:underline">
          Your data
        </Link>
        .
      </Section>

      <Section title="What we store on your device">
        <ul className="list-disc space-y-2 pl-5">
          <li>Your chosen or detected city, so listings open in the right town.</li>
          <li>
            A cache of recently discovered events, so pages load instantly instead of re-crawling
            the web on every visit.
          </li>
          <li>Your privacy choices, including whether location may be used.</li>
        </ul>
        This information stays in your browser's local storage. It is not uploaded to us.
      </Section>

      <Section title="Location">
        If you allow it, we ask your browser for an approximate position once and match it to the
        nearest major Kenyan town. We keep only the town name - never precise coordinates, never a
        location history. You can refuse, and you can withdraw permission later in your browser
        settings or on the Your data page.
      </Section>

      <Section title="Search and discovery">
        When you search, your query is sent to our servers so that our event radar can look across
        public web pages, ticketing sites and public social posts. Queries are used to produce
        results and to cache them briefly; they are not linked to an identity.
      </Section>

      <Section title="Event submissions and messages">
        If you submit an event or send us a message, we keep the details you provide (including any
        contact details) for as long as needed to review, publish or reply. Ask us to remove them at
        any time and we will.
      </Section>

      <Section title="Third parties">
        We rely on service providers for hosting, web crawling and AI summarisation. They process
        data only to deliver those functions on our behalf. Event listings link out to organisers
        and ticketing platforms, which have their own privacy practices.
      </Section>

      <Section title="Your rights">
        You may ask what we hold, ask for a correction, ask for deletion, or object to a particular
        use. Device-side deletion is instant and self-service; for anything you sent us directly,
        email{" "}
        <a href={`mailto:${email}`} className="font-semibold text-primary hover:underline">
          {email}
        </a>{" "}
        and we will act within 30 days, in line with Kenya's Data Protection Act, 2019.
      </Section>

      <Section title="Children">
        Zuru is intended for people aged 18 and over. Some listings are for age-restricted venues
        and events.
      </Section>

      <Section title="Changes">
        If this policy changes materially, we will show a notice on the site and update the date
        above.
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
