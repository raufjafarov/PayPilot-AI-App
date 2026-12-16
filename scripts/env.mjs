import { parseEnv } from "node:util";
import { existsSync, readFileSync } from "node:fs";
export function publicConfig(guest = false) {
  if (guest)
    return {
      EXPO_PUBLIC_SUPABASE_URL: "",
      EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
      EXPO_PUBLIC_API_BASE_URL: "",
    };
  const file = existsSync(".env") ? parseEnv(readFileSync(".env", "utf8")) : {};
  const out = {};
  for (const k of [
    "EXPO_PUBLIC_SUPABASE_URL",
    "EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    "EXPO_PUBLIC_API_BASE_URL",
  ])
    out[k] = process.env[k] ?? file[k] ?? "";
  if (
    out.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY &&
    !out.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.startsWith("sb_publishable_")
  )
    throw Error("EXPECTED_PUBLISHABLE_KEY");
  for (const k of ["EXPO_PUBLIC_SUPABASE_URL", "EXPO_PUBLIC_API_BASE_URL"])
    if (
      out[k] &&
      !/^https:\/\/[a-z0-9.-]+$/.test(out[k]) &&
      !(k.endsWith("BASE_URL") && out[k] === "http://127.0.0.1:4174")
    )
      throw Error("BAD_PUBLIC_URL");
  return out;
}
