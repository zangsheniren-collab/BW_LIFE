/* ONE LIFE — BLOODWORLD life-flow engine v0.6.0
   Root-level project file. Automatic yearly life simulation with selectable 1–30x pace. */
(() => {
  'use strict';

  const D = window.BLOOD_AGE_DATA;
  const W = D.world;
  const ABILITIES = new Map(W.abilities.map(a => [a.id, a]));
  const ABILITY_DETAILS = new Map((window.BLOOD_AGE_ABILITY_DETAILS || []).map(a => [a.id, a]));
  const YEAR_REAL_MS = 180000; // 3 real minutes = 1 simulated year at 1x.
  const SAVE_KEY = 'oneLifeBloodworld_v051'; // Keep compatibility with v0.5.2 saves.
  const HISTORY_KEY = 'oneLifeBloodworldHistory_v051';
  const $ = id => document.getElementById(id);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const chance = p => Math.random() < p;
  const num = (v, digits = 0) => Number(v || 0).toFixed(digits);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const formatNumber = v => Number(v || 0).toLocaleString('ja-JP');

  const CITY_SHORT = { kikyo:'祈京', hikawa:'緋川', shikka:'漆花' };
  const CITY_TONES = { kikyo:'旧都のざわめき', hikawa:'港の潮風', shikka:'地下街の静けさ' };
  const STAGES = [
    {max:2,name:'乳幼児期',family:'家族に見守られながら育つ'},
    {max:5,name:'幼少期',family:'身近な人や場所を覚えていく'},
    {max:12,name:'学童期',family:'学びと遊びの中で世界が広がる'},
    {max:17,name:'思春期',family:'自分の得意なことや価値観を探す'},
    {max:24,name:'青年期',family:'自分の役割と居場所を見つける'},
    {max:39,name:'成人期',family:'仕事や人間関係を少しずつ築く'},
    {max:59,name:'壮年期',family:'積み重ねた経験が誰かを支える'},
    {max:74,name:'熟年期',family:'暮らしを整え、次の世代へ伝える'},
    {max:120,name:'老年期',family:'歩んできた日々を振り返る'}
  ];
  const FIRST = ['あおい','かなで','すず','いおり','なぎ','みなと','ゆき','れん','つむぎ','まこと','ひかり','しおり','いつき','こはく','りつ','さく','とわ','あさ','千景','澪','景','灯','紬','凛'];
  const FAMILY = ['水守','白鐘','雨宮','千歳','朝霧','月代','冬木','遠野','久遠','相沢','瀬奈','黒瀬','高瀬','森崎','風間','雪村','春日','小暮','花村','瀬戸'];
  const TRAITS = [
    ['好奇心旺盛','人懐っこい','柔軟'],['慎重','観察好き','忍耐強い'],['現実的','計画的','責任感'],
    ['穏やか','協調的','聞き上手'],['独立心','集中力','負けず嫌い'],['想像力','感受性','気配り'],
    ['行動的','切り替えが早い','楽観的'],['静か','思慮深い','記憶力']
  ];
  const BACKGROUND_EFFECTS = {
    ordinary:{supply:4,network:5,description:'大きな余裕はないが、近所との助け合いがある家庭。'},
    poor:{supply:-9,network:-4,description:'物資は限られている。工夫や小さな交換を身近に見て育つ。'},
    orphan:{supply:-12,network:-8,description:'共同体の保護のもとで育つ。早くから周囲の人々に支えられてきた。'},
    craft:{supply:3,network:1,description:'修理や記録など、手に職を持つ人がいる家庭。'},
    community:{supply:8,network:10,description:'複数の世帯が暮らしを支え合う共同体で育つ。'}
  };

  let life = null;
  let rafId = 0;
  let lastFrame = 0;
  let soundOn = true;
  let audioContext = null;
  let activeModal = false;
  let logLimit = 18;
  let abilityLimit = 20;
  let archiveLimit = 10;
  let archiveCurrent = [];
  let cinematicTimer = 0;
  let dangerActive = false;

  const rareEvents = W.rareEvents || W.events.filter(e => e.rare === true);
  const allDailyEvents = W.events.filter(e => e.important !== true && e.rare !== true && e.importance === 'daily');
  const mediumEventIds = new Set(allDailyEvents.filter((e, i) => i % 4 === 0).map(e => e.id));
  const mediumEvents = allDailyEvents.filter(e => mediumEventIds.has(e.id));
  const smallEvents = W.events.filter(e => e.important !== true && e.rare !== true && !mediumEventIds.has(e.id));
  const majorEvents = W.events.filter(e => e.important === true);

  function stageFor(age) { return STAGES.find(s => age <= s.max) || STAGES[STAGES.length - 1]; }
  function cityDef(id) { return W.cities.find(c => c.id === id) || W.cities[0]; }
  function districtDef(cityId, districtId) { return cityDef(cityId).districts.find(d => d.id === districtId) || cityDef(cityId).districts[0]; }
  function rankDef(id) { return W.ranks.find(r => r.id === id) || W.ranks[0]; }
  function bgDef(id) { return W.backgrounds.find(b => b.id === id) || W.backgrounds[0]; }
  function lifeDate(age) { return `${W.startYear + age}年 6月 6日`; }
  function rankRoll() {
    const total = W.ranks.reduce((s, r) => s + r.weight, 0);
    let n = Math.random() * total;
    for (const rank of W.ranks) { n -= rank.weight; if (n <= 0) return rank.id; }
    return 'slave';
  }
  function makeName() { return `${pick(FIRST)}・${pick(FAMILY)}`; }
  function makeFamilyMember(relation, age) {
    return { id:`family_${relation}_${Math.random().toString(36).slice(2,7)}`, name:makeName(), relation, age, alive:true, bond:rand(58,86), city:null, occupation:pick(['共同体の記録係','道具の修理手伝い','物資の管理','菜園の世話','港の仕分け','診療所の手伝い','案内役','交換所の世話']) };
  }
  function weightedAbilityPool(rank) {
    const limit = rank === 'lord' ? 99 : rank === 'dominant' ? 8 : rank === 'civil' ? 5 : 3;
    return W.abilities.filter(a => !a.innate && a.power <= limit);
  }

  function createLife() {
    const city = pick(W.cities);
    const district = pick(city.districts);
    const background = pick(W.backgrounds);
    const bgEffect = BACKGROUND_EFFECTS[background.id] || BACKGROUND_EFFECTS.ordinary;
    const rank = rankRoll();
    const breathEater = chance(0.035);
    const basePotential = rank === 'lord' ? 3 : rank === 'dominant' ? 2 : rank === 'civil' ? (chance(0.82) ? 1 : 0) : (chance(0.32) ? 1 : 0);
    const pool = weightedAbilityPool(rank);
    const potential = [];
    while (potential.length < basePotential && pool.length) {
      const selected = pick(pool);
      if (!potential.some(a => a.id === selected.id)) potential.push(selected);
    }
    const members = [];
    const orphan = background.id === 'orphan' || chance(0.035);
    if (orphan) {
      members.push(makeFamilyMember('保護者', rand(28, 52)));
      members[0].occupation = pick(['共同体の世話役','記録係','診療所の手伝い','住居区の管理人']);
    } else {
      members.push(makeFamilyMember('母', rand(22, 39)));
      members.push(makeFamilyMember('父', rand(23, 42)));
      if (chance(0.22)) members.push(makeFamilyMember('祖父母', rand(55, 73)));
    }
    members.forEach(m => { m.city = city.id; });
    const lifespanBase = rand(69, 91) + (background.id === 'community' ? 2 : 0) + (background.id === 'poor' ? -3 : 0);
    const supplySecurity = clamp(rand(54, 78) + bgEffect.supply, 24, 94);
    const player = {
      id:`person_${Date.now()}_${Math.random().toString(36).slice(2,8)}`,
      name:makeName(), gender:pick(['女性','男性','その他']), age:0,
      rank, city:city.id, district:district.id, background:background.id,
      health:rand(86,100), magic:rand(70,91), maxMagic:100, mood:rand(58,78), fatigue:rand(0,8),
      supplySecurity, breathEater, magicEfficiency:rand(88,116)/100, lifeDrain:7.2,
      bloodMagicType:pick(['安定循環型','蓄積型','回復型','高容量型','感応型']),
      lifeExpectancy:clamp(lifespanBase,62,98), potentialAbilities:potential.map(a=>a.id), abilities:[],
      traits:pick(TRAITS).slice(), skills:{focus:rand(1,4),social:rand(1,4),craft:rand(1,4),care:rand(1,4),perception:rand(1,4),resilience:rand(1,4),knowledge:rand(1,4)},
      bonds:rand(50,72), independence:rand(5,15), reputation:rand(0,4),
      familyBackground:background.name, homeCity:city.id, homeDistrict:district.id,
      connections:[], inventory:{sealed_reserve:rand(1,3),simple_meal:rand(2,5),clean_water:rand(2,5),notebook:1},
      familyBond:rand(58,80), hiddenTemperament:pick(['人との縁を大切にする','新しい場所に惹かれる','静かな暮らしを好む','決めたことを続ける','自分の目で確かめたい'])
    };
    if (breathEater) {
      player.abilities.push({id:'air_breath',level:1,xp:0,mastery:4,innate:true});
      player.traits.push('息喰い');
    }
    const npcStates = {};
    W.npcs.forEach(n => { npcStates[n.id] = {age:n.age,city:n.city,district:n.district,affinity:n.affinity||0,trust:n.trust||0,caution:n.caution||0,alive:true,met:false}; });
    const initialYear = W.startYear;
    const fresh = {
      version:'0.6.0', id:player.id, createdAt:Date.now(), age:0, year:initialYear, progressMs:0, speed:1, abilityAwakeningAges:potential.map((_,i)=>6+i*6), abilityAwakeningIndex:0,
      running:true, alive:true, player, family:{members,background:background.id,description:bgEffect.description,homeCity:city.id},
      world:{cityTension:{kikyo:rand(22,40),hikawa:rand(12,32),shikka:rand(36,55)},marketSupply:rand(48,66),cityMood:{kikyo:58,hikawa:67,shikka:46},storyProgress:{},arcNextAge:{},storyChoices:{},flags:{},populationShift:0,npcStates},
      seenEvents:[], completedEvents:[], completedStoryArcs:[], milestoneSeen:[], log:[], pendingEvent:null,
      stats:{years:0,smallEvents:0,mediumEvents:0,majorEvents:0,rareEvents:0,choices:0,relationships:0,abilityAwakenings:0},
      settings:{sound:true}, endCause:null, lastChatterId:null
    };
    addLogTo(fresh, '誕生', `${player.name}は${city.name}の${district.name}で生まれた。血の飢えが始まって十五年。街には崩壊前の名残と、新しい暮らしの習慣が同居している。`, 'birth');
    addLogTo(fresh, '家族の記録', `${members.map(m=>`${m.relation}：${m.name}`).join(' / ')}。${bgEffect.description}`, 'family');
    addLogTo(fresh, '世界のカルテ', `ランクは${rankDef(rank).name}。${breathEater?'息喰いの体質が確認された。空気中の魔力で生命維持分を補えるが、能力使用分は別に必要となる。':'通常の体質。生命維持には周囲の魔力供給環境が関わる。'}`, 'world');
    return fresh;
  }

  function addLogTo(target, title, text, type='life') {
    target.log.unshift({id:`log_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,age:target.age,year:target.year,title,text,type});
    if (target.log.length > 1800) target.log.length = 1800;
  }
  function addLog(title,text,type='life') { if (life) addLogTo(life,title,text,type); }

  // ---------- audio feedback: synthesized locally, no external media ----------
  function ensureAudio() {
    if (audioContext) return audioContext;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try { audioContext = new Ctx(); } catch { return null; }
    return audioContext;
  }
  function tone(freq, start, duration, volume, wave='sine') {
    const ctx = ensureAudio(); if (!ctx || !soundOn) return;
    const osc = ctx.createOscillator(); const gain = ctx.createGain();
    osc.type = wave; osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002,volume), ctx.currentTime + start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
    osc.connect(gain); gain.connect(ctx.destination); osc.start(ctx.currentTime + start); osc.stop(ctx.currentTime + start + duration + 0.04);
  }
  function sfx(kind) {
    if (!soundOn) return;
    if (kind === 'year') { tone(392,0,.11,.025,'triangle'); tone(523,.09,.13,.018,'sine'); }
    if (kind === 'medium') { tone(440,0,.19,.035,'triangle'); tone(587,.12,.25,.025,'sine'); }
    if (kind === 'major') { tone(196,0,.42,.04,'triangle'); tone(293,.12,.5,.032,'sine'); tone(392,.3,.54,.025,'sine'); }
    if (kind === 'rare') { tone(174,0,.55,.055,'sawtooth'); tone(261,.18,.52,.04,'triangle'); tone(392,.42,.68,.035,'sine'); }
    if (kind === 'legendary' || kind === 'lord') { tone(82,0,.72,.065,'sawtooth'); tone(164,.15,.7,.055,'triangle'); tone(246,.42,.8,.05,'sine'); tone(330,.72,.95,.04,'sine'); }
    if (kind === 'warning') { tone(740,0,.14,.035,'square'); tone(520,.2,.14,.035,'square'); tone(740,.4,.14,.035,'square'); }
    if (kind === 'choice') { tone(523,0,.1,.03,'sine'); tone(784,.08,.15,.022,'triangle'); }
    if (kind === 'end') { tone(440,0,.25,.025,'sine'); tone(330,.2,.35,.019,'sine'); tone(220,.48,.55,.015,'sine'); }
  }
  function triggerCinematicFX(kind, title, subtitle) {
    const fx = $('cinematic-fx');
    if (!fx) return;
    clearTimeout(cinematicTimer);
    const theme = ['lord_birth','rare','legendary','danger'].includes(kind) ? kind : 'rare';
    fx.className = `cinematic-fx fx-${theme}`;
    $('fx-code').textContent = theme === 'lord_birth' ? 'WORLD RANK ALERT / 0001' : theme === 'legendary' ? 'WORLD ANOMALY / LEVEL Ω' : theme === 'danger' ? 'DANGER SIGNAL / CRITICAL' : 'RARE EVENT / DETECTED';
    $('fx-level').textContent = theme === 'lord_birth' ? 'HIGHEST RANK PRESENCE' : theme === 'legendary' ? 'LEGENDARY PHENOMENON' : theme === 'danger' ? 'ENVIRONMENTAL WARNING' : 'UNUSUAL EVENT';
    $('fx-alert').textContent = theme === 'lord_birth' ? 'WARNING — A LORD HAS BEEN BORN' : theme === 'legendary' ? 'WORLD ANOMALY — EXTREMELY RARE' : theme === 'danger' ? 'WARNING — DANGER SIGNAL' : 'NOTICE — RARE PHENOMENON';
    $('fx-title').textContent = title || (theme === 'lord_birth' ? 'ロードの誕生' : '世界に異常を検知');
    $('fx-subtitle').textContent = subtitle || (theme === 'lord_birth' ? '極めて希少な最上位者の誕生を確認。周辺環境の警戒レベルを引き上げます。' : '記録されていない変化が発生した。');
    $('fx-coordinate').textContent = life ? `${CITY_SHORT[life.player.city]} / WORLD WATCH` : '祈京・緋川・漆花 / WORLD WATCH';
    fx.classList.remove('hidden');
    void fx.offsetWidth;
    fx.classList.add('active');
    sfx(theme === 'lord_birth' ? 'lord' : theme === 'legendary' ? 'legendary' : theme === 'danger' ? 'warning' : 'rare');
    const duration = theme === 'lord_birth' ? 5100 : theme === 'legendary' ? 4500 : 3500;
    cinematicTimer = setTimeout(() => { fx.classList.remove('active'); fx.classList.add('hidden'); }, duration);
  }

  function toggleSound() { soundOn = !soundOn; if (life) life.settings.sound = soundOn; renderSoundButton(); saveLife(); if (soundOn) sfx('choice'); }
  function renderSoundButton() { if ($('sound-icon')) $('sound-icon').textContent = soundOn ? '♫' : '♪'; if ($('sound-label')) $('sound-label').textContent = soundOn ? '音 ON' : '音 OFF'; $('sound-toggle')?.classList.toggle('muted-sound',!soundOn); }

  // ---------- storage ----------
  function saveLife() {
    if (!life) return false;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({savedAt:Date.now(),life})); return true; }
    catch (error) { console.warn('save failed',error); toast('保存できなかった。端末の空き容量を確認してほしい。',true); return false; }
  }
  function readSave() {
    try { const raw=localStorage.getItem(SAVE_KEY); if (!raw) return null; const parsed=JSON.parse(raw); return parsed && parsed.life ? parsed.life : null; }
    catch { return null; }
  }
  function loadLife() {
    const candidate=readSave();
    if (!candidate || !candidate.player || !Array.isArray(candidate.log)) { toast('続きから再開できる人生が見つからない。',true); return false; }
    life = candidate;
    life.stats ||= {}; life.stats.rareEvents ||= 0; life.stats.smallEvents ||= 0; life.stats.mediumEvents ||= 0; life.stats.majorEvents ||= 0;
    life.running = false; // Resume manually after loading; no offline time is counted.
    life.pendingEvent ||= null; life.speed = clamp(Number(life.speed)||1,1,30); life.progressMs = clamp(Number(life.progressMs)||0,0,YEAR_REAL_MS-1);
    life.player.age = life.age;
    soundOn = life.settings?.sound !== false;
    showScreen('game-screen'); showView('life'); renderAll();
    if (life.pendingEvent) openChoiceEvent(life.pendingEvent,true);
    else toast('人生の続きを読み込んだ。一時停止中。');
    lastFrame = performance.now(); startTicker();
    return true;
  }
  function exportLife() {
    if (!life) return;
    const blob = new Blob([JSON.stringify({format:'ONE_LIFE_BLOODWORLD',version:'0.6.0',exportedAt:new Date().toISOString(),life},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=`ONE_LIFE_${life.player.name}_${life.age}歳.json`; a.click(); URL.revokeObjectURL(url); toast('人生データを書き出した。');
  }
  function storeHistory() {
    if (!life) return;
    try {
      const old=JSON.parse(localStorage.getItem(HISTORY_KEY)||'[]');
      const entry={id:life.id,name:life.player.name,age:life.age,rank:life.player.rank,city:life.player.city,background:life.player.background,breathEater:life.player.breathEater,cause:life.endCause||'記録終了',years:life.stats.years,choices:life.stats.choices,major:life.stats.majorEvents,rare:life.stats.rareEvents||0,endedAt:Date.now(),lastLines:life.log.slice(0,20)};
      const filtered=old.filter(x=>x.id!==entry.id); filtered.unshift(entry); localStorage.setItem(HISTORY_KEY,JSON.stringify(filtered.slice(0,50)));
    } catch {}
  }

  // ---------- life simulation ----------
  function startTicker() {
    if (rafId) cancelAnimationFrame(rafId);
    lastFrame = performance.now();
    const frame = now => {
      if (life && life.alive && life.running && !life.pendingEvent) {
        const delta = Math.min(1000,Math.max(0,now-lastFrame));
        life.progressMs += delta * life.speed;
        let guard=0;
        while (life.progressMs >= YEAR_REAL_MS && life.running && !life.pendingEvent && life.alive && guard < 8) {
          life.progressMs -= YEAR_REAL_MS; processYear(); guard++;
        }
        renderProgress();
      }
      lastFrame = now;
      rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);
  }
  function setRunning(value) {
    if (!life || !life.alive || life.pendingEvent) return;
    life.running = !!value; lastFrame = performance.now(); renderRunControls(); saveLife();
    if (life.running) sfx('choice');
  }
  function setSpeed(value) {
    if (!life) return;
    life.speed = clamp(Math.round(Number(value)||1),1,30); renderRunControls(); saveLife();
  }
  function renderRunControls() {
    if (!life) return;
    $('speed-slider').value = String(life.speed); $('speed-value').textContent = String(life.speed);
    $('rate-label').textContent = `${life.speed}倍速`;
    $('rate-description').textContent = life.speed === 1 ? '3分で1年' : `${(180/life.speed).toFixed(life.speed%1?1:0)}秒で1年`;
    document.querySelectorAll('.speed-chip').forEach(b=>b.classList.toggle('selected',Number(b.dataset.speed)===life.speed));
    const paused = !life.running || !!life.pendingEvent;
    $('pause-icon').textContent = paused ? '▶' : 'Ⅱ';
    $('pause-label').textContent = paused ? '再開する' : '一時停止';
    $('pause-toggle').classList.toggle('is-paused',paused);
  }
  function renderProgress() {
    if (!life) return;
    const pct = clamp(life.progressMs/YEAR_REAL_MS*100,0,100);
    $('year-progress-bar').style.width = `${pct}%`;
    $('year-progress-percent').textContent = `${Math.floor(pct)}%`;
    $('year-progress-text').textContent = `次の誕生日まで · ${life.running?'自動進行中':'一時停止中'}`;
  }
  function currentChatter() {
    const city=life?.player.city; const district=life?.player.district;
    let pool=(W.chatter||[]).filter(c=>c.city===city && c.district===district);
    if (!pool.length) pool=(W.chatter||[]).filter(c=>c.city===city);
    if (!pool.length) pool=W.chatter||[];
    return pick(pool);
  }
  function showChatter() {
    if (!life) return;
    const c=currentChatter(); life.lastChatterId=c.id;
    $('ambient-chatter').textContent=`${c.speaker}「${c.text.replace(/^「|」$/g,'')}」`;
    sfx('choice');
  }
  function currentArchivePool() {
    const city=life?.player.city;
    return (W.archive||[]).filter(a=>a.city===city);
  }

  function yearNarrative(age) {
    const p=life.player; const family=life.family.members.find(m=>m.alive);
    const adult=family?.name || '身近な人';
    const city=cityDef(p.city).name;
    const templates = age<=2 ? [
      `${adult}は、あなたが落ち着く音や時間を少しずつ覚えていった。小さな変化が、家族にとって大きな出来事だった。`,
      `家の中にあなたのための場所ができた。窓からは${city}の生活音が聞こえ、遠くでは誰かが今日の交換品を並べている。`,
      `季節がひとつ巡った。あなたはまだ街の事情を知らない。ただ、身近な人の声やぬくもりを頼りに過ごしている。`
    ] : age<=5 ? [
      `近所の人が、あなたの好きな遊びを覚えてくれた。大人たちの話の意味は分からなくても、街には多くの人がいると知り始めた。`,
      `古い紙片に絵を描いた。うまく描けたかどうかより、誰かがそれを大切に壁へ貼ってくれたことが嬉しかった。`,
      `${city}の小さな広場で、同じくらいの年齢の子どもと過ごす時間が増えた。名前を呼び合うことが、日々の楽しみになっている。`
    ] : age<=12 ? [
      `学びの場で文字や数、街の歴史を教わった。先生は「分からないことを分からないままにしておくのも、記録の始まりだ」と話した。`,
      `友人と小さな約束をした。翌日には忘れてしまいそうな約束でも、守ろうとすることが信頼につながると知った。`,
      `共同体の手伝いをする機会が増えた。道具を元の場所に戻すことや、使った物資を記録することも大切な仕事だ。`
    ] : age<=17 ? [
      `周囲の人々と自分を比べることが増えた。得意なことも、苦手なことも少しずつ見えてきた。`,
      `能力の兆候について、身近な大人と話をした。強さだけではなく、どんな場面で役立ち、どんな制約があるのかを知る必要がある。`,
      `同年代の友人たちと、将来どこで暮らしたいかを話した。答えはまだ一つに決まらない。`
    ] : age<=24 ? [
      `自分の役割を探す一年だった。仕事を覚えたり、誰かの手伝いをしたり、暮らしを自分で整える時間が増えていく。`,
      `共同体の集まりで、街の供給状況や住民の予定を聞いた。大きな決断より、毎日の小さな協力が生活を支えている。`,
      `新しい知り合いができた。相手の考え方は自分と違うが、同じ場所で暮らす人として知っておきたいと思った。`
    ] : age<=39 ? [
      `仕事や人間関係の積み重ねが、暮らしの形を作っていく。少し遠回りをしても、自分に合ったやり方を探した。`,
      `住む場所や働き方について考える機会があった。街の変化に合わせるのか、慣れた環境を守るのか、答えは簡単ではない。`,
      `昔の知り合いと再会した。互いに変わったところもあるが、覚えている話題は意外と小さなことだった。`
    ] : age<=59 ? [
      `これまでに身につけた知識を、若い住民へ伝える機会が増えた。教えることで、自分が忘れていたことにも気づく。`,
      `共同体の役割が少しずつ変わった。前に出るより、仕組みを整えたり、困っている人の相談に乗ったりする時間が増えている。`,
      `街の見慣れた景色に、小さな変化が積み重なっている。昔の記録と見比べると、時代が確かに進んだことが分かる。`
    ] : age<=74 ? [
      `無理をしない暮らし方を意識するようになった。長く続けてきた習慣を見直し、身近な人と過ごす時間を大切にした。`,
      `若い人から、昔の街や人々について質問された。覚えていることを話し、曖昧な部分は曖昧だと伝えた。`,
      `古い道具や記録を整理した。自分にとっては当たり前のものでも、次の世代には新しい発見になるかもしれない。`
    ] : [
      `身体の変化に合わせて日々の予定を調整した。長い年月の中で出会った人や場所の記憶が、静かに心に浮かぶ。`,
      `家族や友人と昔の出来事を話した。覚えていることが少しずつ違っていて、その違いもまた大切な記録になった。`,
      `街の一角で、あなたのことを知る人が昔話をしていた。名前が誰かの記憶に残っていることを、穏やかに受け止めた。`
    ];
    return pick(templates);
  }

  function updatePersonalConnections() {
    const p=life.player;
    if (!Array.isArray(p.connections)) p.connections=[];
    const known=new Set(p.connections.map(x=>x.npcId));
    const available=W.npcs.filter(n=>{
      const state=life.world.npcStates[n.id];
      return state && state.alive && state.city===p.city && !known.has(n.id);
    });
    // Meeting people is part of the background simulation, not a menu action.
    if (available.length && chance(0.19)) {
      const npc=pick(available); const state=life.world.npcStates[npc.id];
      state.met=true; state.affinity=clamp(state.affinity+rand(1,3),-10,10); state.trust=clamp(state.trust+rand(0,2),-10,10);
      p.connections.unshift({npcId:npc.id,firstMetAge:life.age,lastMetAge:life.age,bond:rand(24,48),status:'顔見知り'});
      if (p.connections.length>80) p.connections.length=80;
      life.stats.relationships++;
      addLog('街での出会い',`${npc.name}と知り合った。${npc.job}をしている人で、${npc.personality}。何気ない挨拶から、街に新しい縁ができた。`,'world');
    }
    p.connections.forEach(link=>{
      const npc=W.npcs.find(n=>n.id===link.npcId); const state=npc&&life.world.npcStates[npc.id];
      if (!npc || !state || !state.alive) { link.status='故人'; link.bond=clamp(link.bond-1,0,100); return; }
      if (state.city===p.city) {
        link.bond=clamp(link.bond+rand(-1,2)+(state.affinity>3?0.4:0),0,100);
        if (state.district===p.district) link.lastMetAge=life.age;
      } else {
        link.bond=clamp(link.bond+rand(-2,0),0,100);
      }
      link.status=link.bond>=76?'親しい知人':link.bond>=48?'知り合い':'顔見知り';
    });
  }

  function updateYearStats() {
    const p=life.player; const age=life.age;
    const bg=BACKGROUND_EFFECTS[p.background]||BACKGROUND_EFFECTS.ordinary;
    const familyAlive=life.family.members.some(m=>m.alive);
    const cityBonus=p.city==='hikawa'?0.35:p.city==='shikka'?-0.25:0;
    const annualNeed=7.2+Math.max(0,age-58)*0.055;
    const ambientMagic=0.28; // 微量の大気中魔力。通常体質では生命維持の主供給源にならない。
    const sharedSupply=3.0+p.supplySecurity*0.052+(familyAlive?0.6:-0.4)+cityBonus;
    const supply=p.breathEater?annualNeed+0.35:(ambientMagic+sharedSupply)*p.magicEfficiency;
    const magicDelta=supply-annualNeed;
    p.magic=clamp(p.magic+magicDelta,0,p.maxMagic);
    if (magicDelta < -0.4) p.health=clamp(p.health-0.5,0,100);
    else if (magicDelta > 0.2 && p.health<99 && p.magic>45) p.health=clamp(p.health+0.25,0,100);

    const ageWear=age>55?(age-55)*0.018:0.02;
    const supportMood=familyAlive?0.35:0;
    p.health=clamp(p.health+rand(-12,8)/10-ageWear+(p.supplySecurity>70?0.25:0),0,100);
    p.mood=clamp(p.mood+rand(-28,25)/10+supportMood+(p.bonds>65?0.25:0),0,100);
    p.fatigue=clamp(p.fatigue+rand(-20,35)/10+(age>60?0.4:0),0,100);
    p.supplySecurity=clamp(p.supplySecurity+rand(-12,10)/10+(familyAlive?0.15:0)+(p.reputation>50?0.15:0),0,100);
    p.bonds=clamp(p.bonds+rand(-10,12)/10+(familyAlive?0.25:0),0,100);
    Object.keys(p.skills).forEach(key=>{ if (chance(0.52)) p.skills[key]=clamp(p.skills[key]+rand(0,2),0,100); });

    // The character uses abilities autonomously. Stronger powers consume more magic.
    const abilitySkill={body:'resilience',matter:'craft',energy:'focus',mind:'social',sense:'perception',space:'knowledge',special:'knowledge'};
    for (const owned of p.abilities) {
      const def=ABILITIES.get(owned.id); if (!def || def.innate) continue;
      const detail=ABILITY_DETAILS.get(owned.id); if (!detail) continue;
      const rate=Number(detail.growthRate ?? def.growth ?? 1);
      owned.usageCount=Number(owned.usageCount||0); owned.totalMagicCost=Number(owned.totalMagicCost||0);
      if (chance(0.34)) {
        owned.xp=(owned.xp||0)+rand(1,3)*rate;
        owned.mastery=clamp((owned.mastery||0)+rand(0,1)*rate,0,100);
      }
      const fatiguePenalty=p.fatigue/100*0.08;
      const useChance=clamp(0.09+(p.skills.focus/100)*0.12+(detail.type==='sense'?0.035:0)-fatiguePenalty,0.045,0.27);
      if (chance(useChance)) {
        const baseCost=Number(detail.baseCost||def.cost||1);
        const power=Number(detail.power||def.power||1);
        const rawCost=baseCost*(0.10+power*0.03);
        const cost=Math.max(0.35,rawCost*(1-clamp((owned.mastery||0)*0.003,0,0.3)));
        if (p.magic>cost+6) {
          p.magic=clamp(p.magic-cost,0,p.maxMagic);
          owned.usageCount++;
          owned.totalMagicCost+=cost;
          owned.xp=(owned.xp||0)+rand(2,5)*rate;
          owned.mastery=clamp((owned.mastery||0)+rand(1,3)*rate,0,100);
          const trained=abilitySkill[detail.type]||'knowledge';
          if (chance(0.22)) p.skills[trained]=clamp(p.skills[trained]+1,0,100);
          if (chance(0.045)) addLog('能力の使用記録',`${def.name}を日常の中で使った。基礎消費と強度に応じて${cost.toFixed(1)}MPを使用し、扱い方への理解が少し深まった。`,'ability');
        }
      }
      owned.level=clamp(1+Math.floor((owned.mastery||0)/25),1,5);
    }

    // Family members and named NPCs continue to live independently.
    life.family.members.forEach(member=>{
      if (!member.alive) return;
      member.age += 1;
      member.bond=clamp(member.bond+rand(-3,3),0,100);
      const familyRisk=member.age<65?0.001:member.age<80?0.012+(member.age-65)*0.002:0.06+(member.age-80)*0.025;
      if (chance(familyRisk)) {
        member.alive=false;
        addLog('家族の知らせ',`${member.name}が長い人生を終えた。ともに過ごした時間は、あなたの記憶に残っている。`,'family');
        p.familyBond=clamp(p.familyBond-5,0,100);
      }
    });
    W.npcs.forEach(n=>{
      const state=life.world.npcStates[n.id]; if (!state || !state.alive) return;
      state.age += 1;
      if (chance(0.025)) {
        const c=cityDef(state.city); if(c.districts.length>1) state.district=pick(c.districts).id;
      }
      if (chance(0.004)) state.city=pick(W.cities).id;
      state.affinity=clamp(state.affinity+rand(-1,1),-10,10);
      if (state.age>86 && chance(0.025+(state.age-86)*0.012)) {
        state.alive=false;
        if (n.important) addLog('街の人物の記録',`${n.name}の訃報が届いた。街で過ごした年月を覚えている人々が、静かにその話をしていた。`,'world');
      }
    });
    updatePersonalConnections();
    Object.keys(life.world.cityTension).forEach(key=>{
      life.world.cityTension[key]=clamp(life.world.cityTension[key]+rand(-2,2),0,100);
      life.world.cityMood[key]=clamp(life.world.cityMood[key]+rand(-2,2),0,100);
    });
    life.world.marketSupply=clamp(life.world.marketSupply+rand(-2,2),0,100);
  }

  function awakenAbility() {
    const p=life.player;
    const schedule=life.abilityAwakeningAges || (life.abilityAwakeningAges=(p.potentialAbilities||[]).map((_,i)=>6+i*6));
    const index=Number(life.abilityAwakeningIndex||0);
    if (index>=schedule.length || !p.potentialAbilities?.length || life.age<schedule[index]) return;
    const nextId=p.potentialAbilities.shift();
    life.abilityAwakeningIndex=index+1;
    if (!nextId || p.abilities.some(a=>a.id===nextId)) return;
    const def=ABILITIES.get(nextId); if (!def) return;
    p.abilities.push({id:nextId,level:1,xp:0,mastery:rand(2,12),innate:false});
    life.stats.abilityAwakenings++;
    addLog('能力の目覚め',`${def.name}の兆候が現れた。まだ扱い方は分からないが、日々の経験とともに発動条件・消費・制約が少しずつ分かっていく。`,'ability');
    sfx('medium');
  }

  function milestoneEvent(age) {
    const map={
      6:{title:'学びの場所',body:'あなたが少し大きくなり、文字や数、街の歴史を学ぶ場所を決める時期が来た。学びの場は一つではない。',choices:[
        ['共同体の学び舎へ通う','knowledge','さまざまな子どもと学ぶ時間が始まった。','知識と社交が伸びやすくなる。'],
        ['家族や近所の人から学ぶ','family','身近な大人たちが、暮らしの知恵を教えてくれる。','家族との縁と生活知識が深まる。'],
        ['手仕事の場で経験を積む','craft','道具や素材に触れながら、実際の仕事を見て覚える。','実務技能が伸びやすくなる。'],
        ['いろいろな場所を見て回る','curiosity','街の施設や掲示板を訪れ、興味の幅を広げる。','好奇心と観察力が育つ。']
      ]},
      12:{title:'魔力適性の記録',body:'能力の兆候が見つかる年齢になった。力の強さだけでなく、魔力消費や発動条件、制約を理解することが大切だと説明された。',choices:[
        ['基礎訓練を続ける','focus','小さな作用を繰り返し、再現性を重視することにした。','能力の制御と習熟が安定する。'],
        ['記録を読み、性質を調べる','knowledge','古い記録と現在の観察を照らし合わせることにした。','知識と能力理解が伸びる。'],
        ['周囲の人と一緒に学ぶ','social','経験者や同年代の人と、互いの気づきを共有する。','人間関係と協調性が深まる。'],
        ['急がず、自分の状態を観察する','calm','すぐに結果を求めず、体調や魔力の変化を見守ることにした。','精神状態と自己理解が整う。']
      ]},
      18:{title:'これからの居場所',body:'子どもとして扱われる時間が終わり、自分の役割について考える時期が来た。街には多くの仕事や共同体があり、どの道も一つの人生につながっている。',choices:[
        ['修理やものづくりを学ぶ','craft','道具を直し、残された設備を長く使う仕事を選んだ。','実務技能と生活の安定が伸びる。'],
        ['記録や情報の整理に関わる','knowledge','街の記録を集め、確かな情報を次の人へ渡す道を選んだ。','知識と評判が育つ。'],
        ['人を支える仕事を選ぶ','support','診療所や共同体で、人々の日々を支える役割を担う。','人との縁と供給環境が安定する。'],
        ['新しい都市で暮らしてみる','travel','これまでとは違う街へ移り、別の暮らし方を知ることにした。','独立心と経験が伸び、居住地が変わる。']
      ]},
      25:{title:'暮らしの形',body:'自分の暮らしをどう組み立てるか、改めて考える機会が訪れた。安定を重視するか、経験を広げるか、人との縁を大切にするか。',choices:[
        ['共同体に深く関わる','support','役割を引き受け、周囲と支え合う暮らしを選んだ。','供給環境と信頼が高まりやすい。'],
        ['仕事の専門性を高める','career','一つの仕事を続け、任せてもらえる範囲を広げることにした。','技能と社会的な評価が伸びる。'],
        ['都市を移り、経験を広げる','travel','新しい場所での暮らしに挑戦することにした。','新たな人間関係と経験を得る。'],
        ['身近な人との時間を優先する','family','家族や友人と過ごす時間を大切にし、生活の基盤を整える。','家族との縁と精神状態が安定する。']
      ]},
      40:{title:'積み重ねたもの',body:'これまでの年月で身につけたことを、どのように生かすか考える時期になった。あなたの経験を必要としている人もいる。',choices:[
        ['後進を育てる','knowledge','知っていることを次の世代へ伝える役割を担う。','知識と人望が伸びる。'],
        ['共同体の仕組みを整える','support','物資や情報が行き渡るよう、運営を支えることにした。','供給環境と地域への信頼が伸びる。'],
        ['自分の技術をさらに磨く','craft','今も学べることがあると考え、技術を深める。','技能と能力習熟が伸びる。'],
        ['新しい生活を始める','curiosity','慣れた場所を離れ、新しい役割や景色を探す。','独立心と精神的な充実が伸びる。']
      ]},
      60:{title:'次の世代へ',body:'長い年月を歩んできた。今の自分にできること、これから残したいことを考える節目が訪れた。',choices:[
        ['若い人の相談役になる','support','困ったときに声をかけてもらえる存在でありたいと思った。','人との縁と地域の信頼が深まる。'],
        ['記録を整理して残す','record','経験や街の変化を、後から読める形にまとめることにした。','知識と人生記録が充実する。'],
        ['身近な人と穏やかに暮らす','family','大きな役割より、日々のつながりを大切にする。','精神状態と家族との縁が整う。'],
        ['残りの時間で旅をする','travel','まだ訪れていない場所を見てみることにした。','新しい景色と経験が増える。']
      ]},
      75:{title:'人生を振り返る',body:'多くの季節が過ぎた。これからの時間をどう過ごすか、あなた自身の気持ちを確かめる機会が訪れた。',choices:[
        ['家族や友人と過ごす','family','身近な人と昔の話をしながら過ごすことにした。','関係の記録が深まる。'],
        ['自分の経験を語り継ぐ','record','うまくいったことも、分からなかったことも記録に残す。','人生の記録と知識が増える。'],
        ['静かな日々を大切にする','calm','無理をせず、慣れ親しんだ場所で過ごすことにした。','精神状態が落ち着く。'],
        ['最後まで新しいことを学ぶ','knowledge','年齢に関係なく、知らないことを知る楽しみを選んだ。','知識と好奇心が伸びる。']
      ]}
    };
    const m=map[age]; if (!m || life.milestoneSeen.includes(age)) return null;
    return {id:`milestone_age_${age}`,tier:'medium',kind:'milestone',title:m.title,text:m.body,city:life.player.city,district:life.player.district,choices:m.choices.map((c,i)=>({label:c[0],effect:c[1],result:c[2],detail:c[3],choiceId:`m${age}_${i}`})),milestoneAge:age};
  }

  function fourChoices(event, tier) {
    if (event.rare === true && Array.isArray(event.choices) && event.choices.length === 4) {
      return event.choices.map((choice,i)=>({...choice,choiceId:choice.choiceId||`${event.id}_choice_${i+1}`,detail:choice.detail||'この判断は、世界の記録と今後の人生に影響する。'}));
    }
    const original=(event.choices||[]).slice(0,2).map((choice,i)=>({...choice,choiceId:choice.choiceId||`original_${i}`}));
    while(original.length<2) original.push({label:'落ち着いて様子を見る',effect:'calm',result:'状況を急がずに見守ることにした。',choiceId:`fallback_${original.length}`});
    const added=tier==='major' ? [
      {label:'立場の違う人々を仲介し、合意点を探す',effect:'mediate',result:`${event.title}について、関係者それぞれの事情を聞き、互いに受け入れられる点を探した。街の緊張を和らげるきっかけになった。`,detail:'個人の利益だけでなく、地域全体の関係を整える。',choiceId:'mediate'},
      {label:'一度きりで終わらない、共有の仕組みを作る',effect:'community',result:'その場の問題だけを片づけるのではなく、次に同じことが起きたときも続けられる仕組みを残した。',detail:'暮らしの基盤・物資の共有・長期的な協力を重視する。',choiceId:'community'}
    ] : [
      {label:'もう少し話を聞き、確かな部分を整理する',effect:'observe',result:'急がずに話を聞き、分かったことと分からないことを分けて記録した。',detail:'情報や理解を優先する。',choiceId:'listen_more'},
      {label:'身近な人と一緒に、できる範囲で支える',effect:'support',result:'一人で抱えず、身近な人とできることを分担した。小さな協力が安心につながった。',detail:'人との縁と生活の安定を優先する。',choiceId:'share_load'}
    ];
    const out=[...original,...added];
    return out.slice(0,4).map((c,i)=>({...c,detail:c.detail||`この選択は、${tier==='major'?'今後の物語や人間関係':'日々の暮らし'}に影響する。`}));
  }

  function eventForLife(event,tier) {
    const copy={...event,tier,kind:tier==='major'?'major':'medium'};
    if ((tier==='major' || tier==='rare') && event.city && event.city!==life.player.city) copy.remote=true;
    copy.choices=fourChoices(event,tier);
    return copy;
  }
  function eligibleMajorEvents() {
    const age=life.age;
    return majorEvents.filter(e=>{
      if (life.seenEvents.includes(e.id)) return false;
      const progress=life.world.storyProgress[e.arcId]||0;
      const nextChapter=progress+1;
      if (e.chapter!==nextChapter) return false;
      if (age < (life.world.arcNextAge[e.arcId]||8)) return false;
      return true;
    });
  }
  function chooseMajorEvent() {
    const eligible=eligibleMajorEvents();
    const local=eligible.filter(e=>e.city===life.player.city);
    return pick(local.length?local:eligible);
  }
  function chooseMediumEvent() {
    const unseen=mediumEvents.filter(e=>!life.seenEvents.includes(e.id));
    const local=unseen.filter(e=>!e.city||e.city===life.player.city);
    return pick(local.length?local:unseen);
  }
  function chooseSmallEvent() {
    const unseen=smallEvents.filter(e=>!life.seenEvents.includes(e.id));
    const local=unseen.filter(e=>!e.city||e.city===life.player.city);
    return pick(local.length?local:unseen);
  }
  function eligibleRareEvents(rarity) {
    return rareEvents.filter(e=>{
      if (e.rarity !== rarity || life.seenEvents.includes(e.id)) return false;
      if (life.age < (e.minAge || 0) || life.age > (e.maxAge || 120)) return false;
      if (e.city && e.city !== life.player.city) return false;
      if (e.requiresBreathEater && !life.player.breathEater) return false;
      if (e.requiresRank && e.requiresRank !== life.player.rank) return false;
      if (e.requiredFlag && !life.world.flags[e.requiredFlag]) return false;
      if (e.forbiddenFlag && life.world.flags[e.forbiddenFlag]) return false;
      return true;
    });
  }
  function chooseRareEvent(rarity='rare') {
    const pool=eligibleRareEvents(rarity);
    if (!pool.length) return null;
    const total=pool.reduce((sum,event)=>sum+(Number(event.weight)||1),0);
    let roll=Math.random()*total;
    for (const event of pool) { roll -= Number(event.weight)||1; if (roll <= 0) return event; }
    return pool[pool.length-1];
  }
  function applyEffect(effect) {
    const p=life.player;
    switch(effect) {
      case 'calm': p.mood=clamp(p.mood+6,0,100); p.fatigue=clamp(p.fatigue-1,0,100); break;
      case 'focus': p.skills.focus=clamp(p.skills.focus+3,0,100); p.skills.knowledge=clamp(p.skills.knowledge+1,0,100); break;
      case 'record': p.skills.knowledge=clamp(p.skills.knowledge+3,0,100); p.reputation=clamp(p.reputation+1,0,100); break;
      case 'social': p.bonds=clamp(p.bonds+4,0,100); p.mood=clamp(p.mood+2,0,100); p.skills.social=clamp(p.skills.social+2,0,100); life.stats.relationships++; break;
      case 'rest': p.fatigue=clamp(p.fatigue-10,0,100); p.health=clamp(p.health+1.5,0,100); break;
      case 'magic': p.magic=clamp(p.magic+7,0,p.maxMagic); break;
      case 'kind': case 'support': p.bonds=clamp(p.bonds+4,0,100); p.familyBond=clamp((p.familyBond||60)+3,0,100); p.supplySecurity=clamp(p.supplySecurity+2.2,0,100); p.skills.care=clamp(p.skills.care+2,0,100); break;
      case 'craft': p.skills.craft=clamp(p.skills.craft+3,0,100); break;
      case 'observe': p.skills.knowledge=clamp(p.skills.knowledge+2,0,100); p.skills.perception=clamp(p.skills.perception+2,0,100); break;
      case 'knowledge': p.skills.knowledge=clamp(p.skills.knowledge+4,0,100); p.skills.focus=clamp(p.skills.focus+1,0,100); break;
      case 'curiosity': p.skills.perception=clamp(p.skills.perception+2,0,100); p.mood=clamp(p.mood+2,0,100); break;
      case 'family': p.familyBond=clamp((p.familyBond||60)+6,0,100); p.bonds=clamp(p.bonds+3,0,100); p.mood=clamp(p.mood+2,0,100); break;
      case 'career': p.skills.craft=clamp(p.skills.craft+2,0,100); p.reputation=clamp(p.reputation+3,0,100); p.supplySecurity=clamp(p.supplySecurity+1.5,0,100); break;
      case 'health': p.health=clamp(p.health+5,0,100); p.fatigue=clamp(p.fatigue-3,0,100); break;
      case 'supply': p.supplySecurity=clamp(p.supplySecurity+6,0,100); p.magic=clamp(p.magic+4,0,p.maxMagic); break;
      case 'adapt': p.skills.resilience=clamp(p.skills.resilience+4,0,100); p.mood=clamp(p.mood+1,0,100); break;
      case 'travel': {
        const options=W.cities.filter(c=>c.id!==p.city); const target=pick(options); const district=pick(target.districts);
        p.city=target.id; p.district=district.id; p.supplySecurity=clamp(p.supplySecurity+rand(-2,4),0,100); p.skills.perception=clamp(p.skills.perception+2,0,100); break;
      }
      case 'mediate': {
        const city=p.city; life.world.cityTension[city]=clamp(life.world.cityTension[city]-rand(3,6),0,100); life.world.cityMood[city]=clamp(life.world.cityMood[city]+rand(2,5),0,100); p.reputation=clamp(p.reputation+3,0,100); p.skills.social=clamp(p.skills.social+3,0,100); life.stats.relationships++; break;
      }
      case 'community': {
        const city=p.city; life.world.cityTension[city]=clamp(life.world.cityTension[city]-rand(1,4),0,100); life.world.cityMood[city]=clamp(life.world.cityMood[city]+rand(3,6),0,100); life.world.marketSupply=clamp(life.world.marketSupply+rand(1,3),0,100); p.supplySecurity=clamp(p.supplySecurity+3,0,100); p.skills.care=clamp(p.skills.care+3,0,100); break;
      }
      case 'independent': p.independence=clamp(p.independence+5,0,100); p.skills.resilience=clamp(p.skills.resilience+2,0,100); break;
      case 'neutral': p.skills.perception=clamp(p.skills.perception+1,0,100); break;
      default: p.skills.knowledge=clamp(p.skills.knowledge+1,0,100); break;
    }
  }

  function openChoiceEvent(event, restoring=false) {
    if (!life || !life.alive) return;
    life.pendingEvent=event; life.running=false;
    renderRunControls(); renderProgress();
    if (!restoring) saveLife();
    const tier=event.tier||'medium';
    const card=$('modal-card');
    card.classList.remove('major-modal','medium-modal','rare-modal','legendary-modal');
    card.classList.toggle('major-modal',tier==='major'); card.classList.toggle('medium-modal',tier==='medium');
    card.classList.toggle('rare-modal',tier==='rare'); card.classList.toggle('legendary-modal',event.rarity==='legendary');
    const kicker=tier==='major' ? `MAJOR EVENT / IMPORTANT STORY${event.arcTitle?` / ${esc(event.arcTitle)}`:''} / 第${event.chapter||1}章` : tier==='rare' ? `${event.rarity==='legendary'?'LEGENDARY PHENOMENON':'RARE EVENT'} / BLOODWORLD ANOMALY` : event.kind==='milestone' ? `LIFE MILESTONE / AGE ${life.age}` : 'MIDDLE EVENT / LIFE TURNING POINT';
    let continuity='';
    if (event.arcId && event.chapter>1) {
      const previous=life.world.storyChoices[event.arcId];
      if (previous) continuity=`<div class="event-continuity">前章では「${esc(previous.label)}」を選んだ。その判断が今回の話し合いにも残っている。</div>`;
    }
    const location=event.remote ? `遠方の${esc(CITY_SHORT[event.city]||event.city)}から届いた知らせ` : `${esc(CITY_SHORT[event.city||life.player.city])} / ${esc(districtDef(event.city||life.player.city,event.district||life.player.district).name)}`;
    $('modal-content').innerHTML=`<div class="modal-kicker">${kicker}</div><h2 id="modal-title">${esc(event.title)}</h2><p class="event-body">${esc(event.text)}</p>${continuity}<div class="modal-location">${location} · ${life.age}歳 · 選択すると人生の記録に残る</div><p class="event-choice-intro">今のあなたなら、どうする？　選択肢は4つ。</p><div class="choice-grid">${event.choices.map((c,i)=>`<button class="event-choice" data-choice="${i}"><span class="choice-num">0${i+1} / CHOICE</span><b>${esc(c.label)}</b><small>${esc(c.detail||'この選択は、これからの人生に影響する。')}</small></button>`).join('')}</div><p class="modal-footnote">選択した結果は、能力・生活環境・人間関係・今後の出来事に反映される。</p>`;
    $('modal-layer').classList.remove('hidden'); $('modal-layer').setAttribute('aria-hidden','false'); activeModal=true;
    document.querySelectorAll('[data-choice]').forEach(btn=>btn.addEventListener('click',()=>resolveChoice(Number(btn.dataset.choice))));
    if (!restoring) {
      if (tier==='rare') { const fxTheme=event.rarity==='legendary'?'legendary':event.fxTheme==='danger'?'danger':'rare'; triggerCinematicFX(fxTheme,event.title,event.text.slice(0,130)); }
      else sfx(tier==='major'?'major':'medium');
    }
  }
  function resolveChoice(index) {
    if (!life?.pendingEvent) return;
    const event=life.pendingEvent; const choice=event.choices[index]; if (!choice) return;
    applyEffect(choice.effect);
    if (Number.isFinite(choice.magicDelta)) life.player.magic=clamp(life.player.magic+choice.magicDelta,0,life.player.maxMagic);
    if (choice.worldImpact && typeof choice.worldImpact==='object') {
      const targetCity=event.city||life.player.city;
      const impact=choice.worldImpact;
      if (Number.isFinite(impact.cityTension)) life.world.cityTension[targetCity]=clamp((life.world.cityTension[targetCity]||0)+impact.cityTension,0,100);
      if (Number.isFinite(impact.cityMood)) life.world.cityMood[targetCity]=clamp((life.world.cityMood[targetCity]||0)+impact.cityMood,0,100);
      if (Number.isFinite(impact.marketSupply)) life.world.marketSupply=clamp((life.world.marketSupply||0)+impact.marketSupply,0,100);
    }
    if (event.rare) {
      life.world.flags[`rare_seen_${event.id}`]=true;
      life.world.flags[`rare_choice_${event.id}`]=choice.choiceId||String(index);
    }
    if (choice.reward && typeof choice.reward==='object') {
      Object.entries(choice.reward).forEach(([id,count])=>{ if (ABILITIES.has(id)===false) life.player.inventory[id]=(life.player.inventory[id]||0)+count; });
    }
    if (choice.setFlag) life.world.flags[choice.setFlag]=true;
    if (event.characterId && life.world.npcStates[event.characterId]) {
      const rel=life.world.npcStates[event.characterId]; rel.affinity=clamp(rel.affinity+2,-10,10); rel.trust=clamp(rel.trust+1,-10,10); rel.met=true;
      if (!life.player.connections.some(x=>x.npcId===event.characterId)) {
        const npc=W.npcs.find(n=>n.id===event.characterId);
        if (npc) life.player.connections.unshift({npcId:npc.id,firstMetAge:life.age,lastMetAge:life.age,bond:42,status:'知り合い'});
      }
    }
    if (event.arcId) {
      life.world.storyProgress[event.arcId]=event.chapter||1;
      life.world.arcNextAge[event.arcId]=life.age+rand(1,3);
      life.world.storyChoices[event.arcId]={label:choice.label,choiceId:choice.choiceId||String(index),age:life.age,chapter:event.chapter||1};
      if (event.ending && !life.completedStoryArcs.includes(event.arcId)) life.completedStoryArcs.push(event.arcId);
    }
    if (event.milestoneAge) life.milestoneSeen.push(event.milestoneAge);
    if (event.id && !life.seenEvents.includes(event.id)) life.seenEvents.push(event.id);
    if (event.id && !life.completedEvents.includes(event.id)) life.completedEvents.push(event.id);
    life.stats.choices++;
    if (event.tier==='major') life.stats.majorEvents++;
    else if (event.tier==='rare') life.stats.rareEvents=(life.stats.rareEvents||0)+1;
    else life.stats.mediumEvents++;
    const result=choice.result||'あなたは自分なりの判断をした。その選択は、これからの時間に少しずつ影響していく。';
    addLog(event.tier==='major'?'大規模イベント：'+event.title:event.tier==='rare'?'低確率イベント：'+event.title:event.kind==='milestone'?'人生の節目：'+event.title:'中規模イベント：'+event.title,`${choice.label}。${result}`,event.tier==='major'?'major':event.tier==='rare'?'rare':'medium');
    life.pendingEvent=null; closeModal();
    if (life.player.magic<=0 || life.player.health<=0) { endLife('生命維持に必要な状態を保てなくなり、人生が終わった。'); return; }
    life.running=true; lastFrame=performance.now(); saveLife(); renderAll(); renderRunControls(); sfx('choice');
  }

  function runSmallEvent() {
    const event=chooseSmallEvent();
    if (!event) return false;
    life.seenEvents.push(event.id); life.stats.smallEvents++;
    const effect=pick(['calm','focus','record','social','rest','kind','craft','observe','neutral']);
    applyEffect(effect);
    const remote=event.city && event.city!==life.player.city;
    addLog(event.title,`${remote?`遠くの${CITY_SHORT[event.city]||'街'}から届いた話。`:''}${event.text}`,'small');
    return true;
  }
  function runAmbientChatter() {
    if (!chance(0.31)) return;
    const item=currentChatter();
    addLog(item.topic||'街角の雑談',`${item.speaker}「${item.text.replace(/^「|」$/g,'')}」`,'chatter');
    life.lastChatterId=item.id;
  }
  function rollYearEvent() {
    const milestone=milestoneEvent(life.age);
    if (milestone) { openChoiceEvent(milestone); return; }
    // Rare phenomena are intentionally uncommon: roughly one ordinary rare roll per 150 years,
    // with a separate, much smaller legendary roll. Events only appear once per life.
    if (life.age>=5 && chance(0.0008)) {
      const legendary=chooseRareEvent('legendary');
      if (legendary) { openChoiceEvent(eventForLife(legendary,'rare')); return; }
    }
    if (life.age>=5 && chance(0.0065)) {
      const rare=chooseRareEvent('rare');
      if (rare) { openChoiceEvent(eventForLife(rare,'rare')); return; }
    }
    if (life.age>=8 && chance(0.047)) {
      const event=chooseMajorEvent();
      if (event) { openChoiceEvent(eventForLife(event,'major')); return; }
    }
    if (life.age>=4 && chance(0.115)) {
      const event=chooseMediumEvent();
      if (event) { openChoiceEvent(eventForLife(event,'medium')); return; }
    }
    if (chance(0.66)) runSmallEvent();
  }

  function lifeEndRisk() {
    const p=life.player; const age=life.age;
    let risk=age<45?0.0015:age<60?0.004:age<72?0.012+(age-60)*0.002:0.036+(age-72)*0.012;
    if (age>p.lifeExpectancy) risk += Math.min(0.24,(age-p.lifeExpectancy)*0.028);
    risk += (100-p.health)*0.0018;
    if (p.magic<18) risk+=0.025;
    if (p.supplySecurity<25) risk+=0.018;
    return clamp(risk,0,0.65);
  }
  function processYear() {
    if (!life || !life.alive || life.pendingEvent) return;
    life.age += 1; life.year=W.startYear+life.age; life.player.age=life.age; life.stats.years++;
    updateYearStats(); awakenAbility();
    addLog(`${life.age}歳の一年`,yearNarrative(life.age),'year');
    runAmbientChatter();
    sfx('year');
    if (life.player.magic<=0.1) { life.player.magic=0; endLife('魔力の供給が途切れ、生命活動を維持できなくなった。'); return; }
    if (life.player.health<=0.5) { life.player.health=0; endLife('長い療養の末、静かに人生の幕を閉じた。'); return; }
    if (life.age>=112 || chance(lifeEndRisk())) { endLife(life.age>=112?'長い年月を生き、人生の最終章を迎えた。':'長い人生を歩み、穏やかに人生の幕を閉じた。'); return; }
    rollYearEvent();
    saveLife(); renderAll();
  }

  // ---------- rendering ----------
  function showScreen(id) { ['title-screen','game-screen','end-screen'].forEach(x=>$(x).classList.toggle('hidden',x!==id)); }
  function showView(name) {
    document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active-view',v.id===`view-${name}`));
    document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===name));
    if (name==='character') renderCharacter();
    if (name==='records') renderRecords();
  }
  function renderHud() {
    const p=life.player; const place=cityDef(p.city); const rank=rankDef(p.rank); const magicState=p.magic>60?'安定':p.magic>30?'少し不足':p.magic>12?'不足':'枯渇注意';
    $('hud-date').textContent=lifeDate(life.age); $('hud-age').textContent=`${life.age}歳`;
    $('hud-rank').textContent=rank.name; $('hud-place').textContent=place.name; $('hud-stage').textContent=stageFor(life.age).name; $('hud-magic-state').textContent=magicState;
    const cityPressure=Number(life.world.cityTension?.[p.city]||0);
    const danger=p.magic<18 || p.health<22 || p.supplySecurity<17 || cityPressure>=88;
    $('status-ribbon').classList.toggle('is-danger',danger);
    $('hud-alert').classList.toggle('hidden',!danger);
    if (danger && !dangerActive && life.age>0) { sfx('warning'); toast('危険信号：生命維持または地域情勢に注意が必要。',true); }
    dangerActive=danger;
    $('hero-place').textContent=`${place.name} / ${districtDef(p.city,p.district).name}`;
    $('hero-weather').textContent=pick(['薄曇り','穏やかな風','乾いた晴天','小雨','港からの風','静かな夕暮れ']);
    $('hero-title').textContent=life.age===0?'ひとつの命が生まれた。':life.age<6?'今日も、少しずつ大きくなる。':life.age<18?'世界のことを知っていく。':life.age<40?'自分の人生を歩いていく。':life.age<65?'積み重ねた時間が、今をつくる。':'長い人生の続きを生きる。';
    $('hero-text').textContent=life.age===0?`${place.name}の${districtDef(p.city,p.district).name}で、${p.name}の人生が始まった。`:stageFor(life.age).family+'。'+yearNarrative(life.age);
    $('hero-family').textContent=life.family.members.some(m=>m.alive)?`家族・身近な人と暮らしている`:'自分の暮らしを整えている';
    $('hero-status').textContent=life.running?'LIFE CONTINUES':'LIFE PAUSED';
    $('life-hero').classList.toggle('is-paused',!life.running);
    renderVitals(); renderRunControls(); renderProgress();
  }
  function renderVitals() {
    const p=life.player;
    const values=[['magic',p.magic],['health',p.health],['mood',p.mood],['supply',p.supplySecurity]];
    values.forEach(([key,value])=>{const v=clamp(value,0,100);$(`${key}-value`).textContent=`${Math.round(v)}%`;$(`${key}-meter`).style.width=`${v}%`;});
    $('magic-note').textContent=p.breathEater?'息喰い：空気中の魔力で生命維持を補う':p.magic<25?'魔力供給の確保が課題':p.magic<55?'供給状況を気にかけたい':'生命維持は安定している';
    $('health-note').textContent=p.health>75?'体調は良好':p.health>45?'無理のない生活が必要':'休養と支援が必要';
    $('mood-note').textContent=p.mood>72?'穏やかで満ち足りている':p.mood>42?'日々の変化を感じている':'気持ちを整える時間が必要';
    $('supply-note').textContent=p.supplySecurity>72?'周囲の支援に恵まれている':p.supplySecurity>42?'供給環境はおおむね安定':'魔力供給の基盤が不安定';
  }
  function renderFeed() {
    const items=life.log.slice(0,logLimit);
    $('life-feed').innerHTML=items.map(entry=>{
      const tag=({birth:'BIRTH',family:'FAMILY',world:'WORLD',year:'YEAR',small:'DAILY',chatter:'CHATTER',medium:'MIDDLE',major:'MAJOR',rare:'RARE',ability:'ABILITY',end:'LIFE END'})[entry.type]||'LIFE';
      return `<details class="feed-entry ${esc(entry.type)}"><summary><time class="feed-year">${entry.age}歳<br>${entry.year}年</time><span class="feed-summary-copy"><span class="feed-tag">${tag}</span><b>${esc(entry.title)}</b></span></summary><p>${esc(entry.text)}</p></details>`;
    }).join('')||'<p class="muted">人生の記録はまだありません。</p>';
    $('show-more-log').classList.toggle('hidden',life.log.length<=logLimit);
  }
  function renderPeopleSummary() {
    if (!life) return;
    const links=life.player.connections||[];
    const recent=links.slice(0,4).map(link=>{
      const npc=W.npcs.find(n=>n.id===link.npcId); const state=life.world.npcStates[link.npcId];
      if (!npc) return '';
      return `<div class="person-line"><b>${esc(npc.name)}</b><span>${esc(link.status||'顔見知り')}</span><small>${esc(npc.job)} · ${state?.alive===false?'故人':CITY_SHORT[state?.city]||'所在不明'}</small></div>`;
    }).join('');
    $('people-summary').innerHTML=recent || '<p class="family-note">まだ街で知り合った人はいない。日々の暮らしの中で、少しずつ縁が生まれていく。</p>';
    $('people-detail').innerHTML=links.slice(0,24).map(link=>{
      const npc=W.npcs.find(n=>n.id===link.npcId); const state=life.world.npcStates[link.npcId];
      if (!npc) return '';
      return `<article class="connection-card"><div class="connection-head"><b>${esc(npc.name)}</b><span>${esc(link.status||'顔見知り')}</span></div><p>${esc(npc.job)} · ${esc(CITY_SHORT[state?.city]||'所在不明')} / ${state?.age??npc.age}歳</p><p>${esc(npc.personality)}。${esc(npc.bio)}</p><div class="connection-foot"><span>初めて会った年齢：${link.firstMetAge}歳</span><span>親しさ ${Math.round(link.bond)}%</span></div></article>`;
    }).join('') || '<p class="muted">知り合った人の記録はまだない。人生が進むにつれて、自動的に出会いが増えていく。</p>';
  }

  function renderSideInfo() {
    const p=life.player; const alive=life.family.members.filter(m=>m.alive);
    $('family-summary').innerHTML=`<div class="family-lines">${life.family.members.slice(0,3).map(m=>`<div class="family-person"><b>${esc(m.relation)} · ${esc(m.name)}</b><small>${m.alive?`${m.age}歳 / ${m.occupation}`:'記録に残る家族'}</small></div>`).join('')}</div><p class="family-note">${esc(life.family.description)}<br>身近な人との縁：${Math.round(p.familyBond)}%</p>`;
    $('world-summary').innerHTML=W.cities.map(c=>`<div><div class="world-city"><span>${esc(c.name)}</span><b>緊張 ${Math.round(life.world.cityTension[c.id])}%</b></div><div class="world-bar"><i style="width:${life.world.cityTension[c.id]}%"></i></div></div>`).join('')+`<p class="family-note">交換市場の供給状況：${Math.round(life.world.marketSupply)}%</p>`;
    renderPeopleSummary();
    if (!life.lastChatterId) showChatter();
  }
  function renderLife() { renderHud(); renderFeed(); renderSideInfo(); }
  function renderCharacter() {
    if (!life) return;
    const p=life.player; const bg=bgDef(p.background); const city=cityDef(p.city);
    $('character-overview').innerHTML=[
      ['名前',p.name],['年齢',`${life.age}歳 / ${stageFor(life.age).name}`],['ランク',rankDef(p.rank).name],['出身',city.name],
      ['家庭環境',bg.name],['体質',p.breathEater?'息喰い':'通常体質'],['魔力特性',p.bloodMagicType],['予想寿命の目安',`${p.lifeExpectancy}歳前後`],
      ['魔力吸収効率',`${Math.round(p.magicEfficiency*100)}%`],['生命維持の供給基盤',`${Math.round(p.supplySecurity)}%`],['能力習熟',`${p.abilities.filter(a=>!a.innate).length}種が目覚めている`],['人生の選択',`${life.stats.choices}回`]
    ].map(([k,v])=>`<div class="profile-stat"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('');
    $('family-detail').innerHTML=`<div class="family-detail-list">${life.family.members.map(m=>`<div class="family-detail-row"><b>${esc(m.relation)}：${esc(m.name)} ${m.alive?'': '（故人）'}</b><p>${m.alive?`${m.age}歳 / ${esc(m.occupation)} / 関係 ${Math.round(m.bond)}%`:'ともに過ごした年月が記録に残っている。'}</p></div>`).join('')}<div class="family-detail-row"><b>家庭環境：${esc(bg.name)}</b><p>${esc(BACKGROUND_EFFECTS[p.background]?.description||bg.description)}</p></div><div class="family-detail-row"><b>生まれた場所</b><p>${esc(city.name)}・${esc(districtDef(p.homeCity,p.homeDistrict).name)}</p></div></div>`;
    renderPeopleSummary();
    $('trait-list').innerHTML=[...p.traits,`集中 ${p.skills.focus}`,`社交 ${p.skills.social}`,`工作 ${p.skills.craft}`,`感覚 ${p.skills.perception}`,`知識 ${p.skills.knowledge}`,`適応 ${p.skills.resilience}`].map(t=>`<span class="trait-chip">${esc(t)}</span>`).join('');
    $('owned-abilities').innerHTML=p.abilities.map(owned=>{
      const def=ABILITIES.get(owned.id); const detail=ABILITY_DETAILS.get(owned.id); if(!def)return '';
      return `<article class="ability-card"><h4>${esc(def.name)}</h4><p>${esc(detail?.mechanism||def.description)}</p><div class="ability-meta"><span>${esc(detail?.typeName||def.type)}</span><span>${owned.innate?'先天体質':`Lv.${owned.level} / ${Math.round(owned.mastery)}%`}</span></div>${!owned.innate?`<div class="ability-progress"><i style="width:${owned.mastery}%"></i></div><small class="ability-use-note">使用 ${owned.usageCount||0}回 · 累計 ${Number(owned.totalMagicCost||0).toFixed(1)}MP</small>`:''}<button class="ability-open" data-open-ability="${esc(def.id)}">詳細カルテを開く ↗</button></article>`;
    }).join('') || '<p class="muted">能力の兆候はまだ確認されていない。人生の節目で目覚めることがある。</p>';
    document.querySelectorAll('[data-open-ability]').forEach(b=>b.addEventListener('click',()=>openAbilityDetail(b.dataset.openAbility)));
    renderAbilityCatalog(true);
  }
  function renderAbilityCatalog(reset) {
    if (reset) abilityLimit=20;
    const query=$('ability-search').value.trim().toLowerCase(); const filter=$('ability-filter').value;
    const list=(window.BLOOD_AGE_ABILITY_DETAILS||[]).filter(a=>(filter==='all'||a.type===filter)&&(!query||`${a.name} ${a.summary} ${a.mechanism} ${a.limitation} ${a.training}`.toLowerCase().includes(query)));
    const shown=list.slice(0,abilityLimit);
    $('ability-count').textContent=`${list.length}種中 ${shown.length}種を表示 · 詳細データ ${ABILITY_DETAILS.size}種`;
    $('ability-catalog').innerHTML=shown.map(a=>`<article class="ability-card"><h4>${esc(a.name)}</h4><p>${esc(a.mechanism)}</p><div class="ability-meta"><span>${esc(a.typeName)}</span><span>消費 ${a.baseCost} / 強度 ${a.power}</span></div><button class="ability-open" data-open-ability="${esc(a.id)}">詳細・成長段階・制約を見る ↗</button></article>`).join('')||'<p class="muted">該当する能力がありません。</p>';
    $('ability-more').classList.toggle('hidden',shown.length>=list.length);
    document.querySelectorAll('[data-open-ability]').forEach(b=>b.addEventListener('click',()=>openAbilityDetail(b.dataset.openAbility)));
  }
  function openAbilityDetail(id) {
    const a=ABILITY_DETAILS.get(id); if (!a) return;
    const owned=life.player.abilities.find(x=>x.id===id);
    const typeLabel={body:'身体強化',matter:'物質操作',energy:'エネルギー',mind:'精神干渉',sense:'感覚系',space:'空間干渉',special:'特殊系'};
    const box=(title,body,wide=true)=>`<div class="detail-box ${wide?'detail-wide':''}"><b>${esc(title)}</b><p>${body}</p></div>`;
    const list=(items)=>`<ul class="ability-detail-list">${(items||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
    const synergies=(a.synergies||[]).map(s=>box(`相性：${typeLabel[s.type]||'特殊系'}`,esc(s.description))).join('');
    const activation=(a.activationSequence||[]).map((x,i)=>`<div class="mastery-stage"><b>STEP 0${i+1}</b><p>${esc(x)}</p></div>`).join('');
    const mastery=(a.masteryStages||[]).map(s=>`<div class="mastery-stage"><b>${s.threshold}% · ${esc(s.rank)}</b><p>${esc(s.description)}</p></div>`).join('');
    $('modal-card').classList.remove('major-modal','medium-modal');
    $('modal-content').innerHTML=`<div class="modal-kicker">ABILITY DOSSIER / ${esc(a.typeName)} / ${esc(a.subdomain||'個別能力')}</div>
      <h2 id="modal-title">${esc(a.name)}</h2>
      <p class="event-body">${esc(a.mechanism)}</p>
      ${owned?`<div class="modal-location">保有中 · Lv.${owned.level} · 習熟度 ${Math.round(owned.mastery)}% · 使用 ${owned.usageCount||0}回 · 累計消費 ${Number(owned.totalMagicCost||0).toFixed(1)}MP</div>`:'<div class="modal-location">能力図鑑 · 未習得</div>'}
      <div class="detail-grid">
        ${box('能力の細分類',esc(a.classificationNote||`${a.typeName}／${a.subdomain||'個別作用'}`),false)}
        ${box('主な作用対象',esc(a.targetProfile||a.range),false)}
        ${box('固有の作用モデル',esc(a.effectModel||a.summary))}
        ${box('発動・基本条件',esc(a.activation))}
        ${box('有効範囲',esc(a.range),false)}
        ${box('持続',esc(a.duration),false)}
        ${box('魔力消費',esc(a.costDetail))}
        ${box('消費の計算上の考え方',esc(a.costModel||''))}
        ${box('作用の制約',`${esc(a.operationalLimit)} ${esc(a.limitation)}`)}
        ${box('環境による変動',list(a.environmentFactors))}
        ${box('失敗しやすい状況',list(a.failurePatterns))}
        ${box('負荷・注意点',esc(a.risk))}
        ${box('発動手順',activation)}
        ${box('解除・回復の考え方',esc(a.recoveryProtocol||'発動を解除し、通常の状態に戻してから再確認する。'))}
        ${box('習熟で測る指標',list(a.evaluationMetrics))}
        ${box('訓練・習熟方法',list(a.trainingPlan))}
        ${box('成長の考え方',`${esc(a.growthDetail)} ${esc(a.training)}`)}
        ${box('生活での使用例',list(a.lifeApplications||a.uses))}
      </div>
      <h3 class="ability-modal-heading">習熟段階</h3>${mastery}
      <h3 class="ability-modal-heading">能力相性</h3><div class="detail-grid">${synergies}</div>
      <p class="modal-footnote">${esc(a.evaluation)} ${esc(a.settingNote)}</p>`;
    $('modal-layer').classList.remove('hidden'); $('modal-layer').setAttribute('aria-hidden','false'); activeModal=true;
  }
  function renderRecords() {
    if (!life) return;
    $('record-count').textContent=`${life.log.length}件`;
    $('record-list').innerHTML=life.log.slice(0,60).map(e=>`<article class="record-item"><time>${e.year}年<br>${e.age}歳</time><div><b>${esc(e.title)}</b><p>${esc(e.text)}</p></div></article>`).join('');
    $('database-stats').innerHTML=[
      ['能力',W.abilities.length],['詳細能力カルテ',ABILITY_DETAILS.size],['イベント',W.events.length],['重要イベント',W.events.filter(e=>e.important).length],
      ['低確率イベント',rareEvents.length],
      ['街角の雑談',(W.chatter||[]).length],['地域資料',(W.archive||[]).length],['NPC',W.npcs.length],['都市・地区',`${W.cities.length} / ${W.cities.reduce((s,c)=>s+c.districts.length,0)}`]
    ].map(([label,value])=>`<div class="database-stat"><b>${typeof value==='number'?formatNumber(value):esc(value)}</b><span>${esc(label)}</span></div>`).join('');
    renderArchive(true);
  }
  function renderArchive(reset) {
    if (reset) archiveLimit=10;
    const query=$('archive-search').value.trim().toLowerCase(); const city=$('archive-city').value;
    const results=(W.archive||[]).filter(a=>(city==='all'||a.city===city)&&(!query||`${a.title} ${a.text} ${a.author} ${CITY_SHORT[a.city]||''}`.toLowerCase().includes(query)));
    archiveCurrent=results;
    $('archive-results').innerHTML=results.slice(0,archiveLimit).map(a=>`<article class="archive-result"><b>${esc(a.title)}</b><small>${esc(CITY_SHORT[a.city]||'地域')} / ${esc(a.category)} / ${esc(a.author)}</small><p>${esc(a.text)}</p></article>`).join('')||'<p class="muted">該当する資料は見つからなかった。</p>';
    $('archive-more').classList.toggle('hidden',results.length<=archiveLimit);
  }
  function renderAll() { renderLife(); if ($('view-character').classList.contains('active-view')) renderCharacter(); if ($('view-records').classList.contains('active-view')) renderRecords(); }

  // ---------- ending and menus ----------
  function endLife(cause) {
    if (!life || !life.alive) return;
    life.alive=false; life.running=false; life.pendingEvent=null; life.endCause=cause; life.progressMs=0;
    addLog('人生の終わり',cause,'end'); saveLife(); storeHistory(); closeModal();
    $('end-title').textContent=`${life.player.name}の人生`;
    $('end-summary').textContent=`${life.age}年の人生を歩んだ。${CITY_SHORT[life.player.city]}で生まれ、${life.stats.choices}回の節目を選び、${life.stats.smallEvents+life.stats.mediumEvents+life.stats.majorEvents+(life.stats.rareEvents||0)}件の出来事を記録した。低確率の特別な出来事は${life.stats.rareEvents||0}件だった。`;
    $('end-stats').innerHTML=[['生きた年月',`${life.age}年`],['大規模イベント',`${life.stats.majorEvents}件`],['人生の選択',`${life.stats.choices}回`],['能力の目覚め',`${life.stats.abilityAwakenings}回`],['出会いと縁',`${life.stats.relationships}回`],['生まれた都市',CITY_SHORT[life.player.homeCity]]].map(([a,b])=>`<div class="end-stat"><b>${esc(b)}</b><span>${esc(a)}</span></div>`).join('');
    $('end-quote').textContent=pick(['人生は、記録された出来事だけでできているわけではない。何気ない日々も、確かにその人のものだった。','誰かの記憶に残った小さな言葉も、ひとつの人生を形づくっている。','選ばなかった道も、過ぎ去った時間も、その人だけの人生の一部だった。']);
    showScreen('end-screen'); sfx('end');
  }
  function openGameMenu() {
    if (!life) return;
    const hasSave=!!readSave();
    $('modal-card').classList.remove('major-modal','medium-modal');
    $('modal-content').innerHTML=`<div class="modal-kicker">LIFE MENU</div><h2 id="modal-title">人生のメニュー</h2><p class="event-body">進行を止めて、保存やバックアップを行える。</p><div class="choice-grid"><button class="event-choice" id="menu-save"><span class="choice-num">01</span><b>この人生を保存</b><small>端末内のセーブデータを更新する。</small></button><button class="event-choice" id="menu-export"><span class="choice-num">02</span><b>JSONバックアップ</b><small>別の端末へ移すためのデータを書き出す。</small></button><button class="event-choice" id="menu-sound"><span class="choice-num">03</span><b>効果音 ${soundOn?'ON':'OFF'}</b><small>年齢更新・イベント・選択時の音を切り替える。</small></button><button class="event-choice" id="menu-close"><span class="choice-num">04</span><b>人生へ戻る</b><small>現在の状態のまま再開する。</small></button></div><p class="modal-footnote">ゲームを閉じても自動で時間は進まない。再開時は一時停止状態から始まる。</p>`;
    $('modal-layer').classList.remove('hidden'); $('modal-layer').setAttribute('aria-hidden','false'); activeModal=true;
    $('menu-save').onclick=()=>{saveLife();toast('現在の人生を保存した。');};
    $('menu-export').onclick=exportLife;
    $('menu-sound').onclick=toggleSound;
    $('menu-close').onclick=()=>{closeModal();if(life.alive){life.running=true;lastFrame=performance.now();renderRunControls();saveLife();}};
  }
  function openIntro() {
    $('modal-card').classList.remove('major-modal','medium-modal');
    $('modal-content').innerHTML=`<div class="modal-kicker">HOW TO LIVE / BLOODWORLD</div><h2 id="modal-title">遊び方と、この世界</h2><p class="event-body">このゲームでは、出生も普段の暮らしも、基本的には自動で進む。プレイヤーは日常の細かい行動を選び続ける必要はない。</p><div class="detail-grid"><div class="detail-box"><b>時間</b><p>1倍速では現実の3分でゲーム内1年。1〜30倍速を自由に調整できる。いつでも一時停止できる。</p></div><div class="detail-box"><b>出来事</b><p>何気ない出来事は自動で処理される。中規模イベントと大規模イベントだけ、進行が止まる。</p></div><div class="detail-box"><b>選択</b><p>節目の選択肢は必ず4つ。人間関係、能力、暮らし、将来の物語へ影響する。</p></div><div class="detail-box"><b>魔力と生命</b><p>血液中の魔力が生命維持を支える。通常の食事は味を楽しめるが、魔力飢餓を満たさない。息喰いは空気中の魔力だけで生命維持分を補える。</p></div><div class="detail-box detail-wide"><b>世界</b><p>祈京・緋川・漆花の三都市。文明崩壊から15年が経ち、電気・水道などの一部設備は残る。通貨は機能せず、物々交換や役割の交換が基本。魔力や能力の影響を受けるのは人間だけ。</p></div></div><p class="modal-footnote">人生は一度きり。大きな出来事の選択中は時間が止まり、決断を終えると自動進行へ戻る。</p>`;
    $('modal-layer').classList.remove('hidden'); $('modal-layer').setAttribute('aria-hidden','false'); activeModal=true;
  }

  function closeModal() { $('modal-layer').classList.add('hidden'); $('modal-layer').setAttribute('aria-hidden','true'); activeModal=false; }
  function toast(message,error=false) {
    const region=$('toast-region'); const node=document.createElement('div'); node.className='toast'; node.textContent=message; if(error)node.style.borderLeftColor='#d09a65'; region.appendChild(node); setTimeout(()=>node.remove(),2600);
  }

  // ---------- UI wiring ----------
  function startNewLife() {
    closeModal(); life=createLife(); soundOn=true; life.settings.sound=true; logLimit=8; abilityLimit=20; archiveLimit=10; dangerActive=false;
    showScreen('game-screen'); showView('life'); renderAll(); startTicker(); saveLife();
    if (life.player.rank==='lord') {
      triggerCinematicFX('lord_birth','ロードの誕生','最上位ランクの新生児を確認。周辺の共同体へ危険信号が伝達され、世界の監視記録に特別な印が付いた。');
    } else sfx('major');
    toast(`${life.player.name}の人生が始まった。`);
  }
  $('start-life').addEventListener('click',startNewLife);
  $('continue-life').addEventListener('click',()=>loadLife());
  $('open-intro').addEventListener('click',openIntro);
  $('pause-toggle').addEventListener('click',()=>{if (!life) return; if (life.pendingEvent) return; setRunning(!life.running);});
  $('speed-slider').addEventListener('input',e=>setSpeed(e.target.value));
  document.querySelectorAll('.speed-chip').forEach(b=>b.addEventListener('click',()=>setSpeed(b.dataset.speed)));
  $('sound-toggle').addEventListener('click',toggleSound);
  $('another-chatter').addEventListener('click',showChatter);
  $('show-more-log').addEventListener('click',()=>{logLimit+=12;renderFeed();});
  $('open-game-menu').addEventListener('click',()=>{if(life&&!life.pendingEvent){life.running=false;renderRunControls();saveLife();}openGameMenu();});
  document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));
  $('ability-search').addEventListener('input',()=>renderAbilityCatalog(true));
  $('ability-filter').addEventListener('change',()=>renderAbilityCatalog(true));
  $('ability-more').addEventListener('click',()=>{abilityLimit+=20;renderAbilityCatalog(false);});
  $('save-now').addEventListener('click',()=>{saveLife();toast('現在の人生を保存した。');});
  $('export-save').addEventListener('click',exportLife);
  $('end-life').addEventListener('click',()=>{if(!life)return; life.running=false; openConfirmEnd();});
  $('archive-search').addEventListener('input',()=>renderArchive(true));
  $('archive-city').addEventListener('change',()=>renderArchive(true));
  $('archive-more').addEventListener('click',()=>{archiveLimit+=10;renderArchive(false);});
  $('end-new-life').addEventListener('click',startNewLife);
  $('end-title-return').addEventListener('click',()=>{life=null;showScreen('title-screen');renderTitle();});
  $('modal-close').addEventListener('click',()=>{if(life?.pendingEvent)return;closeModal();});
  $('modal-layer').addEventListener('click',e=>{if(e.target.dataset.close==='true'&&!life?.pendingEvent)closeModal();});
  document.addEventListener('visibilitychange',()=>{lastFrame=performance.now();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&activeModal&&!life?.pendingEvent)closeModal();});

  function openConfirmEnd() {
    $('modal-card').classList.remove('major-modal','medium-modal');
    $('modal-content').innerHTML=`<div class="modal-kicker">RECORD THIS LIFE</div><h2 id="modal-title">人生を記録して終了する？</h2><p class="event-body">この人生をここで終え、記録として残す。主人公の状態は履歴に保存され、新しい人生は別の人物として始まる。</p><div class="modal-actions"><button class="btn btn-primary" id="confirm-end-life">人生を記録する</button><button class="btn btn-quiet" id="cancel-end-life">戻る</button></div>`;
    $('modal-layer').classList.remove('hidden');$('modal-layer').setAttribute('aria-hidden','false');activeModal=true;
    $('confirm-end-life').onclick=()=>endLife('あなた自身の判断で、この人生を記録として閉じた。');
    $('cancel-end-life').onclick=()=>{closeModal();if(life?.alive){life.running=true;lastFrame=performance.now();renderRunControls();}};
  }
  function renderTitle() {
    const saved=readSave(); $('continue-life').classList.toggle('hidden',!saved || saved.alive===false);
  }

  // Test hooks are intentionally read-only except for controlled simulation tests.
  window.ONE_LIFE_DEBUG = {
    getState:()=>life ? JSON.parse(JSON.stringify(life)) : null,
    createLife:()=>{life=createLife();life.running=false;return JSON.parse(JSON.stringify(life));},
    advanceYears:(count=1)=>{if(!life)return null;life.running=false;for(let i=0;i<count && life.alive && !life.pendingEvent;i++)processYear();renderAll();return JSON.parse(JSON.stringify(life));},
    triggerEvent:(tier='medium')=>{if(!life||life.pendingEvent)return null;const chosen=tier==='major'?chooseMajorEvent():tier==='rare'?chooseRareEvent('rare'):chooseMediumEvent();if(!chosen)return null;openChoiceEvent(eventForLife(chosen,tier));return JSON.parse(JSON.stringify(life.pendingEvent));},
    triggerRareEvent:(id)=>{if(!life||life.pendingEvent)return null;const chosen=rareEvents.find(e=>!id||e.id===id);if(!chosen)return null;openChoiceEvent(eventForLife(chosen,'rare'));return JSON.parse(JSON.stringify(life.pendingEvent));},
    previewWorldFx:(kind='rare')=>triggerCinematicFX(kind,'演出テスト','この演出はテスト用の表示です。'),
    resolveChoice:(index)=>resolveChoice(index),
    getCounts:()=>({abilities:W.abilities.length,abilityDetails:ABILITY_DETAILS.size,events:W.events.length,major:majorEvents.length,medium:mediumEvents.length,small:smallEvents.length,rare:rareEvents.length,chatter:W.chatter.length,archive:W.archive.length,npcs:W.npcs.length})
  };

  renderTitle(); renderSoundButton(); startTicker();
  console.info('[ONE LIFE] compact life-flow engine loaded', {abilities:W.abilities.length,abilityDossiers:ABILITY_DETAILS.size,events:W.events.length,major:majorEvents.length,medium:mediumEvents.length,small:smallEvents.length});
})();
