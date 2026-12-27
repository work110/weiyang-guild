import { WEEKLY_SCHEDULE } from '../src/schedule-data.js';

const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

// Keep the full guild-time timetable usable before JavaScript loads, or without it.
export function renderScheduleDays(english = false) {
  return WEEKLY_SCHEDULE.map(day => `<article class="schedule-day" data-schedule-day="${day.day}"><div class="schedule-day-heading"><h3>${escapeHtml(english ? day.labelEn : day.label)}</h3><span class="schedule-today" data-day-today hidden>${english ? 'Today' : '今天'}</span><time class="schedule-day-date" data-day-date></time></div><ol class="schedule-events">${day.events.map(event => `<li class="schedule-event" data-event-id="${escapeHtml(event.id)}"><time class="schedule-event-time" datetime="${escapeHtml(event.time)}">${escapeHtml(event.time)}</time><span class="schedule-event-name">${escapeHtml(english ? event.nameEn : event.name)}</span><span class="schedule-event-status" data-event-status hidden></span></li>`).join('')}</ol></article>`).join('\n');
}
