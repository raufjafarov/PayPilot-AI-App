import { Reminder } from "./Reminder";
import React, { useEffect, useState } from "react";
import { create } from "zustand";
import {
  QueryClient,
  QueryClientProvider,
  useMutation,
} from "@tanstack/react-query";
import { createClient, type Session } from "@supabase/supabase-js";
import {
  Panel as P,
  Text as T,
  Field as F,
  Action as A,
  vault,
  authStorage,
} from "./platform";
import { initial, namespace, readBook, book, type Book } from "./model.ts";
import { baku } from "../../shared/finance.ts";
import { Checkout } from "./Checkout.tsx";
import { Budget } from "./Budget.tsx";
import { Assistant } from "./Assistant.tsx";
import type { Intent } from "../../shared/intent.ts";
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const auth =
  url &&
  /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) &&
  key?.startsWith("sb_publishable_")
    ? createClient(url, key, {
        auth: {
          storage: authStorage,
          persistSession: !!authStorage,
          autoRefreshToken: true,
          detectSessionInUrl: false,
        },
      }).auth
    : null;
const query = new QueryClient({
  defaultOptions: {
    queries: { retry: false },
    mutations: { retry: false, gcTime: 0 },
  },
});
const useNav = create<{ tab: number; go: (tab: number) => void }>((set) => ({
  tab: 0,
  go: (tab) => set({ tab }),
}));
export type Props = {
  b: Book;
  edit: (next: Partial<Book>) => void;
  date: string;
  demo: boolean;
};
let pending = Promise.resolve();
export function Pilot() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(!!auth);
  const [demo, sample] = useState(false);
  const [date, setDay] = useState(baku());
  useEffect(() => {
    const timer = setInterval(() => setDay(baku()), 15000);
    const listener = auth?.onAuthStateChange((_event, next) => {
      if (next && next.expires_at && next.expires_at * 1000 <= Date.now())
        next = null;
      setSession(next);
      setLoading(false);
    });
    return () => {
      clearInterval(timer);
      listener?.data.subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    if (!session?.expires_at) return;
    const timer = setTimeout(
      () => setSession(null),
      Math.max(0, session.expires_at * 1000 - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [session]);
  const id = session?.user.id ?? null;
  if (loading) return <T>PayPilot …</T>;
  return (
    <QueryClientProvider client={query}>
      <Workspace
        key={[id, demo, date].join(":")}
        user={id}
        token={session?.access_token}
        date={date}
        demo={demo}
        change={sample}
      />
    </QueryClientProvider>
  );
}
function Workspace({
  user,
  token,
  date,
  demo,
  change,
}: {
  user: string | null;
  token?: string;
  date: string;
  demo: boolean;
  change: (x: boolean) => void;
}) {
  const [b, set] = useState<Book | null>(null),
    [error, fail] = useState(false);
  const [suggestion, suggest] = useState<Intent | null>(null);
  const { tab, go } = useNav();
  useEffect(() => {
    let live = true;
    go(0);
    query.clear();
    pending
      .then(() => readBook(vault, user, date))
      .then((value) => {
        if (live) set(demo ? initial(date, true, value.en) : value);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
      query.clear();
    };
  }, [user, date, demo, go]);
  function edit(next: Partial<Book>) {
    if (!b) return;
    const value = { ...b, ...next };
    if (!demo && !book.safeParse(value).success) {
      fail(true);
      return;
    }
    set(value);
    if (!demo)
      pending = pending
        .then(() => vault.setItem(namespace(user), JSON.stringify(value)))
        .catch(() => fail(true));
  }
  function erase() {
    pending = pending
      .then(() => vault.removeItem(namespace(user)))
      .then(() => {
        fail(false);
        suggest(null);
        set(initial(date));
        go(0);
      })
      .catch(() => fail(true));
  }
  const [reset, confirm] = useState(false);
  if (!b)
    return (
      <P kind="page">
        <T>{error ? "Yaddaş xətası · Storage error" : "PayPilot …"}</T>
        {error && (
          <A
            label={reset ? "Təsdiqlə / Confirm" : "Sil / Delete"}
            press={() => (reset ? erase() : confirm(true))}
          />
        )}
      </P>
    );
  const en = b.en;
  const props = { b, edit, date, demo };
  const labels = en
    ? ["Compare", "Budget", "Assistant", "Settings"]
    : ["Müqayisə", "Büdcə", "Köməkçi", "Ayarlar"];
  return (
    <P kind="page">
      <P kind="head">
        <P kind="brand">
          <T kind="logo">PayPilot</T>
          <T kind="caption">
            {demo
              ? en
                ? "SYNTHETIC"
                : "SİNTETİK"
              : user
                ? en
                  ? "Account"
                  : "Hesab"
                : en
                  ? "Guest"
                  : "Qonaq"}{" "}
            · {en ? "Offline first" : "Oflayn rejim"}
          </T>
        </P>
        <P kind="bar">
          <A label={en ? "AZ" : "EN"} press={() => edit({ en: !en })} />
          <A
            active={demo}
            label={
              demo
                ? en
                  ? "Exit example"
                  : "Nümunədən çıx"
                : en
                  ? "Try example"
                  : "Nümunəyə bax"
            }
            press={() => change(!demo)}
          />
        </P>
      </P>
      <P kind="nav">
        {labels.map((label, i) => (
          <A key={i} label={label} active={tab === i} press={() => go(i)} />
        ))}
      </P>
      {error && (
        <T kind="warn">
          {en
            ? "Save failed. Export before leaving."
            : "Saxlanmadı. Çıxmazdan əvvəl ixrac et."}
        </T>
      )}
      {demo && (
        <T kind="warn">
          {en
            ? "Synthetic example · No bank offers or saved changes"
            : "Sintetik nümunə · Bank təklifi deyil. Dəyişikliklər saxlanmır."}
        </T>
      )}
      {tab === 0 && (
        <Checkout
          {...props}
          suggestion={suggestion}
          clear={() => suggest(null)}
        />
      )}
      {tab === 1 && <Budget {...props} />}
      {tab === 2 && (
        <Assistant
          {...props}
          token={demo ? undefined : token}
          apply={(value) => {
            suggest(value);
            go(value.intent === "plan_categories" ? 1 : 0);
          }}
        />
      )}
      {tab === 3 && <Settings {...props} account={!!user} erase={erase} />}
    </P>
  );
}
function Settings({
  date,
  b,
  edit,
  account,
  demo,
  erase,
}: Props & { account: boolean; erase: () => void }) {
  const en = b.en;
  const [data, write] = useState(""),
    [bad, warn] = useState(false),
    [confirm, ask] = useState("");
  const [email, mail] = useState(""),
    [password, pass] = useState("");
  const login = useMutation({
    mutationFn: async () => {
      if (!auth) return;
      const { error } = account
        ? await auth.signOut({ scope: "local" })
        : await auth.signInWithPassword({ email, password });
      if (error) throw Error("AUTH");
    },
    onSettled: () => pass(""),
  });
  if (demo)
    return (
      <T>
        {en
          ? "Exit example to manage your data."
          : "Məlumatları idarə etmək üçün nümunədən çıx."}
      </T>
    );
  return (
    <P kind="grid">
      <P kind="panel">
        <T kind="title">{en ? "Device data" : "Cihazdakı məlumatlar"}</T>
        <T>
          {en
            ? "Local only. Browser storage and JSON exports are unencrypted. Import replaces this profile."
            : "Yalnız bu cihazda. Brauzer yaddaşı və JSON ixracı şifrələnmir. İdxal cari profili əvəz edir."}
        </T>
        <F
          multi
          label="JSON"
          value={data}
          set={(v) => {
            write(v);
            ask("");
          }}
        />
        <P kind="row">
          <A
            label={en ? "Export" : "İxrac"}
            press={() => {
              write(JSON.stringify(b));
              ask("");
            }}
          />
          <A label={en ? "Import" : "İdxal"} press={() => ask("import")} />
          <A
            label={en ? "Delete locally" : "Cihazdan sil"}
            press={() => ask("delete")}
          />
        </P>
        {confirm && (
          <P kind="row">
            <A
              label={
                en
                  ? "Confirm replacement or deletion"
                  : "Əvəzləmə və ya silməni təsdiqlə"
              }
              press={() => {
                try {
                  if (confirm === "delete") erase();
                  else {
                    const incoming = book.parse(JSON.parse(data));
                    if (incoming.period !== b.period) throw Error("STALE");
                    edit(incoming);
                  }
                  write("");
                  warn(false);
                } catch {
                  warn(true);
                }
                ask("");
              }}
            />
            <A label={en ? "Cancel" : "Ləğv et"} press={() => ask("")} />
          </P>
        )}
        {bad && (
          <T kind="warn">{en ? "Invalid backup" : "Yanlış ehtiyat nüsxəsi"}</T>
        )}
      </P>
      <P kind="panel">
        <T kind="title">{en ? "PayPilot account" : "PayPilot hesabı"}</T>
        <T>
          {en
            ? "Each profile is separate. No automatic uploads."
            : "Profillər ayrıdır. Avtomatik yükləmə yoxdur."}
        </T>
        {auth ? (
          <>
            {!account && (
              <>
                <F label="Email" value={email} set={mail} />
                <F
                  secret
                  label={en ? "PayPilot password" : "PayPilot şifrəsi"}
                  value={password}
                  set={pass}
                />
              </>
            )}
            <A
              label={
                login.isPending
                  ? "…"
                  : account
                    ? en
                      ? "Sign out"
                      : "Çıxış"
                    : en
                      ? "Sign in"
                      : "Giriş"
              }
              disabled={login.isPending}
              press={() => login.mutate()}
            />
            {login.isError && (
              <T kind="warn">
                {en ? "Account request failed" : "Hesab sorğusu alınmadı"}
              </T>
            )}
          </>
        ) : (
          <T kind="caption">
            {en ? "Cloud disabled" : "Bulud bağlantısı söndürülüb"}
          </T>
        )}
      </P>
      <Reminder en={en} date={date} />
    </P>
  );
}
