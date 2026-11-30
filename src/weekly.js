import {english,t,dateLabel,weekUrl,element,photoImage,loadWeekly} from './weekly-ui.js';
const $=id=>document.getElementById(id);
const dialog=$('weeklyLightbox');
let weeks=[],selected=null,current=0,lastPhotoId=null;
function notice(text='') { $('weeklyNotice').textContent=text; $('weeklyNotice').hidden=!text; }
function photoName(index) { return t(`精彩照片 ${String(index+1).padStart(2,'0')}`,`Photo ${String(index+1).padStart(2,'0')}`); }
function setLanguageLink() { const url=new URL(english?'weekly.html':'weekly-en.html',location.href);url.search=location.search;$('weeklyLanguage').href=url.href; }
async function copyURL(url,status) {
  try {
    await navigator.clipboard.writeText(url.href);
    status.textContent=t('連結已複製，可以分享給朋友了。','Link copied. Share this moment with a friend.');
  } catch {
    $('manualCopy').value=url.href;
    if(!$('copyDialog').open) $('copyDialog').showModal();
    $('manualCopy').focus();$('manualCopy').select();
    status.textContent=t('請在彈出視窗中複製連結。','Copy the link from the dialog.');
  }
}
async function sharePhoto(photo,status) {
  const url=weekUrl(selected,photo);
  const title=t('未央每週精彩 · ','Weiyang Weekly · ')+dateLabel(selected.date);
  if(navigator.share) {
    try { await navigator.share({title,text:t('一起收藏這段江湖回憶。','A moment from our adventures together.'),url:url.href});return; }
    catch(error) { if(error.name==='AbortError') return; }
  }
  await copyURL(url,status);
}
function renderWeekList() {
  const year=$('weeklyYear').value;
  const shown=weeks.filter(week=>year==='all'||week.date.startsWith(year));
  $('weekList').replaceChildren();
  for(const week of shown) {
    const a=element('a','week-card'+(selected?.id===week.id?' active':''));a.href=weekUrl(week).href;
    if(selected?.id===week.id) a.setAttribute('aria-current','true');
    const cover=element('div','week-card-cover');cover.append(photoImage(week.photos[0],dateLabel(week.date)+t('週刊封面',' weekly cover')));
    cover.append(element('span','week-card-issue',`VOL. ${String(weeks.length-weeks.indexOf(week)).padStart(2,'0')}`));
    const text=element('div','week-card-text');const date=element('time','',dateLabel(week.date));date.dateTime=week.date;text.append(date);
    text.append(element('span','',t(`${week.photos.length} 張精彩照片 ↗`,`${week.photos.length} photos ↗`)));a.append(cover,text);
    a.addEventListener('click',event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0) return;
      event.preventDefault();history.pushState(null,'',weekUrl(week));syncURL();$('weekPhotos').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});$('weekTitle').focus({preventScroll:true});
    });$('weekList').append(a);
  }
}
function renderPhotos() {
  $('weekPhotos').hidden=false;
  $('weekIssue').textContent=`VOL. ${String(weeks.length-weeks.indexOf(selected)).padStart(2,'0')} / THE WEIYANG WEEKLY`;
  $('weekTitle').textContent=dateLabel(selected.date);
  $('weekPhotoCount').textContent=t(`${selected.photos.length} 張精彩照片 · 點擊照片放大，或分享給朋友。`,`${selected.photos.length} shared moments · Open a photo or share it with a friend.`);
  $('weeklyPhotoGrid').replaceChildren();$('weeklyShareStatus').textContent='';
  selected.photos.forEach((photo,index)=>{
    const article=element('article','weekly-photo-card');
    const open=element('button','weekly-photo-open');open.type='button';open.dataset.photoId=photo.id;
    open.setAttribute('aria-label',t('放大','Enlarge ')+photoName(index));open.append(photoImage(photo,`${dateLabel(selected.date)} · ${photoName(index)}`));
    open.addEventListener('click',()=>{lastPhotoId=photo.id;history.pushState(null,'',weekUrl(selected,photo));syncURL();});
    const footer=element('div','weekly-photo-footer');const permalink=element('a','',photoName(index)+' ↗');permalink.href=weekUrl(selected,photo).href;
    permalink.setAttribute('aria-label',t('開啟照片分享連結：','Open photo permalink: ')+photoName(index));
    const share=element('button','',t('分享 ↗','Share ↗'));share.type='button';share.setAttribute('aria-label',t('分享','Share ')+photoName(index));share.addEventListener('click',()=>sharePhoto(photo,$('weeklyShareStatus')));
    footer.append(permalink,share);article.append(open,footer);$('weeklyPhotoGrid').append(article);
  });
}
function updatePhoto() {
  const photo=selected.photos[current];
  $('weeklyLarge').src=photo.display||photo.src;
  $('weeklyLarge').alt=`${dateLabel(selected.date)} · ${photoName(current)}`;
  $('weeklyPhotoLabel').textContent=`${dateLabel(selected.date)} · ${current+1} / ${selected.photos.length}`;
  $('weeklyOriginal').href=photo.src;
  $('weeklyLightboxStatus').textContent=t('← → 切換照片 · Esc 關閉','← → Browse photos · Esc to close');
}
function syncURL() {
  const params=new URLSearchParams(location.search);
  const requestedWeek=params.get('week');
  const week=weeks.find(week=>week.id===requestedWeek)||weeks[0];
  const changed=selected?.id!==week?.id;selected=week;
  setLanguageLink();notice();
  if(!selected) { notice(t('下一期精彩，即將在這裡相聚。','Our next weekly collection is on its way.'));$('weekPhotos').hidden=true;return; }
  if(requestedWeek && selected.id!==requestedWeek) notice(t('找不到這一期相冊，先為你顯示最新一期。','This issue is unavailable. Here is our latest collection.'));
  const year=$('weeklyYear');if(year.value!=='all'&&!selected.date.startsWith(year.value)) year.value='all';
  renderWeekList();if(changed) renderPhotos();
  const photoId=params.get('photo');const index=selected.photos.findIndex(photo=>photo.id===photoId);
  if(index>=0 && (!requestedWeek||requestedWeek===selected.id)) {
    current=index;lastPhotoId=selected.photos[index].id;updatePhoto();if(!dialog.open){dialog.showModal();$('weeklyClose').focus();}
  } else {
    if(dialog.open) dialog.close();
    if(photoId) notice(t('這張照片目前無法開啟，你仍可以瀏覽本期其他照片。','This photo is unavailable. You can still browse the other moments in this issue.'));
  }
}
function step(delta) {
  if(!selected) return;
  current=(current+delta+selected.photos.length)%selected.photos.length;
  history.replaceState(null,'',weekUrl(selected,selected.photos[current]));setLanguageLink();updatePhoto();
}
$('weeklyClose').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{
  if(new URLSearchParams(location.search).has('photo')){history.replaceState(null,'',weekUrl(selected));setLanguageLink();}
  $('weeklyPhotoGrid').querySelector(`[data-photo-id="${lastPhotoId}"]`)?.focus({preventScroll:true});
});
$('weeklyPrevious').addEventListener('click',()=>step(-1));$('weeklyNext').addEventListener('click',()=>step(1));
document.addEventListener('keydown',event=>{if(!dialog.open||$('copyDialog').open)return;if(event.key==='ArrowRight'){event.preventDefault();step(1);}if(event.key==='ArrowLeft'){event.preventDefault();step(-1);}});
let startX=0;$('weeklyLarge').addEventListener('touchstart',event=>{startX=event.changedTouches[0].clientX;},{passive:true});$('weeklyLarge').addEventListener('touchend',event=>{const delta=event.changedTouches[0].clientX-startX;if(Math.abs(delta)>60)step(delta<0?1:-1);},{passive:true});
$('shareWeek').addEventListener('click',()=>copyURL(weekUrl(selected),$('weeklyShareStatus')));
$('weeklyCopy').addEventListener('click',()=>copyURL(weekUrl(selected,selected.photos[current]),$('weeklyLightboxStatus')));
$('weeklyNativeShare').addEventListener('click',()=>sharePhoto(selected.photos[current],$('weeklyLightboxStatus')));
$('weeklyYear').addEventListener('change',()=>{
  const year=$('weeklyYear').value;const first=weeks.find(week=>year==='all'||week.date.startsWith(year));
  if(first && year!=='all' && !selected.date.startsWith(year)){history.pushState(null,'',weekUrl(first));syncURL();}else renderWeekList();
});
window.addEventListener('popstate',syncURL);
try {
  weeks=await loadWeekly();
  const latestCover=weeks[0]?.photos[0];
  if(latestCover) $('weeklyHero').style.setProperty('--weekly-cover',`url("${latestCover.display||latestCover.src}")`);
  $('weeklyTotal').textContent=t(`${weeks.length} 期週刊 / ${weeks.reduce((n,w)=>n+w.photos.length,0)} 張回憶`,`${weeks.length} ${weeks.length===1?'issue':'issues'} / ${weeks.reduce((n,w)=>n+w.photos.length,0)} moments`);
  [...new Set(weeks.map(week=>week.date.slice(0,4)))].forEach(year=>{const option=element('option','',year);option.value=year;$('weeklyYear').append(option);});
  $('weeklyYear').disabled=!weeks.length;syncURL();
} catch(error) { notice(t('每週精彩暫時無法載入，請重新整理頁面。','The weekly archive could not be loaded. Please refresh the page.'));$('weeklyYear').disabled=true;console.error(error); }
