export const reminderId = "paypilot-monthly-review";
export interface ReminderDevice {
  permission: () => Promise<boolean>;
  schedule: (id: string, date: Date, body: string) => Promise<void>;
  cancel: (id: string) => Promise<void>;
}
// One local reminder at 10:00 Baku time on the first day of next month.
export async function reminder(
  device: ReminderDevice,
  date: string,
  en: boolean,
  enable: boolean,
) {
  if (!enable) {
    await device.cancel(reminderId);
    return "off";
  }
  if (!(await device.permission())) return "denied";
  const [year, month] = date.split("-").map(Number);
  const next = new Date(Date.UTC(year, month, 1, 6));
  await device.cancel(reminderId);
  await device.schedule(
    reminderId,
    next,
    en
      ? "Review your monthly categories and limits."
      : "Aylıq kateqoriyaları və limitləri yoxla.",
  );
  return "on";
}
