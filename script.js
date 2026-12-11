(() => {
  const story = document.querySelector('#intro-story');
  if (!story) return;
  const stage = story.querySelector('.story-stage');
  const question = story.querySelector('.panel--question');
  const sweater = question.querySelector('.sweater');
  const label = story.querySelector('.panel--label');
  const qp = question.querySelector('p');
  const lp = label.querySelector('p');
  const guide = story.querySelector('.scroll-guide');
  const texts = [
    '우리는 옷의 라벨만으로<br>생산 과정을 어디까지 추적할 수 있을까?',
    '화면 속 옷을 클릭한 후 스크롤하여<br>옷 안의 라벨을 살펴보자.',
    '우리는 옷의 라벨을 통해 일부 제한된 정보를 확인할 수 있다.<br>하지만 이 옷은 어디에서, 누구에 의해,<br>어떤 과정을 거쳐 만들어졌을까?',
    '먼저, 이 울은 어디에서 왔을까?<br>100% WOOL 부분을 클릭해보자.'
  ];
  const clamp = x => Math.max(0, Math.min(1, x));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let woolOpened = false, woolTransition = false;
  const wool = label.querySelector(".wool-hit");
  const labelImage = label.querySelector(".label-image");
  const section2 = document.querySelector("#section2");
  let opened = false, clickProgress = .42, frame = 0;
  const progress = () => {
    const header = document.querySelector('.site-header').getBoundingClientRect().height;
    return clamp((header - story.getBoundingClientRect().top) / Math.max(1, story.offsetHeight - stage.offsetHeight));
  };
  const HOLD_MS = 500;
  let previous = progress(), held = null, holdUntil = 0;
  function seek(p) {
    const header = document.querySelector('.site-header').offsetHeight;
    window.scrollTo({top: window.scrollY + story.getBoundingClientRect().top - header + (story.offsetHeight-stage.offsetHeight)*p, behavior:'instant'});
  }
  function readingProgress(now) {
    let p = progress();
    if (!opened && p > .60) { p = .60; seek(p); }
    if (!woolOpened && held !== null && now < holdUntil) { seek(held); return held; }
    held = null;
    const stops = [.30, .45];
    if (opened) stops.push(clickProgress + .30, .96);
    const forward = p > previous;
    const crossed = stops.filter(x => forward ? previous < x-.0002 && p >= x : previous > x+.0002 && p <= x);
    if (!woolOpened && crossed.length) {
      held = forward ? Math.min(...crossed) : Math.max(...crossed);
      holdUntil = now + HOLD_MS;
      seek(held); p = held;
    }
    previous = p;
    return p;
  }
  function setText(el, index) {
    if (el.dataset.text === String(index)) return;
    el.dataset.text = index;
    clearTimeout(el._timer);
    if (reduced || !el.innerHTML) { el.innerHTML = texts[index]; return; }
    el.classList.add('changing');
    el._timer = setTimeout(() => { el.innerHTML = texts[index]; el.classList.remove('changing'); }, 160);
  }
  lp.innerHTML = texts[2]; lp.dataset.text = '2'; qp.dataset.text = '0';
  function render(now) {
    frame = 0;
    if (woolTransition) return;
    
    const p = readingProgress(now);
    const active = opened && p >= clickProgress;
    const t = active ? clamp((p - clickProgress) / Math.max(.001, .24)) : 0;
    if (opened && p < .42 && !woolOpened) opened = false;
    const fade = clamp(p / .19);
    const b = clamp((p - .13) / .15);
    const pop = 1;
    const clickable = p >= .45 && (!opened || p < clickProgress);
    const closeup = clamp((t - .22) / .48);
    const reveal = clamp((t - .55) / .45);
    const values = {'title-opacity': 1-fade, bubble: b*(1-closeup), pop, zoom: 1+2.8*t, closeup, 'label-opacity': reveal, 'label-bubble': active ? clamp((p - clickProgress - .24) / .05) : 0};
    for (const [k,v] of Object.entries(values)) story.style.setProperty('--'+k,v);
    story.classList.toggle('has-question-background', p > .13);
    question.classList.toggle('is-clickable',clickable);
    question.classList.toggle('is-hidden',closeup >= 1);
    sweater.tabIndex = clickable ? 0 : -1;
    label.classList.toggle('is-visible',reveal >= 1);
    label.setAttribute('aria-hidden',String(reveal < 1));
    setText(qp,p >= .42 ? 1 : 0);
    const ready = active && t >= 1 && p >= Math.max(.94, clickProgress + .32);
    setText(lp,ready ? 3 : 2);
    wool.disabled = !ready;
    const src = ready ? (woolOpened && p >= .99 ? 'images/2_label2.png' : 'images/2_label1.png') : 'images/2_label.png';
    if (labelImage.getAttribute('src') !== src) labelImage.src = src;

  }
  function schedule() { if (!frame) frame = requestAnimationFrame(render); }
  function open() { if (!question.classList.contains('is-clickable') || (held !== null && performance.now() < holdUntil)) return; opened = true; held = null; clickProgress = Math.min(progress(), .60); previous = clickProgress; if (progress() > .60) { window.scrollTo({top: window.scrollY + story.getBoundingClientRect().top - document.querySelector('.site-header').offsetHeight + (story.offsetHeight-stage.offsetHeight)*.60, behavior: 'instant'}); } schedule(); }
  wool.addEventListener('click', () => {
    if (wool.disabled || woolTransition) return;
    if (woolOpened) { window.scrollTo({top:window.scrollY+section2.getBoundingClientRect().top-document.querySelector(".site-header").offsetHeight,behavior:"smooth"}); return; }
    woolOpened = true; woolTransition = true; held = null; labelImage.src = 'images/2_label2.png';
    wool.disabled = true;
    section2.hidden = false; document.querySelector("#section4").hidden = !document.querySelector("#section3").classList.contains("cards-complete");
    setTimeout(() => {
      window.scrollTo({top: window.scrollY + section2.getBoundingClientRect().top - document.querySelector(".site-header").getBoundingClientRect().height, behavior:"instant"});
      const map = document.querySelector("#production-map");
      map.classList.add("entered");
      setTimeout(() => { map.classList.add("settled"); map.classList.remove("entered"); }, reduced ? 0 : 4800);
      woolTransition = false;
      schedule();
    }, 750);
  });
  sweater.addEventListener('click',open);
  sweater.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}});
  guide.addEventListener('click',e=>{e.preventDefault(); window.scrollTo({top:window.scrollY+story.getBoundingClientRect().top-document.querySelector('.site-header').offsetHeight+(story.offsetHeight-stage.offsetHeight)*.25,behavior:reduced?'instant':'smooth'});});
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  schedule();
})();

/* Section 2 — basic detail navigation and visited state */
(() => {
 const map = document.querySelector('#production-map');
 const nodes = [...map.querySelectorAll('.process-node')];
 const details = [...document.querySelectorAll('.production-detail')];
 const visited = new Set();
 let lockedY = null;
 const preventScroll = e => { if (lockedY !== null) e.preventDefault(); };
 window.addEventListener("wheel", preventScroll, {passive:false});
 window.addEventListener("touchmove", preventScroll, {passive:false});
 window.addEventListener("scroll", () => { if (lockedY !== null && Math.abs(window.scrollY-lockedY)>1) window.scrollTo({top:lockedY,behavior:"instant"}); }, {passive:true});
 document.addEventListener("keydown", e => {if(lockedY !== null && ["ArrowUp","ArrowDown","PageUp","PageDown","Home","End"," "].includes(e.key) && !(e.key === " " && e.target.closest("button"))) e.preventDefault();});
 const message = document.querySelector('#production-message');
 nodes.forEach((node,i) => node.style.setProperty("--step", i));
 nodes.forEach((node,i) => node.querySelector('button').addEventListener('click', () => {
   if (!map.classList.contains("settled") || map.parentElement.classList.contains("arrived")) return;
   map.hidden = true; map.parentElement.hidden = true; details[i].hidden = false;
   lockedY = window.scrollY + details[i].getBoundingClientRect().top - document.querySelector(".site-header").offsetHeight;
   window.scrollTo({top:lockedY,behavior:"instant"});
   details[i].querySelector('.detail-close').focus({preventScroll:true});
 }));
 function close(i) {
   lockedY = null;
   details[i].hidden = true; map.hidden = false; map.parentElement.hidden = false;
   visited.add(i); nodes[i].classList.add('visited');
   if (visited.size === nodes.length) {
     map.classList.add('complete');
     document.querySelector('#section3').classList.add('ready');
     document.querySelector('#production-message').innerHTML = '생산 과정은 존재하지만,<br>라벨만으로는 각 단계의 구체적인 생산 정보를 확인할 수 없다.<br>만약 각 단계의 생산 정보가 기록되고 서로 연결된다면 어떨까?';
   }
   nodes[i].querySelector('button').focus({preventScroll:true});
 }
 details.forEach((detail,i) => detail.querySelector('.detail-close').addEventListener('click', () => close(i)));
 document.addEventListener('keydown', e => {if(e.key==='Escape') {const i=details.findIndex(d=>!d.hidden);if(i>=0)close(i);}});
})();

/* Section 3 — sequential drag/drop, overview and scroll-driven QR */
(() => {
 const section = document.querySelector('#section3'), map = document.querySelector('#production-map');
 const slots = [...section.querySelectorAll('.card-slot')], folder = section.querySelector('.folder');
 const speech = section.querySelector('.connect-speech p');
 const names = slots.map(s => s.getAttribute('aria-label').replace(' 카드 연결',''));
 const overview = '흩어져 있던 생산 정보가 하나로 연결되면,<br>우리는 옷이 어디에서, 어떻게 만들어졌는지 더 구체적으로 확인할 수 있다.<br>그렇다면 이 정보들을 하나의 라벨에 연결할 수는 없을까?';
 const qr = '각 생산 단계의 정보를 하나의 QR코드에 연결하면,<br>소비자는 라벨을 통해 더 많은 생산 정보를 확인할 수 있다.';
 let next = 0, completed = false, compactReady = false, autoFrame = 0;
 const instruction = speech.innerHTML;
 const clamp = x => Math.max(0,Math.min(1,x));
 const nodes = [...map.querySelectorAll('.process-node')];
 nodes.forEach((n,i)=>{n.style.setProperty('--i',i);n.style.setProperty('--shift',[556,278,0,0,-278,-556][i]);});
 const header = () => document.querySelector('.site-header').offsetHeight;
 function connect(i) {
   if(i !== next || completed || !section.classList.contains('arrived')) return;
   slots[i].classList.add('filled'); slots[i].setAttribute('aria-disabled','true'); next++;
   if(next < slots.length) folder.querySelector('span').textContent = names[next];
   else {
     completed = true; folder.disabled = true;
     completionTimer=setTimeout(() => {
       compactReady = true; section.classList.add('cards-complete'); document.querySelector('#section4').hidden=false;
       const u=section.offsetWidth/1920;
       const start=window.scrollY;
       const target=start+section.getBoundingClientRect().top-header()+1520*u;
       const began=performance.now();
       function advance(now){
         const t=clamp((now-began)/1300), ease=t*t*(3-2*t);
         window.scrollTo({top:start+(target-start)*ease,behavior:'instant'});
         update();
         if(t<1)autoFrame=requestAnimationFrame(advance);
         else {autoFrame=0;holdDistance=1520;holdUntil=now+2600;}
       }
       autoFrame=requestAnimationFrame(advance);
     },500);
   }
 }
 // Pointer-based dragging avoids native button/image drag inconsistencies.
 let drag=null, ghost=null, completionTimer=null;
 folder.draggable=false;
 folder.addEventListener('pointerdown',e=>{
   if(e.button!==0 || completed || !section.classList.contains('arrived'))return;
   e.preventDefault();
   const r=folder.getBoundingClientRect();
   drag={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top,index:next};
   ghost=folder.cloneNode(true); ghost.removeAttribute('draggable');
   Object.assign(ghost.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',transform:'none',pointerEvents:'none',zIndex:'9999',opacity:'.85',visibility:'visible'});
   document.body.append(ghost); folder.setPointerCapture(e.pointerId);
 });
 folder.addEventListener('pointermove',e=>{if(!drag)return;ghost.style.left=(e.clientX-drag.x)+'px';ghost.style.top=(e.clientY-drag.y)+'px';});
 function finishDrag(e){
   if(!drag)return;
   const i=drag.index, r=slots[i].getBoundingClientRect();
   const g=ghost.getBoundingClientRect();
   const hit=(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)||(g.left<r.right&&g.right>r.left&&g.top<r.bottom&&g.bottom>r.top);
   ghost.remove();ghost=null;drag=null;
   if(e.type==='pointerup'&&hit)connect(i);
 }
 folder.addEventListener('pointerup',finishDrag);folder.addEventListener('pointercancel',finishDrag);
 slots.forEach((slot,i)=>slot.addEventListener('click',()=>connect(i)));
 let lastDistance=0,holdUntil=0,holdDistance=0;
 let mergeStart=null, mergeFrame=0, mergeProgress=0, mergeDone=false;
 let handoffFrame=0, handoffDone=false, handoffPosition=null;
 const HOLD_MS=1800;
 function update(){
   if(section.hidden || section.closest('#section2').hidden || !section.classList.contains('ready'))return;
   const r=section.getBoundingClientRect(), h=header(), u=section.offsetWidth/1920;
   let distance=(h-r.top)/Math.max(u,.001);
   if(handoffFrame && handoffPosition!==null){distance=handoffPosition;}
   if(compactReady && !autoFrame && !handoffFrame){
     const now=performance.now();
     const stops=[1520];
     const forward=distance>lastDistance;
     const crossed=stops.filter(x=>forward?lastDistance<x-2&&distance>=x:lastDistance>x+2&&distance<=x);
     if(now<holdUntil)distance=holdDistance;
     else if(crossed.length){distance=forward?Math.min(...crossed):Math.max(...crossed);holdDistance=distance;holdUntil=now+HOLD_MS;}
     if(Math.abs((h-r.top)/u-distance)>2)window.scrollTo({top:window.scrollY+r.top-h+distance*u,behavior:'instant'});
   }
   // Start the QR-to-label handoff once, then animate without wheel input.
   if(distance<2098 && !handoffFrame) handoffDone=false;
   if(compactReady && mergeDone && !handoffDone && !handoffFrame && !autoFrame && distance>=2098 && lastDistance<2980 && distance>=lastDistance && performance.now()>=holdUntil){
     distance=2500;
     const start=window.scrollY+r.top-h+2500*u, target=start+480*u, began=performance.now();
     window.scrollTo({top:start,behavior:"instant"});
     function handoffTick(now){
       const t=clamp((now-began)/800);
       // The QR itself already has a smoothstep easing in --handoff.
       handoffPosition=2500+480*t;
       window.scrollTo({top:start+(target-start)*t,behavior:'instant'});
       update();
       if(t<1)handoffFrame=requestAnimationFrame(handoffTick);
       else {handoffDone=true;handoffFrame=0;handoffPosition=null;holdDistance=2980;holdUntil=now+500;}
     }
     handoffFrame=requestAnimationFrame(handoffTick);
   }
   lastDistance=distance;
   const t=clamp(distance/650);
   section.style.setProperty('--expand',t);
   map.style.setProperty('--arrow-alpha',1-clamp(t*5));
   nodes.forEach((n,i)=>{n.style.setProperty('--arrow-alpha',1-clamp((t-.10-i*.085)/.18));n.style.setProperty('--slot-alpha',clamp((t-.48-i*.065)/.18));});
   section.classList.toggle('arrived',t>=.85);
   const shrink=compactReady ? clamp((distance-650)/870) : 0;
   section.style.setProperty('--shrink',shrink);
   const compact=compactReady && distance>=1520;
   section.classList.toggle('compact',compact);
   // Run the card gathering on a clock, not wheel deltas.
   if (!compact || distance < 2098) {
     if(mergeFrame) cancelAnimationFrame(mergeFrame);
     mergeFrame=0; mergeStart=null; mergeProgress=0; mergeDone=false;
   } else if (!mergeDone && mergeStart===null) {
     mergeStart=performance.now();
     function tick(now){
       mergeProgress=clamp((now-mergeStart)/2400);
       if(mergeProgress>=1){mergeDone=true;mergeFrame=0;}
       update();
       if(!mergeDone && mergeStart!==null)mergeFrame=requestAnimationFrame(tick);
     }
     mergeFrame=requestAnimationFrame(tick);
   }
   if(compact && !mergeDone && mergeStart!==null && distance>2100){
     distance=2100; lastDistance=2100;
     window.scrollTo({top:window.scrollY+r.top-h+distance*u,behavior:'instant'});
   }
   const p=compact ? (mergeDone ? 1 : mergeProgress) : 0;
   const shifts=[571,293,15,-15,-293,-571];
   nodes.forEach((n,i)=>{
     const start=[.36,.20,.04,.04,.20,.36][i];
     const q=clamp((p-start)/.34);
     const m=q*q*(3-2*q);
     n.style.setProperty('--merge-x',shifts[i]*m);
     n.style.setProperty('--merge-y',-137*(m*m*(3-2*m)));
   });
   const circleFade=clamp((p-.58)/.12);
   const morph=clamp((p-.70)/.20);
   const fade=clamp((p-.78)/.20);
   section.style.setProperty('--circle-alpha',1-circleFade);
   section.style.setProperty('--morph',morph);
   section.style.setProperty('--qr-mix',fade);
   section.classList.toggle('qr',fade>.5);
   section.style.setProperty("--overview-alpha",1-clamp((p-.62)/.15));
   section.style.setProperty("--handoff",(()=>{const t=clamp((distance-2500)/480);return t*t*(3-2*t);})());
   section.style.setProperty("--scene-in",clamp((distance-2580)/400));
   section.style.setProperty("--scene-speech",clamp((distance-2900)/80));
   const text=compact?overview:instruction;
   if(speech.innerHTML!==text)speech.innerHTML=text;

 }
 window.addEventListener('wheel',()=>{if(autoFrame){cancelAnimationFrame(autoFrame);autoFrame=0;}},{passive:true});
 window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);
})();

/* Section 4 — reversible basic scroll reveals; no additional dependencies. */
(() => {
 const section=document.querySelector('#section4');
 const odlo=section.querySelector('.s4-odlo'), compare=section.querySelector('.s4-compare');
 const odloText=['실제로 의류 브랜드 ODLO는 제품의 정보를 디지털로 기록하고 제공하는<br>디지털 제품 여권(Digital Product Passport, DPP)을 도입하고 있다.','소비자는 QR코드를 스캔하여<br>제품의 소재 정보뿐만 아니라 원단 생산 국가,<br>염색 및 가공 국가 등의 정보를 확인할 수 있다.'];
 let odloPrevious=-Infinity, odloHoldUntil=0, odloStart=null, odloFrame=0;
 let finalIndex=-1, finalSince=0;
 const FINAL_HOLD_MS=2000;
 const finalText=['라벨의 QR코드는 기존 라벨의 물리적 한계를 넘어,<br>소비자가 더 많은 생산 정보를 확인할 수 있는 통로가 될 수 있다.','그러나 중요한 것은 QR코드 자체가 아니라,<br>그 안에 연결되는 생산 정보이다.','각 생산 단계의 정보가 기록되고 서로 연결될 때,<br>우리는 한 벌의 옷이 만들어지는 과정을<br>더 투명하게 들여다볼 수 있다.','이를 위해 소비자가 생산 정보를 쉽게 확인할 수 있는 체계가<br>더 많은 의류 브랜드와 제품에 도입되어야 한다.'];
 function update(){
  if(section.hidden)return;
  const u=section.offsetWidth/1920, h=document.querySelector('.site-header').offsetHeight;
  const distance=t=>(h-t.getBoundingClientRect().top)/u;
  let d=distance(odlo);
  // Time-based stagger, followed by a short unobstructed DPP preview.
  const now=performance.now();
  if(d<0){odloStart=null;odloHoldUntil=0;if(odloFrame)cancelAnimationFrame(odloFrame);odloFrame=0;}
  else if(odloStart===null){odloStart=now;odloHoldUntil=now+5100+4200;}
  const elapsed=odloStart===null?0:now-odloStart;
  if(d>=0 && elapsed<5100 && d>900){
    d=900;window.scrollTo({top:window.scrollY+odlo.getBoundingClientRect().top-h+d*u,behavior:'instant'});
  } else if(d>=0 && now<odloHoldUntil && d>2640){
    d=2640;window.scrollTo({top:window.scrollY+odlo.getBoundingClientRect().top-h+d*u,behavior:'instant'});
  }
  if(d>=0 && elapsed<5100 && !odloFrame){odloFrame=requestAnimationFrame(()=>{odloFrame=0;update();});}
  odloPrevious=d;
  let c=distance(compare);
  const boundaries=[1500,2350,3300,4250];
  const requested=c>=4250?3:c>=3300?2:c>=2350?1:c>=1500?0:-1;
  if(requested<finalIndex){finalIndex=requested;finalSince=now;}
  else if(requested>finalIndex){
    if(finalIndex<0 || now-finalSince>=FINAL_HOLD_MS){finalIndex++;finalSince=now;}
    if(requested>finalIndex){
      c=boundaries[finalIndex+1]-2;
      window.scrollTo({top:window.scrollY+compare.getBoundingClientRect().top-h+c*u,behavior:'instant'});
    }
  }
  const reveal=(t,n)=>t.querySelectorAll('[data-reveal]').forEach(e=>e.classList.toggle('shown',Number(e.dataset.reveal)<=n));
  const step=d<0?-1:Math.min(4,Math.floor(elapsed/850));
  reveal(odlo,step);
  odlo.querySelector('.odlo-original').classList.toggle('replaced',step>=3);
  odlo.querySelector('.s4-speech').style.opacity=d>=0&&elapsed>=5100?1:0;
  odlo.querySelector('.s4-speech p').innerHTML=odloText[d>=2650?1:0];
  reveal(compare,Math.floor((c+300)/140));
  compare.querySelector('.s4-speech').style.opacity=c>=1500?1:0;
  compare.querySelector('.s4-speech p').innerHTML=finalText[Math.max(0,finalIndex)];
 }
 window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);update();
})();
