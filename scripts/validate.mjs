import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export async function validate(output=path.join(root,'dist')) {
  const gallery=JSON.parse(await readFile(path.join(output,'gallery.json'),'utf8'));
  const {weeks}=JSON.parse(await readFile(path.join(output,'weekly.json'),'utf8'));
  const all=[...gallery.photos,...weeks.flatMap(week=>week.photos)];
  const paths=new Set();
  for(const photo of all) {
    if(paths.has(photo.src)) throw new Error(`Duplicate image path: ${photo.src}`);
    paths.add(photo.src);
    for(const key of ['src','thumbnail','display']) {
      if(!photo[key]) throw new Error(`Missing ${key}: ${photo.name}`);
      const full=path.resolve(output,decodeURIComponent(photo[key]));
      if(!full.startsWith(path.resolve(output)+path.sep)||!(await stat(full)).isFile()) throw new Error(`Invalid image link: ${photo[key]}`);
    }
  }
  const ids=new Set();
  for(const week of weeks) {
    if(ids.has(week.id)) throw new Error(`Duplicate weekly issue: ${week.id}`);
    ids.add(week.id);
    assertUnique(week.photos.map(photo=>photo.id),`Photo identifiers in ${week.id}`);
  }
  if(weeks.some((week,i)=>i>0&&week.date>weeks[i-1].date)) throw new Error('Weekly archive is not sorted newest first');
  const entries=['index.html','en.html','weekly.html','weekly-en.html','weekly/index.html','weekly-en/index.html','en/index.html'];
  for(const name of entries) {
    const html=await readFile(path.join(output,name),'utf8');
    for(const match of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
      const value=match[1];
      if(/^(https?:|data:|mailto:|tel:|#)/.test(value)) continue;
      const target=decodeURIComponent(value.split(/[?#]/)[0]);
      if(target) await stat(path.resolve(output,path.dirname(name),target));
    }
  }
  console.log(`Validated ${all.length} photos, ${weeks.length} weekly issues and all page asset links.`);
}
function assertUnique(values,label){if(new Set(values).size!==values.length)throw new Error(`${label} must be unique`);}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await validate();
