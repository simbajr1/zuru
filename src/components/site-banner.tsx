import { Megaphone, Wrench } from "lucide-react";

export function SiteBanner({ text, link }: { text: string; link: string | null }) {
  const inner = (
    <span className="inline-flex items-center justify-center gap-2">
      <Megaphone className="h-4 w-4 shrink-0" />
      <span>{text}</span>
    </span>
  );
  return (
    <div className="bg-primary px-4 py-2 text-center text-sm font-medium text-primary-foreground">
      {link ? (
        <a href={link} target="_blank" rel="noreferrer noopener" className="hover:underline">
          {inner}
        </a>
      ) : (
        inner
      )}
    </div>
  );
}

export function MaintenanceScreen({ message }: { message: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Wrench className="h-6 w-6" />
        </div>
        <h1 className="mt-5 text-3xl font-bold tracking-tight">Be right back</h1>
        <p className="mt-3 text-sm text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}
