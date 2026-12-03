/** A datetime-local input represents India time, regardless of the browser's timezone. */
export function toISTInput(iso: string): string {
  return new Date(new Date(iso).getTime() + 330 * 60_000).toISOString().slice(0, 16);
}
export function fromISTInput(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))
    throw new Error("Enter a valid date and time in IST.");
  const date = new Date(`${value}:00+05:30`);
  if (Number.isNaN(date.getTime()) || toISTInput(date.toISOString()) !== value)
    throw new Error("Enter a valid date and time in IST.");
  return date.toISOString();
}
