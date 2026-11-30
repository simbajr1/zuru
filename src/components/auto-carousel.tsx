import { useEffect, useRef } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Horizontally scrolling, auto-advancing carousel. Loops forever, pauses on
 *  hover/touch, and still supports manual drag + the two arrow buttons. */
export function AutoCarousel({
  children,
  intervalMs = 3200,
}: {
  children: React.ReactNode;
  intervalMs?: number;
}) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: true,
    dragFree: true,
    align: "start",
    containScroll: "trimSnaps",
  });
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const paused = useRef(false);

  useEffect(() => {
    if (!emblaApi) return;
    timer.current = setInterval(() => {
      if (!paused.current) emblaApi.scrollNext();
    }, intervalMs);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [emblaApi, intervalMs]);

  return (
    <div
      className="relative"
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onTouchStart={() => (paused.current = true)}
      onTouchEnd={() => (paused.current = false)}
    >
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex gap-4">{children}</div>
      </div>

      <button
        type="button"
        aria-label="Previous"
        onClick={() => emblaApi?.scrollPrev()}
        className="absolute -left-3 top-1/2 hidden -translate-y-1/2 rounded-full border border-border bg-background p-2 shadow-md transition hover:border-primary hover:text-primary sm:grid sm:place-items-center"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        type="button"
        aria-label="Next"
        onClick={() => emblaApi?.scrollNext()}
        className="absolute -right-3 top-1/2 hidden -translate-y-1/2 rounded-full border border-border bg-background p-2 shadow-md transition hover:border-primary hover:text-primary sm:grid sm:place-items-center"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
