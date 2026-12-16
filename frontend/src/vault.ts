import type { Vault } from "./model.ts";
// Write the alternate slot before switching the pointer. SecureStore values can be small.
export function chunked(raw: Vault): Vault {
  async function meta(k: string) {
    const s = await raw.getItem(k);
    if (!s) return null;
    if (!/^[ab]:[0-9]{1,4}$/.test(s)) throw Error("INVALID_STORAGE");
    return { slot: s[0], size: Number(s.slice(2)) };
  }
  async function clear(k: string, m: Awaited<ReturnType<typeof meta>>) {
    if (m)
      for (let i = 0; i < m.size; i++)
        await raw.removeItem(k + "." + m.slot + i);
  }
  return {
    async getItem(k) {
      const m = await meta(k);
      if (!m) return null;
      let s = "";
      for (let i = 0; i < m.size; i++) {
        const part = await raw.getItem(k + "." + m.slot + i);
        if (part === null) throw Error("INCOMPLETE");
        s += part;
      }
      return s;
    },
    async setItem(k, s) {
      const old = await meta(k),
        slot = old?.slot === "a" ? "b" : "a";
      const pieces = s.match(/[\s\S]{1,450}/gu) ?? [];
      if (pieces.length > 2000) throw Error("TOO_LARGE");
      for (let i = 0; i < pieces.length; i++)
        await raw.setItem(k + "." + slot + i, pieces[i]);
      await raw.setItem(k, slot + ":" + pieces.length);
      await clear(k, old);
    },
    async removeItem(k) {
      await clear(k, await meta(k));
      await raw.removeItem(k);
    },
  };
}
