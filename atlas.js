const atlasViews = [
 ['2482','Толық дене','Всё тело','Whole body'],
 ['1258','Бас және кеуде қуысы','Голова и грудная клетка','Head and chest'],
 ['3800','Жүрек пен тамырлар','Сердце и сосуды','Heart and vessels'],
 ['4414','Жүрек пен өкпе','Сердце и лёгкие','Heart and lungs'],
 ['3689','Ішкі ағзалар','Внутренние органы','Internal organs'],
 ['4441','Жүректің мөлдір көрінісі','Прозрачный вид сердца','Transparent view of the heart'],
 ['4815','Қан тамырының іші','Внутри кровеносного сосуда','Inside a blood vessel'],
 ['6467','Бет бұлшықеттері','Мышцы лица','Facial muscles'],
 ['1196','Бас сүйек','Череп','Skull'],
 ['muscles','Дене бұлшықеттері','Мышцы тела','Body muscles']
];
let atlasIndex = 0;
let bodyMode = 'map';
let atlasPlaying = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const atlasImage = id => 'assets/atlas/' + id + '.png';
const atlasEffects = {'1258':'breath','3800':'pulse','4414':'breath','3689':'breath','4441':'pulse','4815':'flow'};
const atlasMotionRegions = {
 '3800': [[54,56,30,27,'pulse']],
 '4441': [[55,48,43,28,'pulse']],
 '4414': [[27,41,22,22,'breath'],[73,41,22,22,'breath'],[55,46,23,17,'pulse']],
 '3689': [[26,30,22,26,'breath'],[72,30,23,26,'breath'],[52,43,23,16,'pulse']],
 '1258': [[27,69,21,20,'breath'],[72,69,22,20,'breath']],
 '2482': [[51,25,10,8,'pulse'],[43,24,12,12,'breath'],[59,24,12,12,'breath']]
};
const atlasRatios={'2482':'.6667','1258':'.5625','3800':'.5435','4414':'.5625','3689':'.5625','4441':'.5625','4815':'.8','6467':'.5625','1196':'.5625','muscles':'.49'};
function animatedAtlasImage(id,name,motionRegions=atlasMotionRegions[id]??[]){
 const image=atlasImage(id);
 const regions=motionRegions.map(([x,y,rx,ry,effect])=>
  `<span class="atlas-region" aria-hidden="true" style="--x:${x}%;--y:${y}%;--rx:${rx}%;--ry:${ry}%;--organ-effect:organ-${effect}"><img src="${image}" alt=""></span>`
 ).join('');
 const flow=id==='4815'?'<span class="atlas-cells" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>':'';
 return `<span class="atlas-scene" style="--ratio:${atlasRatios[id]}"><img class="atlas-base" src="${image}" alt="${name}">${regions}${flow}</span>`;
}
const motionLabel = () => atlasPlaying
 ? t('Кідірту','Пауза','Pause animation')
 : t('Ойнату','Воспроизвести','Play animation');

function bodyTabs() {
 return `<div class="body-tabs" role="group" aria-label="${t('Көрініс','Вид','View')}">
  <button class="chip" data-body-mode="atlas" aria-pressed="${bodyMode==='atlas'}">${t('Суреттер атласы','Атлас изображений','Image atlas')}</button>
  <button class="chip" data-body-mode="map" aria-pressed="${bodyMode==='map'}">${t('Дене картасы','Карта тела','Body map')}</button>
 </div>`;
}

function atlasPage() {
 const [id,...names]=atlasViews[atlasIndex];
 const name=t(...names);
 const enlarge=t('Суретті үлкейту','Увеличить изображение','Enlarge image');
 return `<section class="section atlas-motion" data-playing="${atlasPlaying}" data-effect="${atlasEffects[id]??'drift'}">${title(label('body'))}${bodyTabs()}
  <div class="atlas-layout">
    <figure class="atlas-feature">
      <button class="atlas-enlarge" data-atlas-open aria-label="${enlarge}">${animatedAtlasImage(id,name)}</button>
      <figcaption><strong>${name}</strong><div class="atlas-actions"><button class="chip" data-atlas-motion>${motionLabel()}</button><button class="chip" data-atlas-open>${enlarge}</button></div></figcaption>
    </figure>
    <div class="atlas-list">
      <h3>${t('Анатомиялық көріністер','Анатомические виды','Anatomical views')}</h3>
      <div class="atlas-thumbs">${atlasViews.map(([key,...labels],i)=>`<button class="atlas-thumb" data-atlas="${i}" aria-pressed="${atlasIndex===i}"><img src="${atlasImage(key)}" alt="" loading="lazy"><span>${t(...labels)}</span></button>`).join('')}</div>
    </div>
  </div>
  <dialog class="atlas-dialog" aria-labelledby="atlas-caption">
   <div><h3 id="atlas-caption">${name}</h3><div class="atlas-actions"><button class="chip" data-atlas-motion>${motionLabel()}</button><form method="dialog"><button class="chip">${t('Жабу','Закрыть','Close')}</button></form></div></div>
   ${animatedAtlasImage(id,name)}
  </dialog>
 </section>`;
}

app.addEventListener('click',event=>{
 const control=event.target.closest('button');
 if(!control)return;
 if(control.dataset.bodyMode){
  bodyMode=control.dataset.bodyMode;
  if(bodyMode==="atlas"&&location.hash.startsWith("#body/"))history.replaceState(null,"","#body");
  render();
  app.querySelector('[data-body-mode][aria-pressed=true]')?.focus();
 }
 if(control.dataset.atlas!==undefined){
  atlasIndex=Number(control.dataset.atlas);
  render();
  app.querySelector('[data-atlas][aria-pressed=true]')?.focus();
 }
 if(control.hasAttribute('data-atlas-open'))app.querySelector('.atlas-dialog').showModal();
 if(control.hasAttribute('data-atlas-motion')){
  atlasPlaying=!atlasPlaying;
  control.closest('.atlas-motion').dataset.playing=String(atlasPlaying);
  app.querySelectorAll('[data-atlas-motion]').forEach(button=>{button.textContent=motionLabel();});
 }
});

