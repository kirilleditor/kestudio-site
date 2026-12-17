/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
/* B-roll only: experimental step, settings screen and persistent image cards. */
(() => {
  'use strict';
  const br = require(path.join(EXT_DIR, 'mcp', 'broll.js'));
  let sourceId = null, cancelled = false, generating = false;
  const keyOf = id => 'chk.broll.' + id;
  const BROLL_PARALLEL = 4;   // кадров ChatGPT одновременно (gen.js 29.10: 3 разом за 105 с, качество то же)
  const ids = ['brollRules','brollStyle','brollCount','brollSettings','brollClose','brollFolder','brollSound','brollUseLibrary'];
  // поиск по готовым картинкам монтажёра — отдельное окружение с torch, не системный Python распознавания
  const SEARCH_PY = process.platform==='win32' ? path.join(os.homedir(),'.venvs','media','Scripts','python.exe') : path.join(os.homedir(),'.venvs','media','bin','python3');   // 20.11: на Mac venv кладёт python в bin/
  const SEARCH_SCRIPT = path.join(EXT_DIR,'scripts','broll','clipsearch.py');
  const soundOn = () => localStorage.getItem('chk.broll.soundEnabled')!=='false';   // по умолчанию вкл. (набор есть с 27.10)
  const libraryOn = () => localStorage.getItem('chk.broll.useLibrary')!=='false';
  function searchPy(args,input) {
    return new Promise((resolve,reject)=>{
      if (!fs.existsSync(SEARCH_PY)) return reject(new Error('нет окружения поиска ~/.venvs/media'));
      const kid=require('child_process').spawn(SEARCH_PY,['-I',SEARCH_SCRIPT,...args],{windowsHide:true,env:Object.assign({},process.env,{PYTHONIOENCODING:'utf-8'})});
      quietKids.add(kid); let out='',err='';
      const timer=setTimeout(()=>kid.kill(),300000);
      kid.stdout.on('data',d=>out+=d); kid.stderr.on('data',d=>err+=d);
      kid.on('error',e=>{clearTimeout(timer);quietKids.delete(kid);reject(e);});
      kid.on('close',code=>{clearTimeout(timer);quietKids.delete(kid);
        if(code!==0)return reject(new Error((err.trim().split('\n').pop()||'код '+code).slice(0,200)));
        try{resolve(JSON.parse(out.trim().split('\n').pop()));}catch(e){reject(new Error('поиск ответил не JSON'));}});
      if(input!==undefined)kid.stdin.end(JSON.stringify(input),'utf8'); else kid.stdin.end();
    });
  }
  controls.push(...ids.map($));
  function readSettings(id) {
    let cfg = {};
    try { cfg = JSON.parse(localStorage.getItem(keyOf(id)) || '{}'); } catch(e) {}
    return {rules:cfg.rules || '', style:cfg.style || '', count:[1,3,5].includes(cfg.count) ? cfg.count : 3};
  }
  function fields() { return {rules:$('brollRules').value.trim(),style:$('brollStyle').value.trim(),count:+$('brollCount').value}; }
  function libraryRoot(soft) {
    const saved = localStorage.getItem('chk.broll.library');
    // 27.10: сохранённая папка пропала (временная тестовая) — молча вернуться к его библиотеке.
    // 23.11: в сборке для других его библиотеки нет — папку привязывает человек (≡ → «Мои папки» → «B-roll»)
    const def = window.ccBuild ? '' : path.join(os.homedir(),'Desktop','ClaudeHub','Cl - Broll');
    const root = saved && fs.existsSync(saved) ? saved : def;
    if (!root) { if (soft) return ''; throw Object.assign(new Error('не привязана папка B-roll. Привяжи её: меню ≡ → «Мои папки» → «B-roll».'), { needDir: 'broll' }); }
    if (!path.isAbsolute(root)) throw new Error('Укажи абсолютный путь к библиотеке B-roll.');
    return root;
  }
  $('brollLibrary').value = libraryRoot(true);
  function paintSound() {
    const on=soundOn(), lib=libraryOn();
    $('brollSound').setAttribute('aria-checked',String(on));$('brollSoundText').textContent=on?'Включён':'Выключен';
    $('brollUseLibrary').setAttribute('aria-checked',String(lib));$('brollUseLibraryText').textContent=lib?'Сначала мои картинки':'Только генерировать';
  }
  $('brollSound').addEventListener('click',()=>{
    if(running)return;
    localStorage.setItem('chk.broll.soundEnabled',String(!soundOn()));paintSound();
  });
  $('brollUseLibrary').addEventListener('click',()=>{
    if(running)return;
    localStorage.setItem('chk.broll.useLibrary',String(!libraryOn()));paintSound();
  });
  paintSound();
  function sync(r) {
    if (running || !r.id || sourceId === r.id) return;
    sourceId = r.id;
    $('brollContext').textContent = r.sequence || '';
    const cfg = readSettings(sourceId);
    $('brollRules').value = cfg.rules; $('brollStyle').value = cfg.style; $('brollCount').value = String(cfg.count);
    if (exp.has('broll')) {
      const manifest=localStorage.getItem('chk.broll.latest.'+r.id);
      if (manifest && !Array.from(log.querySelectorAll('.br-result')).some(el=>el.dataset.manifest===manifest)) {
        try {
          const job=JSON.parse(fs.readFileSync(manifest,'utf8'));
          if (job.status==='done') {
            const result=document.createElement('div');result.className='br-result';result.dataset.manifest=manifest;
            add('msg ai done broll','').appendChild(result);showCards(result,job,manifest);
          }
        } catch(e) {}
      }
    }
  }
  window.brollSync = sync;
  window.brollStop = () => { cancelled = true; };
  function checkStop() { if (cancelled || (batch && batch.stopped)) throw new Error('B-roll остановлен. Готовые кадры сохранены; повтор продолжит задачу.'); }
  for (const id of ids.slice(0,3)) $(id).addEventListener('input', () => {
    if (sourceId) localStorage.setItem(keyOf(sourceId),JSON.stringify(fields()));
  });
  function closeSettings() {
    const wasOpen=!$('brollPanel').hidden;
    $('brollPanel').hidden=true;document.body.classList.remove('br-settings-screen');
    $('brollSettings').setAttribute('aria-expanded','false');
    if(wasOpen && $('brollSettings').offsetParent) $('brollSettings').focus();
  }
  window.closeBrollSettings = closeSettings;
  async function openSettings(e) {
    if (e) { e.stopPropagation(); e.preventDefault(); }
    if (running) return;
    if (!$('brollPanel').hidden) { closeSettings(); return; }
    showMenu(false);
    try { sync(await host('active')); }
    catch(err) { add('msg err',esc(err.message)); return; }
    document.body.classList.add('br-settings-screen');$('brollPanel').hidden=false;
    $('brollSettings').setAttribute('aria-expanded','true');$('brollClose').focus();
  }
  $('brollSettings').addEventListener('click',openSettings);
  $('brollSettings').addEventListener('keydown',e => { if (e.key === 'Enter' || e.key === ' ') openSettings(e); });
  $('brollClose').addEventListener('click',closeSettings);
  $('modeBtn').addEventListener('click',closeSettings);
  document.addEventListener('keydown',e => { if (e.key === 'Escape') closeSettings(); });
  $('brollFolder').addEventListener('click', () => {
    if (running) return;
    const pick = window.cep.fs.showOpenDialogEx(false,true,'Библиотека B-roll',libraryRoot(true) || os.homedir(),[]);
    if (pick && pick.data && pick.data[0]) {
      localStorage.setItem('chk.broll.library',pick.data[0]); $('brollLibrary').value = libraryRoot(true); if (window.ccFolders) window.ccFolders.paint();
    }
  });
  const heart = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M8 13.6S2.2 10.2 2.2 6.1A2.9 2.9 0 0 1 8 4.9a2.9 2.9 0 0 1 5.8 1.2c0 4.1-5.8 7.5-5.8 7.5z"/></svg>';
  function showCards(result,job,manifest) {
    result.textContent = '';
    const note = document.createElement('div'); note.className='br-status';
    note.textContent = 'B-roll · ' + job.data.sequence; result.appendChild(note);
    const list=document.createElement('div'); list.className='br-cards'; result.appendChild(list);
    job.images.forEach((image,i) => {
      if (!image || !fs.existsSync(image.path)) return;
      const shot=job.plan.shots[i], card=document.createElement('figure'); card.className='br-card';
      const jump=(range,cls,label)=>{
        const button=document.createElement('button');button.className='br-jump '+cls;
        button.dataset.manifest=manifest;button.dataset.index=String(i);button.dataset.range=String(range);
        button.disabled=!job.placed;button.setAttribute('aria-label',label);button.title=label;return button;
      };
      const imageButton=jump(0,'br-image','Перейти к перебивке: '+br.assetTitle(shot));
      const img=document.createElement('img');img.src=require('url').pathToFileURL(image.path).href;img.alt=br.assetTitle(shot);
      imageButton.appendChild(img);card.appendChild(imageButton);
      const caption=document.createElement('figcaption');
      const title=document.createElement('b'); title.textContent=br.assetTitle(shot); caption.appendChild(title);
      const meta=br.assetMetadata(shot,image),format=document.createElement('small');
      format.className='br-format';format.textContent=meta.format+(image.library?' · из библиотеки':'');
      format.title=meta.width+'×'+meta.height+' px'+(image.library?'\n'+image.library:'');caption.appendChild(format);
      const time=document.createElement('small');
      shot.ranges.forEach((r,n)=>{
        const label=timecodeOf(r.start,job.data.timebase)+'–'+timecodeOf(r.end,job.data.timebase);
        const button=jump(n,'br-time','Перейти к '+label);button.textContent=label;time.appendChild(button);
      });caption.appendChild(time);
      const liked=!!(image.favorite && fs.existsSync(image.favorite.path));
      const btn=document.createElement('button'); btn.className='br-fav'+(liked?' on':''); btn.innerHTML=heart;
      btn.disabled=job.status!=='done';
      btn.dataset.manifest=manifest; btn.dataset.index=String(i); btn.title=liked?'Сохранено в избранных B-roll · нажми ещё раз, чтобы убрать':'В избранные B-roll';
      btn.setAttribute('aria-label',btn.title); btn.setAttribute('aria-pressed',String(liked)); caption.appendChild(btn);
      card.appendChild(caption); list.appendChild(card);
    });
  }
  document.addEventListener('click',async e=>{
    const button=e.target.closest && e.target.closest('.br-jump');
    if(!button || button.disabled || running) return;
    try {
      const job=JSON.parse(fs.readFileSync(button.dataset.manifest,'utf8'));
      const range=job.plan.shots[+button.dataset.index].ranges[+button.dataset.range];
      if(!job.placed || !range) throw new Error('Перебивка ещё не вставлена в секвенцию.');
      try { await host('broll_seek',{sequence:job.placed.id,path:job.images[+button.dataset.index].path,occurrence:+button.dataset.range}); }
      catch(err) { throw /Sequence not found/.test(err.message) ? new Error('копию с перебивками удалили. Запусти B-roll ещё раз — кадры возьмутся готовые.') : err; }
      focusPanel();await pollActive();
    } catch(err){add('msg err',esc('Не перешёл к B-roll: '+err.message));}
  });
  document.addEventListener('click',e => {
    const btn=e.target.closest && e.target.closest('.br-fav');
    if (!btn || btn.disabled) return;
    const liked=btn.classList.contains('on');
    try {
      const manifest=btn.dataset.manifest, job=JSON.parse(fs.readFileSync(manifest,'utf8')), i=+btn.dataset.index;
      if (liked) {
        if (job.images[i].favorite) br.unfavorite(libraryRoot(),job.images[i].favorite);
        delete job.images[i].favorite;
      } else job.images[i].favorite=br.favorite(libraryRoot(),job.images[i],job.plan.shots[i],job);
      br.saveJob(manifest,job); btn.classList.toggle('on',!liked);
      btn.title=liked?'В избранные B-roll':'Сохранено в избранных B-roll · нажми ещё раз, чтобы убрать';
      btn.setAttribute('aria-label',btn.title); btn.setAttribute('aria-pressed',String(!liked));
    } catch(err) { add('msg err',esc((liked?'Не убрал из избранного: ':'Не сохранил в избранное: ')+err.message)); }
  });
  // ответ для чата: кадров и клипов может быть разное число — одна картинка закрывает соседние клипы целиком
  function summary(job,placed) {
    const images=job.images.filter(Boolean).length, refused=(job.refused||[]).length;
    return Object.assign({},placed,{images,clips:placed.placed,refused,
      note:`Кадров ${images}, клипов ${placed.placed}: кадр закрывает каждый клип своей фразы целиком, поэтому клипов бывает больше, чем кадров.`+
        (refused?` ${refused} кадр(а) ChatGPT отклонил по правилам безопасности.`:'')+' Исходная секвенция не менялась.'});
  }
  // Сначала готовое (монтажёр, 27.10.2026): кандидаты от clipsearch.py, мозг панели решает, подходит ли картинка по смыслу.
  // Каждый кадр проверяется один раз (libraryChecked); любая ошибка поиска — просто генерируем, как раньше.
  async function fromLibrary(job,manifest,dir) {
    const done=new Set([...(job.libraryChecked||[]),...(job.refused||[])]);
    const need=job.plan.shots.map((s,i)=>i).filter(i=>!done.has(i) && !(job.images[i] && fs.existsSync(job.images[i].path)));
    if (!need.length) return;
    try {
      setBusy('B-roll: ищу похожие картинки в твоей библиотеке…');
      const cands=await searchPy(['match'],need.map(i=>({q:[job.plan.shots[i].title,job.plan.shots[i].visual].filter(Boolean)}))); checkStop();
      let picks=need.map(()=>null);
      if (cands.some(c=>c.length)) {
        setBusy('B-roll: выбираю, что из библиотеки подходит…');
        picks=br.libraryPicks(await askQuiet(br.libraryPrompt(job,need,cands)),cands); checkStop();
      }
      let used=0;
      for (let k=0;k<need.length;k++) {
        const i=need[k], pick=picks[k], shot=job.plan.shots[i];
        if (!pick) continue;
        const tmp=path.join(dir,'lib-'+(i+1)+'.png');
        fs.mkdirSync(dir,{recursive:true});
        await searchPy(['frame',pick.path,tmp]);
        const metadata=br.assetMetadata(shot,{path:tmp});
        const dest=path.join(dir,String(i+1).padStart(2,'0')+' — '+metadata.title+' — '+metadata.aspectRatio.replace(':','x')+'.png');
        fs.renameSync(tmp,dest);
        job.images[i]={path:dest,...metadata,library:pick.path};
        br.saveJob(dest+'.json',{...metadata,quote:shot.quote,visual:shot.visual,library:pick.path,libraryTitle:pick.title,score:pick.score,source:job.data.sequence,ranges:shot.ranges});
        used++;
      }
      job.libraryChecked=[...(job.libraryChecked||[]),...need]; br.saveJob(manifest,job);
      add('hint',esc(`B-roll: из твоей библиотеки ${used} из ${need.length}`+(need.length-used?`, остальное генерирую.`:'.')));
    } catch(err) {
      if (cancelled || (batch && batch.stopped)) throw err;
      add('hint',esc('B-roll: библиотеку не проверил ('+(err.message||err)+'), генерирую.'));
    }
  }
  async function create(options,fromStep) {
    if (generating || (running && running !== 'chat' && !fromStep)) throw new Error('Дождись завершения текущего действия.');
    const previous=running;
    generating=true; cancelled=false; setRunning('broll',true);
    let job,manifest;
    const result=document.createElement('div'); result.className='br-result';
    add('msg ai done broll','').appendChild(result); result.textContent='B-roll: читаю готовый текст…';
    try {
      let selected;
      try { selected=await host('pieces',{sequence:options && options.sequence || (await host('active')).id}); }
      catch(err) {
        if (/No source file for .* on V1/.test(err.message)) throw new Error('на V1 вложенная секвенция или мультикам — B-roll пока работает только с обычными клипами на V1.');
        throw err;
      }
      const seq=localStorage.getItem('chk.broll.source.'+selected.id) || selected.id;
      const saved=readSettings(selected.id), cfg=Object.assign({},saved,options || {});
      // откуда кадры — не часть ключа задачи: готовые кадры и план остаются при переключении
      const useLibrary=options && options.source ? options.source!=='generate' : libraryOn();
      delete cfg.sequence; delete cfg.source;
      if (![1,3,5].includes(cfg.count) || typeof cfg.rules !== 'string' || typeof cfg.style !== 'string') throw new Error('B-roll: число кадров 1, 3 или 5; правила и стиль должны быть текстом.');
      localStorage.setItem(keyOf(seq),JSON.stringify(saved));      // разовые правила из чата не затирают настройки ролика
      const exe=findCodex(); if (!exe) throw new Error('Не найден Codex для генератора ChatGPT.');
      const data=await makePipeline(host,setBusy).timelineTranscript(seq); checkStop();
      const key=br.jobKey(data,cfg), dir=path.join(libraryRoot(),'Изображения','Созданные',key);
      fs.mkdirSync(path.join(libraryRoot(),'Изображения','Избранные'),{recursive:true});
      manifest=path.join(dir,'job.json');
      result.dataset.manifest=manifest;
      if (fs.existsSync(manifest)) job=JSON.parse(fs.readFileSync(manifest,'utf8'));
      // упавшая задача без единого кадра — план заново (например, после правки правил генерации)
      if (job && job.status==='error' && !job.placed && !job.images.some(Boolean)) job=null;
      if (!job) {
        // монтаж поправили после генерации — готовые кадры, чьи фразы остались, переходят в новую задачу
        let prev=null, carried=null;
        try { prev=JSON.parse(fs.readFileSync(localStorage.getItem('chk.broll.job.'+seq),'utf8')); } catch(e) {}
        if (prev && prev.data && prev.data.id===data.id && JSON.stringify(prev.settings)===JSON.stringify(cfg)) carried=br.carryPlan(prev,data.words,data.pieces);
        let plan, images=[];
        if (carried) { ({plan,images}=carried); add('hint',esc(`B-roll: монтаж изменился, беру готовые кадры: ${images.length}.`)); }
        else {
          setBusy('B-roll: выбираю фразы…');
          plan=br.headFree(br.alignPlan(br.validatePlan(br.jsonAnswer(await askQuiet(br.planPrompt(data,cfg))),data.words,cfg.count),data.pieces));
        }
        checkStop(); job={key,status:'planned',data,settings:cfg,plan,images}; br.saveJob(manifest,job);
      }
      localStorage.setItem('chk.broll.job.'+seq,manifest);
      // попросил «генерируй сам» — картинки из библиотеки этой задачи заменяются новыми, в новой копии
      if (!useLibrary && job.images.some(im=>im && im.library)) {
        job.images=job.images.map(im=>im && im.library ? null : im); job.libraryChecked=[];
        if (job.placed) { delete job.placed; job.attempt=(job.attempt||1)+1; }
        br.saveJob(manifest,job);
      }
      if (job.placed) {
        try {
          await host('broll_check',{sequence:job.placed.id,clips:br.placements(job)});
          localStorage.setItem('chk.broll.latest.'+seq,manifest);localStorage.setItem('chk.broll.latest.'+job.placed.id,manifest);
          job.status='done';delete job.error;br.saveJob(manifest,job);showCards(result,job,manifest);return summary(job,job.placed);
        } catch(err) {
          // копию удалили или поправили руками: её не трогаю, кадры кладу в новую
          if (!/Sequence not found|Images in the copy were changed/.test(err.message)) throw err;
          add('hint',esc('B-roll: прошлая копия удалена или изменена, делаю новую из тех же кадров.'));
          delete job.placed; job.attempt=(job.attempt||1)+1; br.saveJob(manifest,job);
        }
      }
      result.textContent=data.reused?'B-roll: использую готовую транскрибацию.':'B-roll: распознал речь, готового текста не было.';
      if (useLibrary) await fromLibrary(job,manifest,dir);
      const shots=job.plan.shots, references=new Map(), todo=[];
      job.refused=job.refused||[];
      // референс для генерации — только сгенерированный кадр: стоковое фото из библиотеки задало бы чужой вид
      const remember=i=>{const im=job.images[i]; if (im && !im.library && !references.has(shots[i].group)) references.set(shots[i].group,im.path);};
      shots.forEach((shot,i)=>{
        if (job.refused.includes(i)) return;
        const im=job.images[i];
        if (im && fs.existsSync(im.path)) { br.imageSize(im.path); remember(i); } else todo.push(i);
      });
      let ready=shots.length-todo.length;
      const makeShot=async i=>{
        checkStop(); const shot=shots[i];
        setBusy(`B-roll: создаю кадры, готово ${ready}/${shots.length}…`); job.status='generating';br.saveJob(manifest,job);
        const reference=references.get(shot.group)||references.values().next().value;
        let prompt=br.imagePrompt(job,shot,!!reference), generated=null;
        const genOn=model=>br.generateImage({exe,env:leanEnv(),cwd:dir,model,prompt,reference,
          register:k=>quietKids.add(k),unregister:k=>quietKids.delete(k),say:setBusy});
        // 15.12: модели нет на тарифе = тот же кадр на модели по умолчанию (кадры идут параллельно, поэтому каждый решает сам)
        const gen=()=>{ const m=codexNoModel?'':CODEX_MODEL; return genOn(m).catch(e=>{ if (!m || e.code==='refused' || !NOMODEL_RE.test(e.message)) throw e; codexNoModel=true; return genOn(''); }); };
        // медицина часто упирается в фильтр ChatGPT: одна попытка деликатнее, потом кадр пропускается, остальные идут
        try { generated=await gen(); }
        catch(err) {
          if (err.code!=='refused') throw err;
          checkStop(); setBusy(`B-roll: кадр ${i+1} отклонён фильтром ChatGPT, пробую деликатнее…`);
          prompt=br.saferPrompt(prompt);
          try { generated=await gen(); } catch(e2) { if (e2.code!=='refused') throw e2; }
        }
        if (!generated) {
          job.refused.push(i); br.saveJob(manifest,job);
          add('hint',esc(`B-roll: кадр «${br.assetTitle(shot)}» ChatGPT не делает по правилам безопасности, пропускаю.`));
          return;
        }
        const title=br.assetMetadata(shot,{path:generated.file});
        const dest=path.join(dir,String(i+1).padStart(2,'0')+' — '+title.title+' — '+title.aspectRatio.replace(':','x')+(/\.jpe?g$/i.test(generated.file)?'.jpg':'.png'));
        br.fitFrame(generated.file,dest,job.data.width,job.data.height);
        const metadata=br.assetMetadata(shot,{path:dest});
        job.images[i]={path:dest,...metadata};
        br.saveJob(dest+'.json',{...metadata,quote:shot.quote,visual:shot.visual,prompt,source:data.sequence,ranges:shot.ranges});
        br.saveJob(manifest,job); remember(i); ready++;
        showCards(result,job,manifest);
      };
      // 29.10: первый кадр каждой сцены — по очереди (он референс для её остальных кадров), остальные — параллельно
      const firsts=todo.filter(i=>!references.has(shots[i].group) && todo.find(j=>shots[j].group===shots[i].group)===i);
      for (const i of firsts) await makeShot(i);
      const rest=todo.filter(i=>!firsts.includes(i));
      let failure=null;
      await Promise.all(Array.from({length:Math.min(BROLL_PARALLEL,rest.length)},async()=>{
        while (rest.length && !failure) { try { await makeShot(rest.shift()); } catch(e) { failure=failure||e; } }
      }));
      if (failure) throw failure;
      showCards(result,job,manifest);
      if (!br.placements(job).length) throw new Error('ChatGPT отклонил все кадры по правилам безопасности. Задай в настройках B-roll, как показывать тему (например: врач с муляжом, схема).');
      checkStop(); const current=await host('pieces',{sequence:seq});
      if (JSON.stringify(current.pieces)!==JSON.stringify(data.pieces)) throw new Error('Монтаж изменился во время генерации. Кадры сохранены, вставка отменена.');
      if (current.project_path && fs.existsSync(current.project_path)) fs.copyFileSync(current.project_path,path.join(dir,'before-broll.prproj'));
      setBusy('B-roll: вставляю по границам клипов…');job.status='inserting';br.saveJob(manifest,job);
      const clips=br.placements(job), sounds=soundOn()?br.appearSounds(clips).filter(s=>fs.existsSync(s.path)):[];
      const insert=()=>host('add_broll',{sequence:seq,key,attempt:job.attempt||1,pieces:data.pieces,clips,sounds});
      let placed;
      try { placed=await insert(); }
      catch(err) {
        if (!/Existing copy (is incomplete|was changed)/.test(err.message)) throw err;
        job.attempt=(job.attempt||1)+1; br.saveJob(manifest,job); placed=await insert();
      }
      job.placed=placed;job.status='done';br.saveJob(manifest,job);
      localStorage.setItem('chk.broll.latest.'+seq,manifest);localStorage.setItem('chk.broll.latest.'+placed.id,manifest);
      localStorage.setItem(keyOf(placed.id),JSON.stringify(saved));localStorage.setItem('chk.broll.source.'+placed.id,seq);
      sourceId=null;showCards(result,job,manifest);focusPanel();
      const lib=job.images.filter(im=>im && im.library).length;
      const snd=placed.sound ? (placed.sound.error ? ` Звуки не встали: ${placed.sound.error}.` : `, звуков ${placed.sound.placed} на ${placed.sound.track}`) : '';
      add('hint',esc(`B-roll: изображений ${job.images.filter(Boolean).length}${lib?` (из библиотеки ${lib})`:''}, клипов ${placed.placed}, ${placed.track}${snd}. Копия «${placed.sequence}».`));
      return summary(job,placed);
    } catch(err) {
      if (job && manifest) {job.status='error';job.error=String(err.message||err);br.saveJob(manifest,job);}
      result.textContent='B-roll: '+(err.message||err); throw err;
    } finally {generating=false;setRunning(previous==='chat' && !child ? null : previous);}   // 15.11: чат уже закончился — не оставлять панель «занятой» навсегда
  }
  window.generateBroll=options=>create(options,false);
  window.runBrollStep=options=>create(options,true);
})();
