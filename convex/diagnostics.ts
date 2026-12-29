import { internalAction } from "./_generated/server";
import { reportToSentry } from "./lib/sentry";

/** Owner-run check that server-side errors reach Sentry. */
export const sentryPing = internalAction({ args: {}, handler: async () => {
  await reportToSentry(new Error("Sidequest Sentry check (expected, sent by the owner)"), { step: "diagnostics" });
  return Boolean(process.env.SENTRY_DSN);
}});
