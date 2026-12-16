import React, { useState } from "react";
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { reminder, type ReminderDevice } from "../../shared/reminder.ts";
import { Panel, Action, Text } from "./platform";
const channelId = "paypilot-review";
const device: ReminderDevice = {
  async permission() {
    if (Platform.OS === "android")
      await Notifications.setNotificationChannelAsync(channelId, {
        name: "PayPilot",
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    return (await Notifications.requestPermissionsAsync()).granted;
  },
  cancel: (id) => Notifications.cancelScheduledNotificationAsync(id),
  async schedule(identifier, date, body) {
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: { title: "PayPilot", body },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId,
      },
    });
  },
};
export function Reminder({ en, date }: { en: boolean; date: string }) {
  const [message, set] = useState(""),
    [busy, wait] = useState(false);
  async function request(enable: boolean) {
    wait(true);
    try {
      const result = await reminder(device, date, en, enable);
      set(
        result === "off"
          ? en
            ? "Cancelled"
            : "Ləğv edildi"
          : result === "on"
            ? en
              ? "Scheduled on this device"
              : "Bu cihazda planlaşdırıldı"
            : en
              ? "Permission denied"
              : "İcazə verilmədi",
      );
    } catch {
      set(en ? "Unavailable on this device" : "Bu cihazda əlçatan deyil");
    } finally {
      wait(false);
    }
  }
  return (
    <Panel kind="panel">
      <Text kind="label">{en ? "Device reminder" : "Cihaz xatırlatması"}</Text>
      <Text>
        {en
          ? "Once, on the first of next month at 10:00 Baku time. Shared by device profiles."
          : "Bir dəfə, gələn ayın 1-i Bakı vaxtı ilə saat 10:00-da. Cihazdakı bütün profillər üçün ortaqdır."}
      </Text>
      <Action
        label={
          en ? "Remind me to review limits" : "Limitləri yoxlamağı xatırlat"
        }
        disabled={busy}
        press={() => request(true)}
      />
      <Action
        label={en ? "Cancel reminder" : "Xatırlatmanı ləğv et"}
        disabled={busy}
        press={() => request(false)}
      />
      {message ? <Text>{message}</Text> : null}
    </Panel>
  );
}
