import React from "react";
import { Panel, Text } from "./platform";
export function Reminder({ en }: { en: boolean; date: string }) {
  return (
    <Panel kind="panel">
      <Text kind="label">{en ? "Monthly review" : "Aylıq yoxlama"}</Text>
      <Text>
        {en
          ? "Review your category selections and remaining limits at the start of the month. Local reminders are available in the mobile app."
          : "Ayın əvvəlində kateqoriyaları və limitləri yoxla. Cihaz xatırlatması mobil tətbiqdə mövcuddur."}
      </Text>
    </Panel>
  );
}
