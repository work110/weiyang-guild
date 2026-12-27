import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm, unlink, stat, rmdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { build } from './build.mjs';
import { parseWeekDate, photoId } from './weekly-data.mjs';

test('publication dates reject impossible or ambiguous dates',()=>{
  assert.equal(parseWeekDate('20261130'),'2026-11-30');
  assert.equal(parseWeekDate('2026-12-07'),'2026-12-07');
  assert.equal(parseWeekDate('20240229'),'2024-02-29');
  for(const name of ['20260229','20261301','2026-1130','202611-30','notes','20261131']) assert.equal(parseWeekDate(name),null);
});

test('weekly albums remain separate, sort by publication date and preserve photo links after additions',async()=>{
  const temporary=await mkdtemp(path.join(os.tmpdir(),'weiyang-weekly-test-'));
  const sourceDirectory=path.join(temporary,'source'),outputDirectory=path.join(temporary,'output');
  const pixel=Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7','base64');
  async function image(relative){const file=path.join(sourceDirectory,relative);await mkdir(path.dirname(file),{recursive:true});await writeFile(file,pixel);}
  try {
    await image('回憶相冊/original.gif');
    await image('未央每週精彩/20261130/2.gif');await image('未央每週精彩/20261130/10.gif');
    await image('未央每週精彩/2026-12-07/1.gif');
    await mkdir(path.join(sourceDirectory,'未央每週精彩/20261214'),{recursive:true});
    await build({sourceDirectory,outputDirectory});
    const read=async name=>JSON.parse(await readFile(path.join(outputDirectory,name),'utf8'));
    assert.equal((await read('gallery.json')).photos.length,1);
    const before=(await read('weekly.json')).weeks;
    assert.deepEqual(before.map(w=>w.id),['2026-12-07','2026-11-30']);
    assert.deepEqual(before[1].photos.map(p=>p.name),['2','10']);
    const stable=before[1].photos.find(p=>p.name==='2').id;
    assert.equal(stable,photoId('2.gif'));
    await image('未央每週精彩/20261130/0.gif');
    await image('未央每週精彩/20261130/0-1.gif');
    await image('未央每週精彩/20261130/0-2.gif');
    await build({sourceDirectory,outputDirectory});
    const after=(await read('weekly.json')).weeks;
    assert.deepEqual(after[1].photos.map(p=>p.name),['0','0-1','0-2','2','10']);
    assert.equal(after[1].photos.find(p=>p.name==='2').id,stable);
    assert.equal((await read('gallery.json')).photos.length,1);
    for(const week of after) for(const photo of week.photos) await readFile(path.join(outputDirectory,decodeURIComponent(photo.src)));
    const removed=after[1].photos.find(p=>p.name==='10');
    await unlink(path.join(sourceDirectory,'未央每週精彩/20261130/10.gif'));
    await build({sourceDirectory,outputDirectory});
    for(const key of ['src','thumbnail','display']) await assert.rejects(stat(path.join(outputDirectory,decodeURIComponent(removed[key]))),{code:'ENOENT'});
    await image('未央每週精彩/20260230/invalid.gif');
    await assert.rejects(build({sourceDirectory,outputDirectory}),/日期無效/);
    await unlink(path.join(sourceDirectory,'未央每週精彩/20260230/invalid.gif'));
    await rmdir(path.join(sourceDirectory,'未央每週精彩/20260230'));
    const broken=path.join(sourceDirectory,'未央每週精彩/20261130/broken.jpg');
    await writeFile(broken,'not an image');
    await assert.rejects(build({sourceDirectory,outputDirectory}),/圖片處理失敗/);
    await unlink(broken);
    await image('未央每週精彩/2026-11-30/duplicate.gif');
    await assert.rejects(build({sourceDirectory,outputDirectory}),/日期重複/);
  } finally {
    const resolved=path.resolve(temporary),tmpBase=path.resolve(os.tmpdir())+path.sep;
    if(!resolved.startsWith(tmpBase)||!path.basename(resolved).startsWith('weiyang-weekly-test-')) throw new Error('Unsafe temporary cleanup path');
    await rm(resolved,{recursive:true,force:true});
  }
});
