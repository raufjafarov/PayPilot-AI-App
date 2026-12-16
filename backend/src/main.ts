import { createClient } from "@supabase/supabase-js";
import { server } from "./server.ts";
const {
  EXPO_PUBLIC_SUPABASE_URL: url,
  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key,
} = process.env;
const auth =
  url?.startsWith("https://") && key?.startsWith("sb_publishable_")
    ? createClient(url, key, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
          detectSessionInUrl: false,
        },
        global: {
          fetch: (url, options) =>
            fetch(url, {
              ...options,
              signal: AbortSignal.timeout(5000),
              redirect: "error",
            }),
        },
      }).auth
    : null;
server(async (token) => {
  if (!auth) return null;
  const { data, error } = await auth.getUser(token);
  return error ? null : (data.user?.id ?? null);
}, process.env).listen(4174, "127.0.0.1");
