import { createFileRoute } from "@tanstack/react-router";
import aboutHero from "@/assets/about-hero.jpg";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Zuru" },
      {
        name: "description",
        content:
          "Zuru is Kenya's home for discovering things to do - concerts, food, sports, faith, arts and more.",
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
    <div className="mx-auto max-w-5xl px-4 py-10 md:px-8">
      <h1 className="text-4xl font-bold tracking-tight md:text-5xl">About Zuru</h1>
      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <div className="space-y-4 text-sm text-muted-foreground">
          <p>
            Zuru is Kenya's home for discovering things to do. From live music and food
            festivals to sports, faith gatherings and business meetups - we help you find
            what's happening near you, fast.
          </p>
        </div>
        <img
          src={aboutHero}
          alt="Zuru community"
          loading="lazy"
          width={1024}
          height={1024}
          className="aspect-[4/3] w-full rounded-2xl object-cover"
        />
      </div>
    </div>
  );
}
