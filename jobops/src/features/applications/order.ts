type ApplicationDates = {
  id: string;
  sentAt: Date | null;
  createdAt?: Date;
};

/** Application date first; an unsent record uses the day it was created. */
export function newestApplicationFirst(a: ApplicationDates, b: ApplicationDates) {
  const dateOf = (record: ApplicationDates) => (record.sentAt ?? record.createdAt)?.getTime() ?? 0;
  return (
    dateOf(b) - dateOf(a) ||
    (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0) ||
    a.id.localeCompare(b.id)
  );
}
