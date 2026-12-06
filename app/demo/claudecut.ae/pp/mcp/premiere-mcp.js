/* KE Studio Pro · ClodexCut · (c) 2026 KirillEditor (kirilleditor.pro). Платный продукт по лицензии, не открытый код: LICENSE.txt. Proprietary licensed software, not open source. */
// Stdio MCP server for Claude Code and Codex. Each tool call is forwarded to the ClodexCut panel,
// which runs the matching chk_* ExtendScript function inside Premiere; the draft pipeline is in pipeline.js.
// Needs CHK_PORT and CHK_TOKEN (the panel writes them into the MCP config it passes to Claude).
'use strict';
const http = require('http');
const readline = require('readline');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { makePipeline, CHECK_RE } = require('./pipeline');

const PORT = Number(process.env.CHK_PORT || 47811);
const TOKEN = process.env.CHK_TOKEN || '';
// Desktop clients stay running while the panel restarts and rotates its local token.
function bridgeConfig() {
  if (TOKEN) return { port: PORT, token: TOKEN };
  const file = process.env.CHK_CONFIG_FILE || path.join(os.tmpdir(), 'chernovik-mcp.json');
  let env;
  try { env = JSON.parse(fs.readFileSync(file, 'utf8')).mcpServers.premiere.env; }
  catch (_) { throw new Error('Нет подключения ClodexCut: запусти Premiere и панель. Файл подключения ещё не создан.'); }
  const port = Number(env.CHK_PORT || 47811), token = env.CHK_TOKEN;
  if (!Number.isInteger(port) || port < 1 || port > 65535 || typeof token !== 'string' || !token)
    throw new Error('Некорректные параметры локального моста ClodexCut.');
  return { port, token };
}
// монтажёр 23.10: правило про оборванные фразы смягчено только для Codex (Sol резал смысл без дублей); Claude — как было
const CODEX = process.env.CHK_ENGINE === 'codex';

const SEQ = { sequence: { type: 'string', description: 'Имя или ID секвенции (по умолчанию активная)' } };
const TEXT_RULES = '02_Процессы/Правила текста субтитров.md';
const FIXES = { type: 'object',
  description: '{"номер слова": "исправленный текст со знаками препинания"}; "" — не показывать слово. ' +
    'Только слова, которые меняются: неизменённые не перечисляй (текст берётся из расшифровки). ' +
    'Проверь ВСЕ оставленные слова по ' + TEXT_RULES + ' (если его текста нет в запросе — прочитай файл): ё везде, где нужно; пунктуация по смыслу; ' +
    'прямая речь, цитаты, слова не главного героя и названия процедур («Кьюр джет», ботулинотерапия «FULL FACE»; общие — блефаропластика — без кавычек) — в «ёлочках» (открывающая к первому слову, закрывающая к последнему); дефисы (какое то → «какое-то» + следующее слово ""); слова не добавлять, не удалять, не переставлять.',
  additionalProperties: { type: 'string' } };
const BREAKS = { type: 'array', items: { type: 'integer' }, description: [
  'С phrases=true — номер ПОСЛЕДНЕГО слова КАЖДОГО субтитра, все границы по порядку: разбивку на субтитры делаешь ты, по смыслу.',
  'Субтитр — смысловая фраза, которая читается отдельно: обычно до ~40 знаков (2 строки по 21); длиннее — только если иначе рвётся смысл.',
  'Граница: на точке, «?», «!»; на запятой/тире между частями предложения (не после вводных «к сожалению,», «однако,» и не после «то,/тогда,»); там, где в речи пауза.',
  'Не рвать: предлог/союз/частицу от следующего слова; прилагательное, местоимение, числительное от существительного;',
  'глагол от дополнения и обстоятельства («работать с носогубным компартментом»); «не»/«никак» от глагола («никак не поднимет»); «хотя бы», «бы/же/ли»; название в «ёлочках» («Фотона 4D омоложение»).',
  'Примеры монтажёра: «Из такого анатомического строения | абсолютно понятно, | что объём филлерами в этой области | никак не поднимет носогубный валик»;',
  '«В первую очередь | работать с носогубным компартментом». Перечисление — каждый пункт своим субтитром («молодо | красиво | ухоженно | и дорого»);',
  'длинное подлежащее можно отделить от сказуемого («Фотостарение | отнимает от десяти | до пятнадцати лет молодости»); субтитр из одного-двух слов — норма. Без phrases — только отдельные обязательные разрывы, остальное решают правила.',
].join(' ') };
const PHRASES = { type: 'boolean', description: 'true — в breaks ВСЕ границы субтитров (так делают кнопки «Субтитры» и «Сделать всё сразу»)' };

const TOOLS = [
  { name: 'premiere_remember_name', description: 'Запомнить, как зовут монтажёра (он сам назвался в разговоре). Вызывать один раз; дальше имя придёт в задании само.',
    inputSchema: { type: 'object', properties: { name: { type: 'string', description: 'Имя, как он хочет, чтобы к нему обращались' } }, required: ['name'] } },
  {
    name: 'premiere_generate_broll',
    description: 'По просьбе монтажёра создаёт изображения-перебивки через встроенный генератор ChatGPT, пользуясь готовой транскрибацией (распознаёт только если её нет). План готовит выбранный мозг панели. Сохраняет связанные кадры и вставляет их на весь кадр в КОПИЮ секвенции. Может занять несколько минут. Вызывай только если монтажёр попросил перебивки или изображения; не как часть обычного автомонтажа.' +
      // Codex 26.10.2026 отказался звать B-roll: счёл копию нарушением «правки в открытую секвенцию»
      (CODEX ? ' Копия « · Перебивки» — штатное поведение этого инструмента и не нарушает правило «правки в открытую секвенцию»: оно про черновой монтаж. Попросили перебивки — вызывай.' : ''),
    inputSchema: { type: 'object', properties: Object.assign({}, SEQ, {
      rules: { type: 'string', description: 'Пользовательские правила, приоритетнее умолчаний. Если не заданы, берутся сохранённые.' },
      style: { type: 'string', description: 'Стиль ролика/автора; если не задан, берётся сохранённый.' },
      count: { type: 'integer', enum: [1,3,5], description: 'Максимум кадров; по умолчанию 3.' },
      source: { type: 'string', enum: ['library','generate'], description: 'library — сначала готовые картинки монтажёра, недостающее генерируется; generate — только если монтажёр прямо попросил сгенерировать. Не задано — как в настройках панели.' }
    }) },
  },
  {
    name: 'premiere_frame',
    description: 'Кадр секвенции картинкой (как в программном мониторе: эффекты, графика, субтитры). Смотри результат так, а не снимком экрана. time — секунды или timecode «чч:мм:сс:кк»; ничего — кадр под плейхедом. Плейхед не двигается.',
    inputSchema: { type: 'object', properties: Object.assign({}, SEQ, {
      time: { type: 'number', description: 'Секунды таймлайна' },
      timecode: { type: 'string', description: '«чч:мм:сс:кк», например 00:00:12:05' },
      full: { type: 'boolean', description: 'Полный размер (по умолчанию уменьшено до 960 px по большей стороне)' },
    }) },
  },
  {
    name: 'premiere_timeline',
    description: 'Весь таймлайн одним ответом: дорожки (выкл/замок), клипы [начало, конец, имя, in исходника, отметки: выкл, скорость, эффекты], переходы, метки [начало, конец, имя, комментарий, цвет], плейхед, In/Out. from/to — окно в секундах для длинных секвенций.',
    inputSchema: { type: 'object', properties: Object.assign({}, SEQ, { from: { type: 'number' }, to: { type: 'number' } }) },
  },
  {
    name: 'premiere_markers',
    description: 'Метки секвенции: add (time|timecode, end, name, comment, color 0–7), delete (по времени ±пол-кадра или по name), clear (все). Его метки — это правки: без его просьбы не удалять.',
    inputSchema: { type: 'object', properties: Object.assign({}, SEQ, {
      action: { type: 'string', enum: ['add', 'delete', 'clear'] }, time: { type: 'number' }, timecode: { type: 'string' },
      end: { type: 'number', description: 'Конец метки, секунды (метка-отрезок)' }, name: { type: 'string' }, comment: { type: 'string' },
      color: { type: 'integer', minimum: 0, maximum: 7 },
    }), required: ['action'] },
  },
  {
    name: 'premiere_clip_set',
    description: 'Свойства клипов без скрипта: volume_db (громкость, дБ), opacity (%), scale (%), position [x, y] в пикселях кадра, enabled. Какие клипы: track («V2», «A1») + time/timecode (клип под этим временем) | index (с 1) | all: true; или selected: true (выделенные на таймлайне). Чужие клипы без его просьбы не менять.',
    inputSchema: { type: 'object', properties: Object.assign({}, SEQ, {
      track: { type: 'string' }, time: { type: 'number' }, timecode: { type: 'string' }, index: { type: 'integer' }, all: { type: 'boolean' },
      selected: { type: 'boolean' }, volume_db: { type: 'number' }, opacity: { type: 'number' }, scale: { type: 'number' },
      position: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 }, enabled: { type: 'boolean' },
    }) },
  },
  {
    name: 'premiere_seek',
    description: 'Поставить плейхед (и открыть секвенцию). seconds — секунды таймлайна.',
    inputSchema: { type: 'object', properties: Object.assign({}, SEQ, { seconds: { type: 'number' } }), required: ['seconds'] },
  },
  {
    name: 'premiere_status',
    description: 'Открытые проекты Premiere, активный проект, его секвенции (имя, id, длительность, клипы по дорожкам) и активная секвенция. Вызывай первым, чтобы понять, что открыто.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'premiere_make_draft',
    description: 'Копирует секвенцию в новую «<имя> — черновик» и открывает её. Только если монтажёр сам попросил копию: кнопки и build_draft режут саму секвенцию.',
    inputSchema: { type: 'object', properties: SEQ },
  },
  {
    name: 'premiere_cut_pauses',
    description: 'Убрать паузы: вырезает тишину, вдохи, э-э/м-м и шум по реальному звуку прямо на таймлайне (со сдвигом, как AutoCut; эффекты и масштаб клипа сохраняются) — в самой секвенции, без копии. Уже порезанную режет дальше.',
    inputSchema: { type: 'object', properties: SEQ },
  },
  {
    name: 'premiere_transcript',
    description: 'Расшифровка исходника секвенции с номерами слов, по участкам речи: «R5 10.95–21.77 | 14 Нельзя 15 готовить, …». Распознаёт сам (~40 с, потом из кэша). Нужна перед premiere_build_draft и premiere_subtitles.',
    inputSchema: { type: 'object', properties: SEQ },
  },
  {
    name: 'premiere_build_draft',
    description: [
      'Убрать неудачные дубли (при pauses=true — ещё паузы/вдохи/э-э, при subtitles=true — сразу субтитры): режет САМУ секвенцию',
      '(без копии), оставляя только выбранные слова (края резов по реальному звуку). Уже порезанная режется дальше — вырезанное не возвращается.',
      'Перед вызовом прочитай premiere_transcript и реши по смыслу:',
      '— если фраза сказана несколько раз, оставь ПОСЛЕДНИЙ ПОЛНЫЙ дубль (оборванный не бери, даже если он последний);',
      '— повтор внутри дубля («так как пары от пищи могут пагубно. Так как пары от пищи могут повысить») — тоже дубль, бери последний вариант;',
      '— запинка в начале фразы («Девяно… девяносто процентов») = неудачный дубль: бери другой, чистый;',
      '— дубль = тот же СМЫСЛ, а не те же слова: формулировка в новом дубле может отличаться. Если героиня или команда просит',
      '«можно ещё раз?» / «ещё раз» — дальше идёт новая запись блока, и последняя полная запись этого блока заменяет все прежние,',
      'даже если она стоит в самом конце исходника (так монтажёр и монтирует: «Адапален на ночь, ретинол растворит…» берётся из записи после «можно ещё раз сказать?»);',
      'Ошибки, которые монтажёр исправлял за тобой (проект, 08.10.2026): «У всех этих процедур эффект будет нарастать.» и позже «А с течением времени эффект',
      'от всех этих процедур будет накапливаться и увеличиваться.» — одна мысль, оставь только второе; «В косметологии есть препараты… Ну, ка-с… Препараты,',
      'которые используются в косметологии…» — первое выкинуть; блок «А вот здесь все сэкономленные деньги… это актив. Все проблемы решают активы, а не…»',
      'со сбоем в конце и «Аккуратно» за кадром, после которого рубрика начата заново («Сыворотка. Однозначно вкладываемся…») — выкинуть весь блок;',
      '— если после фразы героиня или команда её отвергает («я не так буду говорить», «не могу попроще», «могу исключить», «не буду это говорить»), выкинь её',
      '(«Выбирайте препарат и технику. Введение с учётом анатомии.» → «я не так буду говорить» — монтажёр вырезал);',
      '«ещё раз», «ещё раз заход», «заново», «давай ещё» за кадром — тоже отказ от прошлого дубля;',
      '— запинка в начале последнего дубля не делает его хуже раннего: отрежь фальстарт и бери его',
      '(«Что нужно делать для того, чтобы ботокс стоял дольше?» → «Ещё раз заход» → «Что нужно, что нужно делать для того, чтобы ботокс стоял дольше?»:',
      'бери второй дубль со второго «что нужно», ранний не бери — монтажёр 23.10);',
      '— последний полный дубль бери, даже если Whisper записал его кривее прежних («Прихладывание хлада элементов… к колбу бу! Возвращает… подвижность мышц»):',
      'текст поправят fixes, а читается он по звуку, а не по расшифровке;',
      '— из запинающейся серии («Это именно, это, они называются биологически активные точки. Это те точки… Это те точки на лице.») не вырезай середину:',
      'бери только последнюю чистую фразу («Это те точки на лице.»);',
      '— отсчёт «три, два, один» / «мотор» = начало новой записи: дубль после него обычно и есть финальный. Whisper часто теряет',
      'первое слово после отсчёта («Один. сохранить молодость и красоту без уколов?» — на записи «Как сохранить…»): такой дубль',
      'всё равно полный, бери его (первый «Как» вернётся по звуку), а не ранний;',
      ...(CODEX ? [
      '— фразу, которая так и не договорена ни в одном дубле и РАЗВАЛИЛАСЬ (мысли нет, одни обрывки:',
      '«Как бы наука ни шла вперёд, и сегодня лонжевити-конференции… Самые. Востребованы.» — монтажёр это вырезал), выкидывай целиком,',
      'даже если другой записи нет: склеивать обрывки в фразу нельзя;',
      '— но если мысль уже сказана, а обрывается только хвост («…начинают собираться в салонах и смотреть на эти прекрасные рубцы,',
      'и нам пациенты как раз рассказывают эти истории, когда… Стилисты даже не замечают…» — монтажёр оставил всё, 23.10), это НЕ брак — оставь.',
      'Кусок со смыслом, у которого нет второго дубля, выкидывай только по явной причине из этих правил; сомневаешься — оставь.',
      '«М-м», «э-э», заминка или потерянный Whisper предлог внутри фразы не делают её оборванной («Есть такие нюансы, которые… м-м…',
      'ринопластике существуют, например…» — первая фраза ролика, оставить): э-э уберёт pauses, а фраза остаётся;',
      ] : [
      '— фразу, которая так и не договорена до конца ни в одном дубле, выкидывай целиком, даже если другой записи нет',
      '(«Как бы наука ни шла вперёд, и сегодня лонжевити-конференции… Самые. Востребованы.» — монтажёр это вырезал):',
      'склеивать обрывки в фразу нельзя;',
      ]),
      '— многоточие от Whisper («напрямую…», «работают…») — это просто пауза или интонация, а не обрыв: решай по смыслу.',
      'Если слово продолжает мысль («…окислительного стресса, напрямую… делает вас старше»), оставь его;',
      '— резы ставь на паузах (границах участков R): новый дубль бери ЦЕЛИКОМ с первого слова после паузы. Если слово повторяется на стыке',
      '(«…биоревитализация – это | Это аминокислоты»), выкинь его в конце старого куска, а не в начале нового — резать посреди слитной речи нельзя;',
      '— в ролик идёт ТОЛЬКО человек в кадре. Голоса за кадром — это команда («ещё раз», «угу», «хороший текст», «давай», «можно попросить выйти из камеры»)',
      'или видео-референс, который команда включает на фон и по которому человек потом повторяет текст — их не бери никогда.',
      'Участки [ФОН] вырезаются автоматически; [тише] — подозрительны: если тот же текст потом звучит громко — это референс/подсказка, бери громкий;',
      '— выкинь переговоры и обсуждения («про секс скажем?», «так, дальше», «надо было только добавить…»), оговорки, обрывы;',
      '— выкинь «Субтитры сделал …» и подобный мусор распознавания;',
      '— если будут субтитры: прочитай ' + TEXT_RULES + ' и в fixes приведи по нему текст всех оставленных слов (ё, пунктуация, прямая речь, дефисы, ошибки распознавания).',
      'Субтитры по правилам монтажёра: смысловые фразы (breaks + phrases=true), обычный регистр (заглавные даёт стиль), без промежутков, не через склейку.',
      'После — коротко сообщи монтажёру: длительность до/после, какие дубли и куски выкинуты. Места «проверить на слух» с секундами не перечисляй — ' +
      'панель покажет их кнопками с таймкодом таймлайна; достаточно сказать, сколько их.',
    ].join(' '),
    inputSchema: {
      type: 'object',
      properties: {
        sequence: { type: 'string', description: 'Имя или ID секвенции (по умолчанию активная)' },
        keep: { type: 'array', description: 'Диапазоны номеров слов [первое, последнее] включительно В ПОРЯДКЕ РОЛИКА: ' +
            'куски встают на таймлайне в этом порядке, так что блок из поздней записи можно поставить раньше (например, перезаписанный блок перед концовкой)',
          items: { type: 'array', items: { type: 'integer' }, minItems: 2, maxItems: 2 } },
        fixes: FIXES,
        breaks: BREAKS,
        phrases: PHRASES,
        subtitles: { type: 'boolean', description: 'Класть субтитры (по умолчанию true)' },
        pauses: { type: 'boolean', description: 'Вырезать паузы, вдохи и э-э (по умолчанию true); false — только дубли' },
      },
      required: ['keep'],
    },
  },
  {
    name: 'premiere_subtitles',
    description: 'НЕ вызывай после premiere_build_draft с subtitles=true: субтитры там уже лежат, повторный вызов кладёт вторую дорожку. ' +
      'Сделать субтитры к секвенции как она есть на таймлайне (порезан панелью или монтажёром вручную) по правилам монтажёра: смысловые фразы (breaks + phrases=true), обычный регистр (заглавные даёт стиль), без промежутков, субтитр не переходит через склейку. Перед вызовом прочитай premiere_transcript и ' + TEXT_RULES + ', и в fixes приведи по этим правилам текст всех слов, что остались на таймлайне (ё, пунктуация, прямая речь, дефисы, ошибки распознавания).',
    inputSchema: { type: 'object', properties: { sequence: SEQ.sequence, fixes: FIXES, breaks: BREAKS, phrases: PHRASES } },
  },
  {
    name: 'premiere_zooms',
    description: 'Зумы как у монтажёра: над каждым вторым куском порезанной секвенции — корректирующий слой (Adjustment Layer) с Transform 140%, ' +
      'позиция такая, что глаза при увеличении остаются на месте (склейка между соседними кусками не видна). ' +
      'Только по просьбе монтажёра — в «Сделать всё сразу» не входит. Корректирующий слой панель подтянет сама.',
    inputSchema: { type: 'object', properties: Object.assign({
      scale: { type: 'number', description: 'Масштаб зума, % (по умолчанию 140 — так монтажёр ставит в проект; бывает 145–150)' } }, SEQ) },
  },
  {
    name: 'premiere_apply_cuts',
    description: 'Порезать секвенцию по своему списку: оставить только куски исходника keep=[[начало, конец], ...] в секундах исходного файла, по порядку; остальное вырезается со сдвигом.',
    inputSchema: {
      type: 'object',
      properties: {
        sequence: { type: 'string' },
        keep: { type: 'array', items: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 } },
      },
      required: ['keep'],
    },
  },
  {
    name: 'premiere_extendscript',
    description: 'Выполнить произвольный ExtendScript в Premiere (ES3: var, без let/стрелок/JSON; вложенный ?: — только в скобках: a ? x : (b ? y : z), без скобок считает неверно). Возвращается String() последнего выражения. Для нестандартных правок и диагностики; объект app — Premiere DOM. Меняй только секвенцию, с которой работаешь; другие секвенции и проекты не трогай. Движок Premiere один на всех и скрипт не отменяется: один вызов меньше 10 с (массовые правки пачками по 20–30 клипов), app.project.save() один раз в конце, не в каждой пачке. «Premiere занят: … идёт N с» = ждать и не повторять.',
    inputSchema: {
      type: 'object',
      properties: { code: { type: 'string', description: 'Код ExtendScript' } },
      required: ['code'],
    },
  },
];
// 30.11 аудит: в кнопках (не свободный чат) в задании чужой текст (речь, имена клипов). У Claude ExtendScript там снят флагом
// --disallowedTools (js/main.js), у Codex такого флага нет: панель передаёт CHK_NO_ES=1, инструмента нет ни в списке, ни в вызове
if (process.env.CHK_NO_ES === '1') TOOLS.splice(TOOLS.findIndex((t) => t.name === 'premiere_extendscript'), 1);

// 05.12: мост панели не слушает (панель упала или не загрузилась) = перезагрузить страницу панели через порт отладки CEP
// (.debug рядом, только у монтажёра) и повторить ОДИН раз: запрос до панели не дошёл, повтор ничего не задвоит.
// Занятый Premiere так не лечится (05.12 перезагрузка не помогла): там панель сама говорит, что идёт и сколько.
async function reloadPanel() {
  let port;
  try { port = (fs.readFileSync(path.join(__dirname, '..', '.debug'), 'utf8').match(/Host Name="PPRO" Port="(\d+)"/) || [])[1]; } catch (e) {}
  if (!port || typeof WebSocket !== 'function') return false;
  try {
    const tabs = await (await fetch('http://127.0.0.1:' + port + '/json', { signal: AbortSignal.timeout(2000) })).json();
    const tab = tabs.find((t) => /com\.kirill\.chernovik/.test(t.url || ''));
    if (!tab) return false;
    const ws = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; setTimeout(no, 3000); });
    // в панели идёт задание или чат: перезагрузка его оборвёт (beforeunload гасит процессы) = не трогаем
    const job = await new Promise((ok) => {
      ws.onmessage = (m) => { const j = JSON.parse(m.data); if (j.id === 1) ok(j.result && j.result.result && j.result.result.value); };
      ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: "typeof running !== 'undefined' && running ? 'busy' : 'free'", returnByValue: true } }));
      setTimeout(() => ok('busy'), 3000);
    });
    if (job !== 'free') { ws.close(); return false; }
    ws.send(JSON.stringify({ id: 2, method: 'Page.reload', params: { ignoreCache: true } }));
    await new Promise((r) => setTimeout(r, 300)); ws.close();
    return true;
  } catch (e) { return false; }
}
async function callPanel(name, args) {
  let r = await callOnce(name, args);
  if (!r.refused || !(await reloadPanel())) return r;
  for (let i = 0; i < 30 && r.refused; i++) {          // до 15 с: панель поднимает мост и пишет свежий токен
    await new Promise((ok) => setTimeout(ok, 500));
    r = await callOnce(name, args);
  }
  if (r.refused) r.text = 'Мост ClodexCut в Premiere не поднялся и после перезагрузки панели. Открой Window → Extensions → ClodexCut; Premiere не закрывай.';
  return r;
}
function callOnce(name, args) {
  const connection = bridgeConfig();
  return new Promise((resolve) => {
    const body = JSON.stringify({ name, args: args || {} });
    const req = http.request(
      { host: '127.0.0.1', port: connection.port, path: '/tool', method: 'POST',
        headers: { 'content-type': 'application/json', 'x-chk-token': connection.token, 'content-length': Buffer.byteLength(body) } },
      (res) => {
        let data = '';
        res.setEncoding('utf8');
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          // 15.11: 403 = токен устарел (панель перезапущена или открыта вторая); ошибка = поле error верхнего уровня,
          // а не слово "error" где угодно (у B-roll sound:{error} при вставленных картинках)
          if (res.statusCode === 403) return resolve({ ok: false, text: 'Токен панели устарел: перезапусти панель ClodexCut в Premiere.' });
          let err = null;
          try { const j = JSON.parse(data); err = j && j.error; } catch (e) { err = /"error"\s*:/.test(data) ? data : null; }
          resolve({ ok: res.statusCode === 200 && !err, text: err && typeof err === 'string' && res.statusCode === 200 ? err : data });
        });
      }
    );
    req.on('error', (e) =>
      resolve({ ok: false, refused: e.code === 'ECONNREFUSED', text: e.code
        ? 'Мост ClodexCut в Premiere недоступен (' + e.code + '). Проверь запуск CEP и панели; повторный запрос автоматически не отправлялся.'
        : 'Premiere не ответил вовремя, операция могла ещё идти. Не повторяй её, сначала посмотри таймлайн (premiere_timeline).' })
    );
    // 15.11: панель сама держит лимит каждой операции; здесь он только длиннее её (B-roll идёт до часа)
    req.setTimeout(name === 'generate_broll' ? 75 * 60000 : 35 * 60000, () => req.destroy(new Error('Premiere bridge timed out; operation was not retried')));
    req.end(body);
  });
}

async function host(name, args) {
  const r = await callPanel(name, args);
  if (!r.ok) throw new Error(r.text);
  return JSON.parse(r.text);
}

const pipe = makePipeline(host);

// What Claude gets back: the full cut log (100+ lines) and the whole text of the draft only re-sent the context on
// every later call. Claude decided the words itself; it needs the numbers and the places to check by ear.
function brief(r) {
  const out = Object.assign({}, r);
  delete out.text;
  if (Array.isArray(out.log)) {
    const check = out.log.filter((l) => CHECK_RE.test(l));
    out.log = check.slice(0, 15);
    if (check.length > 15) out.log.push(`…и ещё ${check.length - 15} таких мест`);
  }
  return JSON.stringify(out);
}

// Кадр картинкой прямо в ответе инструмента (MCP image): Premiere пишет PNG не сразу, ждём файл; уменьшаем ffmpeg, чтобы не тратить контекст
async function frameImage(a) {
  const file = path.join(os.tmpdir(), 'clodexcut-frame-' + Date.now() + '.png').split('\\').join('/');
  const info = await host('frame', Object.assign({}, a, { file }));
  let size = -1;
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 250));
    const n = fs.existsSync(file) ? fs.statSync(file).size : 0;
    if (n > 0 && n === size) break;
    size = n;
  }
  if (!(size > 0)) throw new Error('Premiere не сохранил кадр (' + file + ')');
  let out = file;
  if (!a.full) {
    out = file.replace(/\.png$/, '-s.png');
    const big = Math.max(info.w || 1080, info.h || 1920) > 960;
    await new Promise((resolve) => require('child_process').execFile('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', file,
      '-vf', big ? 'scale=w=960:h=960:force_original_aspect_ratio=decrease' : 'null', '-y', out], { windowsHide: true }, () => resolve()));
    if (!fs.existsSync(out)) out = file;
  }
  const data = fs.readFileSync(out).toString('base64');
  if (out !== file) try { fs.unlinkSync(file); } catch (e) {}       // полный кадр не нужен, уменьшенный остаётся для Read
  try {                                                              // старые кадры (больше часа) убираем
    for (const f of fs.readdirSync(os.tmpdir())) if (/^clodexcut-frame-\d+/.test(f) && Date.now() - fs.statSync(path.join(os.tmpdir(), f)).mtimeMs > 3600e3)
      fs.unlinkSync(path.join(os.tmpdir(), f));
  } catch (e) {}
  return { content: [{ type: 'image', data, mimeType: 'image/png' },
    { type: 'text', text: JSON.stringify(Object.assign(info, { file: out })) }] };
}

// Ответ моста с кодами вместо русских букв (chkJ в host.jsx) раздувает ответ в ~6 раз: отдаём обычным текстом
function plain(text) {
  try { return JSON.stringify(JSON.parse(text)); } catch (e) { return text; }
}

async function runTool(name, a) {
  switch (name) {
    case 'premiere_remember_name': {   // 03.12: имя монтажёра для заданий нейросети (whoNote в js/main.js)
      const n = String(a.name || '').replace(/[\r\n"«»]/g, ' ').trim().slice(0, 40);
      if (!n) throw new Error('Пустое имя');
      const dir = require('path').join(require('os').homedir(), '.clodexcut'), f = require('path').join(dir, 'profile.json');
      let prof = {}; try { prof = JSON.parse(require('fs').readFileSync(f, 'utf8')) || {}; } catch (e) {}
      require('fs').mkdirSync(dir, { recursive: true });
      require('fs').writeFileSync(f, JSON.stringify(Object.assign(prof, { name: n })));
      return 'Запомнил: ' + n;
    }
    case 'premiere_cut_pauses': {
      const r = await pipe.cutPauses(a.sequence);
      delete r.checks;                    // кнопки «послушать» — для панели; Claude хватает строк check
      return JSON.stringify(r);
    }
    case 'premiere_transcript': return pipe.transcript(a.sequence);
    case 'premiere_build_draft': return brief(await pipe.buildDraft(a));
    case 'premiere_subtitles': return brief(await pipe.makeSubtitles(a));
    case 'premiere_zooms': return JSON.stringify(await pipe.addZooms(a.sequence, a.scale));
    case 'premiere_frame': return frameImage(a);
    default: {
      const r = await callPanel(name.replace(/^premiere_/, ''), a);
      if (!r.ok) throw new Error(plain(r.text));
      return plain(r.text);
    }
  }
}

// 02.12 монтаж монтажёра на Antigravity не порезался: agy иногда обнуляет вложенные аргументы (keep и fixes пришли null,
// пробой воспроизведено без Premiere), а строки доходят всегда. Для agy объекты и массивы объявляем JSON-строкой;
// строку на месте объекта/массива разбираем обратно для любого мозга (Gemini и сама иногда так шлёт)
const AGY = process.env.CHK_ENGINE === 'agy';
function propsOf(name) { const t = TOOLS.find((x) => x.name === name); return (t && t.inputSchema && t.inputSchema.properties) || {}; }
const deep = (s) => s && (s.type === 'array' || s.type === 'object');
function listTools() {
  if (!AGY) return TOOLS;
  return TOOLS.map((t) => {
    const p = (t.inputSchema && t.inputSchema.properties) || {}, q = {};
    for (const k in p) q[k] = deep(p[k]) ? { type: 'string', description: 'JSON-строкой (' + JSON.stringify(Object.assign({}, p[k], { description: undefined })) + '). ' + (p[k].description || '') } : p[k];
    return Object.assign({}, t, { inputSchema: Object.assign({}, t.inputSchema, { properties: q }) });
  });
}
function fixArgs(name, a) {
  const p = propsOf(name), t = TOOLS.find((x) => x.name === name), req = (t.inputSchema && t.inputSchema.required) || [];
  for (const k in a) {
    if (a[k] === null) { delete a[k]; continue; }
    if (typeof a[k] === 'string' && deep(p[k])) {
      try { a[k] = JSON.parse(a[k]); } catch (e) { throw new Error(k + ': не разобрал JSON (' + e.message + '). Передай ' + k + ' JSON-строкой без лишнего текста.'); }
    }
  }
  const miss = req.filter((k) => a[k] === undefined);
  if (miss.length) throw new Error('Пришло пустым: ' + miss.join(', ') + '. Ничего не изменено. Повтори вызов, передав ' + miss.join(', ') + ' JSON-строкой, например keep: "[[40,53],[63,82]]".');
  return a;
}

function send(msg) { process.stdout.write(JSON.stringify(msg) + '\n'); }

const rl = readline.createInterface({ input: process.stdin });
rl.on('line', async (line) => {
  let msg;
  try { msg = JSON.parse(line); } catch { return; }
  const { id, method, params } = msg;
  if (id === undefined) return; // notifications

  if (method === 'initialize') {
    send({ jsonrpc: '2.0', id, result: {
      protocolVersion: (params && params.protocolVersion) || '2024-11-05',
      capabilities: { tools: {} },
      serverInfo: { name: 'premiere', version: '0.2.0' },
    } });
  } else if (method === 'tools/list') {
    send({ jsonrpc: '2.0', id, result: { tools: listTools() } });
  } else if (method === 'tools/call') {
    const name = params && params.name;
    if (!TOOLS.some((t) => t.name === name)) {
      send({ jsonrpc: '2.0', id, error: { code: -32602, message: 'Unknown tool: ' + name } });
      return;
    }
    let text, isError = false;
    try {
      text = await runTool(name, fixArgs(name, params.arguments || {}));
    } catch (e) {
      text = String(e.message || e);
      isError = true;
    }
    if (text && typeof text === 'object' && text.content) send({ jsonrpc: '2.0', id, result: { content: text.content, isError } });   // картинка
    else send({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text }], isError } });
  } else if (method === 'ping') {
    send({ jsonrpc: '2.0', id, result: {} });
  } else {
    send({ jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found: ' + method } });
  }
});
