import React, { useState } from "react";
import { Panel as P, Text as T, Field as F, Action as A } from "./platform";
import { azn, money, day } from "../../shared/finance.ts";
import { plan, groups, stopRepeat, type Entry } from "../../shared/planning.ts";
import type { Props } from "./Pilot.tsx";
export function Budget({ b, date, edit }: Props) {
  const en = b.en;
  const [value, enter] = useState(""),
    [when, at] = useState(date),
    [payday, pay] = useState(b.payday),
    [bonus, report] = useState("");
  const [kind, choose] = useState<Entry["kind"]>("expense"),
    [category, group] = useState<Entry["category"]>("food");
  const [status, state] = useState<Entry["status"]>("posted");
  const [selected, select] = useState<string | null>(null);
  const [duplicate, allow] = useState(""),
    [bad, warn] = useState(false);
  const validDay = day.safeParse(payday).success;
  const q = plan(
    b.entries,
    date,
    b.reserve && money(b.reserve, true) === null ? null : money(b.budget, true),
    validDay ? payday : null,
    b.reserve ? (money(b.reserve, true) ?? 0) : 0,
    b.slots,
  );
  const label = {
    food: en ? "Food" : "Ərzaq",
    transport: en ? "Transport" : "Nəqliyyat",
    home: en ? "Home" : "Ev",
    other: en ? "Other" : "Digər",
    income: en ? "Income" : "Gəlir",
    expense: en ? "Expense" : "Xərc",
    refund: en ? "Refund" : "Geri ödəniş",
    posted: en ? "Posted" : "Qeydə alınıb",
    pending: en ? "Pending" : "Gözləyir",
    failed: en ? "Failed" : "Uğursuz",
  };
  const fmt = (n: number | null) => (n === null ? "—" : azn(n, en));
  function updateEntry(id: string, patch: Partial<Entry>) {
    edit({
      entries: b.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    });
    select(null);
  }
  function add() {
    const amount = money(value),
      reportedBonus = kind === "expense" && bonus ? money(bonus, true) : 0;
    if (
      !amount ||
      !day.safeParse(when).success ||
      when > date ||
      reportedBonus === null ||
      reportedBonus > amount ||
      b.entries.length >= 2000
    ) {
      warn(true);
      return;
    }
    const data = { kind, amount, category, status, date: when, reportedBonus };
    const signature = JSON.stringify(data);
    const existing = b.entries.some(
      (e) =>
        e.kind === kind &&
        e.amount === amount &&
        e.date === when &&
        e.category === category &&
        e.status === status,
    );
    if (existing && duplicate !== signature) {
      allow(signature);
      return;
    }
    edit({ entries: [{ ...data, id: Date.now().toString(36) }, ...b.entries] });
    enter("");
    report("");
    allow("");
    warn(false);
  }
  return (
    <P kind="grid">
      <P kind="column">
        <P kind="hero">
          <T kind="label">
            {en ? "DAILY UNTIL PAYDAY" : "MAAŞADƏK GÜNLÜK BÜDCƏ"}
          </T>
          <T kind="big">{fmt(q.daily)}</T>
          <T>
            {en ? "Remaining" : "Qalıq"} · {fmt(q.left)}
          </T>
          <T kind="caption">
            {en
              ? "Monthly budget less net expenses and unpaid commitments, divided by days to payday. Enter a future date no later than the first of next month."
              : "Aylıq büdcədən xalis xərc və ödənməmiş öhdəlikləri çıxıb maaşadək günlərə bölürük. Ən gec növbəti ayın ilk gününü seç."}
          </T>
        </P>
        <P kind="panel">
          <T kind="title">
            {en ? "Monthly plan" : "Aylıq plan"} · {q.month}
          </T>
          {(["budget", "reserve"] as const).map((f, i) => (
            <F
              key={f}
              numeric
              label={
                (en
                  ? ["Budget ₼", "Other unpaid costs ₼"]
                  : ["Büdcə ₼", "Digər ödənməmiş xərclər ₼"])[i]
              }
              value={b[f]}
              set={(v) => {
                if (/^\d{0,7}([.,]\d{0,2})?$/.test(v)) edit({ [f]: v });
              }}
            />
          ))}
          <F
            label={en ? "Payday" : "Maaş günü"}
            value={payday}
            hint="YYYY-MM-DD"
            set={(v) => {
              pay(v);
              edit({ payday: day.safeParse(v).success ? v : "" });
            }}
          />
          <T>
            {label.income} · {fmt(q.income)}　{label.expense} · {fmt(q.spent)}
          </T>
          <T kind="caption">
            {en ? "Reported cashback" : "Özünün qeyd etdiyi keşbek"} ·{" "}
            {fmt(q.reportedBonus)}
          </T>
        </P>
        <P kind="panel">
          <T kind="title">
            {en ? "Monthly reserves" : "Aylıq ehtiyatlar"} · {fmt(q.recurring)}
          </T>
          <T kind="caption">
            {en
              ? "Select a posted expense in History to reserve it from next month. Link a matching expense each month so it counts once. Leave these costs out of other unpaid costs. No automatic payments."
              : "Tarixçədən xərc seç. Növbəti aydan həmin məbləğ ayrılacaq. İki dəfə sayılmaması üçün hər ay uyğun xərci əlaqələndir. Digər öhdəliklərə bu məbləği yazma. Avtomatik ödəniş yoxdur."}
          </T>
          {q.repeats.map(({ source, due, linked }) => {
            const open = selected === source.id;
            const matches = open
              ? b.entries.filter(
                  (e) =>
                    e.date.startsWith(q.month) &&
                    e.date <= date &&
                    e.status === "posted" &&
                    e.kind === "expense" &&
                    e.category === source.category &&
                    e.amount === source.amount &&
                    !e.covers &&
                    !e.repeatMonthly,
                )
              : [];
            return (
              <P kind="stack" key={source.id}>
                <T>
                  {due} · {label[source.category]} · {fmt(source.amount)}
                </T>
                <P kind="row">
                  {linked ? (
                    <A
                      label={
                        en ? "Recorded · Unlink" : "Qeydə alınıb · Əlaqəni sil"
                      }
                      press={() => updateEntry(linked, { covers: undefined })}
                    />
                  ) : (
                    <A
                      active={open}
                      label={en ? "Link expense" : "Xərci əlaqələndir"}
                      press={() => select(open ? null : source.id)}
                    />
                  )}
                  <A
                    label={en ? "Stop reserving" : "Ehtiyatı dayandır"}
                    press={() => {
                      select(null);
                      edit({ entries: stopRepeat(b.entries, source.id) });
                    }}
                  />
                </P>
                {open && !matches.length && (
                  <T kind="caption">
                    {en
                      ? "First record this amount and category as a posted expense this month."
                      : "Əvvəlcə bu ay üçün eyni məbləğ və kateqoriya ilə xərc qeydə al."}
                  </T>
                )}
                {matches.map((e) => (
                  <A
                    key={e.id}
                    label={
                      (en ? "Link " : "Əlaqələndir ") +
                      e.date +
                      " · " +
                      fmt(e.amount)
                    }
                    press={() => updateEntry(e.id, { covers: source.id })}
                  />
                ))}
              </P>
            );
          })}
        </P>
        <P kind="panel">
          <T kind="title">{en ? "Insights" : "Təhlil"}</T>
          {q.trend.map((t) => (
            <T key={t.month}>
              {t.month}　{fmt(t.spent)}
            </T>
          ))}
          <T kind="label">
            {en ? "Estimated month total" : "Bu ay üçün xərc təxmini"} ·{" "}
            {fmt(q.forecast)}
          </T>
          <T kind="caption">
            {en
              ? "Median of three previous complete calendar months with entries. Backtest mean absolute error"
              : "Qeydləri olan əvvəlki üç təqvim ayının medianı. Keçmiş aylar üzrə orta mütləq xəta"}{" "}
            · {fmt(q.mae)} ({q.backtestCount})
          </T>
          <T kind="label">
            {en ? "Choose by spending · slots" : "Xərcə görə seçim · yer sayı"}
          </T>
          <P kind="row">
            {[1, 2, 3, 4].map((slots) => (
              <A
                key={slots}
                label={String(slots)}
                active={b.slots === slots}
                press={() => edit({ slots })}
              />
            ))}
          </P>
          <T>
            {q.recommended
              .map((k) => label[k] + " " + fmt(q.byGroup[k]))
              .join(" · ") ||
              (en ? "No positive spending yet" : "Hələ müsbət xərc yoxdur")}
          </T>
          <T kind="caption">
            {en
              ? "Ranks current net spending. Check offers in your bank."
              : "Cari xalis xərcə görə sıralanır. Təklifləri bankda yoxla."}
          </T>
        </P>
      </P>
      <P kind="column">
        <P kind="panel">
          <T kind="title">{en ? "Add a record" : "Qeyd əlavə et"}</T>
          <P kind="row">
            {(["expense", "income", "refund"] as const).map((k) => (
              <A
                key={k}
                label={label[k]}
                active={k === kind}
                press={() => choose(k)}
              />
            ))}
          </P>
          <P kind="row">
            {groups.map((k) => (
              <A
                key={k}
                label={label[k]}
                active={k === category}
                press={() => group(k)}
              />
            ))}
          </P>
          <F
            label={en ? "Amount ₼" : "Məbləğ ₼"}
            numeric
            value={value}
            set={enter}
          />
          {kind === "expense" && (
            <F
              label={en ? "Reported cashback ₼" : "Bildirdiyin keşbek ₼"}
              numeric
              value={bonus}
              set={report}
            />
          )}
          <F
            label={en ? "Date" : "Tarix"}
            hint="YYYY-MM-DD"
            value={when}
            set={at}
          />
          <P kind="row">
            {(["posted", "pending", "failed"] as const).map((k) => (
              <A
                key={k}
                label={label[k]}
                active={k === status}
                press={() => state(k)}
              />
            ))}
          </P>
          {bad && (
            <T kind="warn">
              {en
                ? "Check amount, bonus, date or 2,000 entry limit."
                : "Məbləği, bonusu, tarixi və 2 000 qeyd limitini yoxla."}
            </T>
          )}
          <A
            primary
            label={
              duplicate
                ? en
                  ? "Duplicate · Add anyway"
                  : "Oxşar qeyd var · Yenə əlavə et"
                : en
                  ? "Save record"
                  : "Qeydi saxla"
            }
            press={add}
          />
        </P>
        <P kind="panel">
          <T kind="title">{en ? "History" : "Tarixçə"}</T>
          {!b.entries.length && (
            <T kind="caption">{en ? "No records" : "Qeyd yoxdur"}</T>
          )}
          {b.entries.map((e) => (
            <P kind="row" key={e.id}>
              <T>
                {e.date} · {label[e.category]} · {label[e.kind]} ·{" "}
                {fmt(e.amount)} · {label[e.status]}
              </T>
              {e.kind === "expense" && e.status === "posted" && !e.covers && (
                <A
                  active={e.repeatMonthly === true}
                  label={
                    e.repeatMonthly
                      ? en
                        ? "Monthly · Stop"
                        : "Aylıq · Dayandır"
                      : en
                        ? "Reserve monthly"
                        : "Hər ay ayır"
                  }
                  press={() => {
                    if (e.repeatMonthly) {
                      select(null);
                      edit({ entries: stopRepeat(b.entries, e.id) });
                    } else updateEntry(e.id, { repeatMonthly: true });
                  }}
                />
              )}
              <A
                label={en ? "Remove" : "Sil"}
                press={() => {
                  select(null);
                  edit({
                    entries: stopRepeat(b.entries, e.id).filter(
                      (v) => v.id !== e.id,
                    ),
                  });
                }}
              />
            </P>
          ))}
        </P>
      </P>
    </P>
  );
}
