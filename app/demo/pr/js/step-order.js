/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
/* Visual order only; montage dependencies remain in runSteps. */
(() => {
  'use strict';
  const wrap=$('steps'), storage='chk.stepOrder', animations=new Map();
  const cards=()=>Array.from(wrap.children).filter(el=>el.classList.contains('step'));
  let drag=null,suppressClick=false;
  // 23.11 «на Mac плитки не перетаскиваются»: на Mac удержание обрывали родной перенос, подсказка title и blur окна. Причину обрыва пишем в журнал,
  // чтобы на Маке одна попытка показала её: window.ccDragLog или консоль «[drag]»
  // 23.11: в сборке для людей нет отладчика (.debug убран), поэтому та же запись идёт в файл: Mac ~/Library/Logs/ClodexCut/drag.log,
  // Windows %TEMP%\ClodexCut-drag.log. Плюс сырые события указателя по плиткам: видно, доходят ли они на Маке вообще
  const dragFile=(r)=>{try{const os=require('os'),fs=require('fs'),path=require('path');const f=process.platform==='darwin'?path.join(os.homedir(),'Library/Logs/ClodexCut/drag.log'):path.join(os.tmpdir(),'ClodexCut-drag.log');fs.mkdirSync(path.dirname(f),{recursive:true});if(!dragFile.env){dragFile.env=1;fs.appendFileSync(f,JSON.stringify({env:navigator.userAgent,os:process.platform,t:new Date().toISOString()})+'\n');}fs.appendFileSync(f,JSON.stringify(r)+'\n');}catch(e){}};
  const log=(why,extra)=>{const r=Object.assign({t:Date.now(),panel:'pr',why},extra||{});(window.ccDragLog=window.ccDragLog||[]).push(r);if(window.ccDragLog.length>30)window.ccDragLog.shift();try{console.info('[drag]',JSON.stringify(r));}catch(e){}dragFile(r);};
  for(const t of ['pointerdown','pointerup','pointercancel','lostpointercapture','dragstart','mousedown'])wrap.addEventListener(t,e=>log('ev '+t,{pt:e.pointerType,b:e.button,tg:String(e.target.className||e.target.tagName).slice(0,40)}),true);
  // 24.11 отчёт Codex (Mac, масштаб 130%): CEP 12 (Chrome 99) отдаёт getBoundingClientRect без zoom панели, а clientX/Y с ним, и плитка
  // не находила соседа. f = во сколько раз точки окна крупнее точек rect (старый Chromium: = zoom, новый: 1), z = zoom body
  const scale=()=>{const b=document.body,z=parseFloat(getComputedStyle(b).zoom)||1,w=b.getBoundingClientRect().width;return {z,f:b.offsetWidth&&w?z*b.offsetWidth/w:1};};
  function arrange(order) {
    const items=cards(), byId=new Map(items.map(el=>[el.dataset.step,el]));
    for(const id of new Set(order.concat(items.map(el=>el.dataset.step)))) if(byId.has(id))wrap.appendChild(byId.get(id));
  }
  try { const saved=JSON.parse(localStorage.getItem(storage)||'null');if(Array.isArray(saved))arrange(saved); }catch(e){}
  function move(action) {
    const before=new Map(cards().map(el=>[el,el.getBoundingClientRect()]));
    for(const animation of animations.values())animation.cancel();animations.clear();
    action();
    for(const el of cards()) {
      const a=before.get(el),b=el.getBoundingClientRect();
      if(!a||el.hidden||(!a.width&&!b.width))continue;
      const {f,z}=scale(),x=(a.left-b.left)*f/z,y=(a.top-b.top)*f/z;
      if(Math.abs(x)+Math.abs(y)>.5) {
        const animation=el.animate([{transform:`translate(${x}px,${y}px)`},{transform:'translate(0,0)'}],{duration:160,easing:'ease-in-out'});
        animations.set(el,animation);
      }
    }
  }
  function finish(cancel,why) {
    if(!drag)return;
    const old=drag;drag=null;clearTimeout(old.timer);
    if(old.title!=null)old.el.title=old.title;
    log(why||(cancel?'cancel':'up'),{active:old.active,ms:Date.now()-old.t0});
    const pressed=getComputedStyle(old.el).transform;old.press.cancel();
    if(!old.active){old.el.animate([{transform:pressed},{transform:'scale(1)'}],{duration:180,easing:'ease-out'});return;}
    if(cancel)move(()=>arrange(old.order));
    else localStorage.setItem(storage,JSON.stringify(cards().map(el=>el.dataset.step)));
    old.ghost.remove();old.el.classList.remove('step-drag-source');old.el.removeAttribute('aria-grabbed');
    wrap.classList.remove('step-reordering');
    try {old.el.releasePointerCapture(old.pointerId);}catch(e){}
    suppressClick=true;setTimeout(()=>{suppressClick=false;},250);
  }
  wrap.addEventListener('pointerdown',e=>{
    const el=e.target.closest('.step');
    if(!el||el.parentElement!==wrap||e.button!==0||running||e.target.closest('.mlock'))return;
    finish(true,'new-press');
    e.preventDefault();   // Mac: без этого Chromium начинает выделение или родной перенос и шлёт pointercancel; click всё равно приходит
    try {el.setPointerCapture(e.pointerId);}catch(err){}
    for(const animation of el.getAnimations())animation.cancel();
    const state=drag={el,pointerId:e.pointerId,x:e.clientX,y:e.clientY,order:cards().map(c=>c.dataset.step),active:false,t0:Date.now(),title:el.title};
    el.title='';   // Mac: всплывшая подсказка во время удержания уводила фокус окна
    state.press=el.animate([{transform:'scale(1)'},{transform:'scale(.98)',offset:.07},{transform:'scale(.94)'}],{duration:2000,easing:'ease-out',fill:'forwards'});
    state.timer=setTimeout(()=>{
      if(drag!==state||running)return;
      state.press.cancel();
      const rect=el.getBoundingClientRect(),ghost=el.cloneNode(true);
      ghost.removeAttribute('id');ghost.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
      const {f,z}=scale(),k=f/z;   // призрак в body: его точки = точки окна / zoom
      ghost.classList.add('step-drag-ghost');ghost.style.width=rect.width*k+'px';ghost.style.height=rect.height*k+'px';
      ghost.style.left=rect.left*k+'px';ghost.style.top=rect.top*k+'px';ghost.setAttribute('aria-hidden','true');
      document.body.appendChild(ghost);state.ghost=ghost;state.active=true;state.z=z;state.dx=state.x-rect.left*f;state.rowY=(rect.top+rect.height/2)*f;
      ghost.animate([{transform:'scale(.94)'},{transform:'scale(1.035)',offset:.65},{transform:'scale(1.015)'}],{duration:260,easing:'ease-out'});
      el.classList.add('step-drag-source');el.setAttribute('aria-grabbed','true');wrap.classList.add('step-reordering');
      log('lift');
    },2000);
  });
  wrap.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.pointerId)return;
    if(!drag.active){const m=Math.hypot(e.clientX-drag.x,e.clientY-drag.y);if(m>12)finish(true,'moved '+Math.round(m)+'px');return;}   // 12: палец на тачпаде Mac при нажатии чуть сдвигает курсор
    e.preventDefault();
    if(running){finish(true,'running');return;}
    drag.ghost.style.left=(e.clientX-drag.dx)/drag.z+'px';
    // плитка под пальцем; ушёл палец выше или ниже плиток: та, что в ряду, откуда взял (привязка к ряду, как раньше)
    const at=(y)=>{const h=document.elementFromPoint(e.clientX,y),t=h&&h.closest('.step');return t&&t.parentElement===wrap?t:null;};
    const target=at(e.clientY)||at(drag.rowY);
    if(!target||target===drag.el)return;
    const rect=target.getBoundingClientRect(),next=e.clientX>(rect.left+rect.width/2)*scale().f?target.nextSibling:target;
    if(next===drag.el||drag.el.nextSibling===next)return;
    move(()=>wrap.insertBefore(drag.el,next));
  },{passive:false});
  document.addEventListener('pointerup',()=>finish(false));
  document.addEventListener('pointercancel',()=>finish(true,'pointercancel'));
  for(const t of ['dragstart','selectstart'])wrap.addEventListener(t,e=>{if(drag)e.preventDefault();});
  wrap.addEventListener('contextmenu',e=>{if(drag)e.preventDefault();});
  wrap.addEventListener('click',e=>{if(suppressClick){suppressClick=false;e.preventDefault();e.stopImmediatePropagation();}},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&drag){e.preventDefault();finish(true,'esc');}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finish(true,'hidden');});
  window.addEventListener('resize',()=>finish(true,'resize'));
  // blur больше не обрывает: на Mac CEP окно панели теряет фокус от системных окон во время удержания; отпускание всё равно ловит pointerup
  window.addEventListener('blur',()=>log('blur',{held:!!drag}));
  wrap.dataset.orderReady='true';
})();
