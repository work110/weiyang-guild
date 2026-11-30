const $ = id => document.getElementById(id);
const isEnglish = document.documentElement.lang === 'en';
const categoryLabel = category => isEnglish ? ({'全部':'All photos','回憶相冊':'Shared memories','建築照片':'Our city','未分類':'Uncategorized'}[category] || category) : category;
const languageLink = document.querySelector('[data-language-switch]');
languageLink?.addEventListener('click',()=>{languageLink.hash=location.hash;});
let photos = [], filtered = [], selectedCategory = '全部', shown = 9, current = 0, lastFocus;
const lightbox = $('lightbox');
const safeExternal = value => { try { const url=new URL(value);return url.protocol==='https:'?url.href:null; } catch{return null;} };
function renderFilters() {
  $('filters').replaceChildren();
  ['全部', ...new Set(photos.map(p=>p.category))].forEach(category=>{
    const button=document.createElement('button');
    const count=category==='全部'?photos.length:photos.filter(p=>p.category===category).length;
    button.type='button';button.className=category===selectedCategory?'active':'';
    button.setAttribute('aria-pressed',String(category===selectedCategory));
    button.append(document.createTextNode(categoryLabel(category)));const small=document.createElement('small');small.textContent=count;button.append(small);
    button.addEventListener('click',()=>{selectedCategory=category;shown=9;renderFilters();renderGallery();[...$('filters').children].find(b=>b.textContent===button.textContent)?.focus();});
    $('filters').append(button);
  });
}
function renderGallery() {
  filtered=photos.filter(p=>selectedCategory==='全部'||p.category===selectedCategory);
  $('photoCount').textContent=isEnglish?`${String(filtered.length).padStart(2,'0')} photos`:`${String(filtered.length).padStart(2,'0')} 張回憶`;
  $('gallery').replaceChildren();
  filtered.slice(0,shown).forEach((photo,index)=>{
    const card=document.createElement('button');card.type='button';card.className='photo-card';card.setAttribute('aria-label',isEnglish?`Enlarge ${categoryLabel(photo.category)}, photo ${index+1}`:`放大 ${photo.category}，照片 ${index+1}`);
    const img=document.createElement('img');img.src=photo.thumbnail||photo.src;img.alt=`${categoryLabel(photo.category)} · ${photo.name}`;img.loading='lazy';img.decoding='async';
    const caption=document.createElement('span');caption.className='photo-caption';const text=document.createElement('span');text.textContent=`${categoryLabel(photo.category)} / ${String(index+1).padStart(2,'0')}`;const icon=document.createElement('span');icon.textContent='↗';caption.append(text,icon);card.append(img,caption);
    card.addEventListener('click',()=>{current=index;lastFocus=card;updateLightbox();lightbox.showModal();$('closeLightbox').focus();});$('gallery').append(card);
  });
  $('loadMore').hidden=shown>=filtered.length;
  if(!filtered.length){const p=document.createElement('p');p.textContent=isEnglish?'Our next memory is waiting to happen.':'這裡正等著下一段回憶。';$('gallery').append(p);}
}
function updateLightbox(){const photo=filtered[current];$('largePhoto').src=photo.display||photo.src;$('largePhoto').alt=`${categoryLabel(photo.category)} · ${photo.name}`;$('lightboxLabel').textContent=`${categoryLabel(photo.category)} · ${current+1} / ${filtered.length}`;$('originalPhoto').href=photo.src;}
function step(n){current=(current+n+filtered.length)%filtered.length;updateLightbox();}
$('closeLightbox').addEventListener('click',()=>lightbox.close());
lightbox.addEventListener('close',()=>lastFocus?.focus());
$('previousPhoto').addEventListener('click',()=>step(-1));$('nextPhoto').addEventListener('click',()=>step(1));
document.addEventListener('keydown',event=>{if(!lightbox.open)return;if(event.key==='ArrowRight'){event.preventDefault();step(1);}if(event.key==='ArrowLeft'){event.preventDefault();step(-1);}});
let touchX=0; $('largePhoto').addEventListener('touchstart',e=>{touchX=e.changedTouches[0].clientX;},{passive:true});$('largePhoto').addEventListener('touchend',e=>{const delta=e.changedTouches[0].clientX-touchX;if(Math.abs(delta)>60)step(delta<0?1:-1);},{passive:true});
$('loadMore').addEventListener('click',()=>{const previous=shown;shown+=9;renderGallery();$('gallery').children[previous]?.focus();});
async function init(){
  try{
    const response=await fetch('gallery.json',{cache:'no-cache'});if(!response.ok)throw new Error('相冊載入失敗');const data=await response.json();photos=data.photos;
    const discord=safeExternal(data.config.discord);document.querySelectorAll('[data-discord]').forEach(a=>{if(discord)a.href=discord;});
    const hero=photos.find(p=>p.src===data.hero)||photos[0];if(hero){$('heroPhoto').style.backgroundImage=`url("${hero.display||hero.src}")`;$('filmPoster').src=hero.display||hero.src;}
    const videoId=/^[\w-]{11}$/.test(data.config.youtubeId)?data.config.youtubeId:'ag37bO4Vm18';
    $('youtubeLink').href=`https://www.youtube.com/watch?v=${videoId}`;
    $('playFilm').addEventListener('click',()=>{const iframe=document.createElement('iframe');iframe.src=`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`;iframe.title=isEnglish?'Weiyang guild film':'未央城百業 PV';iframe.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin';$('filmFrame').replaceChildren(iframe);$('filmFrame').classList.add('playing');iframe.focus();});
    renderFilters();renderGallery();
  }catch(error){$('galleryError').hidden=false;$('photoCount').textContent=isEnglish?'Unable to load':'載入失敗';console.error(error);}
}
// Core external links remain usable when the album request fails.
document.querySelectorAll('[data-discord]').forEach(a=>a.href='https://discord.gg/3UUXh7VMqn');
$('youtubeLink').href='https://www.youtube.com/watch?v=ag37bO4Vm18';
init();
