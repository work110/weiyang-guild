import { getScheduleState, getWeekSchedule } from './schedule-data.js';

const $ = id => document.getElementById(id);
const english = document.documentElement.lang === 'en';
const text = (zh, en) => english ? en : zh;
const locale = english ? 'en-GB' : 'zh-TW';
const control = $('scheduleTimezone');
const widget = $('scheduleWidget');
const panel = $('scheduleWidgetPanel');
const toggle = $('scheduleWidgetToggle');
const localTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Singapore';
let preference = 'local';
try { preference = localStorage.getItem('weiyang-schedule-timezone') === 'guild' ? 'guild' : 'local'; } catch {}
let lastRender = '';

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value) node.textContent = value;
  return node;
}

function calendarLabel(date, options = { month: 'short', day: 'numeric', weekday: 'long' }) {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(new Date(date + 'T12:00:00Z'));
}

function zoneLabel(timeZone, now) {
  const offset = new Intl.DateTimeFormat('en', { timeZone, timeZoneName: 'longOffset' })
    .formatToParts(now).find(part => part.type === 'timeZoneName').value.replace('GMT', 'UTC');
  return `${timeZone} · ${offset}`;
}

function eventRow(event, state, now) {
  const row = element('li', 'schedule-event');
  row.dataset.eventId = event.id;
  row.dataset.eventKey = event.key;
  const start = Date.parse(event.startsAt);
  const thisMinute = Math.floor(now.getTime() / 60000) * 60000;
  const starting = start === thisMinute;
  const next = state.next.some(item => item.key === event.key);
  row.classList.toggle('is-past', start < thisMinute);
  row.classList.toggle('is-next', next);
  row.classList.toggle('is-starting', starting);
  const time = element('time', 'schedule-event-time', event.time);
  time.dateTime = event.startsAt;
  row.append(time, element('span', 'schedule-event-name', english ? event.nameEn : event.name));
  if (next) row.append(element('span', 'schedule-event-status', starting ? text('現在開始', 'Starting now') : text('下一場', 'Up next')));
  return row;
}

function upcomingLabel(state) {
  const first = state.next[0];
  const when = first.date === state.date ? text('今天', 'Today') : calendarLabel(first.date);
  const names = state.next.map(event => english ? event.nameEn : event.name).join(' / ');
  const heading = state.isStartingNow ? text('現在開始', 'Starting now') : text('下一場', 'Up next');
  return `${heading} · ${when} ${first.time} · ${names}`;
}

function render(force = false) {
  const now = new Date();
  const timeZone = preference === 'guild' ? 'Asia/Singapore' : localTimeZone();
  const state = getScheduleState(now, timeZone);
  const signature = `${timeZone}/${state.date}/${state.time}`;
  if (!force && signature === lastRender) return;
  lastRender = signature;
  const days = getWeekSchedule(now, timeZone);
  const zone = zoneLabel(timeZone, now);
  const mode = preference === 'guild' ? text('公會時間', 'Guild time') : text('你的當地時間', 'Your local time');
  $('scheduleClock').textContent = `${calendarLabel(state.date)} · ${state.time}`;
  $('scheduleZoneNote').textContent = `${mode} · ${zone}`;
  $('scheduleNext').textContent = upcomingLabel(state);
  const cards = days.map(day => {
    const card = element('article', 'schedule-day');
    card.dataset.scheduleDay = day.day;
    const today = day.date === state.date;
    card.classList.toggle('is-today', today);
    if (today) card.setAttribute('aria-current', 'date');
    const heading = element('div', 'schedule-day-heading');
    heading.append(element('h3', '', english ? day.labelEn : day.label));
    if (today) heading.append(element('span', 'schedule-today', text('今天', 'Today')));
    const date = element('time', 'schedule-day-date', calendarLabel(day.date, { month: '2-digit', day: '2-digit' }));
    date.dateTime = day.date;
    heading.append(date);
    const events = element('ol', 'schedule-events');
    for (const event of day.events) events.append(eventRow(event, state, now));
    card.append(heading, events);
    if (!day.events.length) card.append(element('p', 'schedule-day-empty', text('沒有排定活動', 'No scheduled activities')));
    return card;
  });
  document.querySelector('.schedule-grid').replaceChildren(...cards);

  const todayEvents = days.find(day => day.date === state.date)?.events || [];
  const todayRows = todayEvents.map(event => eventRow(event, state, now));
  if (!todayRows.length) todayRows.push(element('li', 'schedule-day-empty', text('今天沒有排定活動。', 'No activities scheduled today.')));
  $('scheduleWidgetEvents').replaceChildren(...todayRows);
  $('scheduleWidgetDate').textContent = `${calendarLabel(state.date)} · ${state.time}`;
  $('scheduleWidgetZone').textContent = `${mode} · ${zone}`;
  $('scheduleWidgetNext').textContent = upcomingLabel(state);
  const first = state.next[0];
  const when = first.date === state.date ? text('下一場', 'Up next') : calendarLabel(first.date, { month: 'short', day: 'numeric' });
  $('scheduleWidgetPreview').textContent = state.isStartingNow ? text(`${first.time} 現在開始`, `${first.time} · Starting now`) : `${when} · ${first.time}`;
}

function setOpen(open, focus = false) {
  panel.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
  if (focus) toggle.focus();
}

if (control && widget) {
  control.value = preference;
  control.disabled = false;
  control.addEventListener('change', () => {
    preference = control.value;
    try { localStorage.setItem('weiyang-schedule-timezone', preference); } catch {}
    render(true);
  });
  toggle.addEventListener('click', () => setOpen(panel.hidden));
  $('scheduleWidgetClose').addEventListener('click', () => setOpen(false, true));
  $('scheduleWidgetLink').addEventListener('click', () => {
    setOpen(false);
    $('scheduleHeading').focus({ preventScroll: true });
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden && !document.querySelector('dialog[open]')) setOpen(false, true);
  });
  render();
  widget.hidden = false;
  setOpen(window.matchMedia('(min-width: 701px)').matches);
  setInterval(() => render(), 15000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(true); });
  window.addEventListener('pageshow', () => render(true));
}
