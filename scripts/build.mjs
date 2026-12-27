import { readdir, mkdir, copyFile, writeFile, readFile, stat, utimes, unlink } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { parseWeekDate, photoId, naturalOrder } from './weekly-data.mjs';
import { renderScheduleDays } from './render-schedule.mjs';
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export async function build({ sourceDirectory, outputDirectory } = {}) {
  const config = JSON.parse(await readFile(path.join(root, 'site.config.json'), 'utf8'));
  const source = sourceDirectory || path.resolve(root, config.albumDirectory);
  const weeklySource = path.resolve(source, config.weeklyDirectory || '未央每週精彩');
  const output = outputDirectory || path.join(root, 'dist');
  await mkdir(path.join(output, 'photos'), { recursive: true });
  const photos = [], weeks = [];
  const isImage = name => /\.(png|jpe?g|webp|avif|gif)$/i.test(name);
  async function copyPhoto(full, relative) {
    const target = path.join(output, 'photos', relative);
    await mkdir(path.dirname(target), { recursive: true });
    const original = await stat(full);
    const existing = await stat(target).catch(()=>null);
    if (!existing || existing.size !== original.size || Math.abs(existing.mtimeMs-original.mtimeMs)>2) {
      await copyFile(full, target);
      await utimes(target, original.atime, original.mtime);
    }
    return { name: path.basename(full, path.extname(full)), src: 'photos/' + relative.split('/').map(encodeURIComponent).join('/') };
  }
  async function scan(dir, category = '未分類') {
    for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a,b)=>a.name.localeCompare(b.name))) {
      const full = path.join(dir, entry.name);
      if (path.resolve(full) === weeklySource) continue;
      if (entry.isDirectory()) { await scan(full, category === '未分類' ? entry.name : category); continue; }
      if (!entry.isFile() || !isImage(entry.name)) continue;
      const relative = path.relative(source, full).split(path.sep).join('/');
      photos.push({ category, ...await copyPhoto(full, relative) });
    }
  }
  await scan(source);
  const weeklyEntries = await readdir(weeklySource, { withFileTypes: true }).catch(error=>{
    if(error.code === 'ENOENT') return [];
    throw error;
  });
  for(const entry of weeklyEntries.sort(naturalOrder)) {
    const date = entry.isDirectory() && parseWeekDate(entry.name);
    if(!entry.isDirectory()) continue;
    if(!date) throw new Error(`每週精彩資料夾日期無效：${entry.name}。請使用 YYYYMMDD 或 YYYY-MM-DD，例如 20261207。`);
    if(weeks.some(week=>week.id === date)) throw new Error(`每週精彩日期重複：${date}，請只保留一個日期資料夾。`);
    const week = { id: date, date, photos: [] };
    const weekRoot = path.join(weeklySource, entry.name);
    async function scanWeek(dir) {
      for(const file of (await readdir(dir, { withFileTypes: true })).sort(naturalOrder)) {
        const full = path.join(dir, file.name);
        if(file.isDirectory()) { await scanWeek(full); continue; }
        if(!file.isFile() || !isImage(file.name)) continue;
        const relative = path.relative(weekRoot, full).split(path.sep).join('/');
        week.photos.push({ id: photoId(relative), ...await copyPhoto(full, `weekly/${date}/${relative}`) });
      }
    }
    await scanWeek(weekRoot);
    if(week.photos.length) weeks.push(week);
  }
  weeks.sort((a,b)=>b.date.localeCompare(a.date));
  const allPhotos=[...photos,...weeks.flatMap(week=>week.photos)];
  const expected=new Set(allPhotos.flatMap(photo=>[photo.src,photo.src+'.thumb.webp',photo.src+'.display.webp']).map(src=>path.resolve(output,decodeURIComponent(src))));
  // Delete only obsolete generated image files; source photographs are never touched.
  const photoRoot=path.resolve(output,'photos');
  async function prune(dir) {
    for(const entry of await readdir(dir,{withFileTypes:true})) {
      const full=path.resolve(dir,entry.name);
      if(!full.startsWith(photoRoot+path.sep)) throw new Error('Unsafe generated photo path');
      if(entry.isSymbolicLink()) throw new Error(`Generated images must not contain symbolic links: ${full}`);
      if(entry.isDirectory()) await prune(full);
      else if(entry.isFile()&&!expected.has(full)) await unlink(full);
    }
  }
  await prune(photoRoot);
  const optimized = spawnSync('python', [path.join(root, 'scripts', 'optimize.py'), output], { encoding: 'utf8' });
  if(optimized.status === 0) {
    for(const photo of allPhotos) {
      photo.thumbnail = photo.src + '.thumb.webp';
      photo.display = photo.src + '.display.webp';
    }
  } else throw new Error(`圖片處理失敗。請確認 Python 與 Pillow 已安裝，或檢查錯誤圖片：\n${optimized.stderr||optimized.error?.message||'unknown image error'}`);
  const preferred = ['建築照片/2026112414343', '建築照片/202611241456'];
  const hero = preferred.map(p=>photos.find(x=>decodeURIComponent(x.src).includes(p))).find(Boolean) || photos[0];
  await writeFile(path.join(output, 'gallery.json'), JSON.stringify({ photos, hero:hero?.src, config }, null, 2));
  await writeFile(path.join(output, 'weekly.json'), JSON.stringify({ weeks }, null, 2));
  const files=['index.html', 'weekly.html', 'style.css', 'weekly.css', 'schedule.css', 'app.js', 'weekly.js', 'weekly-home.js', 'weekly-ui.js', 'schedule.js', 'schedule-data.js'];
  for(const name of files) {
    await copyFile(path.join(root, 'src', name), path.join(output, name));
  }
  const homepage = await readFile(path.join(output, 'index.html'), 'utf8');
  await writeFile(path.join(output, 'index.html'), homepage.replace('<!-- schedule-days -->', renderScheduleDays()));
  const translations = JSON.parse(await readFile(path.join(root, 'src', 'en-translations.json'), 'utf8'));
  const translationPattern = Object.keys(translations).sort((a,b)=>b.length-a.length).map(text=>text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  for(const [original, translated] of [['index.html', 'en.html'], ['weekly.html', 'weekly-en.html']]) {
    const html = await readFile(path.join(root, 'src', original), 'utf8');
    const english = html.replace(new RegExp(translationPattern, 'g'), original=>translations[original])
      .replace('<!-- schedule-days -->', renderScheduleDays(true));
    await writeFile(path.join(output, translated), english);
  }
  // Version scripts and styles so returning visitors receive updated code after publication.
  const hash=createHash('sha256');
  for(const file of files) hash.update(await readFile(path.join(output,file)));
  const version=hash.digest('hex').slice(0,12);
  for(const file of ['index.html','en.html','weekly.html','weekly-en.html']) {
    const html=(await readFile(path.join(output,file),'utf8')).replace(/(src|href)="((?:style|weekly|schedule)\.css|(?:app|weekly|weekly-home|schedule)\.js)"/g,(_,attr,asset)=>`${attr}="${asset}?v=${version}"`);
    await writeFile(path.join(output,file),html);
  }
  for(const [file, dependency] of [['weekly.js','weekly-ui.js'],['weekly-home.js','weekly-ui.js'],['schedule.js','schedule-data.js']]) {
    const js=(await readFile(path.join(output,file),'utf8')).replace(`'./${dependency}'`,`'./${dependency}?v=${version}'`);
    await writeFile(path.join(output,file),js);
  }
  await writeFile(path.join(output,'.nojekyll'),'');
  // GitHub Pages maps /weekly to /weekly/. Keep old extensionless bookmarks working.
  for(const alias of ['weekly','weekly-en','en']) {
    await mkdir(path.join(output,alias),{recursive:true});
    const destination=`../${alias}.html`;
    await writeFile(path.join(output,alias,'index.html'),`<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><title>開啟頁面</title><meta name="robots" content="noindex"><a href="${destination}">開啟頁面 / Continue</a><script>const target=new URL(${JSON.stringify(destination)},location.href);target.search=location.search;target.hash=location.hash;location.replace(target);</script></html>`);
  }
  console.log(`回憶相冊：${photos.length} 張 / ${new Set(photos.map(p=>p.category)).size} 個分類；每週精彩：${weeks.length} 期 / ${weeks.reduce((sum,week)=>sum+week.photos.length,0)} 張。`);
  return photos;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build();
