import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { RadarEvent } from "./ai-events.server";

export type DiscoveredEvent = RadarEvent;

export const discoverEvents = createServerFn({ method: "POST" })
  .validator((input: unknown) =>
    z.object({ query: z.string().min(1).max(300), fresh: z.boolean().optional() }).parse(input),
  )
  .handler(async ({ data }): Promise<{ events: DiscoveredEvent[]; error?: string; cached?: boolean }> => {
    const { executeDiscover } = await import("./ai-events.server");
    return executeDiscover(data);
  });

export const refreshEventQueries = createServerFn({ method: "POST" })
  .validator((input: unknown) =>
    z.object({ queries: z.array(z.string().min(1).max(300)).min(1).max(20), secret: z.string().optional() }).parse(input),
  )
  .handler(async ({ data }) => {
    const cronSecret = process.env["CRON_SECRET"];
    if (cronSecret && data.secret !== cronSecret) {
      throw new Error("Unauthorized");
    }
    const { refreshQueries } = await import("./ai-events.server");
    return { results: await refreshQueries(data.queries) };
  });

export const chatAboutEvents = createServerFn({ method: "POST" })
  .validator((input: unknown) =>
    z.object({
      messages: z.array(z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(4000),
      })).min(1).max(30),
    }).parse(input),
  )
  .handler(async ({ data }): Promise<{ reply: string; error?: string }> => {
    const { executeChat } = await import("./ai-events.server");
    return executeChat(data);
  });