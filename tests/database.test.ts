import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
const load = (name: string) =>
  readFileSync("backend/supabase/migrations/" + name + ".sql", "utf8");
const a = "00000000-0000-4000-8000-000000000001",
  b = "00000000-0000-4000-8000-000000000002";
for (const legacy of [false, true])
  test(
    legacy
      ? "upgrade partial 001 and quarantine RPC"
      : "fresh bootstrap and tenant isolation",
    async () => {
      const db = new PGlite();
      try {
        await db.exec(`create role anon;create role authenticated;
 create schema auth;
 create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 grant usage on schema auth to authenticated,anon;
 alter default privileges in schema public grant all on tables to authenticated,anon;`);
        if (legacy) {
          await db.exec(load("001_initial_schema"));
          await assert.rejects(
            db.exec(load("003_favorite_auto_payments")),
            /bonuses/,
          );
          await db.exec("rollback");
        }
        await db.exec(load("005_offline_pilot"));
        await db.exec(`insert into auth.users(id,email) values('${a}','a@example.invalid'),('${b}','b@example.invalid');
 insert into verified_benefits values ('partner-1','${a}',300,now());`);
        assert.equal(
          (await db.query("select id from profiles")).rows.length,
          2,
        );
        const asUser = (id: string) =>
          db.exec(`set role authenticated;set request.jwt.claim.sub='${id}'`);
        await asUser(a);
        const add =
          "insert into manual_entries(kind,amount_minor,category,posted_on,state) values ('income',100,'other','2026-01-01','posted')";
        await db.exec(add);
        assert.deepEqual(
          (await db.query("select owner_id from manual_entries")).rows,
          [{ owner_id: a }],
        );
        assert.equal(
          (await db.query("select * from verified_benefits")).rows.length,
          1,
        );
        await assert.rejects(
          db.exec("update verified_benefits set amount_minor=900"),
          /permission denied/,
        );
        await assert.rejects(
          db.exec(`update manual_entries set owner_id='${b}'`),
          /permission denied/,
        );
        await assert.rejects(
          db.exec("select * from profiles"),
          /permission denied/,
        );
        if (legacy) {
          for (const rel of ["cards", "transactions", "messages"])
            await assert.rejects(
              db.exec("select * from " + rel),
              /permission denied/,
            );
          await assert.rejects(
            db.exec(`select process_payment('${a}',1,'test')`),
            /permission denied/,
          );
        }
        await asUser(b);
        assert.equal(
          (await db.query("select * from manual_entries")).rows.length,
          0,
        );
        assert.equal(
          (await db.query("select * from verified_benefits")).rows.length,
          0,
        );
        assert.equal(
          (
            await db.query(
              "update manual_entries set amount_minor=99 returning id",
            )
          ).rows.length,
          0,
        );
        assert.equal(
          (await db.query("delete from manual_entries returning id")).rows
            .length,
          0,
        );
        await db.exec(add);
        await asUser(a);
        assert.equal(
          (await db.query("delete from manual_entries returning id")).rows
            .length,
          1,
        );
        await db.exec("set role anon");
        await assert.rejects(
          db.exec("select * from manual_entries"),
          /permission denied/,
        );
      } finally {
        await db.close();
      }
    },
  );
