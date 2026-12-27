import { createHash } from 'node:crypto';

export function parseWeekDate(folder) {
  if(!/^(?:\d{8}|\d{4}-\d{2}-\d{2})$/.test(folder)) return null;
  const match = /^(\d{4})-?(\d{2})-?(\d{2})$/.exec(folder);
  if (!match) return null;
  const iso = `${match[1]}-${match[2]}-${match[3]}`;
  const date = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : null;
}
export function photoId(relativePath) {
  return createHash('sha256').update(relativePath.normalize('NFC')).digest('hex').slice(0, 20);
}
const imageStem = name => name.replace(/\.(png|jpe?g|webp|avif|gif)$/i, '');
export const naturalOrder = (a, b) =>
  imageStem(a.name).localeCompare(imageStem(b.name), 'zh-Hant', { numeric: true }) ||
  a.name.localeCompare(b.name, 'zh-Hant', { numeric: true });
