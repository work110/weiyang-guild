import {t, dateLabel, weekUrl, element, photoImage, loadWeekly} from './weekly-ui.js';
const target=document.getElementById('weeklyFeature');
try {
  const weeks=await loadWeekly();
  if(!weeks.length) {
    target.textContent=t('下一期精彩，即將在這裡相聚。','Our next weekly collection is on its way.');
  } else {
    const latest=weeks[0];
    const link=element('a','weekly-feature-image');
    link.href=weekUrl(latest).href;
    link.setAttribute('aria-label',t('瀏覽最新一期：','Explore the latest issue: ')+dateLabel(latest.date));
    link.append(photoImage(latest.photos[0],t('本週精彩封面','This week’s cover')));
    link.append(element('span','weekly-image-badge',t('最新一期 / ','LATEST ISSUE / ')+latest.date.replaceAll('-','.')));
    const copy=element('div','weekly-feature-copy');
    copy.append(element('p','section-kicker','THIS WEEK AT WEIYANG'));
    const date=element('time','weekly-feature-date',dateLabel(latest.date));date.dateTime=latest.date;copy.append(date);
    copy.append(element('h3','',t('這一週，我們在一起。','Another week, together.')));
    copy.append(element('p','weekly-feature-note',t(`${latest.photos.length} 張精彩瞬間，收藏大家的日常與高光。`,`${latest.photos.length} shared moments, from everyday adventures to unforgettable highlights.`)));
    const open=element('a','text-link',t('翻開本期相冊 ↗','Explore this issue ↗'));open.href=weekUrl(latest).href;copy.append(open);
    const previews=element('div','weekly-mini-photos');
    latest.photos.slice(1,4).forEach((photo,index)=>{
      const a=element('a');a.href=weekUrl(latest,photo).href;
      a.append(photoImage(photo,t(`開啟本週精彩照片 ${index+2}`,`Open this week’s photo ${index+2}`)));previews.append(a);
    });copy.append(previews);
    target.replaceChildren(link,copy);
    target.classList.add('weekly-feature-ready');
    const archive=document.getElementById('weeklyRecent');
    weeks.slice(1,4).forEach(week=>{
      const a=element('a','weekly-date-link',dateLabel(week.date)+' ↗');a.href=weekUrl(week).href;archive.append(a);
    });
  }
} catch(error) {
  target.textContent=t('每週精彩暫時無法載入，請重新整理或前往週刊相冊。','The weekly highlights could not be loaded. Refresh or visit the weekly archive.');
  console.error(error);
}
