/* ONE LIFE - 血の時代を生きる | Prototype systems
   Flat-file build: index.html / style.css / data.js / game.js */
(() => {
  'use strict';
  const D = window.BLOOD_AGE_DATA;
  if (!D) { document.body.innerHTML = '<p style="padding:2rem;color:white">data.js が読み込めませんでした。</p>'; return; }
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clamp = (n, min=0, max=100) => Math.max(min, Math.min(max, n));
  const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const itemDef = (id) => D.world.items.find(x => x.id === id);
  const abilityDef = (id) => D.world.abilities.find(x => x.id === id);
  const cityDef = (id) => D.world.cities.find(x => x.id === id);
  const districtDef = (cityId, districtId) => cityDef(cityId)?.districts.find(x => x.id === districtId);
  const rankDef = (id) => D.world.ranks.find(x => x.id === id);
  const bgDef = (id) => D.world.backgrounds.find(x => x.id === id);
  const formatNum = (n) => Number(n).toLocaleString('ja-JP', {maximumFractionDigits:1});
  const NAME_A = ['灯','悠','凪','澪','律','千','朔','楓','翠','紬','伊','柊','透','真','紫','珀','藍','奏','玲','静'];
  const NAME_B = ['人','生','希','音','月','花','葉','斗','里','也','乃','羽','樹','介','海','香','都','緒','弥','陽'];
  const FIRST_NAMES = ['あおい','かなで','すず','いおり','なぎ','みなと','ゆき','れん','つむぎ','まこと','ひかり','しおり','いつき','こはく','りつ','さく'];
  // すべての地区に、生活している一般住民を配置。重要NPCと一般NPCが混在する世界を作る。
  (() => {
    const given=['青','朝','雨','一','宇','海','遠','小','風','霧','久','黒','白','瀬','空','高','千','月','夏','野','花','春','星','真','水','森','山','雪','夜','若'];
    const family=['井','川','木','崎','島','田','野','原','本','森','谷','沢'];
    const names=['あき','いと','うた','えま','おと','かい','きい','くう','けい','ここ','さな','しき','せな','そら','たま','ちと','つき','とう','なな','ねね','のあ','はく','ひな','ふゆ','ほの','まお','みお','むぎ','めい','もか','ゆう','よる','らん','りお','るか','れい','ろく','わか'];
    const jobs=['物資の仕分け','共同住宅の管理','道具の修理','記録係','菜園の世話','運び手','見回り','水の管理','交換品の鑑定','案内人','手当ての補助','古物の回収'];
    const natures=['慎重で口数が少ない','人懐っこく話好き','現実的で計画的','好奇心旺盛','穏やかで協力的','警戒心が強い','手先が器用','気分屋だが情に厚い'];
    const aims=['家族の暮らしを守る','技術を身につける','安全な居場所を探す','失われた記録を集める','交換網を広げる','昔の街の姿を知る','共同体を支える','各地の噂を集める'];
    let idx=0;
    for(const city of D.world.cities){
      for(const district of city.districts){
        for(let k=0;k<2;k++){
          const id=`resident_${city.id}_${district.id}_${k+1}`;
          const nm=`${given[idx%given.length]}${family[(idx*3+k)%family.length]}・${names[(idx*7+k*11)%names.length]}`;
          D.world.npcs.push({id,name:nm,age:rand(16,63),gender:pick(['女性','男性','その他']),rank:pick(['slave','civil','slave','civil']),city:city.id,district:district.id,job:pick(jobs),personality:pick(natures),goal:pick(aims),bio:`${city.name}の${district.name}で暮らす住民。${pick(['街の変化によく気づく。','自分なりの生活のリズムを大切にしている。','共同体の小さな役割を担っている。','余計な争いを避けて静かに暮らしている。'])}`,affinity:0,trust:0,caution:rand(0,3),fear:0,likes:[pick(['温かい食事','古い本','道具','静かな場所','噂話','約束'])],schedule:'朝は身の回りの用事を済ませ、昼は仕事や共同体の手伝いをしている。',important:false});
          idx++;
        }
      }
    }
  })();
  if (D.world.contentStats) D.world.contentStats.npcs = D.world.npcs.length;
  let game = null;
  let currentBirthMode = 'random';
  let currentModal = null;
  let lastRender = 0;
  let dbPromise = null;

  // ---------- persistence ----------
  function openDB() {
    if (!('indexedDB' in window)) return Promise.reject(new Error('IndexedDB unavailable'));
    if (!dbPromise) dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open('oneLifeBloodAge', 1);
      req.onupgradeneeded = () => { const db = req.result; if (!db.objectStoreNames.contains('saves')) db.createObjectStore('saves', { keyPath: 'slot' }); if (!db.objectStoreNames.contains('history')) db.createObjectStore('history', { keyPath: 'id' }); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('DB open error'));
    });
    return dbPromise;
  }
  async function dbPut(storeName, record) {
    const db = await openDB();
    return new Promise((resolve, reject) => { const tx = db.transaction(storeName, 'readwrite'); tx.objectStore(storeName).put(record); tx.oncomplete = () => resolve(true); tx.onerror = () => reject(tx.error); });
  }
  async function dbGet(storeName, key) {
    const db = await openDB();
    return new Promise((resolve, reject) => { const tx = db.transaction(storeName, 'readonly'); const req = tx.objectStore(storeName).get(key); req.onsuccess = () => resolve(req.result || null); req.onerror = () => reject(req.error); });
  }
  async function dbAll(storeName) {
    const db = await openDB();
    return new Promise((resolve, reject) => { const tx = db.transaction(storeName, 'readonly'); const req = tx.objectStore(storeName).getAll(); req.onsuccess = () => resolve(req.result || []); req.onerror = () => reject(req.error); });
  }
  function localSave(slot, payload) { try { localStorage.setItem(`onelife_slot_${slot}`, JSON.stringify(payload)); return true; } catch { return false; } }
  function localLoad(slot) { try { const raw = localStorage.getItem(`onelife_slot_${slot}`); return raw ? JSON.parse(raw) : null; } catch { return null; } }
  async function saveSlot(slot='auto', quiet=false) {
    if (!game) return false;
    const payload = JSON.parse(JSON.stringify(game));
    const record = { slot, savedAt: Date.now(), data: payload };
    let saved = false;
    try { await dbPut('saves', record); saved = true; } catch { saved = localSave(slot, record); }
    if (!saved) saved = localSave(slot, record);
    if (!quiet) toast(saved ? 'セーブしました。' : '保存できませんでした。ブラウザの空き容量を確認してください。', !saved);
    return saved;
  }
  async function loadSlot(slot='auto') {
    let record = null;
    try { record = await dbGet('saves', slot); } catch { record = null; }
    if (!record) record = localLoad(slot);
    if (!record?.data) return false;
    game = record.data;
    if (!validateGame(game)) { game = null; toast('セーブデータを読み込めませんでした。', true); return false; }
    migrateGameState(game);
    if (game.alive === false) { showEndScreen(); } else { showScreen('game-screen'); renderAll(); }
    toast('人生の記録を読み込みました。'); return true;
  }
  function validateGame(g) { return !!(g && g.player && typeof g.minutes === 'number' && Array.isArray(g.log) && g.player.inventory); }
  function migrateGameState(g) {
    g.world ||= {};
    g.npcs ||= {};
    g.world.cityTension ||= {kikyo:32,hikawa:22,shikka:46};
    g.world.marketSupply ??= 50;
    g.world.communityMembers ||= {kikyo:37,hikawa:22,shikka:18};
    g.world.eventCounter ??= 0;
    g.world.storyFlags ||= {};
    g.world.completedEvents ||= [];
    g.world.completedStoryArcs ||= [];
    g.world.readArchiveIds ||= [];
    g.seenEvents ||= [];
    g.player.knownNPCs ||= [];
    g.player.visitedCities ||= [g.player.city];
    g.player.visitedDistricts ||= [g.player.district];
    for (const n of D.world.npcs) {
      if (!g.npcs[n.id]) g.npcs[n.id] = {city:n.city,district:n.district,affinity:n.affinity||0,trust:n.trust||0,caution:n.caution||0,fear:n.fear||0,met:false,lastTalk:null,known:true};
    }
    return g;
  }
  async function saveHistory() {
    if (!game) return;
    const h = { id: game.id, endedAt: Date.now(), data: { name: game.player.name, age: game.player.age, rank: game.player.rank, city: game.player.city, district: game.player.district, cause: game.endCause || '記録終了', dayCount: game.dayCount, eventCount: game.log.length, log: game.log.slice(-40), startedAt: game.startedAt } };
    try { await dbPut('history', h); } catch {}
    try { const old = JSON.parse(localStorage.getItem('onelife_history') || '[]'); const filtered = old.filter(x => x.id !== h.id); filtered.unshift(h); localStorage.setItem('onelife_history', JSON.stringify(filtered.slice(0,30))); } catch {}
  }
  async function getHistory() {
    let arr = [];
    try { arr = await dbAll('history'); } catch {}
    try { const local = JSON.parse(localStorage.getItem('onelife_history') || '[]'); const ids = new Set(arr.map(x=>x.id)); arr.push(...local.filter(x=>!ids.has(x.id))); } catch {}
    return arr.sort((a,b)=>(b.endedAt||0)-(a.endedAt||0));
  }
  function exportSave() {
    if (!game) return;
    const blob = new Blob([JSON.stringify({format:'ONE_LIFE_SAVE',version:D.version,exportedAt:new Date().toISOString(),game}, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download=`one-life-${game.player.name}-save.json`; a.click(); URL.revokeObjectURL(url); toast('JSONを書き出しました。');
  }
  function importSave(file) {
    const reader = new FileReader(); reader.onload = async () => { try { const obj=JSON.parse(reader.result); const candidate=obj.game||obj; if(!validateGame(candidate)) throw new Error('bad'); game=migrateGameState(candidate); await saveSlot('auto',true); closeModal(); if(game.alive===false){showEndScreen();}else{showScreen('game-screen');renderAll();} toast('セーブデータを読み込みました。'); } catch { toast('このファイルはセーブデータとして読み込めません。',true); } }; reader.readAsText(file);
  }

  // ---------- calendar / state ----------
  function initialMinutes() { return Math.floor(Date.UTC(D.world.startYear,D.world.startMonth-1,D.world.startDay,6,0,0)/60000); }
  function dateFromMinutes(minutes) { return new Date(minutes*60000); }
  function dateText(minutes, withTime=false) { const d=dateFromMinutes(minutes); const str=`${d.getUTCFullYear()}年 ${d.getUTCMonth()+1}月 ${d.getUTCDate()}日`; return withTime?`${str} ${String(d.getUTCHours()).padStart(2,'0')}:${String(d.getUTCMinutes()).padStart(2,'0')}`:str; }
  function timeText(minutes) { const d=dateFromMinutes(minutes); return `${String(d.getUTCHours()).padStart(2,'0')}:${String(d.getUTCMinutes()).padStart(2,'0')}`; }
  function getTimeOfDay() { return dateFromMinutes(game.minutes).getUTCHours(); }
  function rankRoll(allowLord=false) { const ranks=D.world.ranks.filter(r=>allowLord||r.id!=='lord'); const total=ranks.reduce((s,r)=>s+r.weight,0); let n=Math.random()*total; for(const r of ranks){n-=r.weight;if(n<=0)return r.id;} return 'slave'; }
  function randomAbility(rank) {
    const pool=D.world.abilities.filter(a=>!a.innate);
    const count=rank==='lord'?3:rank==='dominant'?2:1;
    const chosen=[]; while(chosen.length<count){const a=pick(pool);if(!chosen.some(x=>x.id===a.id))chosen.push(a);}
    return chosen.map(a=>({id:a.id,level:rand(1,3),xp:0,mastery:rand(5,18)}));
  }
  function createPlayer(opts={}) {
    const free=opts.mode==='custom'; const name=(free&&opts.name.trim())?opts.name.trim():`${pick(FIRST_NAMES)}・${pick(['水守','白鐘','雨宮','千歳','朝霧','月代','冬木','遠野','久遠','相沢'])}`;
    // ロードは外部コミュニティで定められた作成条件があるため、試作品の新規主人公では選出しない。
    const rank=rankRoll(false); const city=free?(opts.city||'kikyo'):pick(['kikyo','hikawa','shikka']);
    const cityInfo=cityDef(city); const firstDistrict=cityInfo.districts[0].id;
    const background=free?(opts.background||'ordinary'):pick(D.world.backgrounds).id;
    const bg=bgDef(background);
    const abilities=randomAbility(rank);
    const breathEater=Math.random()<0.035;
    if(breathEater) abilities.push({id:'air_breath',level:1,xp:0,mastery:1});
    const baseMagic=rand(70,94)+(rank==='dominant'?rand(0,5):0);
    const magicEfficiency=rand(85,115)/100;
    const p={
      name,gender:free?(opts.gender||'未設定'):pick(['女性','男性','その他']),age:rand(17,24),birthday:{month:rand(1,12),day:rand(1,28)},rank,city,district:firstDistrict,background,
      health:rand(86,100),fatigue:rand(8,22),mood:rand(58,78),appetite:rand(20,45),thirst:rand(15,35),magic:baseMagic,maxMagic:100,magicEfficiency,airAbsorption:breathEater?0.45/magicEfficiency:rand(6,12)/100,lifeDrain:0.45,
      breathEater,abilities,inventory:{sealed_reserve:2,simple_meal:3,clean_water:2,cloth:1,scrap_metal:1,notebook:1},traits:pick([['慎重','観察好き','忍耐強い'],['好奇心旺盛','行動的','人懐っこい'],['現実的','計画的','手先が器用'],['穏やか','協調的','聞き上手'],['独立心','負けず嫌い','集中力']]),
      skills:{strength:rand(2,5),craft:rand(2,5),focus:rand(2,5),care:rand(2,5),perception:rand(2,5),social:rand(2,5),barter:rand(1,4)},
      family: {background, description:bg.description, familyNames:[pick(['朝霧','雨宮','白鐘','久遠','遠野','月代'])+'家']},
      organization:null,relationships:{},knownNPCs:[],
      dayCount:1,playMinutes:0,visitedCities:[city],visitedDistricts:[firstDistrict]
    };
    return p;
  }
  function createGame(opts={}) {
    const player=createPlayer(opts); const npcStates={};
    D.world.npcs.forEach(n=>{npcStates[n.id]={city:n.city,district:n.district,affinity:n.affinity,trust:n.trust,caution:n.caution,fear:n.fear,met:false,lastTalk:null,known:true};});
    const g={id:`life_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,startedAt:Date.now(),minutes:initialMinutes(),dayCount:1,player,npcs:npcStates,log:[],seenEvents:[],world:{cityTension:{kikyo:32,hikawa:22,shikka:46},marketSupply:50,communityMembers:{kikyo:37,hikawa:22,shikka:18},eventCounter:0,storyFlags:{},completedEvents:[],completedStoryArcs:[],readArchiveIds:[]},endCause:null,alive:true,settings:{sound:true},lastDailyDay:dateText(initialMinutes())};
    g.log.unshift({id:`log_${Date.now()}_birth`,minutes:g.minutes,title:'人生の始まり',text:`${player.name}として、${cityDef(player.city).name}での暮らしが始まった。`,kind:'life'});
    g.log.unshift({id:`log_${Date.now()}_profile`,minutes:g.minutes,title:'人物カルテ作成',text:`ランクは${rankDef(player.rank).name}。${player.breathEater?'特殊体質「息喰い」が確認された。':'空気から吸収できる魔力はごくわずかだ。'}`,kind:'life'});
    return g;
  }
  function addLog(title,text,kind='life') { if(!game)return; game.log.unshift({id:`log_${Date.now()}_${Math.random().toString(36).slice(2,5)}`,minutes:game.minutes,title,text,kind}); if(game.log.length>500)game.log.length=500; }
  function playerLocation() { const c=cityDef(game.player.city), d=districtDef(game.player.city,game.player.district);return `${c?.name||'不明'} / ${d?.name||'不明'}`; }

  // ---------- time simulation ----------
  function advanceTime(minutes, actionMeta={}) {
    if(!game||!game.alive||minutes<=0)return false;
    const beforeDay=Math.floor(game.minutes/1440); const start=game.minutes;
    game.minutes+=minutes; game.playMinutes+=minutes;
    const hours=minutes/60; const p=game.player;
    const airGain=p.airAbsorption*hours*p.magicEfficiency;
    const lifeCost=p.lifeDrain*hours;
    p.magic=clamp(p.magic+airGain-lifeCost,0,p.maxMagic);
    p.fatigue=clamp(p.fatigue+(actionMeta.fatigue||0),0,100);
    p.appetite=clamp(p.appetite+hours*1.25,0,100);
    p.thirst=clamp(p.thirst+hours*1.65,0,100);
    if(p.fatigue>78)p.health=clamp(p.health-hours*0.45,0,100);
    if(p.appetite>85)p.mood=clamp(p.mood-hours*0.35,0,100);
    if(p.thirst>85)p.health=clamp(p.health-hours*0.3,0,100);
    const newDay=Math.floor(game.minutes/1440);
    if(newDay>beforeDay){for(let day=beforeDay+1;day<=newDay;day++){game.dayCount++; dailyWorldUpdate(day);}}
    updateNpcWorld(start,game.minutes);
    if(p.magic<=0.01){p.magic=0;endLife('魔力枯渇により生命活動が停止した。');return false;}
    if(p.health<=0.01){p.health=0;endLife('健康状態が限界に達し、人生が終わった。');return false;}
    if(p.magic<12 && p.magic>0)toast('警告：魔力が枯渇に近づいている。生命維持に必要な供給を確認しよう。',true);
    if(p.fatigue>90)toast('疲労が限界に近い。休息を取る必要がある。',true);
    return true;
  }
  function dailyWorldUpdate(dayIndex) {
    const p=game.player;
    // Calendar birthday: the year changes on the character's recorded birthday.
    const d=dateFromMinutes(game.minutes);
    if(d.getUTCMonth()+1===p.birthday.month && d.getUTCDate()===p.birthday.day && game.dayCount>1){p.age++;addLog('誕生日',`${p.age}歳になった。今日まで生きてこられたことを、少しだけ考える。`);}
    // NPC lives continue even when the player is elsewhere.
    D.world.npcs.forEach(n=>{
      const s=game.npcs[n.id];
      if(Math.random()<0.025){const c=cityDef(s.city);const districts=c?.districts||[];if(districts.length>1&&Math.random()<0.25){s.district=pick(districts).id;}}
      if(Math.random()<0.015){s.affinity=clamp(s.affinity+rand(-1,1),-10,10);}
    });
    Object.keys(game.world.cityTension).forEach(k=>game.world.cityTension[k]=clamp(game.world.cityTension[k]+rand(-2,2),0,100));
    if(Math.random()<0.28) triggerRandomEvent('daily');
    addLog('一日が過ぎた',`${dateText(game.minutes)}。各地で人々の暮らしが続いている。`,'world');
    game.lastDailyDay=dateText(game.minutes);
  }
  function updateNpcWorld(from,to) {
    const hour=dateFromMinutes(to).getUTCHours();
    D.world.npcs.forEach(n=>{
      const s=game.npcs[n.id];
      if (!s) return;
      if (Array.isArray(n.dailyRoute) && n.dailyRoute.length) {
        const route = n.dailyRoute.find(r => hour >= r.start && hour < r.end) || n.dailyRoute[n.dailyRoute.length-1];
        s.city = route.city; s.district = route.district;
        return;
      }
      if(s.city!==n.city && Math.random()<0.01) { s.city=n.city; s.district=n.district; }
      // Important characters keep a recognizable daily rhythm.
      if(n.id==='nagi'){s.city='kikyo';s.district=hour>=8&&hour<18?'kikyo_market':'kikyo_residential';}
      if(n.id==='itsuki'){s.city='kikyo';s.district=hour>=9&&hour<18?'kikyo_clinic':'kikyo_residential';}
      if(n.id==='suzu'){s.city='hikawa';s.district=hour>=8&&hour<17?'hikawa_port':'hikawa_lighthouse';}
      if(n.id==='ren'){s.city='hikawa';s.district=hour>=7&&hour<19?'hikawa_warehouse':'hikawa_residential';}
      if(n.id==='kohaku'){s.city='shikka';s.district=hour>=9&&hour<18?'shikka_surface':'shikka_shelter';}
      if(n.id==='iori'){s.city='shikka';s.district=hour>=9&&hour<17?'shikka_entrance':'shikka_surface';}
    });
  }

  // ---------- actions ----------
  function actionResult(title, message, minutes, meta={}) {
    if(!game?.alive)return;
    const ok=advanceTime(minutes,meta);
    addLog(title,message,'action');
    saveSlot('auto',true);
    renderAll();
    return ok;
  }
  function doRest() {
    const hours=3; const p=game.player;
    p.fatigue=clamp(p.fatigue-26,0,100); p.mood=clamp(p.mood+5,0,100);
    if(p.health<100 && p.magic>20)p.health=clamp(p.health+3,0,100);
    actionResult('休息',`静かな場所で${hours}時間ほど身体を休めた。`,hours*60);
    toast('疲労が回復した。');
  }
  function doSleep() {
    const p=game.player; p.fatigue=clamp(p.fatigue-58,0,100);p.mood=clamp(p.mood+6,0,100);p.health=clamp(p.health+(p.magic>20?5:1),0,100);p.appetite=clamp(p.appetite+7,0,100);p.thirst=clamp(p.thirst+9,0,100);
    actionResult('睡眠','まとまった睡眠を取った。目を覚ますと、街の時間も進んでいた。',8*60);
    toast('睡眠を取った。');
  }
  function doMeal() {
    const p=game.player;
    if((p.inventory.simple_meal||0)<=0){toast('簡素な食事を持っていない。',true);return;}
    p.inventory.simple_meal--;p.appetite=clamp(p.appetite-42,0,100);p.mood=clamp(p.mood+7,0,100);
    actionResult('食事','簡素な食事を味わった。懐かしい味が、少しだけ気持ちを落ち着かせた。なお、魔力飢餓は満たされない。',30);
  }
  function doWater() {
    const p=game.player;if((p.inventory.clean_water||0)<=0){toast('浄水ボトルを持っていない。',true);return;}
    p.inventory.clean_water--;p.thirst=clamp(p.thirst-50,0,100);p.mood=clamp(p.mood+1,0,100);
    actionResult('水分補給','浄水を飲み、喉の渇きを癒した。',10);
  }
  function useReserve() {
    const p=game.player;if((p.inventory.sealed_reserve||0)<=0){toast('封入魔力パックを持っていない。',true);return;}
    if(p.magic>=p.maxMagic-1){toast('魔力は十分に満ちている。',true);return;}
    p.inventory.sealed_reserve--;const gained=Math.min(32,p.maxMagic-p.magic);p.magic=clamp(p.magic+gained,0,p.maxMagic);
    actionResult('魔力の補給',`封入魔力パックから魔力を補い、魔力が約${Math.round(gained)}回復した。`,10);
  }
  function workAction(professionId) {
    const prof=D.world.professions.find(x=>x.id===professionId);if(!prof)return;
    if(game.player.fatigue>88){toast('疲労が高すぎる。先に休息を取ろう。',true);return;}
    const p=game.player;Object.entries(prof.reward).forEach(([id,n])=>p.inventory[id]=(p.inventory[id]||0)+n);
    p.skills[prof.stat]=Math.min(100,(p.skills[prof.stat]||1)+rand(1,3));p.mood=clamp(p.mood+2,0,100);
    actionResult(prof.name,`${prof.description} 作業の対価として物資を受け取った。`,4*60,{fatigue:rand(15,24)});
  }
  function trainAbility(abilityId) {
    const own=game.player.abilities.find(a=>a.id===abilityId);const def=abilityDef(abilityId);if(!own||!def)return;
    const cost=def.cost*(1+own.level*0.2);
    if(game.player.magic<cost+3){toast('訓練に必要な魔力が足りない。',true);return;}
    game.player.magic-=cost;own.xp=(own.xp||0)+rand(2,5);own.mastery=clamp((own.mastery||0)+rand(2,4),0,100);
    if(own.xp>=10){own.xp-=10;own.level++;toast(`${def.name}の習熟度が上がった。`);}
    actionResult('能力訓練',`${def.name}の扱いを練習した。消費魔力は${cost.toFixed(1)}。`,2*60,{fatigue:14});
  }
  function useAbility(abilityId) {
    const own=game.player.abilities.find(a=>a.id===abilityId);const def=abilityDef(abilityId);if(!own||!def)return;
    if(def.innate){toast('これは能力ではなく、先天的な体質だ。');return;}
    const cost=def.cost*(1+(own.level-1)*0.25);
    if(game.player.magic<cost+2){toast('発動に必要な魔力が足りない。',true);return;}
    game.player.magic-=cost;own.xp=(own.xp||0)+2;own.mastery=clamp((own.mastery||0)+1,0,100);
    if(def.type==='sense'||def.type==='special'){game.player.skills.perception=Math.min(100,game.player.skills.perception+1);}
    if(def.type==='mind'){game.player.mood=clamp(game.player.mood+3,0,100);}
    actionResult(`${def.name}を使用`,`${def.name}を短時間だけ使用した。魔力を${cost.toFixed(1)}消費した。`,20,{fatigue:3});
  }
  function exploreAction() {
    const d=districtDef(game.player.city,game.player.district);const city=cityDef(game.player.city);
    const minutes=d?.danger>=4?120:90;
    const roll=Math.random();let msg='街の様子を確かめながら歩いた。';
    if(roll<0.22){const cityPool=game.player.city==='hikawa'?['dried_fish','fishing_line','net_piece','harbor_manifest','herb','scrap_metal']:game.player.city==='shikka'?['tunnel_sketch','woven_basket','ceramic_filter','field_notes','glass_piece','herb']:['map_fragment','old_manual','paper_bundle','chalk_bundle','cloth_roll','scrap_metal'];const reward=pick(cityPool);game.player.inventory[reward]=(game.player.inventory[reward]||0)+1;msg=`周囲を調べ、${itemDef(reward).name}を見つけた。`;}
    else if(roll<0.42){const known=pick(D.world.npcs.filter(n=>n.city===game.player.city));const s=game.npcs[known.id];s.met=true;game.player.knownNPCs.push(known.id);msg=`${known.name}の姿を見かけ、軽く会釈を交わした。`;}
    else if(roll<0.56){game.player.mood=clamp(game.player.mood+4,0,100);msg='街の小さな風景に目が留まった。少しだけ気持ちが軽くなった。';}
    else if(d?.danger>=4 && roll<0.75){game.player.fatigue=clamp(game.player.fatigue+8,0,100);msg='足場の悪い場所を避けて戻った。思ったより疲れた。';}
    actionResult('街を探索',msg,minutes,{fatigue:d?.danger>=4?12:7});
    if(roll>0.78)triggerRandomEvent('explore');
  }
  function studyAction() { browseArchive(); }
  function localChatterPool(city=game.player.city,district=game.player.district) {
    const exact=(D.world.chatter||[]).filter(x=>x.city===city&&x.district===district);
    if(exact.length)return exact;
    const sameCity=(D.world.chatter||[]).filter(x=>x.city===city);
    return sameCity.length?sameCity:(D.world.chatter||[]);
  }
  function streetChatter() {
    const line=pick(localChatterPool());
    if(!line){toast('今は話し声が聞こえない。');return;}
    const nearby=availablePeople('nearby');
    const speaker=nearby.length?pick(nearby):null;
    const speakerName=speaker?.name||line.speaker||'近くの住民';
    const speakerNpc=speaker?`<p class="muted">${esc(speaker.name)} / ${esc(speaker.job)} ・ ${esc(speaker.personality)}</p>`:'';
    openModal(`<div class="section-kicker">STREET CHATTER / LOCAL TALK</div><h2>${esc(line.topic)}</h2>${speakerNpc}<div class="archive-reading"><b>${esc(speakerName)}</b><p>${esc(line.text)}</p></div><p class="muted">特別な用事ではない。街の人が何気なく話していることに耳を傾けた。</p><div class="choice-list"><button class="choice-button" data-chatter-choice="0">相槌を打って少し話す</button><button class="choice-button" data-chatter-choice="1">別の話題を振ってみる</button><button class="choice-button" data-chatter-choice="2">聞くだけ聞いて戻る</button></div>`);
    document.querySelectorAll('[data-chatter-choice]').forEach(btn=>btn.onclick=()=>{
      const n=Number(btn.dataset.chatterChoice);closeModal();
      if(speaker){const st=getNpcState(speaker.id);if(st){st.met=true;if(!game.player.knownNPCs.includes(speaker.id))game.player.knownNPCs.push(speaker.id);if(n===0)adjustRelation(speaker.id,{affinity:1,trust:1});if(n===1)adjustRelation(speaker.id,{affinity:1});}}
      if(n===0)game.player.mood=clamp(game.player.mood+3,0,100);
      if(n===1)game.player.skills.social=Math.min(100,game.player.skills.social+1);
      actionResult('街角の雑談',`${speakerName}との何気ない会話を楽しんだ。「${line.topic}」という話題から、暮らしの小さな発見を共有した。`,10,{fatigue:0});
    });
  }
  function browseArchive() {
    const entries=D.world.archive||[];
    const local=entries.filter(x=>x.city===game.player.city&&x.district===game.player.district&&!game.world.readArchiveIds.includes(x.id));
    const sameCity=entries.filter(x=>x.city===game.player.city&&!game.world.readArchiveIds.includes(x.id));
    const pool=local.length?local:sameCity.length?sameCity:entries.filter(x=>!game.world.readArchiveIds.includes(x.id));
    if(!pool.length){toast('この人生で読める記録片はすべて目を通したようだ。');return;}
    const entry=pick(pool);
    openModal(`<div class="section-kicker">LOCAL ARCHIVE / ${esc(entry.category)}</div><h2>${esc(entry.title)}</h2><div class="archive-meta">${esc(cityDef(entry.city)?.name||'不明')} / ${esc(districtDef(entry.city,entry.district)?.name||'不明')} ・ ${esc(entry.author)}</div><div class="archive-reading"><p>${esc(entry.text)}</p></div><p class="muted">記録は当時の経験や観察を残したもの。今の状況と一致するか、自分で確かめる必要がある。</p><div class="modal-actions"><button class="btn btn-primary" id="archive-finish">読み終える（1時間）</button><button class="btn btn-quiet" id="archive-close">あとで読む</button></div>`);
    $('archive-close').onclick=closeModal;
    $('archive-finish').onclick=()=>{closeModal();game.world.readArchiveIds.push(entry.id);game.player.skills.focus=Math.min(100,game.player.skills.focus+2);game.player.mood=clamp(game.player.mood+1,0,100);actionResult('記録を読む',`${entry.title}を読み、${entry.category}に関する知識を得た。`,60,{fatigue:2});};
  }
  function socializeAction() {
    const candidates=availablePeople('nearby');if(!candidates.length){toast('この地区で会える人物はいない。',true);return;}openPersonModal(candidates[0].id);
  }

  // ---------- people / relationships ----------
  function availablePeople(filter='nearby') {
    return D.world.npcs.filter(n=>{const s=game.npcs[n.id];if(!s)return false;if(filter==='nearby')return s.city===game.player.city&&s.district===game.player.district;if(filter==='city')return s.city===game.player.city;return true;});
  }
  function getNpcState(npcId){return game?.npcs?.[npcId];}
  function adjustRelation(npcId,values={}) {
    const s=getNpcState(npcId);if(!s)return;
    Object.keys(values).forEach(k=>{if(typeof s[k]==='number')s[k]=clamp(s[k]+values[k],-10,10);});
    s.met=true;if(!game.player.knownNPCs.includes(npcId))game.player.knownNPCs.push(npcId);
  }
  function meetNpc(npcId) {
    const npc=D.world.npcs.find(n=>n.id===npcId);const s=getNpcState(npcId);if(!npc||!s)return;
    if(s.city!==game.player.city){toast('別の都市にいる。先に移動しよう。',true);return;}
    if(s.district!==game.player.district){openModal(`<div class="section-kicker">MEET SOMEONE</div><h2>${esc(npc.name)}に会いに行く</h2><p>${esc(npc.name)}は現在「${esc(districtDef(s.city,s.district)?.name||'不明')}」にいる。移動して会いに行く？</p><div class="modal-actions"><button class="btn btn-primary" id="meet-travel">移動する（30分）</button><button class="btn btn-quiet" id="meet-cancel">やめる</button></div>`);
      $('meet-travel').onclick=()=>{closeModal();travelTo(s.city,s.district,false);openPersonModal(npcId);};$('meet-cancel').onclick=closeModal;return;}
    openPersonModal(npcId);
  }
  function openPersonModal(npcId) {
    const npc=D.world.npcs.find(n=>n.id===npcId);const s=getNpcState(npcId);if(!npc||!s)return;
    const relationship=`好感 ${s.affinity>=0?'+':''}${s.affinity} / 信頼 ${s.trust>=0?'+':''}${s.trust} / 警戒 ${s.caution}`;
    openModal(`<div class="section-kicker">PERSONAL FILE / ${esc(npc.job)}</div><h2>${esc(npc.name)}</h2><div class="person-meta">${npc.age}歳・${esc(npc.gender)}・${esc(rankDef(npc.rank)?.name||npc.rank)}</div><p>${esc(npc.bio)}</p><div class="modal-divider"></div><p><b>性格：</b>${esc(npc.personality)}<br><b>目的：</b>${esc(npc.goal)}<br><b>好きなもの：</b>${esc((npc.likes||[]).join('、')||'特になし')}<br><b>日々の行動：</b>${esc(npc.schedule||'日によって異なる')}<br><b>関係：</b>${esc(relationship)}</p><div class="choice-list"><button class="choice-button" data-talk="greet">挨拶する <small>（15分）</small></button><button class="choice-button" data-talk="listen">相手の話を聞く <small>（30分）</small></button><button class="choice-button" data-talk="ask">街の噂を尋ねる <small>（30分）</small></button><button class="choice-button" data-talk="help">小さな手伝いを申し出る <small>（1時間）</small></button><button class="choice-button" data-talk="chatter">くだらない雑談をする <small>（10分）</small></button></div><div class="modal-actions"><button class="btn btn-quiet" id="person-close">閉じる</button></div>`);
    $('person-close').onclick=closeModal;
    document.querySelectorAll('[data-talk]').forEach(btn=>btn.onclick=()=>talkToNpc(npcId,btn.dataset.talk));
  }
  function talkToNpc(npcId,kind) {
    const npc=D.world.npcs.find(n=>n.id===npcId);const s=getNpcState(npcId);if(!npc||!s)return;
    let title='会話',text='';let minutes=15;let changes={};
    const personalLines=npc.dialogues?.[kind];
    if(kind==='greet'){text=personalLines?.length?pick(personalLines):`${npc.name}に挨拶した。${npc.personality}らしい調子で短く返事をしてくれた。`;changes={affinity:1,caution:-1};minutes=15;}
    if(kind==='listen'){text=personalLines?.length?pick(personalLines):`${npc.name}は${(npc.likes||[])[0]||'最近の暮らし'}について話し始めた。仕事のこと、昔のこと、今日見つけた小さな発見へと話題が広がる。`;changes={affinity:2,trust:1,caution:-1};minutes=30;game.player.skills.social=Math.min(100,game.player.skills.social+1);}
    if(kind==='ask'){text=personalLines?.length?pick(personalLines):`${npc.name}から街の様子を聞いた。${npc.rumor||npc.schedule||'最近の変化について、確かなことと噂を分けて話してくれた。'}`;changes={trust:1};minutes=30;game.player.mood=clamp(game.player.mood+2,0,100);}
    if(kind==='help'){text=personalLines?.length?pick(personalLines):`${npc.name}の小さな用事を手伝った。${npc.goal}という目標に、ほんの少し近づく手助けになったようだ。`;changes={affinity:2,trust:2,caution:-1};minutes=60;game.player.skills.care=Math.min(100,game.player.skills.care+1);}
    if(kind==='chatter'){text=personalLines?.length?pick(personalLines):pick(localChatterPool(s.city,s.district)).text;changes={affinity:1};minutes=10;game.player.mood=clamp(game.player.mood+2,0,100);}
    adjustRelation(npcId,changes);s.lastTalk=game.minutes;
    closeModal();actionResult(`会話：${npc.name}`,text,minutes,{fatigue:kind==='help'?5:1});toast(`${npc.name}との関係が少し変化した。`);
  }

  // ---------- city / barter / events ----------
  function travelTo(cityId,districtId,ask=true) {
    const fromCity=game.player.city;const fromDistrict=game.player.district;
    const targetCity=cityDef(cityId);const targetDistrict=districtDef(cityId,districtId);if(!targetCity||!targetDistrict)return;
    if(fromCity===cityId&&fromDistrict===districtId){toast('すでにその場所にいる。');return;}
    const duration=fromCity===cityId?30:(fromCity==='kikyo'&&cityId==='hikawa'||fromCity==='hikawa'&&cityId==='kikyo'?120:fromCity==='kikyo'&&cityId==='shikka'||fromCity==='shikka'&&cityId==='kikyo'?210:300);
    const warning=targetDistrict.danger>=4?`<p class="warning-line">注意：この地区は危険度が高い。移動や探索には余裕を持とう。</p>`:'';
    if(ask){openModal(`<div class="section-kicker">TRAVEL INFORMATION</div><h2>${esc(targetCity.name)} / ${esc(targetDistrict.name)}</h2><p>${esc(targetDistrict.description)}</p><p>移動時間：約${duration>=60?`${Math.floor(duration/60)}時間${duration%60?`${duration%60}分`:''}`:`${duration}分`}<br>危険度：${'◆'.repeat(targetDistrict.danger)}${'◇'.repeat(5-targetDistrict.danger)}</p>${warning}<div class="modal-actions"><button class="btn btn-primary" id="confirm-travel">移動する</button><button class="btn btn-quiet" id="cancel-travel">やめる</button></div>`);$('confirm-travel').onclick=()=>{closeModal();travelTo(cityId,districtId,false);};$('cancel-travel').onclick=closeModal;return;}
    game.player.city=cityId;game.player.district=districtId;if(!game.player.visitedCities.includes(cityId))game.player.visitedCities.push(cityId);if(!game.player.visitedDistricts.includes(districtId))game.player.visitedDistricts.push(districtId);
    const msg=`${cityDef(fromCity).name}の${districtDef(fromCity,fromDistrict).name}から、${targetCity.name}の${targetDistrict.name}へ移動した。`;
    actionResult('移動',msg,duration,{fatigue:Math.max(2,Math.round(duration/25))});
    if(targetDistrict.danger>=4)toast('危険な地区に到着した。周囲をよく確認しよう。',true);
  }
  function barterCost(itemId) {
    const base=itemDef(itemId)?.value||1;const local=game.player.city==='hikawa'&&itemId==='simple_meal'?0.8:game.player.city==='shikka'&&itemId==='scrap_metal'?0.8:1;
    return Math.max(1,Math.round(base*local));
  }
  function openExchange() {
    const have=game.player.inventory;
    const choices=[
      {from:'scrap_metal',count:2,to:'sealed_reserve',out:1,desc:'金属片2個 → 封入魔力パック1個'},
      {from:'cloth',count:1,to:'simple_meal',out:2,desc:'丈夫な布1枚 → 簡素な食事2個'},
      {from:'herb',count:1,to:'clean_water',out:2,desc:'乾燥薬草1個 → 浄水ボトル2本'},
      {from:'map_fragment',count:1,to:'scrap_metal',out:1,desc:'古地図の断片1枚 → 金属片1個'}
    ];
    const list=choices.map((c,i)=>{const ok=(have[c.from]||0)>=c.count;return `<button class="exchange-btn" data-trade="${i}" ${ok?'':'disabled'} style="${ok?'':'opacity:.35;cursor:not-allowed'}">${esc(c.desc)}</button>`;}).join('');
    openModal(`<div class="section-kicker">BARTER / LOCAL MARKET</div><h2>物々交換</h2><p>品物ごとに需要が異なる。ここでは近隣の共同体が提示している交換条件を確認できる。</p><div class="choice-list">${list}</div><div class="modal-actions"><button class="btn btn-quiet" id="trade-close">閉じる</button></div>`);
    $('trade-close').onclick=closeModal;
    const trades=[{from:'scrap_metal',count:2,to:'sealed_reserve',out:1},{from:'cloth',count:1,to:'simple_meal',out:2},{from:'herb',count:1,to:'clean_water',out:2},{from:'map_fragment',count:1,to:'scrap_metal',out:1}];
    document.querySelectorAll('[data-trade]').forEach(btn=>btn.onclick=()=>{const t=trades[Number(btn.dataset.trade)];game.player.inventory[t.from]-=t.count;game.player.inventory[t.to]=(game.player.inventory[t.to]||0)+t.out;closeModal();actionResult('物々交換',`${itemDef(t.from).name}を渡し、${itemDef(t.to).name}を受け取った。`,15);});
  }
  function eventIsEligible(e) {
    if(game.seenEvents.includes(e.id))return false;
    if(e.city && e.city!==game.player.city)return false;
    if(e.district && e.district!==game.player.district)return false;
    if(e.requirements?.minDay && game.dayCount<e.requirements.minDay)return false;
    if(e.requiresEvent && !game.world.completedEvents.includes(e.requiresEvent))return false;
    return true;
  }
  function triggerRandomEvent(source='daily') {
    if(!game?.alive)return;
    game.world.completedEvents ||= [];game.world.storyFlags ||= {};
    const eligible=D.world.events.filter(eventIsEligible);
    const major=eligible.filter(e=>e.important===true);
    const regular=eligible.filter(e=>e.important!==true);
    let event=null;
    if(major.length && (!regular.length || Math.random()<0.48)) event=pick(major);
    else if(regular.length) event=pick(regular);
    else if(major.length) event=pick(major);
    if(!event){toast('この地区で起きる新しい出来事は、今のところ見つからない。');return;}
    game.world.eventCounter++;
    openEventModal(event,source);
  }
  function openEventModal(event,source) {
    const kicker=event.important?`IMPORTANT STORY / ${esc(event.arcTitle||'MAJOR EVENT')} / 第${event.chapter||1}章`:`WORLD EVENT / ${source==='daily'?'DAILY LIFE':'ENCOUNTER'}`;
    let continuation='';
    if(event.important&&event.chapter>1){
      const arc=event.arcId.replace('arc_','');const prev=String(event.chapter-1).padStart(2,'0');
      if(game.world.storyFlags?.[`arc_${arc}_chapter_${prev}_careful`]) continuation='<p class="story-continuity">前章では、関係者の話をそろえてから進める道を選んだ。その確認の積み重ねが、今回の相談にも活かされている。</p>';
      else if(game.world.storyFlags?.[`arc_${arc}_chapter_${prev}_practical`]) continuation='<p class="story-continuity">前章では、小さく試して結果を記録する道を選んだ。その記録が、今回の判断材料として机に並べられている。</p>';
    }
    openModal(`<div class="section-kicker">${kicker}</div><h2>${esc(event.title)}</h2><p>${esc(event.text)}</p>${continuation}${event.important?'<p class="tiny-tag story-tag">重要イベント — 選択は今後の章や人物関係に記録される</p>':''}<div class="choice-list">${event.choices.map((c,i)=>`<button class="choice-button" data-event-choice="${i}">${esc(c.label)}</button>`).join('')}</div>`);
    document.querySelectorAll('[data-event-choice]').forEach(btn=>btn.onclick=()=>resolveEventChoice(event,Number(btn.dataset.eventChoice)));
  }
  function resolveEventChoice(event,index) {
    const c=event.choices[index];if(!c||!game)return;let msg='';const p=game.player;
    switch(c.effect){
      case 'calm':p.mood=clamp(p.mood+4,0,100);msg='気持ちが少し落ち着いた。';break;
      case 'focus':p.skills.focus=Math.min(100,p.skills.focus+1);msg='集中力が少し高まった。';break;
      case 'record':p.inventory.notebook=(p.inventory.notebook||0);msg='気づきを人生の記録に残した。';break;
      case 'social':p.skills.social=Math.min(100,p.skills.social+1);p.mood=clamp(p.mood+2,0,100);msg='人とのつながりを意識した。';break;
      case 'rest':p.fatigue=clamp(p.fatigue-6,0,100);msg='短い休息を取った。';break;
      case 'magic':p.magic=clamp(p.magic+2,0,p.maxMagic);msg='空気からわずかな魔力を得た。';break;
      case 'kind':p.mood=clamp(p.mood+4,0,100);p.skills.care=Math.min(100,p.skills.care+1);msg='誰かを気にかける行動をした。';break;
      case 'craft':p.skills.craft=Math.min(100,p.skills.craft+1);msg='手仕事の経験を得た。';break;
      case 'neutral':msg='そのまま様子を見ることにした。';break;
      default:msg='今日はそのままにしておくことにした。';
    }
    if(c.setFlag)game.world.storyFlags[c.setFlag]=true;
    if(c.reward&&typeof c.reward==='object')Object.entries(c.reward).forEach(([id,n])=>{if(itemDef(id))p.inventory[id]=(p.inventory[id]||0)+n;});
    if(c.relation&&event.characterId)adjustRelation(event.characterId,c.relation);
    if(event.characterId && event.important)adjustRelation(event.characterId,{affinity:1,trust:1});
    if(!game.seenEvents.includes(event.id))game.seenEvents.push(event.id);
    if(!game.world.completedEvents.includes(event.id))game.world.completedEvents.push(event.id);
    if(event.ending && event.arcId && !game.world.completedStoryArcs.includes(event.arcId))game.world.completedStoryArcs.push(event.arcId);
    closeModal();addLog(`${event.important?'重要イベント':'出来事'}：${event.title}`,`${c.label}。${c.result||''} ${msg}`,'event');saveSlot('auto',true);renderAll();toast(event.important?'重要イベントの記録を保存した。':msg);
  }

  // ---------- life end / UI ----------
  async function endLife(cause) {
    if(!game||!game.alive)return;
    game.alive=false;game.endCause=cause;addLog('LIFE END',cause,'life');await saveSlot('auto',true);await saveHistory();showEndScreen();
  }
  function showEndScreen() {
    if(!game)return;
    const p=game.player;const years=Math.max(0,Math.floor((game.playMinutes/60)/24/365));
    $('end-title').textContent=p.name+'の人生';$('end-summary').textContent=`${dateText(game.minutes)}、${p.name}としての人生が記録された。${game.endCause||'人生を終えた。'} この世界に残した記録は、次の人生からも読み返すことができる。`;
    $('end-stats').innerHTML=`<div class="end-stat"><b>${p.age}歳</b><span>最終年齢</span></div><div class="end-stat"><b>${game.dayCount}日</b><span>生きた日数</span></div><div class="end-stat"><b>${game.log.length}</b><span>記録件数</span></div>`;
    showScreen('end-screen');
  }
  function showScreen(id) { ['title-screen','birth-screen','game-screen','end-screen'].forEach(x=>$(x).classList.toggle('hidden',x!==id)); }
  function openModal(html) { $('modal-content').innerHTML=html;$('modal-layer').classList.remove('hidden');currentModal=true; }
  function closeModal() { $('modal-layer').classList.add('hidden');$('modal-content').innerHTML='';currentModal=null; }
  function toast(message,error=false) { const node=document.createElement('div');node.className='toast';node.style.borderLeftColor=error?'#d18b65':'var(--red)';node.textContent=message;$('toast-region').append(node);setTimeout(()=>node.remove(),3800); }
  function showView(view) { document.querySelectorAll('.view').forEach(el=>el.classList.remove('active-view'));$(`view-${view}`)?.classList.add('active-view');document.querySelectorAll('.nav-item').forEach(el=>el.classList.toggle('active',el.dataset.view===view));renderView(view);$('main-content').scrollTo({top:0,behavior:'smooth'}); }
  function renderHud() {
    const p=game.player;const d=dateFromMinutes(game.minutes);$('hud-date').textContent=dateText(game.minutes);$('hud-time').textContent=timeText(game.minutes);$('hud-age').textContent=`${p.age}歳`;$('hud-rank').textContent=rankDef(p.rank)?.name||p.rank;$('hud-place').textContent=playerLocation();
    $('hud-life').textContent=p.magic<12?'危険':p.magic<28?'注意':'安定';$('hud-life').style.color=p.magic<12?'#db8584':p.magic<28?'#d5ad79':'var(--green)';
  }
  function renderHome() {
    const p=game.player;const city=cityDef(p.city),district=districtDef(p.city,p.district);const hour=getTimeOfDay();
    $('home-weather').textContent=city.id==='hikawa'?'海風':'薄曇り';$('home-daylabel').textContent=`第${game.dayCount}日`;
    $('home-greeting').textContent=hour<5?'夜はまだ深い。':hour<11?'今日を始めよう。':hour<17?'今日を生きている。':hour<21?'夕暮れが近い。':'静かな夜になった。';
    $('home-location-copy').textContent=`${city.name}の${district.name}。${district.description}`;
    $('magic-value').textContent=`${Math.round(p.magic)} / ${p.maxMagic}`;$('magic-meter').style.width=`${p.magic/p.maxMagic*100}%`;$('magic-hint').textContent=p.breathEater?'息喰い：空気から生命維持分を吸収できる':p.magic<20?'魔力飢餓が進んでいる。供給を確保しよう':'生命維持に必要な魔力を確認しよう';
    $('fatigue-value').textContent=`${Math.round(p.fatigue)}%`;$('fatigue-meter').style.width=`${p.fatigue}%`;$('fatigue-hint').textContent=p.fatigue>75?'疲労が蓄積している':'休息で回復する';
    $('health-value').textContent=`${Math.round(p.health)}%`;$('health-meter').style.width=`${p.health}%`;$('health-hint').textContent=p.health<55?'体調に注意が必要':'体調は安定している';
    $('mood-value').textContent=`${Math.round(p.mood)}%`;$('mood-meter').style.width=`${p.mood}%`;$('mood-hint').textContent=p.mood<35?'気分転換や交流を考えよう':'小さな交流も大切だ';
    $('daily-summary').innerHTML=`<div class="daily-stat"><span>食欲</span><b>${Math.round(p.appetite)}%</b></div><div class="daily-stat"><span>喉の渇き</span><b>${Math.round(p.thirst)}%</b></div><div class="daily-stat"><span>備蓄パック</span><b>${p.inventory.sealed_reserve||0}個</b></div>`;
    $('home-event-list').innerHTML=game.log.slice(0,4).map(e=>`<div class="event-entry"><div class="event-time">${esc(timeText(e.minutes))}</div><div><b>${esc(e.title)}</b><p>${esc(e.text)}</p></div></div>`).join('')||'<p class="muted">まだ記録はありません。</p>';
  }
  const actionData={
    life:[
      {id:'sleep',icon:'☾',name:'睡眠',desc:'まとまった睡眠を取り、疲労と体調を回復する。',time:'8時間',run:doSleep},
      {id:'rest',icon:'⌁',name:'休息',desc:'短い休息で疲労を和らげ、気持ちを整える。',time:'3時間',run:doRest},
      {id:'meal',icon:'◇',name:'食事',desc:'味覚や満足感を得る。魔力飢餓は満たされない。',time:'30分',run:doMeal},
      {id:'water',icon:'◌',name:'水分補給',desc:'浄水を飲み、喉の渇きを癒す。',time:'10分',run:doWater},
      {id:'reserve',icon:'✧',name:'魔力を補給',desc:'封入魔力パックを使い、生命維持の魔力を補う。',time:'10分',run:useReserve}
    ],
    work:[
      {id:'work',icon:'▤',name:'仕事を探す',desc:'地区で募集されている手伝いを選ぶ。物資を対価として得られる。',time:'4時間',run:openWorkModal},
      {id:'train',icon:'✦',name:'能力訓練',desc:'保有能力を練習し、習熟度を高める。魔力を消費する。',time:'2時間',run:openTrainingModal},
      {id:'study',icon:'⌕',name:'記録を読む',desc:'街に残された生活知識や昔の情報を読む。',time:'1時間',run:studyAction}
    ],
    explore:[
      {id:'explore',icon:'⌖',name:'周辺を探索',desc:'地区を歩き、物資や人々、街の変化を探す。',time:'1〜2時間',run:exploreAction},
      {id:'talk',icon:'◎',name:'近くの人と交流',desc:'同じ地区にいる人物と会話する。',time:'15〜60分',run:socializeAction},
      {id:'chatter',icon:'☷',name:'街角の雑談',desc:'暮らしのどうでもいい話や、小さな噂を聞いてみる。',time:'10分',run:streetChatter},
      {id:'exchange',icon:'⇄',name:'物々交換',desc:'近くの交換所で品物を交換する。',time:'15分',run:openExchange}
    ]
  };
  function renderActions() {
    ['life','work','explore'].forEach(group=>{$(`${group}-actions`).innerHTML=actionData[group].map(a=>`<button class="action-card" data-action="${a.id}"><span class="action-icon">${a.icon}</span><b>${esc(a.name)}</b><p>${esc(a.desc)}</p><small>⌛ ${esc(a.time)}</small></button>`).join('');});
    document.querySelectorAll('[data-action]').forEach(btn=>{const a=Object.values(actionData).flat().find(x=>x.id===btn.dataset.action);if(a)btn.onclick=a.run;});
    const stats=D.world.contentStats;if($('content-depth-summary')&&stats)$('content-depth-summary').innerHTML=`<b>世界データベース</b><span>能力 ${stats.abilities}種</span><span>イベント ${stats.events}種（重要 ${stats.importantEvents}種）</span><span>雑談 ${stats.chatterEntries.toLocaleString('ja-JP')}件</span><span>記録 ${stats.archiveEntries.toLocaleString('ja-JP')}件</span>`;
  }
  function openWorkModal() {
    const city=game.player.city;const jobs=D.world.professions.filter(p=>!p.city||p.city===city);
    openModal(`<div class="section-kicker">WORK / EXCHANGE FOR GOODS</div><h2>仕事を選ぶ</h2><p>通貨による給料はない。仕事の対価は、物資やサービスで受け取る。</p><div class="choice-list">${jobs.map(j=>`<button class="choice-button" data-job="${j.id}"><b>${esc(j.name)}</b><br><small>${esc(j.description)}</small><br><small>対価：${Object.entries(j.reward).map(([id,n])=>`${esc(itemDef(id).name)}×${n}`).join('、')}</small></button>`).join('')}</div><div class="modal-actions"><button class="btn btn-quiet" id="work-close">閉じる</button></div>`);
    $('work-close').onclick=closeModal;document.querySelectorAll('[data-job]').forEach(btn=>btn.onclick=()=>{const id=btn.dataset.job;closeModal();workAction(id);});
  }
  function openTrainingModal() {
    const list=game.player.abilities.map(a=>{const d=abilityDef(a.id);return `<button class="choice-button" data-train="${a.id}"><b>${esc(d.name)}</b><br><small>${esc(d.description)} / Lv.${a.level} / 消費 ${d.cost}</small></button>`;}).join('');
    openModal(`<div class="section-kicker">TRAINING</div><h2>能力訓練</h2><p>強い能力ほど魔力消費が大きい。現在の魔力を確認しながら訓練しよう。</p><div class="choice-list">${list||'<p>訓練できる能力がありません。</p>'}</div><div class="modal-actions"><button class="btn btn-quiet" id="train-close">閉じる</button></div>`);
    $('train-close').onclick=closeModal;document.querySelectorAll('[data-train]').forEach(btn=>btn.onclick=()=>{const id=btn.dataset.train;closeModal();trainAbility(id);});
  }
  function renderPeople() {
    const filter=$('people-filter').value;const arr=availablePeople(filter);$('people-count').textContent=`表示中：${arr.length}人`;
    $('people-list').innerHTML=arr.map(n=>{const s=game.npcs[n.id];const place=districtDef(s.city,s.district)?.name||'';return `<article class="person-card"><div class="person-avatar">${esc(n.name.slice(0,1))}</div><div class="person-info"><h3>${esc(n.name)}</h3><div class="person-meta">${n.age}歳 / ${esc(rankDef(n.rank)?.name||n.rank)} / ${esc(n.job)}</div><p class="person-bio">${esc(n.bio)}</p><div class="person-relations"><span class="rel-chip">好感 ${s.affinity>=0?'+':''}${s.affinity}</span><span class="rel-chip">信頼 ${s.trust>=0?'+':''}${s.trust}</span><span class="rel-chip">${esc(cityDef(s.city).name)}・${esc(place)}</span></div></div><button data-meet="${n.id}">会いに行く・話す →</button></article>`;}).join('')||'<div class="panel-card"><p class="muted">この条件に当てはまる人物はいない。</p></div>';
    document.querySelectorAll('[data-meet]').forEach(b=>b.onclick=()=>meetNpc(b.dataset.meet));
  }
  function renderInventory() {
    const inv=game.player.inventory;const total=Object.values(inv).reduce((a,b)=>a+b,0);$('inventory-summary').innerHTML=`<span>所持品合計 <b>${total}個</b></span><span>魔力供給品 <b>${inv.sealed_reserve||0}個</b></span><span>食事 <b>${inv.simple_meal||0}個</b></span>`;
    $('inventory-list').innerHTML=Object.entries(inv).filter(([,n])=>n>0).map(([id,n])=>{const d=itemDef(id);return d?`<div class="item-row"><div><b>${esc(d.name)}</b><small>${esc(d.category)} — ${esc(d.description)}</small></div><span class="item-count">× ${n}</span></div>`:'';}).join('')||'<p class="muted">所持品はありません。</p>';
    $('exchange-description').textContent=`${cityDef(game.player.city).name}の交換所。物資の需要に応じて条件が変わる。`;
    $('exchange-options').innerHTML='<button class="exchange-btn" id="open-exchange-now">交換内容を確認する →</button>';$('open-exchange-now').onclick=openExchange;
  }
  let abilityLibraryLimit = 30;
  function renderAbilityLibrary(reset=true) {
    const search=$('ability-search');const filter=$('ability-type-filter');const list=$('ability-library-list');if(!search||!filter||!list)return;
    if(reset)abilityLibraryLimit=30;
    const q=search.value.trim().toLowerCase();const type=filter.value;
    const all=D.world.abilities.filter(a=>(type==='all'||a.type===type)&&(!q||`${a.name} ${a.description} ${a.limitation||''}`.toLowerCase().includes(q)));
    const shown=all.slice(0,abilityLibraryLimit);
    list.innerHTML=shown.map(a=>`<article class="ability-card library-ability-card"><h4>${esc(a.name)}</h4><p>${esc(a.description)}</p><div class="ability-meta"><span>${esc(D.world.abilityTypes.find(t=>t.id===a.type)?.name||a.type)}</span><span>消費 ${a.cost} / 強度 ${a.power}</span></div><p class="ability-limitation"><b>制約：</b>${esc(a.limitation||'効果範囲や持続には限界がある。')}</p></article>`).join('')||'<p class="muted">該当する能力はありません。</p>';
    $('ability-library-count').textContent=`${all.length}種中 ${shown.length}種を表示`;
    $('ability-library-more').classList.toggle('hidden',shown.length>=all.length);
  }
  function renderAbilities() {
    const p=game.player;const bg=bgDef(p.background);const city=cityDef(p.city);
    $('character-sheet').innerHTML=`<div class="sheet-card"><span>名前 / NAME</span><b>${esc(p.name)}</b></div><div class="sheet-card"><span>年齢 / AGE</span><b>${p.age}歳</b></div><div class="sheet-card"><span>ランク / RANK</span><b>${esc(rankDef(p.rank).name)}</b></div><div class="sheet-card"><span>出身 / ORIGIN</span><b>${esc(city.name)}</b></div><div class="sheet-card"><span>家庭環境 / FAMILY</span><b>${esc(bg.name)}</b></div><div class="sheet-card"><span>魔力吸収効率</span><b>${Math.round(p.magicEfficiency*100)}%</b></div><div class="sheet-card wide"><span>先天的な体質</span><b>${p.breathEater?'息喰い — 空気中の魔力だけで生命維持を補える':'一般体質 — 空気中から得られる魔力はわずか'}</b></div><div class="sheet-card wide"><span>魔力特性</span><b>最大魔力量 ${p.maxMagic} / 空気吸収 ${p.airAbsorption.toFixed(2)} / 生命維持消費 ${p.lifeDrain.toFixed(2)}（毎時）</b></div>`;
    $('ability-list').innerHTML=p.abilities.map(a=>{const d=abilityDef(a.id);return `<article class="ability-card"><h4>${esc(d.name)}</h4><p>${esc(d.description)}</p><div class="ability-meta"><span>${esc(D.world.abilityTypes.find(x=>x.id===d.type)?.name||'特殊')}</span><span>${d.innate?'先天体質':`Lv.${a.level} / 消費 ${d.cost}`}</span></div>${!d.innate?`<div class="meter"><i style="width:${a.mastery}%"></i></div><div class="ability-meta"><span>習熟度</span><span>${Math.round(a.mastery)}%</span></div><p class="ability-limitation">${esc(d.limitation||'効果範囲や持続には限界がある。')}</p><button class="exchange-btn" style="margin-top:10px" data-use-ability="${a.id}">能力を使用する</button>`:''}</article>`;}).join('');
    document.querySelectorAll('[data-use-ability]').forEach(b=>b.onclick=()=>useAbility(b.dataset.useAbility));
    renderAbilityLibrary(true);
    $('trait-list').innerHTML=[...p.traits,`筋力 ${p.skills.strength}`,`工作 ${p.skills.craft}`,`集中 ${p.skills.focus}`,`感覚 ${p.skills.perception}`,`社交 ${p.skills.social}`].map(t=>`<span class="trait-chip">${esc(t)}</span>`).join('');
  }
  function renderCity() {
    const city=cityDef(game.player.city),district=districtDef(game.player.city,game.player.district);
    const custom=(D.world.localCustoms||[]).find(x=>x.city===city.id&&x.district===district.id);
    $('city-current').innerHTML=`<div class="current-label">CURRENT LOCATION</div><h3>${esc(city.name)} — ${esc(district.name)}</h3><p>${esc(district.description)}<br>都市の危険度：${'◆'.repeat(city.danger)}${'◇'.repeat(5-city.danger)}　／　地区の危険度：${district.danger}/5</p>${custom?`<div class="local-custom"><b>この地区の習慣</b><p>${esc(custom.customs)}</p></div>`:''}`;
    $('city-list').innerHTML=D.world.cities.map(c=>`<article class="city-card"><div class="city-reading">${esc(c.reading)} / ${esc(c.alias)}</div><h3>${esc(c.name)}</h3><p>${esc(c.description)}<br><small>主な交換品：${esc(c.economy)}</small></p><div class="district-list">${c.districts.map(d=>`<button class="district-btn ${game.player.city===c.id&&game.player.district===d.id?'current':''}" data-travel-city="${c.id}" data-travel-district="${d.id}"><span>${esc(d.name)}</span><small>危険 ${d.danger}/5</small></button>`).join('')}</div></article>`).join('');
    document.querySelectorAll('[data-travel-city]').forEach(b=>b.onclick=()=>travelTo(b.dataset.travelCity,b.dataset.travelDistrict,true));
  }
  function renderOrganization() {
    const city=cityDef(game.player.city);const name=game.player.organization||null;
    const localName=game.player.city==='kikyo'?'祈京相互扶助会':game.player.city==='hikawa'?'緋川港湾共同体':'漆花避難者連絡会';
    const desc=game.player.city==='kikyo'?'旧中央街と交換市場を中心に、生活物資や情報を融通する集まり。':game.player.city==='hikawa'?'港や倉庫で働く人々が、物資の運搬と保管を協力して行う集まり。':'避難所を中心に、地下区画の情報や生活の場を共有する集まり。';
    $('organization-content').innerHTML=`<article class="organization-card"><div class="section-kicker">LOCAL COMMUNITY</div><h3>${esc(localName)}</h3><p>${esc(desc)}</p><p>推定参加者：${game.world.communityMembers[game.player.city]}人 / あなたの所属：<b>${name?esc(name):'なし'}</b></p>${name?'<span class="tiny-tag">MEMBER</span>':`<button class="btn btn-primary" id="join-community">共同体に参加する</button>`}</article>${(D.world.organizations||[]).map(o=>`<article class="organization-card"><div class="section-kicker">${esc(cityDef(o.city)?.name||'地域')} / GROUP PROFILE</div><h3>${esc(o.name)}</h3><p>${esc(o.purpose)}</p><p class="muted">${esc(o.note)}</p></article>`).join('')}<article class="organization-card"><div class="section-kicker">WORLD STATUS</div><h3>都市の状況</h3><p>祈京：緊張度 ${game.world.cityTension.kikyo}%<br>緋川：緊張度 ${game.world.cityTension.hikawa}%<br>漆花：緊張度 ${game.world.cityTension.shikka}%</p><p class="muted">都市の情勢は、時間の経過とNPCの行動によって少しずつ変化する。</p></article>`;
    if(!name)$('join-community').onclick=()=>{game.player.organization=localName;game.world.communityMembers[game.player.city]++;actionResult('共同体への参加',`${localName}に参加した。共同体の人々と顔を合わせ、互いに助け合う約束をした。`,60,{fatigue:2});};
  }
  function renderRecords() {
    const p=game.player;
    $('records-content').innerHTML=`<article class="record-card"><div class="section-kicker">CURRENT LIFE / ${esc(p.name)}</div><h3>${esc(p.name)} — ${p.age}歳</h3><p>${esc(dateText(game.minutes))} / ${esc(cityDef(p.city).name)} / ${esc(rankDef(p.rank).name)} / 生きた日数 ${game.dayCount}日</p><p>完了した重要シナリオ：${game.world.completedStoryArcs?.length||0} / 30編　・　読んだ記録：${game.world.readArchiveIds?.length||0} / ${(D.world.archive||[]).length}件　・　見たイベント：${game.seenEvents.length} / ${D.world.events.length}種</p><div class="modal-actions"><button class="btn btn-primary" id="manual-save">今すぐセーブ</button><button class="btn" id="export-save">JSONを書き出す</button><button class="btn" id="import-save">JSONを読み込む</button><button class="btn btn-quiet" id="finish-life">この人生を記録して終了</button></div><input type="file" id="import-file" accept="application/json" class="hidden"></article><article class="record-card"><div class="section-kicker">LIFE LOG</div><h3>これまでの記録</h3>${game.log.slice(0,35).map(e=>`<div class="record-line"><time>${esc(dateText(e.minutes))}<br>${esc(timeText(e.minutes))}</time><div><b>${esc(e.title)}</b><p>${esc(e.text)}</p></div></div>`).join('')}</article><article class="record-card"><div class="section-kicker">PAST LIVES</div><h3>過去の人生</h3><div id="past-lives-list"><p class="muted">記録を読み込み中…</p></div></article>`;
    $('manual-save').onclick=()=>saveSlot('auto');$('export-save').onclick=exportSave;$('import-save').onclick=()=>$('import-file').click();$('import-file').onchange=e=>{if(e.target.files?.[0])importSave(e.target.files[0]);};$('finish-life').onclick=()=>{openModal('<div class="section-kicker">END THIS LIFE</div><h2>人生を記録して終了する？</h2><p>現在の状態を人生の記録として保存し、新しい人生を始められるようにする。今の人物でのプレイは終了する。</p><div class="modal-actions"><button class="btn btn-primary" id="confirm-end-life">記録して終了する</button><button class="btn btn-quiet" id="cancel-end-life">戻る</button></div>');$('confirm-end-life').onclick=()=>{closeModal();endLife('プレイヤーが人生を記録して終了した。');};$('cancel-end-life').onclick=closeModal;};
    getHistory().then(arr=>{const el=$('past-lives-list');if(!el)return;el.innerHTML=arr.length?arr.slice(0,10).map(h=>`<div class="record-line"><time>${new Date(h.endedAt).toLocaleDateString('ja-JP')}</time><div><b>${esc(h.data.name)} / ${esc(h.data.age)}歳</b><p>${esc(h.data.cause)} — ${h.data.dayCount}日間</p></div></div>`).join(''):'<p class="muted">まだ終了した人生はありません。</p>';});
  }
  function renderView(view) { if(!game)return;({home:renderHome,actions:renderActions,people:renderPeople,inventory:renderInventory,abilities:renderAbilities,city:renderCity,organization:renderOrganization,records:renderRecords}[view]||renderHome)(); }
  function renderAll() { if(!game)return;renderHud();renderHome();renderActions();renderPeople();renderInventory();renderAbilities();renderCity();renderOrganization();renderRecords(); }

  // ---------- save manager ----------
  async function openSaveManager() {
    const slots=['auto','slot1','slot2','slot3'];let html=`<div class="section-kicker">SAVE DATA</div><h2>セーブ・ロード</h2><p>端末内に保存する。別の端末へ移す場合はJSONを書き出して保管しよう。</p><div class="save-slots">`;
    for(const slot of slots){let r=null;try{r=await dbGet('saves',slot);}catch{}if(!r)r=localLoad(slot);const detail=r?.data?`${esc(r.data.player.name)} / ${esc(dateText(r.data.minutes))} ${esc(timeText(r.data.minutes))}`:'空きスロット';html+=`<div class="save-slot"><div><b>${slot==='auto'?'オートセーブ':slot.toUpperCase()}</b><small>${detail}</small></div><div><button data-load-slot="${slot}" ${r?'':'disabled'}>読込</button> <button data-save-slot="${slot}">保存</button></div></div>`;}
    html+=`</div><div class="modal-divider"></div><div class="modal-actions"><button class="btn" id="save-export">JSON書き出し</button><button class="btn" id="save-import">JSON読み込み</button><button class="btn btn-quiet" id="save-close">閉じる</button></div><input type="file" id="save-import-file" accept="application/json" class="hidden">`;
    openModal(html);$('save-close').onclick=closeModal;$('save-export').onclick=exportSave;$('save-import').onclick=()=>$('save-import-file').click();$('save-import-file').onchange=e=>{if(e.target.files?.[0])importSave(e.target.files[0]);};
    document.querySelectorAll('[data-save-slot]').forEach(b=>b.onclick=async()=>{await saveSlot(b.dataset.saveSlot);closeModal();});
    document.querySelectorAll('[data-load-slot]').forEach(b=>b.onclick=async()=>{await loadSlot(b.dataset.loadSlot);closeModal();});
  }

  // ---------- boot / events ----------
  function startBirth() { currentBirthMode='random';document.querySelectorAll('.mode-card').forEach(c=>c.classList.toggle('selected',c.dataset.mode==='random'));$('custom-birth-fields').classList.add('hidden');showScreen('birth-screen'); }
  function confirmBirth() {
    const mode=currentBirthMode;const opts={mode};if(mode==='custom'){opts.name=$('birth-name').value;opts.gender=$('birth-gender').value;opts.city=$('birth-city').value;opts.background=$('birth-background').value;}
    game=createGame(opts);showScreen('game-screen');renderAll();showView('home');saveSlot('auto',true);toast(`${game.player.name}の人生が始まった。`);
    setTimeout(()=>{if(game?.alive)triggerRandomEvent('daily');},450);
  }
  $('start-new').onclick=startBirth;$('continue-game').onclick=async()=>{if(!(await loadSlot('auto')))openSaveManager();};$('open-title-records').onclick=async()=>{const arr=await getHistory();openModal(`<div class="section-kicker">PAST LIVES</div><h2>人生の記録</h2>${arr.length?arr.slice(0,20).map(h=>`<div class="record-line"><time>${new Date(h.endedAt).toLocaleDateString('ja-JP')}</time><div><b>${esc(h.data.name)} / ${esc(h.data.age)}歳</b><p>${esc(h.data.cause)} — ${h.data.dayCount}日間</p></div></div>`).join(''):'<p>まだ記録はありません。</p>'}<div class="modal-actions"><button class="btn btn-quiet" id="title-records-close">閉じる</button></div>`);$('title-records-close').onclick=closeModal;};
  $('birth-back').onclick=()=>showScreen('title-screen');$('confirm-birth').onclick=confirmBirth;
  document.querySelectorAll('.mode-card').forEach(b=>b.onclick=()=>{currentBirthMode=b.dataset.mode;document.querySelectorAll('.mode-card').forEach(c=>c.classList.toggle('selected',c===b));$('custom-birth-fields').classList.toggle('hidden',currentBirthMode!=='custom');});
  document.querySelectorAll('.nav-item').forEach(b=>b.onclick=()=>showView(b.dataset.view));
  document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>showView(b.dataset.go));
  $('open-save').onclick=openSaveManager;$('modal-close').onclick=closeModal;$('modal-layer').addEventListener('click',e=>{if(e.target.dataset.closeModal==='true')closeModal();});
  $('people-filter').addEventListener('change',renderPeople);
  $('ability-search').addEventListener('input',()=>renderAbilityLibrary(true));
  $('ability-type-filter').addEventListener('change',()=>renderAbilityLibrary(true));
  $('ability-library-more').addEventListener('click',()=>{abilityLibraryLimit+=30;renderAbilityLibrary(false);});
  $('end-new-life').onclick=()=>{game=null;startBirth();};$('end-to-title').onclick=()=>{game=null;showScreen('title-screen');};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&currentModal)closeModal();});
  // Restore title state cleanly. The user can continue from the most recent autosave.
  (async()=>{let has=false;try{has=!!(await dbGet('saves','auto'));}catch{}if(!has)has=!!localLoad('auto');$('continue-game').style.opacity=has?'1':'.45';})();
})();
