import React, { useState } from "react";
import { Panel as P, Text as T, Field as F, Action as A } from "./platform";
import {
  directory,
  examples,
  quote,
  blank,
  key,
  type Channel,
  type Terms,
} from "./model.ts";
import { products, merchants, identify, fold } from "../../shared/directory.ts";
import { azn, money } from "../../shared/finance.ts";
import type { Intent } from "../../shared/intent.ts";
import type { Props } from "./Pilot.tsx";
export function Checkout({
  b,
  edit,
  demo,
  date,
  suggestion,
  clear,
}: Props & { suggestion: Intent | null; clear: () => void }) {
  const en = b.en;
  const [search, find] = useState(
    suggestion?.merchant ?? (demo ? "Bravo" : ""),
  );
  const [amount, enter] = useState(
    suggestion?.amount_minor
      ? azn(suggestion.amount_minor, en).slice(0, -2)
      : demo
        ? "80"
        : "",
  );
  const [ch, channel] = useState<Channel | null>(
    suggestion ? suggestion.channel : "pos",
  );
  const list = demo ? examples : products;
  const merchant = identify(search);
  const fav =
    merchant && b.favorites.includes(merchant as (typeof merchants)[number]);
  const n = money(amount);
  const exclude = suggestion?.exclude_bank ?? null;
  const result =
    n && merchant && ch ? quote(b, merchant, n, date, ch, demo, exclude) : null;
  const name = (id: string) => {
    const p = list.find((x) => x.id === id);
    return p ? p.bank + " " + p.name : "—";
  };
  const picker = merchants
    .filter((m) => fold(m).includes(fold(search)))
    .sort(
      (x, y) =>
        Number(b.favorites.includes(y)) - Number(b.favorites.includes(x)),
    )
    .slice(0, 5);
  const explain: Record<string, string> = en
    ? {
        unknown: "Add your terms",
        eligibility: "Check eligibility and category",
        cap: "Limit unknown",
        points: "Points only",
        date: "Outside validity",
        overlap: "Overlapping rules",
        conditions: "Conditions not met",
      }
    : {
        unknown: "Şərtləri daxil et",
        eligibility: "Uyğunluğu və kateqoriyanı yoxla",
        cap: "Limit məlum deyil",
        points: "Yalnız bal",
        date: "Tarix uyğun deyil",
        overlap: "Qaydalar üst-üstə düşür",
        conditions: "Şərtlər ödənmir",
      };
  return (
    <P kind="grid">
      <P kind="column">
        <P kind="panel">
          <T kind="title">
            {en ? "Which card should I use?" : "Hansı kartı istifadə edim?"}
          </T>
          <F
            label={en ? "Merchant" : "Mağaza"}
            value={search}
            set={find}
            hint="Bravo, Araz, Wolt…"
          />
          <P kind="row">
            {picker.map((m) => (
              <A
                key={m}
                label={(b.favorites.includes(m) ? "★ " : "") + m}
                active={m === merchant}
                press={() => find(m)}
              />
            ))}
          </P>
          {merchant && (
            <A
              label={
                (fav ? "★ " : "☆ ") +
                merchant +
                (en ? " · Favorite" : " · Sevimli")
              }
              active={!!fav}
              press={() =>
                edit({
                  favorites: fav
                    ? b.favorites.filter((m) => m !== merchant)
                    : [...b.favorites, merchant as (typeof merchants)[number]],
                })
              }
            />
          )}
          <F
            label={en ? "Purchase · AZN" : "Alış · AZN"}
            numeric
            value={amount}
            set={enter}
            hint="0,00"
          />
          {amount && !n ? (
            <T kind="warn">
              {en
                ? "Enter a positive amount with up to two decimals."
                : "Müsbət məbləği ən çox iki onluq rəqəmlə yaz."}
            </T>
          ) : null}
          <P kind="row">
            <A active={ch === "pos"} label="POS" press={() => channel("pos")} />
            <A
              active={ch === "online"}
              label={en ? "Online" : "Onlayn"}
              press={() => channel("online")}
            />
          </P>
          {exclude && (
            <A
              label={
                exclude + (en ? " excluded · Clear" : " istisnadır · Sıfırla")
              }
              press={clear}
            />
          )}
        </P>
        <P kind="hero">
          <T kind="label">{en ? "ESTIMATED CASHBACK" : "TƏXMİNİ KEŞBEK"}</T>
          <T kind="big">
            {result?.winner
              ? name(result.winner)
              : result?.ties.length
                ? en
                  ? "Tie"
                  : "Bərabər"
                : !merchant
                  ? en
                    ? "Choose a merchant"
                    : "Mağaza seç"
                  : !ch
                    ? en
                      ? "Choose a channel"
                      : "Kanal seç"
                    : !n
                      ? en
                        ? "Enter an amount"
                        : "Məbləği yaz"
                      : b.cards.length < 2
                        ? en
                          ? "Choose two cards"
                          : "İki kart seç"
                        : en
                          ? "Check conditions"
                          : "Şərtləri yoxla"}
          </T>
          {result?.rows.map((x) => (
            <P key={x.product} kind="stack">
              <T kind="label">
                {name(x.product)} · {x.net === null ? "—" : azn(x.net, en)}
              </T>
              {x.trace ? (
                <T kind="caption">
                  {x.trace.rule.bps / 100}% · {azn(x.trace.raw, en)} →{" "}
                  {azn(x.trace.gross, en)} {en ? "after cap" : "limitdən sonra"}{" "}
                  − {azn(x.trace.rule.fee, en)} {en ? "fee" : "komissiya"} ·{" "}
                  {x.trace.rule.source === "example"
                    ? en
                      ? "Example"
                      : "Nümunə"
                    : x.trace.rule.source === "manual"
                      ? en
                        ? "Your terms"
                        : "Sənin şərtlərin"
                      : x.trace.rule.source}
                </T>
              ) : (
                <T kind="caption">
                  {explain[x.reason] ?? (en ? "Check terms" : "Şərtləri yoxla")}
                </T>
              )}
            </P>
          ))}
          {result && result.difference !== null && (
            <T kind="good">
              {en ? "vs usual card" : "Adi kartla fərq"} · +
              {azn(result.difference, en)}
            </T>
          )}
          <T kind="caption">
            {en
              ? "Estimate only. No payment or balance access."
              : "Yalnız təxmin. Ödəniş edilmir, balans oxunmur."}
          </T>
        </P>
      </P>
      <P kind="column">
        <P kind="panel">
          <T kind="title">{en ? "My cards" : "Kartlarım"}</T>
          {!demo && (
            <>
              <T kind="caption">
                {en
                  ? "Select products. No card details required."
                  : "Kart məhsullarını seç. Kart rekvizitləri lazım deyil."}
              </T>
              <P kind="row">
                {list.map((p) => (
                  <A
                    key={p.id}
                    active={b.cards.includes(p.id)}
                    label={name(p.id)}
                    press={() =>
                      edit({
                        cards: b.cards.includes(p.id)
                          ? b.cards.filter((id) => id !== p.id)
                          : [...b.cards, p.id],
                        usual: b.usual === p.id ? null : b.usual,
                      })
                    }
                  />
                ))}
              </P>
            </>
          )}
          {!!b.cards.length && (
            <>
              <T kind="label">
                {en ? "Usual card" : "Adətən istifadə etdiyim kart"}
              </T>
              <P kind="row">
                {b.cards.map((id) => (
                  <A
                    key={id}
                    active={id === b.usual}
                    label={name(id)}
                    press={() => edit({ usual: id })}
                  />
                ))}
              </P>
            </>
          )}
          <T kind="caption">
            {en ? "Offline catalog" : "Oflayn kataloq"} · {directory.checked} ·{" "}
            {
              directory.rules.filter((x) => x.from <= date && x.through >= date)
                .length
            }{" "}
            {en ? "reviewed rules" : "yoxlanmış qayda"}
          </T>
          {date > directory.checked && (
            <T kind="warn">
              {en
                ? "Cached catalog · verify current terms"
                : "Keşdəki kataloq · cari şərtləri yoxla"}
            </T>
          )}
          {!demo && (
            <T kind="caption">
              {en
                ? "Use your bank’s cash terms for this merchant, channel and month. Enter remaining caps, including any spending. Use 0 for no fee. Leave unknowns blank."
                : "Bu mağaza, kanal və ay üçün bankındakı pul keşbeki şərtlərini yaz. Xərclər çıxıldıqdan sonra qalan limitləri daxil et. Komissiya yoxdursa 0 yaz. Bilmədiyin xananı boş saxla."}
            </T>
          )}
        </P>
        {merchant &&
          ch &&
          b.cards.map((id) => {
            const k = key(id, merchant, ch),
              info = b.terms[k] ?? blank;
            const change = (patch: Partial<Terms>) =>
              edit({ terms: { ...b.terms, [k]: { ...info, ...patch } } });
            const official = directory.rules.find(
              (x) =>
                x.product === id &&
                x.merchant === merchant &&
                (!x.channel || x.channel === ch),
            );
            return (
              <P kind="panel" key={k}>
                <T kind="label">
                  {name(id)} · {merchant} · {b.period}
                </T>
                {official && (
                  <T kind="caption">
                    {official.eligibility} · {official.bps / 100}% ·{" "}
                    {official.through} · {official.source}
                  </T>
                )}
                <P kind="row">
                  {(["rate", "fee", "cap", "overall"] as const).map((f, i) => (
                    <F
                      key={f}
                      numeric
                      label={
                        (en
                          ? [
                              "Rate %",
                              "Fee ₼",
                              "Category left ₼",
                              "Total left ₼",
                            ]
                          : [
                              "Faiz %",
                              "Komissiya ₼",
                              "Kateqoriya qalığı ₼",
                              "Ümumi qalıq ₼",
                            ])[i]
                      }
                      value={info[f]}
                      set={(v) => {
                        if (/^\d{0,7}([.,]\d{0,2})?$/.test(v))
                          change({ [f]: v });
                      }}
                    />
                  ))}
                </P>
                <A
                  active={info.confirmed}
                  label={
                    (info.confirmed ? "✓ " : "") +
                    (en
                      ? "Eligible · category active"
                      : "Uyğunam · kateqoriya aktivdir")
                  }
                  press={() => change({ confirmed: !info.confirmed })}
                />
                {!demo && (
                  <T kind="caption">
                    {en ? "Product source" : "Məhsul mənbəyi"} ·{" "}
                    {list.find((x) => x.id === id)?.source}
                  </T>
                )}
              </P>
            );
          })}
      </P>
    </P>
  );
}
