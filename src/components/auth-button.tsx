import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { LogOut, User } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Who = { email: string; name: string } | null;

export function useCurrentUser() {
  const [who, setWho] = useState<Who>(null);
  useEffect(() => {
    const apply = (u: { email?: string; user_metadata?: Record<string, unknown> } | null | undefined) =>
      setWho(
        u?.email
          ? { email: u.email, name: String(u.user_metadata?.["full_name"] ?? "").trim() }
          : null,
      );
    supabase.auth.getSession().then(({ data }) => apply(data.session?.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => apply(session?.user));
    return () => sub.subscription.unsubscribe();
  }, []);
  return who;
}

export function AuthButton({ className = "inline-flex" }: { className?: string }) {
  const who = useCurrentUser();

  if (!who) {
    return (
      <div className={`items-center gap-2 ${className}`}>
        <Link
          to="/auth"
          search={{ next: "", mode: "signin" }}
          className="inline-flex h-10 items-center whitespace-nowrap rounded-lg border border-border px-4 text-sm font-semibold hover:bg-accent"
        >
          Sign in
        </Link>
        <Link
          to="/auth"
          search={{ next: "", mode: "signup" }}
          className="inline-flex h-10 items-center whitespace-nowrap rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          Sign up
        </Link>
      </div>
    );
  }

  const label = who.name || who.email.split("@")[0]!;
  return (
    <div className={className}>
      <DropdownMenu>
        <DropdownMenuTrigger className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold hover:bg-accent">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-xs font-bold uppercase text-primary-foreground">
            {label[0]}
          </span>
          <span className="max-w-[110px] truncate">{label}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="flex items-center gap-2 font-normal">
            <User className="h-4 w-4 text-muted-foreground" />
            <span className="truncate text-xs">{who.email}</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={async () => {
              await supabase.auth.signOut();
            }}
            className="cursor-pointer"
          >
            <LogOut className="mr-2 h-4 w-4" /> Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
