import test from "node:test";
import assert from "node:assert/strict";
import {
  reminder,
  reminderId,
  type ReminderDevice,
} from "../shared/reminder.ts";
for (const en of [false, true])
  test("device month rollover and replacement " + en, async () => {
    const calls: string[] = [];
    const device: ReminderDevice = {
      permission: async () => true,
      cancel: async (id) => {
        calls.push(id);
      },
      schedule: async (id, when, body) => {
        calls.push(id);
        assert.equal(when.toISOString(), "2027-01-01T06:00:00.000Z");
        assert.ok(body.startsWith(en ? "Review" : "Aylıq"));
      },
    };
    assert.equal(await reminder(device, "2026-12-31", en, true), "on");
    assert.deepEqual(calls, [reminderId, reminderId]);
  });
test("reminder refuses without permission and can cancel without requesting it", async () => {
  let calls = 0;
  const device: ReminderDevice = {
    permission: async () => {
      calls++;
      return false;
    },
    cancel: async (id) => assert.equal(id, reminderId),
    schedule: async () => assert.fail(),
  };
  assert.equal(await reminder(device, "2026-01-10", true, true), "denied");
  assert.equal(await reminder(device, "2026-01-10", true, false), "off");
  assert.equal(calls, 1);
});
