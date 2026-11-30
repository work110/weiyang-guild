export const english = document.documentElement.lang === 'en';
export const t = (zh, en) => english ? en : zh;
export const weeklyPage = english ? 'weekly-en.html' : 'weekly.html';
export function dateLabel(iso) {
  return new Intl.DateTimeFormat(english ? 'en-GB' : 'zh-Hant', { year:'numeric', month:english?'short':'2-digit', day:'2-digit', timeZone:'UTC' }).format(new Date(iso+'T00:00:00Z'));
}
export function weekUrl(week, photo) {
  const url = new URL(weeklyPage, location.href);
  url.searchParams.set('week', week.id);
  if(photo) url.searchParams.set('photo', photo.id);
  return url;
}
export function element(tag, className, text) {
  const node = document.createElement(tag);
  if(className) node.className=className;
  if(text !== undefined) node.textContent=text;
  return node;
}
export function photoImage(photo, alt, eager=false) {
  const img=element('img');
  img.src=photo.thumbnail||photo.src;
  img.alt=alt;
  img.loading=eager?'eager':'lazy';
  img.decoding='async';
  return img;
}
export async function loadWeekly() {
  const response=await fetch('weekly.json',{cache:'no-cache'});
  if(!response.ok) throw new Error('Weekly archive unavailable');
  return (await response.json()).weeks;
}
