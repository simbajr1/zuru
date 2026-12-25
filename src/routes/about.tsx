import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Zuru" },
      {
        name: "description",
        content: "Zuru helps people across Kenya discover local events and things to do.",
      },
      { property: "og:title", content: "About Zuru" },
      {
        property: "og:description",
        content: "Kenya's home for discovering things to do.",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 md:px-8">
      <h1 className="text-4xl font-bold tracking-tight md:text-5xl">About Zuru</h1>
      <p className="mt-5 max-w-2xl text-muted-foreground">
        Zuru helps people across Kenya discover local events, connect with their communities, and
        find something great to do.
      </p>
    </div>
  );
}
