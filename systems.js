const systemViews = [
 ['3800',['Қанайналым жүйесі','Кровеносная система','Circulatory system'],['Жүрек қанды тамырлар арқылы айдап, ұлпаларға оттегі мен қоректік заттарды жеткізеді.','Сердце прокачивает кровь по сосудам, доставляя кислород и питательные вещества к тканям.','The heart pumps blood through vessels, delivering oxygen and nutrients to tissues.'],['Жүрек, артериялар, веналар','Сердце, артерии, вены','Heart, arteries, veins']],
 ['4414',['Тыныс алу жүйесі','Дыхательная система','Respiratory system'],['Ауа кеңірдек пен бронхтар арқылы өкпеге жетеді. Өкпеде оттегі қанға өтеді, ал көмірқышқыл газы сыртқа шығарылады.','Воздух поступает в лёгкие через трахею и бронхи. В лёгких кислород переходит в кровь, а углекислый газ выводится.','Air reaches the lungs through the trachea and bronchi. The lungs transfer oxygen into blood and remove carbon dioxide.'],['Кеңірдек, бронхтар, өкпе','Трахея, бронхи, лёгкие','Trachea, bronchi, lungs']],
 ['1258',['Жүйке жүйесі','Нервная система','Nervous system'],['Ми мен жұлын денеден келген ақпаратты өңдейді. Жүйкелер мүшелер мен орталық жүйке жүйесі арасында сигнал тасымалдайды.','Головной и спинной мозг обрабатывают информацию. Нервы передают сигналы между органами и центральной нервной системой.','The brain and spinal cord process information. Nerves carry signals between organs and the central nervous system.'],['Ми, жұлын, жүйкелер','Головной мозг, спинной мозг, нервы','Brain, spinal cord, nerves']],
 ['3689',['Ас қорыту жүйесі','Пищеварительная система','Digestive system'],['Асқазан мен ішек тағамды ыдыратып, қоректік заттардың сіңуіне көмектеседі. Бауыр майлардың қорытылуына қажет өт түзеді.','Желудок и кишечник расщепляют пищу и помогают усваивать питательные вещества. Печень вырабатывает желчь для переваривания жиров.','The stomach and intestines break down food and absorb nutrients. The liver produces bile to help digest fats.'],['Асқазан, ішек, бауыр','Желудок, кишечник, печень','Stomach, intestines, liver']]
];
const systemSteps=[
 [['Жүрек','Сердце','Heart','Жүрек қанды айдайды.','Сердце перекачивает кровь.','The heart pumps blood.'],['Артериялар','Артерии','Arteries','Қан жүректен тіндерге қарай ағады.','Кровь течёт от сердца к тканям.','Blood flows away from the heart toward tissues.'],['Веналар','Вены','Veins','Қан жүрекке қайтады.','Кровь возвращается к сердцу.','Blood returns to the heart.']],
 [['Кеңірдек','Трахея','Trachea','Дем алғанда ауа кеңірдекке өтеді.','При вдохе воздух проходит в трахею.','Inhaled air enters the trachea.'],['Бронхтар','Бронхи','Bronchi','Бронхтар ауаны екі өкпеге таратады.','Бронхи проводят воздух в оба лёгких.','The bronchi carry air into both lungs.'],['Альвеолалар','Альвеолы','Alveoli','Оттегі альвеолалардан қанға өтеді.','Кислород переходит из альвеол в кровь.','Oxygen moves from the alveoli into the blood.']],
 [['Сезім мүшелері','Органы чувств','Sense organs','Рецепторлар өзгерістерді сезеді.','Рецепторы воспринимают изменения.','Receptors detect changes.'],['Ми мен жұлын','Головной и спинной мозг','Brain and spinal cord','Орталық жүйке жүйесі сигналды өңдейді.','Центральная нервная система обрабатывает сигнал.','The central nervous system processes the signal.'],['Бұлшықеттер','Мышцы','Muscles','Қозғалтқыш жүйкелер жауап сигналын жеткізеді.','Двигательные нервы передают ответный сигнал.','Motor nerves carry a response signal.']],
 [['Асқазан','Желудок','Stomach','Тағам асқазан сөлімен араласады.','Пища смешивается с желудочным соком.','Food mixes with gastric juice.'],['Аш ішек','Тонкий кишечник','Small intestine','Өт пен ферменттер тағамның қорытылуына көмектеседі.','Жёлчь и ферменты помогают переваривать пищу.','Bile and enzymes help digest food.'],['Сіңу','Всасывание','Absorption','Қоректік заттар қанға немесе лимфаға өтеді.','Питательные вещества поступают в кровь или лимфу.','Nutrients enter the blood or lymph.']]
];
const lessonVisuals=[
 ['heart-card.webp',['M49 61 Q56 45 55 27']],['atlas/3800.png',['M51 55 Q52 38 57 25 Q64 23 72 31']],['atlas/4815.png',['M74 73 Q55 60 45 49 T32 32']],
 ['lungs-card.webp',['M50 10 L50 43']],['lungs-card.webp',['M50 38 Q48 49 34 57 L28 69','M50 38 Q52 49 66 57 L72 69']],['atlas/4414.png',['M66 55 L71 58','M73 57 L77 60','M63 60 L68 63']],
 ['atlas/6467.png',['M33 37 Q47 41 51 32']],['atlas/1258.png',['M47 25 Q53 28 53 45 L52 56']],['atlas/muscles.png',['M48 31 Q39 38 29 53','M52 31 Q61 38 71 53']],
 ['stomach-ar.jpg',['M65 41 Q79 46 75 63 Q68 81 54 74']],['atlas/3689.png',['M53 67 Q72 69 61 74 T45 78 Q39 82 55 86']],['atlas/3689.png',['M49 75 L44 71','M57 78 L61 73','M53 84 L58 87']]
];
function systemStepVisual(system,step){
 const index=system*3+step;
 const [image,paths]=lessonVisuals[index];
 return `<div class="lesson-anatomy" data-anatomy-step="${index}">
 <div class="lesson-frame">
  <img src="assets/${image}" alt="${t(...systemSteps[system][step].slice(0,3))}">
  <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${paths.map(path=>`<path class="lesson-trace" pathLength="100" d="${path}"/>`).join('')}</svg>
 </div>
 </div>`;
}

let systemStep=0;
function systemsPage(){
 const [,names,details]=systemViews[selectedSystem];
 const steps=systemSteps[selectedSystem];
 return `<section class="section systems-lesson atlas-motion" data-playing="${atlasPlaying}">
 ${title(label('systems'),t('Жүйені таңдаңыз және оның жұмысын кезең-кезеңімен зерттеңіз.','Выберите систему и разберите, как она работает.','Choose a system and explore how it works step by step.'))}
 <div class="lesson-tabs" role="group" aria-label="${label('systems')}">${systemViews.map((view,i)=>`<button class="chip" data-system="${i}" aria-pressed="${i===selectedSystem}">${t(...view[1])}</button>`).join('')}</div>
 <div class="lesson-workflow">
 <h3>${t(...names)}</h3><p>${t(...details)}</p>
 <ol>${steps.map((step,i)=>`<li><button data-system-step="${i}" aria-pressed="${i===systemStep}">${t(...step.slice(0,3))}</button></li>`).join('')}</ol>
 <p class="lesson-note" data-system-note aria-live="polite">${t(...steps[systemStep].slice(3))}</p>
 </div>
 <details class="panel lesson-media" open><summary>${t('Жүйенің анимациясы','Анимация системы','System animation')}</summary><div class="lesson-scene" data-system-scene>${systemStepVisual(selectedSystem,systemStep)}</div><button class="chip" data-atlas-motion>${motionLabel()}</button></details>
 </section>`;
}
app.addEventListener('click',event=>{
 const step=event.target.closest('[data-system-step]');
 if(!step)return;
 systemStep=Number(step.dataset.systemStep);
 app.querySelector('[data-system-scene]').innerHTML=systemStepVisual(selectedSystem,systemStep);
 app.querySelectorAll('[data-system-step]').forEach(button=>button.setAttribute('aria-pressed',String(button===step)));
 app.querySelector('[data-system-note]').textContent=t(...systemSteps[selectedSystem][systemStep].slice(3));
});