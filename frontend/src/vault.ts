import type { Vault } from "./model.ts";
type Slot = { slot: string; size: number };
function decode(value: string): Slot {
  if (!/^[ab]:[0-9]{1,4}$/.test(value) || Number(value.slice(2)) > 2000)
    throw Error("INVALID_STORAGE");
  return { slot: value[0], size: Number(value.slice(2)) };
}

// The pointer is the commit point. A small journal lists both chunk sets so a
// restart can discard the uncommitted or superseded one without listing keys.
export function chunked(raw: Vault): Vault {
  const queues = new Map<string, Promise<void>>();
  function ordered<T>(k: string, operation: () => Promise<T>) {
    const result = (queues.get(k) ?? Promise.resolve()).then(operation);
    function release() {
      if (queues.get(k) === tail) queues.delete(k);
    }
    const tail = result.then(release, release);
    queues.set(k, tail);
    return result;
  }
  async function clear(k: string, m: Slot) {
    for (let i = 0; i < m.size; i++) await raw.removeItem(k + "." + m.slot + i);
  }
  async function recover(k: string) {
    const pointer = await raw.getItem(k);
    const current = pointer === null ? null : decode(pointer);
    const journal = await raw.getItem(k + ".pending");
    if (journal !== null) {
      const sets = journal.split(",").map(decode);
      if (sets.length > 2) throw Error("INVALID_STORAGE");
      for (const m of sets) if (m.slot !== current?.slot) await clear(k, m);
      await raw.removeItem(k + ".pending");
    }
    return current;
  }
  const label = (m: Slot) => m.slot + ":" + m.size;
  return {
    getItem: (k) =>
      ordered(k, async () => {
        const m = await recover(k);
        if (!m) return null;
        let s = "";
        for (let i = 0; i < m.size; i++) {
          const part = await raw.getItem(k + "." + m.slot + i);
          if (part === null) throw Error("INCOMPLETE");
          s += part;
        }
        return s;
      }),
    setItem: (k, s) =>
      ordered(k, async () => {
        const old = await recover(k),
          slot = old?.slot === "a" ? "b" : "a";
        const pieces = s.match(/[\s\S]{1,450}/gu) ?? [];
        if (pieces.length > 2000) throw Error("TOO_LARGE");
        const next = label({ slot, size: pieces.length });
        await raw.setItem(k + ".pending", old ? label(old) + "," + next : next);
        for (let i = 0; i < pieces.length; i++)
          await raw.setItem(k + "." + slot + i, pieces[i]);
        await raw.setItem(k, next);
        if (old) await clear(k, old);
        await raw.removeItem(k + ".pending");
      }),
    removeItem: (k) =>
      ordered(k, async () => {
        const old = await recover(k);
        if (!old) return;
        await raw.setItem(k + ".pending", label(old));
        await raw.removeItem(k);
        await clear(k, old);
        await raw.removeItem(k + ".pending");
      }),
  };
}
