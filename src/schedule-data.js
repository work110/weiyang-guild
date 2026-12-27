export const SCHEDULE_UPDATED = '2026-12-28';

const pool = (id, time) => ({ id, time, name: '泳池音樂派對', nameEn: 'Pool music party' });
const raid = id => ({ id, time: '21:00', name: '【10人副本】集體活動', nameEn: '10-player dungeon · Guild group' });
const boss = id => ({ id, time: '20:30', name: 'boss挑戰', nameEn: 'Boss challenge' });
const duel = id => ({ id, time: '20:30', name: '1vs1決鬥場活動', nameEn: '1v1 arena' });
const war = (id, time, last = false) => ({
  id, time,
  name: last ? '【工會戰】第三場' : '【工會戰】第一場，第二場',
  nameEn: last ? 'Guild war · Round 3' : 'Guild war · Rounds 1 & 2'
});
const day = (day, label, labelEn, events) => ({
  day, label, labelEn,
  events: events.sort((a, b) => a.time.localeCompare(b.time))
});

export const WEEKLY_SCHEDULE = [
  day(1, '週一', 'Monday', [pool('mon-pool', '21:00'), raid('mon-raid')]),
  day(2, '週二', 'Tuesday', [boss('tue-boss'), raid('tue-raid'), pool('tue-pool', '21:00')]),
  day(3, '週三', 'Wednesday', [boss('wed-boss'), {
    id: 'wed-lingxiao', time: '21:00', name: '【凌霄：10人boss挑戰】', nameEn: 'Lingxiao · 10-player boss challenge'
  }, pool('wed-pool', '21:00')]),
  day(4, '週四', 'Thursday', [duel('thu-duel'), pool('thu-pool', '21:00')]),
  day(5, '週五', 'Friday', [duel('fri-duel'), raid('fri-raid'), pool('fri-pool', '21:00')]),
  day(6, '週六', 'Saturday', [war('sat-war-1-2', '20:30'), pool('sat-pool', '21:00'), war('sat-war-3', '21:20', true)]),
  day(7, '週日', 'Sunday', [war('sun-war-1-2', '20:30'), pool('sun-pool', '21:00'), war('sun-war-3', '21:20', true)])
];

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const UTC_PLUS_8 = 8 * 60 * MINUTE;
const DEFAULT_TIME_ZONE = 'Asia/Singapore';
const EFFECTIVE_DAY = Date.parse(`${SCHEDULE_UPDATED}T00:00:00Z`);
const EFFECTIVE_INSTANT = EFFECTIVE_DAY - UTC_PLUS_8;
const dateLabel = timestamp => new Date(timestamp).toISOString().slice(0, 10);
const weekday = timestamp => new Date(timestamp).getUTCDay() || 7;
const formatters = new Map();
function instant(now) {
  const timestamp = now.getTime();
  if (!Number.isFinite(timestamp)) throw new RangeError('Invalid schedule date');
  return timestamp;
}
function localParts(timestamp, timeZone) {
  if (!formatters.has(timeZone)) {
    formatters.set(timeZone, new Intl.DateTimeFormat('en-CA', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }));
  }
  const parts = Object.fromEntries(formatters.get(timeZone).formatToParts(timestamp).map(part => [part.type, part.value]));
  const date = `${parts.year}-${parts.month}-${parts.day}`;
  return { date, day: weekday(Date.parse(`${date}T00:00:00Z`)), time: `${parts.hour}:${parts.minute}` };
}
function occurrences(reference, timeZone) {
  // Generate guild dates well beyond both local week boundaries. UTC+8 is fixed,
  // while each occurrence's selected-zone offset is resolved independently by Intl.
  const guildDay = Math.floor((reference + UTC_PLUS_8) / DAY) * DAY;
  const result = [];
  for (let offset = -14; offset <= 14; offset++) {
    const dateTimestamp = guildDay + offset * DAY;
    if (dateTimestamp < EFFECTIVE_DAY) continue;
    const guildDate = dateLabel(dateTimestamp);
    const scheduledDay = WEEKLY_SCHEDULE[weekday(dateTimestamp) - 1];
    for (const event of scheduledDay.events) {
      const [hours, minutes] = event.time.split(':').map(Number);
      const start = dateTimestamp + (hours * 60 + minutes) * MINUTE - UTC_PLUS_8;
      result.push({
        ...event, ...localParts(start, timeZone),
        key: `${event.id}@${guildDate}`, startsAt: new Date(start).toISOString(),
        sourceDay: scheduledDay.day, sourceTime: event.time
      });
    }
  }
  return result.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}
function weekStart(timestamp, timeZone) {
  const local = localParts(timestamp, timeZone);
  const dateTimestamp = Date.parse(`${local.date}T00:00:00Z`);
  return dateTimestamp - (local.day - 1) * DAY;
}
function weekReference(timestamp, timeZone) {
  // Show at least the week containing the first actual activity. Guild midnight
  // can have passed while visitors in America are still in the prior local week.
  const firstActivity = EFFECTIVE_DAY + 21 * 60 * MINUTE - UTC_PLUS_8;
  return weekStart(timestamp, timeZone) < weekStart(firstActivity, timeZone) ? firstActivity : timestamp;
}

export function dateForDay(day, now = new Date(), timeZone = DEFAULT_TIME_ZONE) {
  if (!Number.isInteger(day) || day < 1 || day > 7) throw new RangeError('Schedule day must be 1–7');
  return dateLabel(weekStart(weekReference(instant(now), timeZone), timeZone) + (day - 1) * DAY);
}

export function getWeekSchedule(now = new Date(), timeZone = DEFAULT_TIME_ZONE) {
  const reference = weekReference(instant(now), timeZone);
  const monday = weekStart(reference, timeZone);
  const dates = WEEKLY_SCHEDULE.map(day => ({
    day: day.day, label: day.label, labelEn: day.labelEn,
    date: dateLabel(monday + (day.day - 1) * DAY), events: []
  }));
  const byDate = new Map(dates.map(day => [day.date, day]));
  for (const event of occurrences(reference, timeZone)) byDate.get(event.date)?.events.push(event);
  return dates;
}

export function getScheduleState(now = new Date(), timeZone = DEFAULT_TIME_ZONE) {
  const timestamp = instant(now);
  const minute = Math.floor(timestamp / MINUTE) * MINUTE;
  const reference = Math.max(timestamp, EFFECTIVE_INSTANT);
  const future = occurrences(reference, timeZone).filter(event => Date.parse(event.startsAt) >= minute);
  if (!future.length) throw new Error('Weekly schedule contains no upcoming events');
  const startsAt = future[0].startsAt;
  return {
    ...localParts(timestamp, timeZone), isEffective: timestamp >= EFFECTIVE_INSTANT,
    next: future.filter(event => event.startsAt === startsAt),
    isStartingNow: Date.parse(startsAt) === minute
  };
}
