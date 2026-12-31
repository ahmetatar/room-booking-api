import type { Settings } from '../settings/service.ts';

const MINUTE_MS = 60_000;

/** The date and the time, 'HH:MM', that the clocks of a time zone show at a moment. */
function localTimes(timeZone: string) {
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  });
  return (at: Date) => {
    const part = Object.fromEntries(format.formatToParts(at).map(({ type, value }) => [type, value]));
    return { date: `${part.year}-${part.month}-${part.day}`, time: `${part.hour}:${part.minute}` };
  };
}

/** Whether a time of whole minutes, `start` before `end`, is within the opening hours of one day of the office. */
export function isWithinOpeningHours({ opensAt, closesAt, timeZone }: Settings, start: Date, end: Date): boolean {
  const local = localTimes(timeZone);
  const from = local(start);
  const to = local(end);
  if (from.time < opensAt) return false;
  if (to.date === from.date) return to.time <= closesAt;
  // It ends on another date. That is right only for the midnight that ends the day: the first moment after it. Asked for as
  // "the minute before is still on the day", because where summer time starts at midnight, no clock shows 00:00.
  return closesAt === '24:00' && local(new Date(end.getTime() - MINUTE_MS)).date === from.date;
}
