const app = document.querySelector('#app');
const language = document.querySelector('#language');
let lang = Number(localStorage.getItem('anatomy-language')) || 0;
language.value = lang;
const t = (...values) => values[lang];
const organs = [
 ['heart','♥',['Жүрек','Сердце','Heart'],['Қанайналым','Кровообращение','Circulation'],['Кеуде қуысында, өкпенің арасында орналасқан. Қанды өкпеге және бүкіл денеге айдайды.','Расположено в грудной клетке между лёгкими. Перекачивает кровь к лёгким и по всему телу.','Located between the lungs in the chest. Pumps blood to the lungs and throughout the body.']],
 ['lungs','♧',['Өкпе','Лёгкие','Lungs'],['Тыныс алу','Дыхание','Respiration'],['Кеуде қуысында орналасқан. Оттегін қанға өткізіп, көмірқышқыл газын шығарады.','Расположены в грудной клетке. Передают кислород в кровь и выводят углекислый газ.','Located in the chest. Transfer oxygen into the blood and remove carbon dioxide.']],
 ['brain','✳',['Ми','Мозг','Brain'],['Жүйке жүйесі','Нервная система','Nervous system'],['Бас сүйектің ішінде орналасқан. Қозғалысты, сезімді, ойлауды және есте сақтауды үйлестіреді.','Находится внутри черепа. Координирует движение, ощущения, мышление и память.','Located inside the skull. Coordinates movement, sensation, thinking and memory.']],
 ['liver','◒',['Бауыр','Печень','Liver'],['Ас қорыту','Пищеварение','Digestion'],['Іш қуысының оң жақ жоғарғы бөлігінде орналасқан. Өт түзеді және қоректік заттарды өңдейді.','Находится в правой верхней части живота. Образует желчь и перерабатывает питательные вещества.','Located in the upper right abdomen. Produces bile and processes nutrients.']]
];
organs.push(
 ['kidneys','',['Бүйрек','Почки','Kidneys'],['Зәр шығару','Мочевыделительная система','Urinary system'],['Бүйрек қанды сүзіп, артық су мен қалдықтардан зәр түзеді.','Почки фильтруют кровь и образуют мочу.','The kidneys filter the blood and form urine.']],
 ['stomach','',['Асқазан','Желудок','Stomach'],['Ас қорыту','Пищеварение','Digestion'],['Асқазан бұлшықеттері тағамды араластырады, ал асқазан сөлі оны ыдыратуға көмектеседі.','Мышцы желудка перемешивают пищу, а желудочный сок помогает её расщеплять.','Stomach muscles mix food, while gastric juices help break it down.']],
 ['pancreas','',['Ұйқы безі','Поджелудочная железа','Pancreas'],['Ас қорыту','Пищеварение','Digestion'],['Ұйқы безі ас қорыту ферменттерін және қандағы қантты реттейтін гормондарды бөледі.','Поджелудочная железа выделяет пищеварительные ферменты и гормоны, регулирующие уровень сахара.','The pancreas releases digestive enzymes and hormones that regulate blood sugar.']],
 ['spleen','',['Көкбауыр','Селезёнка','Spleen'],['Иммундық жүйе','Иммунная система','Immune system'],['Көкбауыр қанды сүзеді және иммундық жауапқа қатысады.','Селезёнка фильтрует кровь и участвует в иммунном ответе.','The spleen filters blood and contributes to the immune response.']]
);
const nav = [
 ['home','Басты бет','Главная','Home'],['body','3D дене','3D тело','3D body'],
 ['organs','Ағзалар','Органы','Organs'],['systems','Жүйелер','Системы','Systems'],
 ['missions','Миссиялар','Миссии','Missions'],['ar','AR камера','AR камера','AR camera'],['quiz','Тест','Тест','Quiz']
];
const label = id => t(...nav.find(row => row[0] === id).slice(1));
const button = (url, title, alt = false) => `<a class="button ${alt?'alt':''}" href="#${url}">${title}</a>`;
const title = (heading, subtitle='') => `<h2>${heading}</h2>${subtitle?`<p>${subtitle}</p>`:''}`;
const organMesh = id => id==='brain'?'assets/anatomy/brain_human-nih3d.fbx':`assets/anatomy/${id}.glb`;
function organIllustration(id){
 const renderReference={kidneys:kidneyArRender,stomach:stomachArRender,pancreas:pancreasArRender,spleen:spleenArRender}[id];
 return renderReference?renderReference():`<img src="assets/${id}-card.webp" alt="">`;
}
function organDetailVisual(id){
 const label=t('Анатомиялық сурет','Анатомическое изображение','Anatomical illustration');
 const illustration=organIllustration(id);
 return `<div class="organ-detail-visual ${id}"><div class="organ-detail-modes">
  <button class="chip" data-organ-view="mesh" aria-pressed="true">3D</button>
  <button class="chip" data-organ-view="reference" aria-pressed="false">${label}</button>
${id==='pancreas'? `<button class="chip" data-pancreas-flow aria-pressed="false">${t('Сөл ағыны','Движение секрета','Secretion flow')}</button><button class="chip" data-reset>${t('Көріністі қалпына келтіру','Сбросить вид','Reset view')}</button>`:''} </div>${viewer(id)}<div class="organ-detail-reference" role="img" aria-label="${label}: ${organName(id)}" hidden>${illustration}</div></div>`;
}
const cards = () => `<div class="grid">${organs.map(([id,,name,system,description])=>`<article class="card organ-card">
 <a class="organ-media organ-render" href="#organs/${id}" aria-label="${t(...name)}">${organIllustration(id)}</a>
 <div class="organ-text"><small>${t(...system)}</small><h3><a href="#organs/${id}">${t(...name)}</a></h3><p class="muted">${t(...description).split('. ')[0].replace(/\.$/,'')}.</p></div>
 </article>`).join('')}</div>`;
const explore = () => t('Зерттеуді бастау','Начать изучение','Start exploring');
const organName = id => t(...organs.find(o => o[0]===id)[2]);
const hint = () => t('Бұру үшін сүйреңіз. Үлкейту үшін екі саусақты немесе тінтуір дөңгелегін қолданыңыз.','Перетащите для вращения. Масштабируйте щипком или колёсиком мыши.','Drag to rotate. Pinch or scroll to zoom.');
const scheme = () => t('Оқу мақсатындағы сызбалық 3D модель','Учебная схематическая 3D-модель','Simplified educational 3D model');
let selectedSystem = 0;
let arOrgan = 'heart';
let arNotice = '';
const questions = [
 [['Қанды бүкіл денеге қай ағза айдайды?','Какой орган перекачивает кровь по телу?','Which organ pumps blood around the body?'],'heart'],
 [['Қай ағза оттегін қанға өткізеді?','Какой орган передаёт кислород в кровь?','Which organ transfers oxygen into the blood?'],'lungs'],
 [['Ойлау мен есте сақтауға қай ағза қатысады?','Какой орган участвует в мышлении и памяти?','Which organ supports thinking and memory?'],'brain'],
 [['Өтті қай ағза түзеді?','Какой орган вырабатывает желчь?','Which organ produces bile?'],'liver'],
 [["Қанды сүзіп, зәрді қай ағза түзеді?","Какой орган фильтрует кровь и образует мочу?","Which organ filters blood and produces urine?"],"kidneys"],
 [["Тағамды асқазан сөлімен қай ағза араластырады?","Какой орган смешивает пищу с желудочным соком?","Which organ mixes food with gastric juice?"],"stomach"],
 [["Инсулинді қай ағза бөледі?","Какой орган вырабатывает инсулин?","Which organ produces insulin?"],"pancreas"],
 [["Қанды сүзіп, иммундық жауапқа қай ағза қатысады?","Какой орган фильтрует кровь и участвует в иммунном ответе?","Which organ filters blood and contributes to the immune response?"],"spleen"],
 [["Артық судың зәрмен шығарылуын қай ағза реттейді?","Какой орган регулирует выведение лишней воды с мочой?","Which organ regulates how much excess water leaves in urine?"],"kidneys"],
 [["Көмірқышқыл газы дем шығарғанда қай ағза арқылы шығарылады?","Через какой орган удаляется углекислый газ при выдохе?","Which organ removes carbon dioxide when you breathe out?"],"lungs"]
];
let answers = [];
let question = 0;
let choice = null;
function viewer(id){
 return `<div class="stage"><p class="organ-model-message" role="status">${t('3D модель жүктелуде…','Загрузка 3D-модели…','Loading 3D model…')}</p><span id="viewer" src="${organMesh(id)}" alt="${organName(id)}"></span></div>`;
}
// Coordinates follow the illustration, including both lungs and both kidneys.
const bodyOrganOutlines={
 brain:'M264 84 Q258 57 287 57 Q316 53 320 79 Q319 89 300 96 L290 91 L280 96Z',
 lungs:'M278 194 Q263 191 253 207 Q235 233 236 269 Q236 283 251 278 L280 271 Q275 252 284 232Z M302 194 Q318 192 330 213 Q346 240 346 271 Q345 283 331 280 L316 272 Q311 245 299 229Z',
 heart:'M289 228 Q299 225 305 235 L305 244 Q315 252 313 267 Q312 278 298 275 Q278 269 280 252 Q281 244 289 240Z',
 liver:'M244 282 Q262 273 280 272 Q292 272 302 282 L303 291 Q286 306 272 307 L252 325 Q244 327 244 312Z',
 stomach:'M309 278 Q326 272 333 284 Q341 296 332 311 Q326 325 301 328 L274 325 Q275 315 292 309 Q307 304 309 278Z',
 kidneys:'M265 319 Q279 318 275 331 Q273 343 264 351 Q253 350 252 337 Q251 324 265 319Z M319 318 Q331 319 332 335 Q332 353 320 353 Q311 351 309 337 Q302 325 319 318Z',
 pancreas:'M275 315 Q296 301 319 302 Q321 308 310 312 Q293 319 276 323Z',
 spleen:'M333 275 Q343 278 344 293 Q344 306 335 316 L329 311 Q338 292 333 275Z'
};
function bodyMapPicture(key){
 const alt=t('Адам қаңқасы мен ішкі ағзалары','Скелет и внутренние органы человека','Human skeleton and internal organs');
 const hiddenOrgan=key==='pancreas'||key==='spleen';
 return `<figure class="body-map-picture">
 <div class="body-map-art">
  <img src="assets/atlas/body-map.jpg?v=2" alt="${alt}">
  <svg viewBox="97 36 389 769.2" class="body-map-outline">
   ${Object.entries(bodyOrganOutlines).map(([organ,outline])=>`<a href="#body/${organ}" aria-label="${organName(organ)}" ${organ===key?'aria-current="true"':''}><path d="${outline}"/></a>`).join('')}
  </svg>
 </div>
 <figcaption><strong>${organName(key)}</strong>${hiddenOrgan?` <span>· ${t('шамамен орналасуы','примерное расположение','approximate location')}</span>`:''}</figcaption>
 </figure>`;
}

function render(){
 if(typeof stopPoseCamera==='function')stopPoseCamera();
 const [route,id] = location.hash.slice(1).split('/');
 document.documentElement.lang = ['kk','ru','en'][lang];
 document.querySelector('#nav').innerHTML = nav.map(([key,...words]) => `<a ${key===(route||'home')?'aria-current="page"':''} href="#${key}">${t(...words)}</a>`).join('');
 document.querySelector('#about').textContent = t('Жоба туралы','О проекте','About');
 switch(route){
  case 'body':
   if(bodyMode==='atlas'){app.innerHTML=atlasPage();break;}
   const [key,,name]=organs.find(organ=>organ[0]===id)??organs[0];
   app.innerHTML = `<section class="section">${title(label('body'))}${bodyTabs()}<div class="split">
    ${bodyMapPicture(key)}
    <aside class="panel body-map-links"><h3>${t('Дене картасы','Карта тела','Body map')}</h3>
    ${organs.map(o=>`<a class="chip" href="#body/${o[0]}" ${o[0]===key?'aria-current="true"':''}>${t(...o[2])}</a>`).join('')}
    <section id="body-organ"><h3>${t(...name)} · 3D</h3>${organDetailVisual(key)}
    <p class="status" aria-live="polite"></p><a class="button alt" href="#organs/${key}">${t('Ағза туралы','Об органе','About this organ')}</a></section></aside></div></section>`;
   break;
  case 'organs': {
   const organ=organs.find(o=>o[0]===id);
   if(!organ){app.innerHTML=`<section class="section">${title(label('organs'))}${cards()}</section>`;break;}
   const [key,,name,system,description]=organ;
   app.innerHTML=`<section class="section">${title(t(...name),t(...system))}<div class="split">${organDetailVisual(key)}<aside class="panel"><h3>${t('Орналасуы мен қызметі','Расположение и функция','Location and function')}</h3><p>${t(...description)}</p><p>${hint()}</p><p><a href="assets/anatomy/ATTRIBUTION.md">${key==='brain'?'NIH 3D':'BodyParts3D'} · ${t('Модель дереккөзі','Источник модели','Model source')}</a></p><div class="actions">${['heart','lungs','stomach'].includes(key)?`<button class="chip" data-animate aria-pressed="false">${t('Оқу симуляциясы','Учебная симуляция','Educational simulation')}</button>`:''}${button('ar/'+key,label('ar'))}${button('quiz',label('quiz'),true)}</div><p class="status" aria-live="polite"></p></aside></div></section>`;
   break;
  }
  case 'systems':
   app.innerHTML=systemsPage();
   break;
  case 'ar':
   app.innerHTML=posePage(id);
   break;
  case 'missions':
   app.innerHTML=missionPage(id);
   break;
  case 'quiz':
   renderQuiz(id);break;
  case 'about':
   app.innerHTML=`<section class="section panel">${title(t('Жоба туралы','О проекте','About the project'))}<p>${t('AR Human Anatomy — Кожахметова Аружанның анатомияны зерттеуге арналған оқу жобасы.','AR Human Anatomy — учебный проект Аружан Кожахметовой по анатомии.','AR Human Anatomy is Aruzhan Kozhakhmetova’s anatomy learning project.')}</p><p>${scheme()}. ${t('Анатомиялық иллюстрациялар сайтқа арнайы дайындалған.','Анатомические иллюстрации подготовлены для сайта.','Anatomical illustrations were prepared for the site.')}</p></section>`;break;
  default:
   app.innerHTML=`<section class="hero"><div><p class="eyebrow">${t('Интерактивті анатомия атласы','Интерактивный атлас анатомии','Interactive anatomy atlas')}</p><h1>${t('Адам денесін зертте','Исследуй тело человека','Explore the human body')}</h1><p>${t('Ағзаларды 3D форматта қара, олардың қызметін түсін және смартфон арқылы AR режимін сынап көр.','Изучай органы в 3D, узнавай, как они работают, и попробуй AR на смартфоне.','Study organs in 3D, learn how they work, and try augmented reality on your phone.')}</p><div class="actions">${button('body',explore())}${button('ar',label('ar'),true)}</div></div></section><nav class="study-nav" aria-label="${t('Оқу бөлімдері','Учебные разделы','Study sections')}">${['organs','missions','quiz'].map(key=>`<a href="#${key}">${label(key)} <span aria-hidden="true">↗</span></a>`).join('')}</nav><section class="section">${title(t('Ағзалар атласы','Атлас органов','Organ atlas'))}${cards()}<div class="banner"><h2>${t('Анатомия өз кеңістігіңде','Анатомия в твоём пространстве','Anatomy in your space')}</h2><p>${t('Смартфон камерасын адамға бағыттап, ағза белгілерін басыңыз.','Наведите камеру на человека и нажмите на метку органа.','Point your phone at a person and tap an organ marker.')}</p>${button('ar',label('ar'))}</div></section>`;
 }
 const viewerEl=document.querySelector('#viewer');
 if(viewerEl){
   const status=viewerEl.parentElement.querySelector('.organ-model-message')??app.querySelector('.status');
   const failure=()=>{if(status)status.textContent=t('3D модельді жүктеу мүмкін болмады. Бетті қайта ашып көріңіз.','Не удалось загрузить 3D-модель. Откройте страницу снова.','The 3D model could not load. Try reopening the page.');};
   viewerEl.addEventListener('error',()=>activateAtlasFallback(viewerEl,status));
   viewerEl.addEventListener('ar-status',event=>{if(event.detail.status==='failed'&&status)status.textContent=t('AR ашылмады. 3D режимін қолданыңыз.','AR не открылась. Воспользуйтесь 3D-режимом.','AR could not open. Use 3D mode.');});
   if(route!=='ar')activateAtlasFallback(viewerEl,status); else setTimeout(()=>{if(!viewerEl.canActivateAR&&viewerEl.isConnected)activateAtlasFallback(viewerEl,status);},1600);
 }
}
function renderQuiz(result){
 if(result==='result'&&answers.length===questions.length){
  const score=answers.filter((a,i)=>a===questions[i][1]).length;
  app.innerHTML=`<section class="section quiz"><div class="panel"><h2>${t('Тест нәтижесі','Результат теста','Quiz results')}</h2><div class="score">${score} / ${questions.length}</div><ol>${questions.map(([q,id],i)=>`<li><strong>${t(...q)}</strong><p>${answers[i]===id?'✓':'✗'} ${organName(id)}. ${t(...organs.find(o=>o[0]===id)[4])}</p></li>`).join('')}</ol><button class="button" data-restart>${t('Қайта тапсыру','Пройти снова','Try again')}</button></div></section>`;
  return;
 }
 const [prompt,correct]=questions[question];
 const pool=organs.filter(organ=>organ[0]!==correct);
 const distractors=Array.from({length:3},(_,i)=>pool[(question+i*2)%pool.length]);
 const options=[...distractors];
 options.splice((question*3+1)%4,0,organs.find(organ=>organ[0]===correct));
 app.innerHTML=`<section class="section quiz"><div class="panel"><h2>${label('quiz')}</h2><p>${question+1} / ${questions.length}</p><div class="bar"><span style="width:${(question+1)/questions.length*100}%"></span></div><h3>${t(...prompt)}</h3><div class="options">${options.map(([key,,name])=>`<button data-answer="${key}" ${choice?'disabled':''} class="${choice&&key===correct?'correct':choice===key?'wrong':''}">${t(...name)}</button>`).join('')}</div>${choice?`<p class="status" role="status">${t(...organs.find(o=>o[0]===correct)[4])}</p><button class="button" data-next>${question===questions.length-1?t('Нәтиже','Результат','Results'):t('Келесі сұрақ','Следующий вопрос','Next question')}</button>`:''}</div></section>`;
}
app.addEventListener('click',event=>{
 const control=event.target.closest('button');
 if(!control)return;
 if(control.hasAttribute('data-pancreas-flow')){
  const visual=control.closest('.organ-detail-visual');
  const active=control.getAttribute('aria-pressed')!=='true';
  control.setAttribute('aria-pressed',String(active));
  visual.classList.toggle('show-pancreas-flow',active);
  const model=visual.querySelector('#viewer');
  model.dataset.pancreasFlow=String(active);
  model.atlasFallback?.animate(active);
  return;
 }
 const mode=control.dataset.organView;
 if(mode){
  const visual=control.closest('.organ-detail-visual');
  const showModel=mode==='mesh';
  visual.querySelector('.stage').hidden=!showModel;
  visual.querySelector('.organ-detail-reference').hidden=showModel;
  for(const tab of visual.querySelectorAll('[data-organ-view]'))tab.setAttribute('aria-pressed',String(tab===control));
  if(showModel)visual.querySelector('#viewer').atlasFallback?.refresh();
  return;
 }
 const viewerEl=document.querySelector('#viewer');
 if(control.hasAttribute('data-reset')&&viewerEl){viewerEl.atlasFallback?.reset();viewerEl.cameraOrbit='0deg 75deg 105%';viewerEl.cameraTarget='auto auto auto';viewerEl.fieldOfView='auto';}
 if(control.hasAttribute('data-animate')&&(viewerEl?.play||viewerEl?.atlasFallback)){
  const active=control.getAttribute('aria-pressed')==='true';
  if(viewerEl.atlasFallback)viewerEl.atlasFallback.animate(!active);else if(active)viewerEl.pause();else viewerEl.play();
  control.setAttribute('aria-pressed',String(!active));
 }
 if(control.dataset.system!==undefined){selectedSystem=Number(control.dataset.system);systemStep=0;render();app.querySelector('[data-system][aria-pressed=true]')?.focus();}
 if(control.dataset.answer&&!choice){choice=control.dataset.answer;renderQuiz();app.querySelector('[data-next]').focus();}
 if(control.hasAttribute('data-next')&&choice){answers[question]=choice;choice=null;if(question===questions.length-1){location.hash='quiz/result';}else{question++;renderQuiz();app.querySelector('[data-answer]').focus();}}
 if(control.hasAttribute('data-restart')){question=0;answers=[];choice=null;location.hash='quiz';}
});
app.addEventListener('change',event=>{if(event.target.id==='ar-organ'){arNotice='';location.hash='ar/'+event.target.value;}});
language.addEventListener('change',()=>{lang=Number(language.value);localStorage.setItem('anatomy-language',String(lang));render();});
window.addEventListener('hashchange',event=>{
 const organOnMap=location.hash.startsWith('#body/');
 if(organOnMap)bodyMode='map';
 render();
 if(organOnMap && new URL(event.oldURL).hash.startsWith('#body')){
  app.querySelector('.body-map-outline [aria-current=true]')?.focus({preventScroll:true});
 }else if(organOnMap){
  const section=app.querySelector('#body-organ');
  section?.querySelector('[data-organ-view="mesh"]')?.focus({preventScroll:true});
  section?.scrollIntoView({block:'nearest'});
 }else window.scrollTo(0,0);
});





