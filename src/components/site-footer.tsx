import { Link } from "@tanstack/react-router";
import { Facebook, Twitter, Instagram, Youtube } from "lucide-react";
import { whatsappLink } from "@/lib/whatsapp";
import { CONTACT_PHONE, CONTACT_PHONE_LINK, useContactEmail } from "@/lib/site-settings-context";

export function SiteFooter() {
  const email = useContactEmail();
  return (
    <footer className="mt-16 border-t border-border bg-muted/40">
      <div className="mx-auto max-w-7xl px-4 py-12 md:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-5">
          <div className="col-span-full md:col-span-2">
            <Link to="/" className="flex items-center gap-2">
              <img src="/zuru-logo.svg" alt="Zuru" className="h-10 w-auto" />
            </Link>
            <p className="mt-4 max-w-sm text-sm text-muted-foreground">
              Discover and book the best events happening near you. Concerts, festivals, workshops,
              sports and more.
            </p>
            <div className="mt-4 flex gap-3 text-muted-foreground">
              <a href="#" aria-label="Facebook">
                <Facebook className="h-4 w-4" />
              </a>
              <a href="#" aria-label="Twitter">
                <Twitter className="h-4 w-4" />
              </a>
              <a href="#" aria-label="Instagram">
                <Instagram className="h-4 w-4" />
              </a>
              <a href="#" aria-label="YouTube">
                <Youtube className="h-4 w-4" />
              </a>
            </div>
          </div>

          <FooterCol
            title="Explore"
            links={[
              { to: "/events", label: "Events" },
              { to: "/weekend", label: "This Weekend" },
            ]}
          />
          <FooterCol
            title="Company"
            links={[
              { to: "/about", label: "About Us" },
              { to: "/contact", label: "Contact Us" },
              { to: "/privacy", label: "Privacy Policy" },
              { to: "/terms", label: "Terms of Service" },
              { to: "/your-data", label: "Your data" },
            ]}
          />
          <div>
            <h4 className="text-sm font-semibold">Contact Us</h4>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>
                <a
                  href={whatsappLink("Hi Zuru! I'd like some help with an event.")}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-foreground"
                >
                  WhatsApp Us
                </a>
              </li>
              <li>
                <a href={`mailto:${email}`} className="break-all hover:text-foreground">
                  {email}
                </a>
              </li>
              <li>
                <a href={CONTACT_PHONE_LINK} className="hover:text-foreground">
                  {CONTACT_PHONE}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-border pt-6 text-xs text-muted-foreground">
          © {new Date().getFullYear()} Zuru. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { to: string; label: string }[] }) {
  return (
    <div>
      <h4 className="text-sm font-semibold">{title}</h4>
      <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
        {links.map((l) => (
          <li key={l.to}>
            <a href={l.to} className="hover:text-foreground">
              {l.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
