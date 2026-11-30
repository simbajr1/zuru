import { useEffect, useRef } from "react";

/**
 * Soft, depth-layered background inspired by flecto.io: large blurred
 * gradient orbs and a fine grid that drift at different speeds as the
 * page scrolls (GSAP + ScrollTrigger, loaded on the client only).
 */
export function ParallaxBackground() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cleanup = () => {};
    let cancelled = false;

    (async () => {
      const media = window.matchMedia("(prefers-reduced-motion: reduce)");
      if (media.matches) return;

      const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled || !root.current) return;

      gsap.registerPlugin(ScrollTrigger);

      const ctx = gsap.context(() => {
        const layers = gsap.utils.toArray<HTMLElement>("[data-depth]");
        layers.forEach((el) => {
          const depth = Number(el.dataset.depth ?? "0.2");
          gsap.to(el, {
            yPercent: depth * 100,
            scale: 1 + depth * 0.12,
            ease: "none",
            scrollTrigger: {
              trigger: document.body,
              start: "top top",
              end: "bottom bottom",
              scrub: 0.6,
            },
          });
        });

        gsap.to("[data-drift]", {
          xPercent: 8,
          yPercent: -6,
          duration: 14,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          stagger: 2,
        });
      }, root);

      cleanup = () => ctx.revert();
    })();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  return (
    <div
      ref={root}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute inset-0 bg-background" />

      <div
        data-depth="0.35"
        data-drift
        className="absolute -left-40 -top-40 h-[38rem] w-[38rem] rounded-full bg-[color:var(--aurora-1)] opacity-[0.14] blur-[130px]"
      />
      <div
        data-depth="0.18"
        data-drift
        className="absolute -right-52 top-[18%] h-[34rem] w-[34rem] rounded-full bg-[color:var(--aurora-2)] opacity-[0.12] blur-[140px]"
      />
      <div
        data-depth="0.5"
        data-drift
        className="absolute bottom-[6%] left-[18%] h-[30rem] w-[30rem] rounded-full bg-[color:var(--aurora-3)] opacity-[0.13] blur-[120px]"
      />


      <div
        data-depth="0.08"
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          color: "var(--foreground)",
        }}
      />
    </div>
  );
}
