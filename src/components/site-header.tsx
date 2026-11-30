import { Link, useRouterState } from "@tanstack/react-router";
import { MapPin, ChevronDown, Menu, Check } from "lucide-react";
import { useEffect, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AuthButton } from "@/components/auth-button";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/events", label: "Events" },
  { to: "/discover", label: "Discover" },
  { to: "/chat", label: "AI Chat" },
  { to: "/categories", label: "Categories" },
  { to: "/venues", label: "Venues" },
  { to: "/weekend", label: "This Weekend" },
  { to: "/about", label: "About" },
] as const;

const CITIES = [
  "All Kenya",
  "Nairobi",
  "Mombasa",
  "Kisumu",
  "Nakuru",
  "Eldoret",
  "Thika",
  "Nyeri",
  "Naivasha",
  "Machakos",
  "Kakamega",
  "Meru",
  "Nanyuki",
  "Malindi",
  "Diani",
];

const CITY_KEY = "vibescout:city";

function CityPicker({ className = "inline-flex" }: { className?: string }) {
  const [city, setCity] = useState("Nairobi");

  useEffect(() => {
    const saved = window.localStorage.getItem(CITY_KEY);
    if (saved) setCity(saved);
    const onChange = (e: Event) => setCity((e as CustomEvent<string>).detail);
    window.addEventListener("vibescout:city-change", onChange);
    return () => window.removeEventListener("vibescout:city-change", onChange);
  }, []);


  const choose = (c: string) => {
    setCity(c);
    window.localStorage.setItem(CITY_KEY, c);
    window.dispatchEvent(new CustomEvent("vibescout:city-change", { detail: c }));
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={`items-center gap-2 whitespace-nowrap rounded-lg border border-border px-3 py-2 text-sm font-medium outline-none hover:bg-accent ${className}`}
      >
        <MapPin className="h-4 w-4 text-primary" />
        {city}
        <ChevronDown className="h-4 w-4 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-80 w-52 overflow-y-auto">
        <DropdownMenuLabel>Choose a city</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {CITIES.map((c) => (
          <DropdownMenuItem key={c} onSelect={() => choose(c)}>
            <span className="flex-1">{c}</span>
            {c === city && <Check className="h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function SiteHeader() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (to: string) =>
    to === "/" ? pathname === "/" : pathname.startsWith(to);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 md:px-8">
        <Link to="/" className="flex min-w-0 items-center gap-2">
          <img src="/zuru-logo.svg" alt="Zuru" className="h-12 w-auto" />
        </Link>

        <nav className="hidden items-center gap-7 lg:flex">
          {NAV.map((item) => {
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative text-sm font-medium transition-colors ${
                  active
                    ? "text-primary"
                    : "text-foreground/70 hover:text-foreground"
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute -bottom-[22px] left-0 right-0 h-0.5 bg-primary" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <CityPicker className="hidden md:inline-flex" />
          <AuthButton className="hidden sm:inline-flex" />





          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger
              aria-label="Open menu"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border hover:bg-accent lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px] p-0">
              <SheetHeader className="border-b border-border px-5 py-4 text-left">
                <SheetTitle>Menu</SheetTitle>
              </SheetHeader>
              <div className="flex flex-col gap-2 px-5 py-4">
                <CityPicker className="flex w-full justify-start md:hidden" />
                <AuthButton className="flex w-full sm:hidden" />
              </div>

              <nav className="flex flex-col px-2 pb-6">
                {NAV.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMenuOpen(false)}
                    className={`rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive(item.to)
                        ? "bg-accent text-primary"
                        : "text-foreground/80 hover:bg-accent"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
