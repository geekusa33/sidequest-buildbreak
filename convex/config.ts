import { query } from "./_generated/server";

// Public, non-secret settings the browser needs before it can sign in.
export const publicConfig = query({
  args: {},
  handler: async () => ({ workosClientId: process.env.WORKOS_CLIENT_ID ?? null }),
});
