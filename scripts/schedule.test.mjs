import test from 'node:test';
import assert from 'node:assert/strict';
import { WEEKLY_SCHEDULE, SCHEDULE_UPDATED, getScheduleState, getWeekSchedule, dateForDay } from '../src/schedule-data.js';

const at = time => getScheduleState(new Date(time));

test('weekly schedule keeps every activity in chronological order, including simultaneous events', () => {
  assert.equal(SCHEDULE_UPDATED, '2026-12-28');
  assert.deepEqual(WEEKLY_SCHEDULE.map(day => day.day), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(WEEKLY_SCHEDULE.map(day => day.events.length), [2, 3, 3, 2, 3, 3, 3]);
  const ids = WEEKLY_SCHEDULE.flatMap(day => day.events.map(event => event.id));
  assert.equal(new Set(ids).size, 19);
  for (const day of WEEKLY_SCHEDULE) {
    const times = day.events.map(event => event.time);
    assert.deepEqual(times, [...times].sort());
    for (const event of day.events) assert.ok(event.name && event.nameEn);
  }
  assert.deepEqual(WEEKLY_SCHEDULE[1].events.map(event => event.name), [
    'boss挑戰', '【10人副本】集體活動', '泳池音樂派對'
  ]);
  assert.equal(WEEKLY_SCHEDULE[2].events[1].name, '【凌霄：10人boss挑戰】');
});

test('UTC+8 determines the day even when UTC is still on the previous date', () => {
  const beforeMidnight = at('2026-12-28T15:59:59Z');
  assert.equal(beforeMidnight.date, '2026-12-28');
  assert.equal(beforeMidnight.day, 1);
  assert.equal(beforeMidnight.time, '23:59');
  const midnight = at('2026-12-28T16:00:00Z');
  assert.equal(midnight.date, '2026-12-29');
  assert.equal(midnight.day, 2);
  assert.equal(midnight.time, '00:00');
  assert.equal(midnight.next[0].id, 'tue-boss');
});

test('both Monday activities are next together and are marked starting only during their start minute', () => {
  const before = at('2026-12-28T20:59:59+08:00');
  assert.deepEqual(before.next.map(event => event.id), ['mon-pool', 'mon-raid']);
  assert.equal(before.isStartingNow, false);
  const starting = at('2026-12-28T21:00:59+08:00');
  assert.deepEqual(starting.next.map(event => event.id), ['mon-pool', 'mon-raid']);
  assert.equal(starting.isStartingNow, true);
  const after = at('2026-12-28T21:01:00+08:00');
  assert.equal(after.isStartingNow, false);
  assert.equal(after.next[0].id, 'tue-boss');
  assert.equal(after.next[0].date, '2026-12-29');
});

test('Tuesday advances from boss challenge to simultaneous dungeon and music activities', () => {
  assert.deepEqual(at('2026-12-29T20:31:00+08:00').next.map(event => event.id), ['tue-raid', 'tue-pool']);
  assert.equal(at('2026-12-29T21:00:00+08:00').isStartingNow, true);
  assert.equal(at('2026-12-29T21:01:00+08:00').next[0].id, 'wed-boss');
  assert.equal(at('2026-12-29T21:31:00+08:00').next[0].id, 'wed-boss');
});

test('Sunday rolls into the following Monday across the year boundary', () => {
  const state = at('2027-01-03T21:21:00+08:00');
  assert.equal(state.day, 7);
  assert.deepEqual(state.next.map(event => event.id), ['mon-pool', 'mon-raid']);
  assert.ok(state.next.every(event => event.date === '2027-01-04'));
  assert.equal(state.isStartingNow, false);
});

test('before the effective date the next activity starts on December 28', () => {
  const state = at('2026-12-27T20:30:00+08:00');
  assert.equal(state.isEffective, false);
  assert.equal(state.isStartingNow, false);
  assert.deepEqual(state.next.map(event => event.id), ['mon-pool', 'mon-raid']);
  assert.ok(state.next.every(event => event.date === '2026-12-28'));
  assert.equal(at('2026-12-28T00:00:00+08:00').isEffective, true);
});

test('week dates stay aligned Monday to Sunday in UTC+8 and respect the effective week', () => {
  const wednesday = new Date('2026-12-30T21:00:00+08:00');
  assert.equal(dateForDay(1, wednesday), '2026-12-28');
  assert.equal(dateForDay(7, wednesday), '2027-01-03');
  assert.equal(dateForDay(1, new Date('2026-12-27T23:59:59+08:00')), '2026-12-28');
  assert.equal(dateForDay(1, new Date('2027-01-03T16:00:00Z')), '2027-01-04');
  assert.throws(() => dateForDay(0, wednesday), RangeError);
  assert.throws(() => getScheduleState(new Date('invalid')), RangeError);
});

test('New York and Tokyo clocks use their own local date while keeping the same actual next activity', () => {
  const now = new Date('2026-12-28T15:30:00Z');
  const newYork = getScheduleState(now, 'America/New_York');
  const tokyo = getScheduleState(now, 'Asia/Tokyo');
  assert.equal(newYork.date, '2026-12-28');
  assert.equal(newYork.day, 1);
  assert.equal(newYork.time, '10:30');
  assert.equal(tokyo.date, '2026-12-29');
  assert.equal(tokyo.day, 2);
  assert.equal(tokyo.time, '00:30');
  assert.equal(newYork.next[0].startsAt, tokyo.next[0].startsAt);
  assert.equal(newYork.next[0].time, '07:30');
  assert.equal(tokyo.next[0].time, '21:30');
  assert.equal(newYork.next[0].key, 'tue-boss@2026-12-29');
});

test('half-hour time zones convert every event without rounding to whole hours', () => {
  const week = getWeekSchedule(new Date('2026-12-29T05:00:00Z'), 'Asia/Kolkata');
  assert.deepEqual(week[1].events.map(event => event.time), ['18:00', '18:30', '18:30']);
  assert.equal(week[1].events[0].sourceTime, '20:30');
  const starting = getScheduleState(new Date('2026-12-29T12:30:30Z'), 'Asia/Kolkata');
  assert.equal(starting.time, '18:00');
  assert.equal(starting.isStartingNow, true);
});

test('activities crossing local midnight move to the correct weekday and calendar week', () => {
  const week = getWeekSchedule(new Date('2026-12-29T00:00:00Z'), 'Pacific/Auckland');
  assert.equal(week[0].date, '2026-12-28');
  assert.deepEqual(week[1].events.map(event => event.id), ['mon-pool', 'mon-raid']);
  assert.ok(week[1].events.every(event => event.time === '02:00' && event.day === 2 && event.sourceDay === 1));
  assert.deepEqual(week[2].events.map(event => event.time), ['01:30', '02:00', '02:00']);
  const following = getWeekSchedule(new Date('2027-01-04T00:00:00Z'), 'Pacific/Auckland');
  assert.equal(following[0].events[0].id, 'sun-war-1-2');
  assert.equal(following[0].events[0].key, 'sun-war-1-2@2027-01-03');
});

test('New York daylight saving is resolved per occurrence rather than reusing the current offset', () => {
  const before = getWeekSchedule(new Date('2027-03-07T15:00:00Z'), 'America/New_York');
  const after = getWeekSchedule(new Date('2027-03-14T15:00:00Z'), 'America/New_York');
  assert.equal(before[6].events[0].time, '07:30');
  assert.equal(after[6].events[0].time, '08:30');
  // One local week spans the DST change: Monday stays EST, Sunday is EDT.
  assert.equal(after[0].events[0].time, '08:00');
  assert.equal(after[6].events[0].startsAt, '2027-03-14T12:30:00.000Z');
  const november = getWeekSchedule(new Date('2027-11-07T15:00:00Z'), 'America/New_York');
  assert.equal(november[0].events[0].time, '09:00');
  assert.equal(november[6].events[0].time, '07:30');
});

test('simultaneous activities keep distinct occurrence keys in every selected zone', () => {
  const state = getScheduleState(new Date('2026-12-28T13:00:59Z'), 'Pacific/Auckland');
  assert.equal(state.day, 2);
  assert.equal(state.time, '02:00');
  assert.equal(state.isStartingNow, true);
  assert.deepEqual(state.next.map(event => event.key), ['mon-pool@2026-12-28', 'mon-raid@2026-12-28']);
});

test('before publication New York displays the week of the first local activity', () => {
  const week = getWeekSchedule(new Date('2026-12-27T12:00:00Z'), 'America/New_York');
  assert.equal(week[0].date, '2026-12-28');
  assert.deepEqual(week[0].events.map(event => event.time), ['08:00', '08:00']);
  assert.throws(() => getScheduleState(new Date(), 'Invalid/Time_Zone'), RangeError);
});

test('after guild publication New York skips its empty previous local week', () => {
  const now = new Date('2026-12-27T16:30:00Z');
  const state = getScheduleState(now, 'America/New_York');
  assert.equal(state.isEffective, true);
  assert.equal(state.date, '2026-12-27');
  const week = getWeekSchedule(now, 'America/New_York');
  assert.equal(week[0].date, '2026-12-28');
  assert.deepEqual(week[0].events.map(event => event.id), ['mon-pool', 'mon-raid']);
  for (const day of week) assert.equal(dateForDay(day.day, now, 'America/New_York'), day.date);
  const followingMonday = new Date('2027-01-04T05:30:00Z');
  assert.equal(getWeekSchedule(followingMonday, 'America/New_York')[0].date, '2027-01-04');
});
