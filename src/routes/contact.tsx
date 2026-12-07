import { createFileRoute } from "@tanstack/react-router";
import { Mail, MapPin, Phone, MessageCircle } from "lucide-react";
import { whatsappLink } from "@/lib/whatsapp";
import {
  CONTACT_PHONE,
  CONTACT_PHONE_LINK,
  useContactEmail,
} from "@/lib/site-settings-context";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact Zuru" },
      { name: "description", content: "Get in touch with the Zuru team." },
      { property: "og:title", content: "Contact Zuru" },
      { property: "og:description", content: "Get in touch with the Zuru team." },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const email = useContactEmail();
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:px-8">
      <h1 className="text-4xl font-bold tracking-tight md:text-5xl">Contact Us</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        We'd love to hear from you. Reach out for inquiries, partnerships or support.
      </p>
      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <div className="space-y-3 text-sm">
          <a href={`mailto:${email}`} className="inline-flex items-center gap-3 hover:text-primary">
            <Mail className="h-4 w-4 text-primary" /> {email}
          </a>
          <a href={CONTACT_PHONE_LINK} className="flex items-center gap-3 hover:text-primary">
            <Phone className="h-4 w-4 text-primary" /> {CONTACT_PHONE}
          </a>
          <a
            href={whatsappLink("Hi Zuru! I'd like some help.")}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 hover:text-primary"
          >
            <MessageCircle className="h-4 w-4 text-primary" /> WhatsApp Us
          </a>
          <div className="inline-flex items-center gap-3">
            <MapPin className="h-4 w-4 text-primary" /> Nairobi, Kenya
          </div>
        </div>
        <form
          onSubmit={(e) => e.preventDefault()}
          className="grid grid-cols-1 gap-3 md:grid-cols-2"
        >
          <input placeholder="Your Name" className="rounded-md border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary" />
          <input placeholder="Email Address" className="rounded-md border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary" />
          <input placeholder="Subject" className="rounded-md border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary md:col-span-2" />
          <textarea placeholder="Your Message" rows={5} className="rounded-md border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary md:col-span-2" />
          <button className="w-fit rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 md:col-span-2">
            Send Message
          </button>
        </form>
      </div>
    </div>
  );
}
