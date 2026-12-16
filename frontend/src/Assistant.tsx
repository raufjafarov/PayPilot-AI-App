import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Panel as P, Text as T, Field as F, Action as A } from "./platform";
import { intent, parse, type Intent } from "../../shared/intent.ts";
import { azn } from "../../shared/finance.ts";
import type { Props } from "./Pilot.tsx";
const api = process.env.EXPO_PUBLIC_API_BASE_URL;
export function Assistant({
  b,
  apply,
  token,
}: Props & { apply: (i: Intent) => void; token?: string }) {
  const en = b.en;
  const [text, write] = useState("");
  const local = parse(text);
  const remote = useMutation({
    mutationFn: async () => {
      const controller = new AbortController(),
        timer = setTimeout(() => controller.abort(), 10000);
      try {
        const res = await fetch(api + "/v1/intent", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ text, consent: true }),
          signal: controller.signal,
          redirect: "error",
        });
        if (!res.ok) throw Error("UNAVAILABLE");
        return intent.parse((await res.json()).result);
      } finally {
        clearTimeout(timer);
      }
    },
  });
  const v = local;
  return (
    <P kind="grid">
      <P kind="panel">
        <T kind="title">{en ? "Ask PayPilot" : "PayPilot-dan soruş"}</T>
        <T kind="caption">
          {en
            ? "Type or use keyboard dictation. No recording in this app. Do not enter card or personal data."
            : "Yaz və ya klaviaturanın diktəsindən istifadə et. Tətbiq səs yazmır. Kart və şəxsi məlumat daxil etmə."}
        </T>
        <F
          label={en ? "Question" : "Sual"}
          value={text}
          set={(s) => {
            write(s);
            remote.reset();
          }}
          hint="Bravo-da 80 AZN, hansı kart?"
        />
        <A
          label={en ? "Clear" : "Təmizlə"}
          press={() => {
            write("");
            remote.reset();
          }}
        />
        {api &&
          token &&
          /^https:\/\/[a-z0-9.-]+$|^http:\/\/127\.0\.0\.1:4174$/.test(api) &&
          text &&
          v.intent === "compare_cards" && (
            <>
              <T kind="caption">
                {en
                  ? "Only this text will be sent to the configured server and optional AI provider."
                  : "Yalnız bu mətn serverə və qoşulmuş AI xidmətinə göndəriləcək."}
              </T>
              <A
                label={
                  remote.isPending
                    ? "…"
                    : en
                      ? "Send this text once"
                      : "Bu mətni bir dəfə göndər"
                }
                disabled={remote.isPending}
                press={() => remote.mutate()}
              />
              {remote.isError && (
                <T kind="warn">
                  {en
                    ? "Unavailable. Local mode continues."
                    : "Xidmət əlçatan deyil. Lokal rejim davam edir."}
                </T>
              )}
              {remote.data && (
                <T>
                  {en ? "Suggestion" : "Təklif"} · {remote.data.merchant ?? "—"}{" "}
                  ·{" "}
                  {remote.data.amount_minor && remote.data.currency === "AZN"
                    ? azn(remote.data.amount_minor, en)
                    : "—"}
                </T>
              )}
            </>
          )}
      </P>
      {text && (
        <P kind="panel">
          <T kind="label">{en ? "Local interpretation" : "Lokal təhlil"}</T>
          {v.intent === "cancel" ? (
            <T>{en ? "Cancelled" : "Ləğv edildi"}</T>
          ) : v.intent === "payment_out_of_scope" ? (
            <T>
              {en ? "Payments are unavailable." : "Ödəniş etmək mümkün deyil."}
            </T>
          ) : v.intent === "plan_categories" ? (
            <A
              label={en ? "Open budget" : "Büdcəni aç"}
              press={() => apply(v)}
            />
          ) : (
            <>
              <T kind="title">
                {v.merchant ?? "—"} ·{" "}
                {v.amount_minor && v.currency !== "OTHER"
                  ? azn(v.amount_minor, en).replace("₼", v.currency ?? "")
                  : "—"}
              </T>
              {v.exclude_bank && (
                <T>
                  {en ? "Excluded" : "İstisna"} · {v.exclude_bank}
                </T>
              )}
              {v.needs_clarification ? (
                <T>
                  {v.currency && v.currency !== "AZN"
                    ? en
                      ? "Only AZN is supported. No currency conversion."
                      : "Yalnız AZN dəstəklənir. Valyuta çevrilmir."
                    : en
                      ? "Check the merchant, AZN amount, channel and bank exclusion."
                      : "Mağazanı, AZN məbləğini, kanalı və bank istisnasını yoxla."}
                </T>
              ) : (
                <A
                  primary
                  label={en ? "Review in comparison" : "Müqayisədə yoxla"}
                  press={() => apply(v)}
                />
              )}
            </>
          )}
        </P>
      )}
    </P>
  );
}
