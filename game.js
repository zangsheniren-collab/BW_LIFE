
(()=>{"use strict";
const $=id=>document.getElementById(id);
const canvas=$("game");let ctx=canvas.getContext("2d",{alpha:false});
const miniCanvas=$("miniMap"),miniCtx=miniCanvas.getContext("2d");
const ui={stageSelect:$("stageSelect"),stageShop:$("stageShop"),menu:$("menu"),level:$("levelup"),bossReward:$("bossReward"),pause:$("pause"),result:$("result"),book:$("book"),enemyBook:$("enemyBook"),help:$("help"),hud:$("hud"),joystick:$("joystick"),skill:$("skillBtn"),skillLabel:$("skillLabel"),mobileTip:$("mobileTip"),toast:$("toast"),peek:$("abilityPeek"),combo:$("comboHud")};
// ============================================================
 // MODULE 01 / CHARACTER DATA
 // キャラクター設定はこのブロックだけを編集すれば調整可能。
const CHARACTERS=window.BW_GAME_DATA.characters;
let selected="suzune",mode="survival",state="menu",W=540,H=960,dpr=1;
const STAGE_MAX=10,STAGE_BOSS_AT=600,STAGE_SAVE_KEY="bw_stage_campaign_v1";
const STAGE_SHOP_ITEMS=[
 {id:"blood_forge",name:"血晶破城兵装",icon:"⚔",cost:1,desc:"次ステージ限定。攻撃力を5倍にする。",hint:"火力を極限まで引き上げる。"},
 {id:"aegis_core",name:"血盟の守護核",icon:"⬡",cost:1,desc:"次ステージ開始時にシールドを3枚獲得。",hint:"3回分の被弾を無効化する。"},
 {id:"vitality_ampoule",name:"生命濃縮アンプル",icon:"✚",cost:2,desc:"次ステージ開始時、最大HPを50%増加しHPを全回復。",hint:"一度きりの緊急補給。"},
 {id:"overdrive_cell",name:"過負荷セル",icon:"⚡",cost:2,desc:"次ステージ限定。攻撃間隔を35%短縮。",hint:"連射速度を大きく高める。"},
 {id:"blood_reservoir",name:"血液貯蔵槽",icon:"♜",cost:1,desc:"次ステージ開始時、最大血液量を50%増やし全回復。",hint:"固有スキルを多く発動できる。"},
 {id:"ability_seed",name:"異能の種子",icon:"✧",cost:2,desc:"次ステージ開始時、選択キャラが使える能力を1つランダム獲得。",hint:"新たな能力を最初から所持する。"}
];
let stageCampaign={stage:1,cleared:0,unlockedStage:1,points:0,inventory:[],bought:[],shopOpen:false,carry:null,character:null,completed:false};
function readStageCampaign(){try{const d=JSON.parse(localStorage.getItem(STAGE_SAVE_KEY)||"null");if(d&&typeof d==="object"){const cleared=Math.max(0,Math.min(STAGE_MAX,Number(d.cleared)||0));return {...stageCampaign,...d,stage:Math.max(1,Math.min(STAGE_MAX,Number(d.stage)||1)),cleared,unlockedStage:Math.max(1,Math.min(STAGE_MAX,Number(d.unlockedStage)||Math.min(STAGE_MAX,cleared+1))),points:Math.max(0,Number(d.points)||0),inventory:Array.isArray(d.inventory)?d.inventory:[],bought:Array.isArray(d.bought)?d.bought:[]}}}catch(e){}return {...stageCampaign,inventory:[],bought:[]}}
stageCampaign=readStageCampaign();if(stageCampaign.character)selected=stageCampaign.character;
window.currentDifficulty="standard";
let player=null,enemies=[],bullets=[],enemyShots=[],particles=[],vfx=[],gems=[],stageItems=[],fields=[],floats=[],decor=[];
let last=0,elapsed=0,spawnTimer=0,killCount=0,bossKillCount=0,level=1,xp=0,xpNeed=18,skillTimer=0,attackTimer=0;
let bossNextAt=600,bossSpawnCount=0,bossHazards=[],bossRewardOwned={},bossRewardLock=false;
let pulseTimer=2,orbitTimer=.6,droneTimer=1,stormTimer=1.8,shake=0,flash=0,stage=1,pendingLevels=0,loopToken=0,levelChoiceLock=false,itemSpawnTimer=8,attackBuffTimer=0,pendingAbilityChoices=0,stageBossSpawned=false;
let cameraX=0,cameraY=0,WORLD_W=1620,WORLD_H=2880,biomeName="OLD TOWN";
let terrainCache=null,terrainCacheKey="",vignetteCanvas=null;
let joy={x:0,y:0},joyActive=false,keys={},pointerId=null;
let inputLastActive=0,attackSequence=0,lastAimTarget=null,targetLockStacks=0,diagnosticFrames=0,diagnosticErrors=0;
let specialTimers={meteor:3.5,stormFan:4.5,seekerSwarm:5.5,arcCannon:3.0,pulseMissile:4.0,seismicWave:2.8};
let advancedAbilityTimers={},summonOrbitAngles={},rareLevelItemSpawned=false;
let beamEffects=[],lightningEffects=[];
let upgrades={},abilityLevels={},activeCombos={},soundMuted=false,audioCtx=null,sfxLast={};
let bookTab="all",enemyBookTab="all",bestRecords={},discoveredEnemyIds={};
const ENEMY_CODEX_KEY="bw_enemy_codex_v1";
try{const saved=JSON.parse(localStorage.getItem(ENEMY_CODEX_KEY)||"{}");if(saved&&typeof saved==="object"&&!Array.isArray(saved))discoveredEnemyIds=saved}catch(e){discoveredEnemyIds={}}
let abilityFxLast={},abilityFxCursor={attack:0,onHit:0,periodic:0,skill:0,defense:0,movement:0,pickup:0,kill:0},comboFxLast={},movementFxTimer=0,passiveFxTimer=0;
try{bestRecords=JSON.parse(localStorage.getItem("bw_survival_records_v09")||"{}")}catch(e){bestRecords={}}
const TITLE_DEFS=[
 {id:"first_run",name:"血戦の幕開け",desc:"初めての出撃を終えた証。",hint:"まずは一度、戦場から帰還しよう。",test:m=>m.runs>=1},
 {id:"crystal_hunter",name:"血晶の狩人",desc:"数多の敵を倒した者に贈られる称号。",hint:"累計100体の敵を撃破する。",test:m=>m.kills>=100},
 {id:"massacre",name:"百鬼殺し",desc:"圧倒的な撃破数を記録した証。",hint:"累計500体の敵を撃破する。",test:m=>m.kills>=500},
 {id:"survivor",name:"夜を越える者",desc:"長い夜を生き抜いた生存者の称号。",hint:"1回の出撃で5分以上生存する。",test:m=>m.bestSurvival>=300},
 {id:"defender",name:"祈京の守り手",desc:"祈京の10分間を守り抜いた証。",hint:"TIME SURVIVALをクリアする。",test:m=>m.survivalClears>=1},
 {id:"boss_hunter",name:"大物喰らい",desc:"初めてボスを討伐した者の称号。",hint:"ボスを1体討伐する。",test:m=>m.bosses>=1},
 {id:"boss_slayer",name:"狩猟王",desc:"幾度もの死闘を制した熟練者の称号。",hint:"累計5体のボスを討伐する。",test:m=>m.bosses>=5},
 {id:"awakener",name:"異能の覚醒者",desc:"能力の限界を突破した証。",hint:"能力を1つRANK 5まで進化させる。",test:m=>m.evolutions>=1},
 {id:"resonator",name:"共鳴する才能",desc:"能力同士の真価を引き出した者の称号。",hint:"特殊コンボを1回発動する。",test:m=>m.combos>=1},
 {id:"limit_breaker",name:"限界のその先へ",desc:"複数の能力を極限まで進化させた証。",hint:"能力を累計5回RANK 5まで進化させる。",test:m=>m.evolutions>=5}
];
let lifetimeStats={runs:0,kills:0,bosses:0,bestSurvival:0,survivalClears:0,evolutions:0,combos:0};
let unlockedTitles={},equippedTitleId="first_run",newTitlesThisRun=[];
try{const stored=JSON.parse(localStorage.getItem("bw_survival_lifetime_v1")||"{}");if(stored&&typeof stored==="object"&&!Array.isArray(stored))lifetimeStats={...lifetimeStats,...stored}}catch(e){}
try{const stored=JSON.parse(localStorage.getItem("bw_survival_titles_v1")||"{}");if(stored&&typeof stored==="object"&&!Array.isArray(stored))unlockedTitles=stored}catch(e){unlockedTitles={}}
try{equippedTitleId=localStorage.getItem("bw_survival_equipped_title_v1")||"first_run"}catch(e){}
function persistMeta(){
 try{
  localStorage.setItem("bw_survival_lifetime_v1",JSON.stringify(lifetimeStats));
  localStorage.setItem("bw_survival_titles_v1",JSON.stringify(unlockedTitles));
  localStorage.setItem("bw_survival_equipped_title_v1",equippedTitleId);
 }catch(e){console.warn("Unable to save title collection",e)}
}
function equippedTitle(){return TITLE_DEFS.find(t=>t.id===equippedTitleId&&unlockedTitles[t.id])||TITLE_DEFS.find(t=>unlockedTitles[t.id])||null}
function renderTitleCollection(){
 const list=$("titleList");if(!list)return;
 const count=TITLE_DEFS.filter(t=>unlockedTitles[t.id]).length;
 $("titleSummary").textContent=`獲得済み ${count} / ${TITLE_DEFS.length}　｜　称号は端末内に保存される。`;
 const equipped=equippedTitle();
 $("equippedTitleSummary").textContent=equipped?`装備中：${equipped.name}`:"装備中：なし（称号を獲得すると装備できる）";
 list.innerHTML=TITLE_DEFS.map(t=>{
  const got=!!unlockedTitles[t.id],isEquipped=got&&equippedTitleId===t.id;
  return `<div class="title-card ${got?"unlocked":"locked"}"><b>${got?t.name:"？？？"}</b><small>${got?t.desc:t.hint}</small><span class="title-status">${isEquipped?"EQUIPPED":got?"UNLOCKED":"LOCKED"}</span><button class="title-equip" data-title-id="${t.id}" ${!got||isEquipped?"disabled":""}>${isEquipped?"装備中":got?"この称号を装備":"未獲得"}</button></div>`;
 }).join("");
 $("titleCountMenu").textContent=`${count} / ${TITLE_DEFS.length}`;
}
function evaluateTitleUnlocks(){
 const fresh=[];
 for(const title of TITLE_DEFS){if(!unlockedTitles[title.id]&&title.test(lifetimeStats)){unlockedTitles[title.id]=true;fresh.push(title)}}
 if(!equippedTitleId||!unlockedTitles[equippedTitleId]){const first=TITLE_DEFS.find(t=>unlockedTitles[t.id]);equippedTitleId=first?first.id:"first_run"}
 if(fresh.length)persistMeta();
 return fresh;
}
function openTitleCollection(){renderTitleCollection();show($("titles"));}
$("titlesBtn").onclick=()=>{sfx("ui");openTitleCollection()};
$("titlesClose").onclick=()=>{show($("titles"),false);sfx("ui")};
$("titleList").addEventListener("click",e=>{
  const btn=e.target.closest("[data-title-id]");if(!btn)return;
  const id=btn.dataset.titleId;if(!unlockedTitles[id])return;
  equippedTitleId=id;persistMeta();renderTitleCollection();updateProfile();sfx("upgrade");toast(`称号装備：${TITLE_DEFS.find(t=>t.id===id).name}`);
});
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function show(el,on=true){el.classList.toggle("hidden",!on)}
function toast(message){ui.toast.textContent=message;ui.toast.classList.add("show");clearTimeout(toast._t);toast._t=setTimeout(()=>ui.toast.classList.remove("show"),1350)}
function mmss(seconds){return `${String(Math.floor(seconds/60)).padStart(2,"0")}:${String(Math.floor(seconds%60)).padStart(2,"0")}`}
function resize(){
 const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
 const oldWorldW=WORLD_W,oldWorldH=WORLD_H;
 const portrait=r.height>r.width*1.02;W=portrait?540:960;H=portrait?960:640;
 WORLD_W=W*WORLD_CONFIG.columns;WORLD_H=H*WORLD_CONFIG.rows;
 dpr=Math.min(window.innerWidth<700?1.35:1.7,window.devicePixelRatio||1);
 canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);
 ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
 terrainCache=null;terrainCacheKey="";
 vignetteCanvas=document.createElement("canvas");vignetteCanvas.width=W;vignetteCanvas.height=H;
 const vgctx=vignetteCanvas.getContext("2d");
 const vignette=vgctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.25,W/2,H/2,Math.max(W,H)*.72);
 vignette.addColorStop(0,"#0000");vignette.addColorStop(1,"#02040a88");vgctx.fillStyle=vignette;vgctx.fillRect(0,0,W,H);
 if(player&&oldWorldW&&oldWorldH){
  player.x=clamp(player.x/oldWorldW*WORLD_W,player.r,WORLD_W-player.r);
  player.y=clamp(player.y/oldWorldH*WORLD_H,player.r,WORLD_H-player.r);
  cameraX=clamp(player.x-W/2,0,WORLD_W-W);
  cameraY=clamp(player.y-H/2,0,WORLD_H-H);
 }
 draw();
}
window.addEventListener("resize",resize,{passive:true});
window.addEventListener("orientationchange",()=>setTimeout(resize,180));
function initAudio(){
 try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  if(!audioCtx)audioCtx=new AC();
  if(audioCtx.state==="suspended")audioCtx.resume().catch(()=>{});
 }catch(err){console.warn("Audio unavailable; gameplay continues without sound",err);audioCtx=null}
}
function tone(freq,duration=.09,wave="sine",volume=.035,offset=0,endFreq=null){
 if(!audioCtx||soundMuted)return;
 const t=audioCtx.currentTime+offset,o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=wave;o.frequency.setValueAtTime(Math.max(30,freq),t);
 if(endFreq)o.frequency.exponentialRampToValueAtTime(Math.max(30,endFreq),t+duration);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+duration+.02)
}
function sfx(type){
 if(!audioCtx||soundMuted)return;
 const now=audioCtx.currentTime,cd={shot:.12,hit:.07,kill:.12,xp:.12,damage:.3};if(cd[type]&&now-(sfxLast[type]||0)<cd[type])return;sfxLast[type]=now;
 const seq=(notes,wave="sine",vol=.03,step=.06)=>notes.forEach((n,i)=>tone(n,.12,wave,vol,i*step,n*1.05));
 switch(type){
  case "ui":tone(520,.05,"triangle",.022,0,760);break;
  case "start":seq([392,523,659,784],"triangle",.035,.075);break;
  case "shot":if(selected==="suzune")tone(720,.06,"triangle",.012,0,470);else{tone(1150,.045,"sawtooth",.014,0,420);tone(1600,.035,"sine",.009,.015,780)}break;
  case "hit":tone(180,.035,"square",.009,0,120);break;
  case "kill":tone(430,.065,"triangle",.018,0,690);break;
  case "xp":tone(780,.07,"sine",.022,0,1060);break;
  case "level":seq([523,659,784,1046],"triangle",.035,.09);break;
  case "upgrade":seq([480,660,820],"sine",.025,.055);break;
  case "item":seq([660,880,1175],"triangle",.04,.055);break;
  case "final":seq([440,554,659,880,1108],"triangle",.04,.065);break;
  case "combo":seq([523,659,784,1046,1318],"sine",.04,.07);break;
  case "skillLeaf":seq([392,494,587,784,988,1175],"triangle",.036,.075);break;
  case "skillLightning":seq([180,310,520,820,1240,1680],"sawtooth",.036,.038);tone(92,.18,"sine",.032,.02,46);break;
  case "damage":tone(135,.17,"sawtooth",.04,0,55);break;
  case "wave":seq([392,494,587],"triangle",.026,.11);break;
  case "pause":tone(420,.07,"triangle",.018,0,300);break;
  case "resume":tone(300,.07,"triangle",.018,0,520);break;
 }
}
function updateProfile(){
 const c=CHARACTERS[selected];
 $("profile").innerHTML=`<div class="profile-top"><span class="profile-name">${c.name}</span><span class="profile-tag">${c.rank} / ${c.group}</span></div><div class="profile-skill">固有スキル：${c.skill}　｜　HP ${c.hp}　｜　移動 ${c.speed}</div><div class="profile-desc">${c.desc}</div><div class="profile-desc" id="equippedTitleLabel">装備称号：${equippedTitle()?equippedTitle().name:"なし"}</div>`;
 document.querySelectorAll(".char-card").forEach(b=>{b.classList.toggle("selected",b.dataset.char===selected);const m=b.querySelector(".selected-mark");if(m)m.remove();if(b.dataset.char===selected){const tag=document.createElement("span");tag.className="selected-mark";tag.textContent="SELECTED";b.append(tag)}});
 const record=bestRecords[mode+"_"+selected];
 if(mode==="stage"){$("menuRecordText").textContent=`STAGE SELECT　｜　解放 ${stageCampaign.unlockedStage}/${STAGE_MAX}　｜　最高クリア ${stageCampaign.cleared}　｜　所持 ${stageCampaign.points} PT`;
 }else $("menuRecordText").textContent=record?`${mode==="endless"?"ENDLESS":"TIME SURVIVAL"} ／ ${mmss(record.time)} ／ ${record.kills} KILLS`:"まだ記録がありません。";
 $("startBtn").textContent=mode==="stage"&&stageCampaign.shopOpen?"補給市場を開く":mode==="stage"?"ステージセレクト":"出撃開始";
 const title=equippedTitle();
 const label=$("equippedTitleLabel");if(label)label.textContent=title?`装備称号：${title.name}`:"装備称号：なし";
 renderTitleCollection();
}
document.querySelectorAll(".char-card").forEach(b=>b.addEventListener("click",()=>{const next=b.dataset.char;if(mode==="stage"&&stageCampaign.character&&stageCampaign.character!==next){stageCampaign.carry=null;stageCampaign.inventory=[];stageCampaign.bought=[];stageCampaign.shopOpen=false}selected=next;initAudio();sfx("ui");updateProfile()}));
document.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>{mode=b.dataset.mode;document.querySelectorAll("[data-mode]").forEach(x=>x.classList.toggle("selected",x===b));updateProfile();sfx("ui")}));
$("stageShopEnter").onclick=openStageSelect;
$("stageSelectBack").onclick=()=>{show(ui.stageSelect,false);show(ui.menu,true);state="menu";updateProfile();sfx("ui")};
document.querySelectorAll("[data-difficulty]").forEach(b=>b.addEventListener("click",()=>{window.currentDifficulty=b.dataset.difficulty;document.querySelectorAll("[data-difficulty]").forEach(x=>x.classList.toggle("selected",x===b));sfx("ui")}));

// ============================================================
 // MODULE 02 / ABILITY DATA
 // 共通能力・キャラクター専用能力・コンボは独立したデータ群。
const ABILITIES=window.BW_GAME_DATA.abilities;
const COMBOS=window.BW_GAME_DATA.combos;

// ============================================================
 // MODULE 03 / WORLD & ENEMY DATA
const WORLD_CONFIG=window.BW_GAME_DATA.world;
const ENEMY_TYPES=window.BW_GAME_DATA.enemies;
const BOSS_TYPES=window.BW_GAME_DATA.bosses;
const BOSS_REWARDS=window.BW_GAME_DATA.bossRewards;
const GAME_DATA=Object.freeze({characters:CHARACTERS,abilities:ABILITIES,combos:COMBOS,enemies:ENEMY_TYPES,bosses:BOSS_TYPES,bossRewards:BOSS_REWARDS,world:WORLD_CONFIG});

// ENEMY CODEX: entries are persisted only after the corresponding enemy is defeated.
const ENEMY_VISUAL_INFO={
 shade:"黒赤い影のような小型の人型。頭部の左右に短い突起があり、輪郭が煙のように揺らぐ。",
 runner:"細長い四肢と前傾した胴体を持つ獣型。脚部が大きく、走行時に残像を引く。",
 stalker:"低く構えた四足寄りの異形。頭部の突起と左右に開いた腕が特徴。",
 brute:"幅広い肩と太い腕を持つ大型個体。頭部と胴体が厚く、重い体格をしている。",
 armor:"全身を血晶質の装甲板で覆った個体。肩と胸に硬い結晶の隆起がある。",
 leaper:"後脚が発達した跳躍型。湾曲した爪と反り返った背中を持つ。",
 spitter:"喉元に発射器官が膨らんだ砲手型。頭上に小さな発光器官がある。",
 medic:"頭部に十字状の発光器官を持つ司祭型。両腕の先端にも淡い光が灯る。",
 reaper:"片腕が長い鎌状に変形した細身の死神型。頭部から後方へ伸びる刃が特徴。",
 aberrant:"左右非対称の突起と複数の発光点を持つ異形。体表の輪郭が不安定に揺れる。",
 needle:"針のような細い角を頭部から何本も伸ばした細身の個体。身体の前面にも縫合針が並ぶ。",
 choir:"骨笛を思わせる枝角が頭部に広がり、口元に縦長の発声器官を持つ。",
 membrane:"薄い紅色の膜が胴体から触手状に垂れ下がる。膜の縁が脈打つように動く。",
 glass:"透明な六角形の結晶顎と硬質な外殻を持つ。光を反射する鋭い輪郭が特徴。",
 script:"身体の周囲に古い文字片のような板が浮かぶ。頭部にも記号状の突起がある。",
 serpent:"蛇のように長い胴体を持ち、背中が反り返った鱗状の異形。",
 ashwing:"左右に大きく広がる煤色の翼を持つ鳥型。羽の先端だけが淡く発光する。",
 furnace:"胸部に炉心のような四角い発光核を抱える重量型。肩と背中に排熱口がある。",
 molten:"溶けた蝋や金属を思わせる胴体と、砲口状に開いた胸部を持つ。",
 warden:"枯れ枝の冠を頭部に戴く樹木型。身体の周囲に半円状の枝輪が形成される。",
 vine:"細い蔓が腕や背中から複数伸びる植物型。蔓の先端は鉤爪のように尖る。",
 carrion:"花弁状の器官が胴体を取り囲む捕食植物型。花弁の内側に鋭い歯が並ぶ。",
 mirror:"鏡枠のような二重の輪郭を持つ人型。表面が青白く反射し、姿が二重に見える。",
 echo:"頭部を中心に複数の音波状リングが浮かぶ。輪が脈動するたび輪郭が震える。",
 horse:"馬の頭部と騎兵の胴体が融合したような異形。頭部の左右に硬い角が伸びる。",
 drowned:"水底から引き上げられたような青緑色の体躯。濡れた膜と鰓状の器官を持つ。",
 bubble:"半透明の泡を複数まとった軟体型。胴体の周囲で泡が絶えず浮き沈みする。",
 trench:"厚い甲殻と左右に張り出した装甲腕を持つ海溝の重装兵。頭部には棘状の角が並ぶ。",
 pilgrim:"頭部を覆う大きな月輪状の冠を持つ巡礼者型。中心に小さな光点が浮かぶ。",
 judge:"全身を囲む白い円環と、上下に突き出す審問印のような装飾を持つ。",
 jaw:"巨大な顎と複数の牙が目立つ獣型。頭部の左右にも湾曲した角がある。",
 oracle:"額に大きな観測眼を持ち、身体の周囲に四つの小さな光点が巡る。",
 comet:"彗星の尾のような長い光跡を背負う細身の亡霊。頭部が鋭い刃の形をしている。",
 gravity:"複数の楕円軌道が胴体を取り囲む棺型の重装個体。中心部は暗く沈んで見える。",
 mimic:"血晶の枠で囲われた人型。左右非対称の結晶板が鏡のように光を返す。",
 stitch:"身体を横切る縫合線と、縫い合わせたような棘が全身に走る獣型。",
 executioner:"黒曜石の大鉈を片腕に備えた処刑人型。武器の刃だけが鈍く光る。",
 endguard:"頭部に複数の角を持つ終末の重装兵。胸部には閉じた門のような紋章がある。",
 afterimage:"左右にずれた二つの残像が重なったような人型。身体の外側に薄い輪郭が残る。",
 final:"頭部に大きな双角、胴体に円形の終章紋を持つ大型の番兵。"
};
const ENEMY_BEHAVIOR_INFO={
 chase:"プレイヤーへまっすぐ接近し、接触すると身体で攻撃する。",
 runner:"通常より速い速度で追いかけ、距離を一気に詰める。",
 stalker:"距離に応じて接近速度を変え、逃げ道を塞ぐように追跡する。",
 guard:"装甲を備えた接近型。通常より被ダメージを抑えながら近づく。",
 leaper:"一定距離が開くと跳躍突進を行い、短時間だけ移動速度が大きく上がる。",
 ranged:"プレイヤーとの距離を保ち、射程内に入ると遠距離弾を発射する。",
 medic:"周囲の敵が傷つくと、近くの味方をまとめて回復する。",
 reaper:"接近して攻撃する。体力が減るほど移動速度が上昇する。",
 aberrant:"接近しながら左右へ不規則に揺れ、軌道を読みづらくする。",
 brute:"重量級の接近型。大きな体格と高い耐久力で進路を塞ぐ。",
 armor:"厚い装甲で攻撃を軽減する低速の接近型。"
};
const ENEMY_SPECIAL_INFO={
 shade:"特別な遠距離攻撃は持たず、影のように接近して接触攻撃を行う。",
 runner:"脚力を活かした高速追跡が特徴。",
 stalker:"プレイヤーとの距離に応じて追跡速度を切り替える。",
 brute:"高い耐久力を持つ重い近接個体。",
 armor:"装甲によって受けるダメージを軽減する。",
 leaper:"クールダウンごとに短い跳躍突進を行う。",
 spitter:"距離を取って血液弾を発射する。",
 medic:"近くにいる敵の体力を一定割合回復させる。",
 reaper:"傷つくほど追跡速度が上昇する。",
 aberrant:"左右に蛇行しながら接近する。",
 needle_sewer:"細い針状の角を振りかざす高速の追跡個体。",
 bone_caller:"骨笛を鳴らし、距離を保ちながら遠距離弾を放つ。",
 red_membrane:"膜状の触手を揺らしながら接近し、追跡の角度を変える。",
 glass_jaw:"結晶装甲で攻撃を軽減しながら接近する。",
 chapter_eater:"弱った状態になるほど素早く追いすがる。",
 reverse_scale:"短い跳躍突進を繰り返す蛇型の追跡個体。",
 ashwing:"高い移動速度で滑空するように接近する。",
 core_bearer:"高い耐久力を持つ重量級。接触を避けにくい。",
 molten_cannon:"溶蝋の砲口から遠距離弾を発射する。",
 dead_garden_warden:"周囲の敵を回復させる枯木の守護者。",
 vine_hunter:"距離を調整しながら蔓を伸ばすように追跡する。",
 flower_carrion:"跳躍突進で距離を詰め、花弁状の顎で接近戦を行う。",
 mirror_twin:"不規則な動きで接近し、結晶の外殻で攻撃を軽減する。",
 echo_throat:"離れた位置を保ち、反響する遠距離弾を発射する。",
 hollow_cavalier:"体力が減るほど突進速度が上がる騎兵型。",
 drowned_sewer:"水底から這い出すように高速で接近する。",
 abyss_bubble:"泡脈を震わせ、近くの敵を回復させる。",
 trench_guard:"厚い甲殻で大きくダメージを軽減する重装型。",
 moon_pilgrim:"距離に応じて追跡速度を変える。",
 white_ring_judge:"白環の光を集めて遠距離攻撃を放つ。",
 waning_jaw:"重量級の顎を使う近接型。高い装甲を持つ。",
 star_oracle:"観測眼を輝かせ、周囲の敵を回復させる。",
 comet_wraith:"彗星の尾を引く高速の追跡個体。",
 gravity_coffin:"高い装甲を持つ低速の棺型。",
 blood_mimic:"不規則に揺れながら接近する血晶の模倣体。",
 severed_stitchbeast:"耐久力と装甲に優れた重量級の獣。",
 obsidian_executioner:"体力が減るほど速く接近する処刑人。",
 end_frontguard:"高い耐久力と装甲を備えた前衛。",
 twin_afterimage:"残像を伴う不規則な追跡で距離を詰める。",
 final_gatekeeper:"極めて高い耐久力と装甲を持つ終章の守衛。"
};
const BOSS_VISUAL_INFO={
 crown:"血色の王冠を戴き、赤黒い外殻と広い肩を持つ巨大な王。",thorn:"頭部と肩から棘を伸ばした植物の女王。周囲には枝輪が広がる。",thunder:"青白い稲妻を角と両肩にまとった雷の裁定者。",colossus:"石造建築のような巨大な腕と胴体を持つ廃都の巨人。",void:"暗い星雲のような中心核と、周囲に揺れる虚空の輪を持つ。",glass:"透明な多角形の結晶輪と鋭い鏡片で全身を囲む予言者。",abyss:"深海生物の触腕を複数持つ大型の海溝主。",clock:"歯車状の巨大な時輪と針を背負った機械仕掛けの処刑者。",choir:"白い翼状の器官と後光を持つ骸骨の聖歌隊長。",mirror:"鏡面の多角形紋章を背負う対抗者。",rival_suzune:"花森鈴音の姿を基に、巨大な花弁冠と花園の光輪をまとった最終対抗者。",rival_soka:"飛雷走過の姿を基に、鋭い雷角と青白い稲妻紋をまとった最終対抗者。"
};
const BOSS_ACTION_NAMES={
 fan:"扇状弾幕",blood_rain:"血雨",dash:"血冠突進",summon:"眷属召集",radial:"全周血輪",
 thorn_ring:"荊棘輪",root_mark:"根脈標定",regrowth:"再生",vine_lance:"蔓槍突き",seed_burst:"種子爆砕",
 lightning_mark:"落雷標定",chain_bolts:"連鎖雷弾",overcharge_dash:"過電流突進",cross_strike:"十字雷撃",thunderstorm:"雷嵐",
 stomp:"崩落踏砕",colossus_charge:"巨躯突進",rubble_burst:"瓦礫弾幕",seismic_line:"地割れ連鎖",armor_burst:"装甲反撃",
 gravity_pull:"重力牽引",phase_shift:"位相転移",void_volley:"虚空弾幕",singularity:"特異点",rift_burst:"裂界衝撃",
 shard_fan:"結晶扇",mirror_split:"鏡像分裂",prism_lance:"プリズム光槍",crystal_mine:"結晶地雷",mirror_burst:"鏡片爆発",
 tidal_wave:"深海潮流",abyss_mine:"深淵機雷",tentacle_slam:"触腕叩き",ink_burst:"墨潮爆散",undertow:"深海引き込み",
 gear_volley:"歯車弾幕",pendulum_sweep:"振り子薙ぎ",gear_swarm:"歯車群",clock_mine:"時限歯車",piston_charge:"ピストン突撃",
 choir_blast:"聖歌衝撃波",wailing_mark:"慟哭標定",chorus_echo:"残響召喚",halo_sweep:"後光薙ぎ",requiem_rain:"鎮魂雨",
 petal_lance:"花弁槍",flower_cage:"花園檻",storm_pillars:"雷柱群"
};
const BOSS_ACTION_INFO={
 fan:"前方へ扇状の弾幕を放つ。",blood_rain:"複数地点に予兆を出し、時間差で血弾を降らせる。",dash:"プレイヤーへ高速突進する。",summon:"配下の敵を複数召喚する。",radial:"全周囲へ放射状の弾幕を放つ。",
 thorn_ring:"周囲に棘の弾幕と複数の危険領域を展開する。",root_mark:"プレイヤー位置を狙う根の攻撃予兆を発生させる。",regrowth:"自分の体力を最大体力の12%回復する。",vine_lance:"プレイヤー位置へ蔓槍を突き出す。",seed_burst:"プレイヤー周囲へ複数の種子爆弾を設置する。",
 lightning_mark:"プレイヤー位置へ強い落雷予兆を置く。",chain_bolts:"連鎖する高速の雷弾を扇状に放つ。",overcharge_dash:"電力を溜めて高速突進する。",cross_strike:"進路上に複数の直線攻撃と着弾領域を作る。",thunderstorm:"周囲に複数の落雷領域を設置する。",
 stomp:"足元に広い衝撃領域を作り、周囲へ衝撃波を放つ。",colossus_charge:"巨体で一直線に突進する。",rubble_burst:"瓦礫のような弾を全周囲へ放つ。",seismic_line:"プレイヤー方向へ連続する地割れ領域を作る。",armor_burst:"自身の装甲を強化し、同時に周囲へ弾幕を放つ。",
 gravity_pull:"重力場を発生させ、プレイヤー位置に危険領域を置く。",phase_shift:"位置を瞬間移動させ、移動先から放射攻撃を行う。",void_volley:"虚空弾を扇状に連射する。",singularity:"強い重力場と大きな危険領域を発生させる。",rift_burst:"空間を転移し、転移先から放射攻撃を行う。",
 shard_fan:"鋭い結晶片を広い扇状に発射する。",mirror_split:"鏡像の配下を複数召喚する。",prism_lance:"プレイヤーへ向けて太い光線状の攻撃予兆を伸ばす。",crystal_mine:"複数の結晶地雷を設置する。",mirror_burst:"鏡片の弾幕を全周囲へ放つ。",
 tidal_wave:"水流のような弾幕を扇状に放つ。",abyss_mine:"海溝の地雷を複数設置する。",tentacle_slam:"プレイヤー位置と周囲へ触腕の叩きつけを行う。",ink_burst:"暗い弾を全周囲へ放つ。",undertow:"引き込みを伴う重力場と危険領域を発生させる。",
 gear_volley:"歯車状の弾を扇状に発射する。",pendulum_sweep:"振り子のような二段の広範囲弾幕を振るう。",gear_swarm:"小型の歯車弾を全周囲へばらまく。",clock_mine:"複数の時限地雷を設置する。",piston_charge:"機械的な高速突進を行う。",
 choir_blast:"聖歌の衝撃波を扇状に放つ。",wailing_mark:"プレイヤー位置に狙いを定めた攻撃領域を作る。",chorus_echo:"配下の残響体を呼び出す。",halo_sweep:"後光のような大きな扇状弾幕を放つ。",requiem_rain:"複数地点に時間差の攻撃領域を降らせる。",
 mirror_split:"鏡像の配下を複数召喚する。",phase_shift:"姿を消すように位置を変え、放射攻撃を行う。",cross_strike:"十字状の直線攻撃と着弾領域を重ねる。",petal_lance:"花弁を束ねた槍状攻撃をプレイヤー位置へ放つ。",flower_cage:"複数の花園危険領域でプレイヤーを囲む。",storm_pillars:"雷柱の危険領域を複数立て、周囲へ衝撃波を放つ。",lightning_mark:"プレイヤーを狙う落雷領域を設置する。",chain_bolts:"複数の雷弾を連鎖的に発射する。",overcharge_dash:"雷光をまとって一気に突進する。",radial:"周囲へ放射状の攻撃を展開する。"
};
function persistEnemyCodex(){try{localStorage.setItem(ENEMY_CODEX_KEY,JSON.stringify(discoveredEnemyIds))}catch(e){console.warn("Enemy codex save failed",e)}}
function unlockEnemyCodex(id){if(!id||discoveredEnemyIds[id])return false;discoveredEnemyIds[id]=true;persistEnemyCodex();const record=getEnemyCodexRecord(id);if(record)toast(`敵図鑑に登録：${record.name}`);return true}
function getEnemyCodexRecord(id){
 const enemy=ENEMY_TYPES[id];
 if(enemy)return {id,name:enemy.name,kind:"通常敵",color:enemy.color,light:enemy.light,appearance:ENEMY_VISUAL_INFO[enemy.visual]||"異形の輪郭を持つ魔物。",ability:ENEMY_BEHAVIOR_INFO[enemy.behavior]||"接近して攻撃する。",special:ENEMY_SPECIAL_INFO[id]||"固有の追加特性を持つ。",stats:`脅威度 ${enemy.threat} ／ 耐久 ${enemy.hp} ／ 移動 ${enemy.speed} ／ 攻撃 ${enemy.damage} ／ 装甲 ${Math.round((enemy.armor||0)*100)}%`};
 const boss=BOSS_TYPES.find(b=>b.id===id);
 if(boss)return {id,name:boss.name,kind:"ボス",color:boss.color,light:boss.light,appearance:BOSS_VISUAL_INFO[boss.art]||"巨大な異形のボス。",ability:"5種類の専用攻撃を状況に応じて使い分ける。",actions:boss.actions.map(a=>({name:a.id,desc:BOSS_ACTION_INFO[a.id]||"固有の攻撃パターンを行う。"})),stats:`基礎耐久 ${boss.hp} ／ 移動 ${boss.speed} ／ 攻撃 ${boss.damage}`};
 if(id==="rival_suzune"||id==="rival_soka"){
  const charId=id.slice(6),ch=CHARACTERS[charId],acts=charId==="suzune"?["thorn_ring","root_mark","regrowth","petal_lance","flower_cage"]:["lightning_mark","chain_bolts","overcharge_dash","cross_strike","storm_pillars"];
  return {id,name:ch.name+"／最終対抗者",kind:"STAGE 10 FINAL RIVAL",color:ch.color,light:ch.accent,appearance:BOSS_VISUAL_INFO[charId==="suzune"?"rival_suzune":"rival_soka"],ability:"プレイヤーが選ばなかったキャラクターの固有能力を基にした5種類の攻撃を使う。",actions:acts.map(a=>({name:a,desc:BOSS_ACTION_INFO[a]||"相手の固有能力を応用した攻撃。"})),stats:`最終ボス ／ 基礎HP ${ch.hp*18} ／ 移動 ${Math.round(ch.speed*.78)} ／ 攻撃 ${Math.round(ch.damage*1.35)}`};
 }
 return null;
}
function getAllEnemyCodexRecords(){return [...Object.keys(ENEMY_TYPES),...BOSS_TYPES.map(b=>b.id),"rival_suzune","rival_soka"].map(getEnemyCodexRecord).filter(Boolean)}
// Render the very same pixel-art enemy used during gameplay into a small portrait for the codex.
function renderEnemyCodexSprite(record){
 const def=ENEMY_TYPES[record.id]||null,boss=BOSS_TYPES.find(b=>b.id===record.id)||null;
 let visual=def?.visual||"shade",behavior=def?.behavior||"chase",scale=def?.scale||1.25;
 let bossArt=boss?.art||null,color=def?.color||boss?.color||record.color,light=def?.light||boss?.light||record.light,dark=def?.dark||boss?.dark||"#211a2b";
 let isBoss=!!boss,threat=def?.threat||10,radius=def?.radius||boss?.radius||22;
 if(record.id==="rival_suzune"||record.id==="rival_soka"){
  const rival=record.id.endsWith("suzune")?"suzune":"soka",ch=CHARACTERS[rival];
  isBoss=true;bossArt=rival==="suzune"?"rival_suzune":"rival_soka";color=ch.color;light=ch.accent;dark=rival==="suzune"?"#3b2638":"#142b43";scale=1.18;radius=34;behavior="boss";
 }
 const sprite=document.createElement("canvas");sprite.width=160;sprite.height=144;
 const previousCtx=ctx;ctx=sprite.getContext("2d");
 try{
  ctx.clearRect(0,0,sprite.width,sprite.height);
  const bg=ctx.createLinearGradient(0,0,0,sprite.height);bg.addColorStop(0,"#101b2d");bg.addColorStop(1,"#070d18");ctx.fillStyle=bg;ctx.fillRect(0,0,sprite.width,sprite.height);
  ctx.globalAlpha=.16;ctx.strokeStyle=light;ctx.lineWidth=1;ctx.beginPath();ctx.arc(80,73,55,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(80,73,43,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
  drawEnemy({x:80,y:86,r:radius,hp:1,maxHp:1,speed:0,damage:0,hit:0,type:record.id,behavior,color,light,dark,visual,scale:isBoss?1.22:2.05,threat,phase:0,anim:0,boss:isBoss,bossArt});
 }finally{ctx=previousCtx}
 return sprite.toDataURL("image/png");
}
function buildEnemyCodex(){
 const all=getAllEnemyCodexRecords(),found=all.filter(r=>!!discoveredEnemyIds[r.id]);
 const filtered=found.filter(r=>enemyBookTab==="all"?true:enemyBookTab==="enemy"?r.kind==="通常敵":r.kind!=="通常敵");
 const summary=$("enemyBookSummary");if(summary)summary.textContent=`発見済み ${found.length} 体　｜　撃破した敵だけが記録されます。`;
 const list=$("enemyBookList");if(!list)return;
 if(!filtered.length){list.innerHTML=`<div class="enemy-codex-empty"><b>NO DATA / 未登録</b><span>${found.length?"この分類の敵はまだ発見していません。":"敵を倒すと、実際のドット絵・外見・能力・攻撃特性がここに記録されます。"}</span></div>`}
 else list.innerHTML=filtered.map(r=>{const sprite=renderEnemyCodexSprite(r);return `<article class="enemy-codex-card" style="--codex-color:${r.color||"#8da0bf"};--codex-light:${r.light||"#e5efff"}"><div class="enemy-codex-head"><span class="enemy-codex-emblem">${r.kind==="ボス"||r.kind.includes("RIVAL")?"♛":"◆"}</span><div><b>${r.name}</b><small>${r.kind}</small></div></div><div class="enemy-codex-portrait"><img src="${sprite}" alt="${r.name}のゲーム内ドット絵" width="160" height="144"></div><div class="enemy-codex-detail"><p><strong>外見</strong>${r.appearance}</p><p><strong>能力</strong>${r.ability}</p>${r.special?`<p><strong>固有特性</strong>${r.special}</p>`:""}${r.actions?`<div class="enemy-codex-actions"><strong>攻撃パターン / ${r.actions.length}</strong><ol>${r.actions.map(a=>`<li><b>${BOSS_ACTION_NAMES[a.name]||a.name.replaceAll("_"," ")}</b>：${a.desc}</li>`).join("")}</ol></div>`:""}<p class="enemy-codex-stats">${r.stats}</p></div></article>`}).join("");
 document.querySelectorAll(".enemy-codex-tab").forEach(b=>b.classList.toggle("active",b.dataset.enemyTab===enemyBookTab));
}
function openEnemyCodex(fromPause=false){buildEnemyCodex();show(ui.enemyBook,true);if(fromPause)ui.enemyBook.dataset.return="pause";else ui.enemyBook.dataset.return="menu";show(ui.pause,false)}
document.querySelectorAll(".enemy-codex-tab").forEach(b=>b.addEventListener("click",()=>{enemyBookTab=b.dataset.enemyTab;buildEnemyCodex();sfx("ui")}));
$("enemyBookBtn").onclick=()=>openEnemyCodex(false);$("pauseEnemyBookBtn").onclick=()=>openEnemyCodex(true);
$("enemyBookClose").onclick=()=>{show(ui.enemyBook,false);if(ui.enemyBook.dataset.return==="pause")show(ui.pause,true);sfx("ui")};


function rankOf(id){return abilityLevels[id]||0}
function getUpgrade(id){return upgrades[id]||0}
function xpRequirementForLevel(nextLevel){
 const lv=Math.max(2,Math.floor(nextLevel));
 const baseForLevel=n=>Math.floor(12+n*2.6+Math.pow(n,1.55)*.55);
 // Level 1-25 keeps the familiar curve; after 25, each level becomes a much larger milestone.
 if(lv<=25)return Math.max(18,baseForLevel(lv));
 const at25=baseForLevel(25),beyond=lv-25;
 return Math.max(18,Math.floor(at25+beyond*7+Math.pow(beyond,1.5)*1.8));
}
function eligibleAbilities(){return ABILITIES.filter(a=>(a.owner==="all"||a.owner===selected)&&rankOf(a.id)<5)}
function weightedAbilityChoices(){
 const list=eligibleAbilities(),weights=list.map(a=>{
  let w=1;
  if(rankOf(a.id)>0)w=1.48;
  if(COMBOS.some(c=>c.owner===selected&&c.needs.includes(a.id)&&c.needs.some(id=>rankOf(id)>0)))w+=.22;
  return w;
 });
 const picks=[];
 while(picks.length<3&&list.length){
  let total=weights.reduce((s,v)=>s+v,0),roll=Math.random()*total,index=0;
  for(;index<weights.length-1;index++){roll-=weights[index];if(roll<=0)break}
  picks.push(list.splice(index,1)[0]);weights.splice(index,1);
 }
 return picks;
}
const EVOLUTION_NAMES={
 damage:"崩壊兵装",rate:"超速連射",maxHp:"不滅血核",speed:"瞬影機動",range:"極限照準",armor:"絶対装甲",magnet:"星喰い磁場",blood:"血脈炉心",maxBlood:"血脈炉心",regen:"再生障壁",healOnKill:"捕食障壁",levelHeal:"成長障壁",emergencyHeal:"緊急障壁",garden:"常春結界",rose:"血花結界",herb:"薬草結界",multishot:"無限斉射",pierce:"万象貫通",critChance:"必中の眼",critDamage:"致命の煌めき",projectileSpeed:"光速弾道",projectileSize:"巨弾機構",explosion:"超新星爆裂",shield:"多重防壁",skillPower:"神域出力",skillCooldown:"連続神技",fieldRadius:"領域支配",fieldDuration:"永続領域",storm:"雷帝顕現",chain:"無限連鎖",surge:"臨界蓄電"
};
function evolutionInfo(a){
 const title=EVOLUTION_NAMES[a.stat]||"限界突破";
 const desc=(/regen|healOnKill|levelHeal|emergencyHeal|garden/.test(a.stat))?"回復能力を防護エネルギーへ変換。最大HPと防壁を獲得する。":"能力の制御限界を解除し、固有効果を大幅に増幅する。";
 return {title,name:`${a.name}・${title}`,desc};
}
function showEvolutionBanner(a){
 const info=evolutionInfo(a),el=$("evolutionBanner");
 $("evolutionName").textContent=info.name;$("evolutionDesc").textContent=info.desc;
 el.classList.remove("show");void el.offsetWidth;el.classList.add("show");
 clearTimeout(showEvolutionBanner._timer);showEvolutionBanner._timer=setTimeout(()=>el.classList.remove("show"),1900);
}
function applyEvolution(a){
 const stat=a.stat;
 const recoveryStats=["regen","healOnKill","levelHeal","emergencyHeal","garden"];
 if(recoveryStats.includes(stat)){
  // Recovery evolutions trade endless healing for a limited defensive burst.
  upgrades.shield=Math.min(5,(upgrades.shield||0)+2);
  player.maxHp+=14;
  floatText(player.x,player.y-30,"BLOOD BARRIER +2","#a9e9ff");
 }else switch(stat){
  case "damage":player.damage*=1.32;break;
  case "rate":player.rate*=.80;break;
  case "maxHp":player.maxHp*=1.18;break;
  case "speed":player.speed*=1.18;break;
  case "range":player.range*=1.22;break;
  case "armor":upgrades.armor=Math.min(1.5,(upgrades.armor||0)+.22);break;
  case "evasion":upgrades.evasion=Math.min(.52,(upgrades.evasion||0)+.10);break;
  case "critChance":upgrades.critChance=Math.min(.65,(upgrades.critChance||0)+.10);break;
  case "magnet":upgrades.magnet=(upgrades.magnet||0)+120;break;
  case "blood":case "maxBlood":player.maxBlood*=1.22;player.blood=Math.min(player.maxBlood,player.blood+player.maxBlood*.12);break;
  case "multishot":upgrades.multishot=(upgrades.multishot||0)+2;break;
  case "pierce":upgrades.pierce=(upgrades.pierce||0)+3;break;
  case "shield":upgrades.shield=Math.min(5,(upgrades.shield||0)+2);break;
  case "skillPower":upgrades.skillPower=(upgrades.skillPower||0)+.36;break;
  default:{
   const current=upgrades[stat]||0;
   if(current>0)upgrades[stat]=current*1.42;
   else upgrades[`evolved_${stat}`]=(upgrades[`evolved_${stat}`]||0)+1;
  }
 }
 // Every evolution gives a small global output increase, but not extra HP recovery.
 player.damage*=1.08;
 player.invuln=Math.max(player.invuln,.5);
 const color=CHARACTERS[selected].color||"#ffe49b";
 burst(player.x,player.y,color,76);burst(player.x,player.y,CHARACTERS[selected].accent||"#ffffff",36);
 addVfx(player.x,player.y,"evolution",color,5.2,1.12);
 addVfx(player.x,player.y,"nova","#fff2bf",4.3,.96);
 addVfx(player.x,player.y,"ring",CHARACTERS[selected].accent||color,3.6,.82);
 flash=.42;shake=15;
 showEvolutionBanner(a);sfx("final");
}
function applyAbility(a){
 const old=rankOf(a.id),rank=Math.min(5,old+1),base=a.value===undefined?1:a.value;
 const n=base*(old===0?1:1.18);
 abilityLevels[a.id]=rank;
 switch(a.stat){
  case "damage":player.damage*=1+n;break;
  case "rate":player.rate*=Math.max(.68,1-n);break;
  case "speed":player.speed*=1+n;break;
  case "range":player.range*=1+n;break;
  case "maxHp":player.maxHp*=1+n;player.hp=Math.min(player.maxHp,player.hp+player.maxHp*n*.20);break;
  case "maxBlood":case "blood":player.maxBlood*=1+n;player.blood=Math.min(player.maxBlood,player.blood+player.maxBlood*.12);break;
  case "shield":upgrades.shield=Math.min(5,(upgrades.shield||0)+1);break;
  default:upgrades[a.stat]=(upgrades[a.stat]||0)+n;break;
 }
 if(a.stat==="armor")upgrades.armor=Math.min(1.1,upgrades.armor);
 if(a.stat==="evasion")upgrades.evasion=Math.min(.42,upgrades.evasion);
 if(a.stat==="damageResist")upgrades.damageResist=Math.min(.5,upgrades.damageResist);
 if(a.stat==="critChance")upgrades.critChance=Math.min(.5,upgrades.critChance);
 if(rank===5&&old<5){
  player.maxHp+=10;player.hp=Math.min(player.maxHp,player.hp+3);
  player.blood=Math.min(player.maxBlood,player.blood+8);
  applyEvolution(a);
  toast(`${a.name}：RANK 5／固有進化！`);
 }else if(old){toast(`${a.name}：RANK ${rank}`)}
 const upgradeColor=(/crit|damage|multishot|pierce|explosion|projectile|chain|storm|burst|overload|burn|poison/i.test(a.stat)?"#ffb36c":selected==="suzune"?"#e5d17e":"#70dcff");
 if(rank<5){burst(player.x,player.y,upgradeColor,24);addVfx(player.x,player.y,"ring",upgradeColor,rank===1?1.9:2.2,.62);addVfx(player.x,player.y,"nova",CHARACTERS[selected].accent||"#ffffff",1.25,.52);addVfx(player.x,player.y,"spark",CHARACTERS[selected].accent||"#ffffff",1.25,.48);flash=Math.max(flash,.09);shake=Math.max(shake,3.4)}
 showAbilityAcquisition(a,rank);sfx("upgrade");checkCombos();updateHud();
}
function showAbilityAcquisition(a,rank){
 if(!player||!a)return;
 const stat=String(a.stat||"").toLowerCase(),name=String(a.name||"");
 let color="#ffb36c",second="#fff0bf",shape="abilitySigil";
 if(/leaf|flower|garden|rose|herb|thorn|poison|bloom|deadleaf/i.test(stat+name)){color="#e4d27b";second="#b8e9a2";shape="flowerSeal"}
 else if(/storm|lightning|chain|shock|thunder|overdrive|arc/i.test(stat+name)){color="#75dcff";second="#f4fdff";shape="thunderCrest"}
 else if(/armor|shield|hp|blood|regen|heal|resist|evasion/i.test(stat+name)){color="#9cdfff";second="#fff4d8";shape="abilityHalo"}
 else if(/speed|range|magnet|gravity|slow|knock/i.test(stat+name)){color="#bb9cff";second="#f1d9ff";shape="abilitySpiral"}
 const power=1+rank*.28;
 burst(player.x,player.y,color,Math.min(48,20+rank*5));
 addVfx(player.x,player.y,shape,color,2.0*power,.72+rank*.035,rand(0,Math.PI*2));
 addVfx(player.x,player.y,"nova",second,1.45*power,.58);
 addVfx(player.x,player.y,"ring",color,2.3*power,.75);
 for(let i=0;i<8+rank;i++){const a0=i*Math.PI*2/(8+rank),rr=36+rank*7;addBeam(player.x+Math.cos(a0)*12,player.y+Math.sin(a0)*12,player.x+Math.cos(a0)*rr,player.y+Math.sin(a0)*rr,color,1.7,.24)}
 flash=Math.max(flash,rank>=5?.30:.13+rank*.025);shake=Math.max(shake,rank>=5?13:3+rank*.8);
 floatText(player.x,player.y-player.r-18,rank>=5?"LIMIT BREAK":`RANK ${rank} UP`,second);
}
function checkCombos(){
 for(const c of COMBOS){
  if(c.owner!==selected||activeCombos[c.id]||!c.needs.every(id=>rankOf(id)>0))continue;
  activeCombos[c.id]=true;
  if(c.id==="suzune_leaf"){upgrades.deadleaf=(upgrades.deadleaf||0)+2;player.range*=1.12}
  if(c.id==="suzune_flower"){upgrades.herb=(upgrades.herb||0)+2;player.maxHp+=12;player.hp=Math.min(player.maxHp,player.hp+2)}
  if(c.id==="suzune_garden"){upgrades.garden=(upgrades.garden||0)+2;player.hp=Math.min(player.maxHp,player.hp+player.maxHp*.03)}
  if(c.id==="soka_chain"){upgrades.chain=(upgrades.chain||0)+3;player.damage*=1.22}
  if(c.id==="soka_drive"){upgrades.lightningcoat=(upgrades.lightningcoat||0)+2;upgrades.overdrive=(upgrades.overdrive||0)+2;player.speed*=1.12}
  if(c.id==="soka_blitz"){upgrades.predict=(upgrades.predict||0)+2;upgrades.flashstep=(upgrades.flashstep||0)+2;player.rate*=.82}
  toast(`COMBO READY：${c.name}`);floatText(player.x,player.y-player.r-25,"COMBO READY",CHARACTERS[selected].accent||"#ffffff");
 }
}
function buildBook(){
 const filtered=ABILITIES.filter(a=>bookTab==="all"?a.owner==="all":a.owner===bookTab);
 $("bookList").innerHTML=filtered.map(a=>{const evolved=rankOf(a.id)>=5,ev=evolved?evolutionInfo(a):null;return `<div class="book-item"><b>${a.icon} ${a.name}${evolved?` <span style="color:#f0d57c">◆ EVOLVED</span>`:""}</b><small>${a.desc}${state!=="menu"&&rankOf(a.id)?`<br>取得ランク：${rankOf(a.id)} / 5`:""}${evolved?`<br>進化形態：${ev.name}<br>${ev.desc}`:""}</small></div>`}).join("");
 document.querySelectorAll(".book-tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===bookTab));
}
document.querySelectorAll(".book-tab").forEach(b=>b.addEventListener("click",()=>{bookTab=b.dataset.tab;buildBook();sfx("ui")}));
function openBook(fromPause=false){buildBook();show(ui.book);if(fromPause)ui.book.dataset.return="pause";else ui.book.dataset.return="menu"}
$("bookBtn").onclick=()=>openBook(false);$("pauseBookBtn").onclick=()=>openBook(true);
$("bookClose").onclick=()=>{show(ui.book,false);if(ui.book.dataset.return==="pause")show(ui.pause);sfx("ui")};
$("helpBtn").onclick=()=>{sfx("ui");show(ui.help)};$("helpClose").onclick=()=>show(ui.help,false);

function saveStageCampaign(){
 if(mode==="stage")stageCampaign.character=selected;
 try{localStorage.setItem(STAGE_SAVE_KEY,JSON.stringify(stageCampaign))}catch(e){console.warn("Stage campaign save failed",e)}
 updateProfile();
}
function resetStageCampaign(){
 stageCampaign={stage:1,cleared:0,unlockedStage:1,points:0,inventory:[],bought:[],shopOpen:false,carry:null,character:selected,completed:false};
 try{localStorage.removeItem(STAGE_SAVE_KEY)}catch(e){}
 try{delete bestRecords["stage_suzune"];delete bestRecords["stage_soka"];localStorage.setItem("bw_survival_records_v09",JSON.stringify(bestRecords))}catch(e){}
 updateProfile();
}
const STAGE_BOSS_NAMES=["血冠王ヴァルグ","棘庭の女王エルダ","雷獄の裁定者ゼグ","廃都の巨躯グラヴ","虚空喰らいネブラ","玻璃眼の予言者ミラ","海溝の主オルグ","刻装の断罪機クロノ","白骸の聖歌隊長セレネ","選択していないキャラクター"];
const STAGE_DESCRIPTIONS=[
 "血の気配が残る庭園跡。最初の異形たちが目を覚ます。",
 "崩落した旧市街。狭い道から追跡者が押し寄せる。",
 "熱源が脈打つ工業外縁。重装と砲撃に警戒せよ。",
 "枯れた植物に覆われた区画。拘束と奇襲が増える。",
 "鏡面の反射が視界を惑わせる区域。",
 "水没した地下層。遠距離と包囲に注意。",
 "月光の届かない礼拝区。精鋭個体が出現する。",
 "星砂が降る観測区。敵の耐久力がさらに増す。",
 "終末前線。最も危険な通常敵が解放される。",
 "最終領域。選択していないキャラクターが待ち受ける。"
];
function openStageSelect(){
 if(mode!=="stage")return;
 state="stageSelect";releaseAllInputs();loopToken++;
 const unlocked=Math.max(1,Math.min(STAGE_MAX,stageCampaign.unlockedStage||1));
 $("stageSelectSummary").textContent=`解放ステージ ${unlocked}/${STAGE_MAX}　｜　最高クリア ${stageCampaign.cleared}　｜　所持ポイント ${stageCampaign.points} PT　｜　クリア済みのステージは何度でも再挑戦できます。`;
 const list=$("stageSelectList");list.replaceChildren();
 for(let n=1;n<=STAGE_MAX;n++){
  const isUnlocked=n<=unlocked,cleared=n<=stageCampaign.cleared;
  const btn=document.createElement("button");btn.type="button";btn.className="stage-select-card"+(isUnlocked?" unlocked":" locked")+(cleared?" cleared":"");btn.disabled=!isUnlocked;
  btn.innerHTML=`<span class="stage-select-no">STAGE ${String(n).padStart(2,"0")}</span><b>${["血染めの庭園","崩落市街","熔炉の外縁","枯園回廊","鏡界迷路","深淵水路","月蝕礼拝区","星砂観測域","終末前線","対抗者の玉座"][n-1]}</b><small>${STAGE_DESCRIPTIONS[n-1]}</small><small class="stage-select-boss">BOSS：${n===10?(selected==="suzune"?"飛雷走過":"花森鈴音"):STAGE_BOSS_NAMES[n-1]} ／ 5 PATTERNS</small><em>${!isUnlocked?"LOCKED / 前ステージをクリア":""+ (cleared?"CLEARED · 再挑戦可能":"AVAILABLE")}</em>`;
  if(isUnlocked)btn.addEventListener("click",()=>selectStage(n));
  list.append(btn);
 }
 show(ui.stageSelect,true);show(ui.stageShop,false);show(ui.menu,false);show(ui.hud,false);show(ui.joystick,false);show(ui.skill,false);show(ui.skillLabel,false);show($("pauseBtn"),false);show($("bossHud"),false);
}
function selectStage(stageNo){
 if(state!=="stageSelect")return;
 const n=Math.floor(Number(stageNo));if(!Number.isFinite(n)||n<1||n>stageCampaign.unlockedStage)return;
 stageCampaign.stage=n;stageCampaign.character=selected;stageCampaign.shopOpen=false;saveStageCampaign();
 startSelectedStage();
}
function openStageShop(){
 if(mode!=="stage"||!stageCampaign.shopOpen)return;
 state="stageShop";releaseAllInputs();loopToken++;
 const cleared=stageCampaign.stage;
 $("stageShopEyebrow").textContent=`STAGE ${String(cleared).padStart(2,"0")} CLEARED / SUPPLY MARKET`;
 $("stageShopTitle").textContent="補給市場";
 $("stageShopSummary").textContent=`今回のクリア報酬：${cleared}ポイント　｜　所持：${stageCampaign.points}ポイント　｜　解放済み：${stageCampaign.unlockedStage}/${STAGE_MAX}　｜　同じステージも何度でも周回可能`;
 const wrap=$("stageShopChoices");wrap.replaceChildren();
 for(const item of STAGE_SHOP_ITEMS){
  const owned=stageCampaign.bought.includes(item.id),can=stageCampaign.points>=item.cost&&!owned;
  const btn=document.createElement("button");btn.type="button";btn.className="stage-shop-card"+(owned?" bought":"");btn.disabled=!can;
  btn.innerHTML=`<span class="stage-shop-icon">${item.icon}</span><span class="stage-shop-copy"><b>${item.name}</b><small>${item.desc}</small><em>${owned?"PURCHASED / 次の出撃で消費":`COST ${item.cost} PT · STOCK 1`}</em></span>`;
  btn.addEventListener("click",()=>buyStageItem(item.id));wrap.append(btn);
 }
 $("stageShopEnter").textContent="ステージセレクトへ戻る";
 show(ui.stageShop,true);show(ui.stageSelect,false);show(ui.menu,false);show(ui.hud,false);show(ui.joystick,false);show(ui.skill,false);show(ui.skillLabel,false);show($("pauseBtn"),false);show($("bossHud"),false);
}
function buyStageItem(id){
 if(state!=="stageShop")return;
 const item=STAGE_SHOP_ITEMS.find(x=>x.id===id);if(!item||stageCampaign.bought.includes(id)||stageCampaign.points<item.cost)return;
 stageCampaign.points-=item.cost;stageCampaign.bought.push(id);stageCampaign.inventory.push(id);saveStageCampaign();
 sfx("upgrade");addVfx(W/2,H/2,"nova","#ffe49b",2.2,.6);flash=.15;shake=5;openStageShop();
}
function saveCampaignCarry(){
 // Stage-to-stage progression never carries player growth or abilities. Only campaign points/unlocks/shop inventory persist.
 stageCampaign.carry=null;
}
function restoreCampaignCarry(){
 // A new stage is a completely fresh build: base character stats, Lv.1, no abilities, no upgrades, no combos, no boss rewards.
 stageCampaign.carry=null;
 level=1;xp=0;xpNeed=xpRequirementForLevel(2);
 abilityLevels={};upgrades={};activeCombos={};bossRewardOwned={};
 advancedAbilityTimers={};summonOrbitAngles={};
}
function applyStageLoadout(){
 const ids=[...(stageCampaign.inventory||[])];
 for(const id of ids){
  if(id==="blood_forge")player.damage*=5;
  else if(id==="aegis_core")upgrades.shield=Math.min(5,(upgrades.shield||0)+3);
  else if(id==="vitality_ampoule"){player.maxHp*=1.5;player.hp=player.maxHp}
  else if(id==="overdrive_cell")player.rate=Math.max(.075,player.rate*.65);
  else if(id==="blood_reservoir"){player.maxBlood*=1.5;player.blood=player.maxBlood}
  else if(id==="ability_seed"){
   const pool=ABILITIES.filter(a=>a.owner==="all"||a.owner===selected);const a=pool[Math.floor(Math.random()*pool.length)];if(a)applyAbility(a);
  }
  const item=STAGE_SHOP_ITEMS.find(x=>x.id===id);if(item){addVfx(player.x,player.y,"nova",CHARACTERS[selected].accent||"#fff",2.2,.65);floatText(player.x,player.y-32,item.name,"#ffe7a4")}
 }
 stageCampaign.inventory=[];stageCampaign.bought=[];stageCampaign.shopOpen=false;saveCampaignCarry();saveStageCampaign();
}
function startSelectedStage(){
 if(mode!=="stage")return;
 show(ui.stageSelect,false);show(ui.stageShop,false);releaseAllInputs();initAudio();sfx("start");resize();resetRun();runtimeErrorShown=false;
 stage=stageCampaign.stage;stageBossSpawned=false;bossNextAt=STAGE_BOSS_AT;restoreCampaignCarry();applyStageLoadout();state="playing";
 show(ui.menu,false);show(ui.result,false);show(ui.pause,false);show(ui.level,false);show(ui.bossReward,false);show($("bossHud"),false);show(ui.book,false);show(ui.enemyBook,false);show(ui.help,false);show($("titles"),false);
 show(ui.hud,true);show(ui.joystick,true);show(ui.skill,true);show(ui.skillLabel,true);show(ui.mobileTip,true);show(ui.peek,true);show(ui.combo,true);show($("miniMapWrap"),true);show($("pauseBtn"),true);
 $("hudName").textContent=CHARACTERS[selected].name;levelChoiceLock=false;updateHud();draw();startGameLoop();toast(`STAGE ${String(stage).padStart(2,"0")} START`);
}
function completeStage(e){
 if(mode!=="stage"||state!=="playing")return;
 const cleared=stageCampaign.stage;
 stageCampaign.cleared=Math.max(stageCampaign.cleared,cleared);
 stageCampaign.unlockedStage=Math.max(stageCampaign.unlockedStage,Math.min(STAGE_MAX,cleared+1));
 stageCampaign.points+=cleared;stageCampaign.shopOpen=true;stageCampaign.completed=stageCampaign.unlockedStage>=STAGE_MAX&&stageCampaign.cleared>=STAGE_MAX;
 saveCampaignCarry();saveStageCampaign();releaseAllInputs();loopToken++;bossHazards=[];show($("bossHud"),false);
 burst(player.x,player.y,CHARACTERS[selected].color,72);addVfx(player.x,player.y,"evolution",CHARACTERS[selected].color,5,.98);addVfx(player.x,player.y,"nova","#fff0b6",4.2,1.1);flash=.5;shake=20;sfx("final");
 openStageShop();
}
function beginNextStage(){openStageSelect()}
function resetRun(){
 releaseAllInputs();
 const c=CHARACTERS[selected];
 WORLD_W=W*WORLD_CONFIG.columns;WORLD_H=H*WORLD_CONFIG.rows;
 player={x:WORLD_W/2,y:WORLD_H/2,r:12,hp:c.hp,maxHp:c.hp,blood:c.blood,maxBlood:c.blood,speed:c.speed,damage:c.damage,rate:c.rate,range:c.range,invuln:0,shield:0,fireAngle:0,anim:0};
 cameraX=clamp(player.x-W/2,0,WORLD_W-W);cameraY=clamp(player.y-H/2,0,WORLD_H-H);
 enemies=[];bullets=[];enemyShots=[];particles=[];vfx=[];gems=[];stageItems=[];fields=[];floats=[];decor=[];
 elapsed=0;spawnTimer=.75;killCount=0;bossKillCount=0;level=1;xp=0;xpNeed=xpRequirementForLevel(2);skillTimer=0;attackTimer=.25;
 bossNextAt=mode==="stage"?STAGE_BOSS_AT:600;bossSpawnCount=0;bossHazards=[];bossRewardOwned={};bossRewardLock=false;stageBossSpawned=false;
 pulseTimer=2;orbitTimer=.6;droneTimer=1;stormTimer=1.8;shake=0;flash=0;stage=1;pendingLevels=0;itemSpawnTimer=8;attackBuffTimer=0;diagnosticFrames=0;diagnosticErrors=0;
 upgrades={};abilityLevels={};activeCombos={};joy={x:0,y:0};joyActive=false;
 attackSequence=0;lastAimTarget=null;targetLockStacks=0;beamEffects=[];lightningEffects=[];abilityFxLast={};abilityFxCursor={attack:0,onHit:0,periodic:0,skill:0,defense:0,movement:0,pickup:0,kill:0};comboFxLast={};movementFxTimer=0;passiveFxTimer=0;
 specialTimers={meteor:3.5,stormFan:4.5,seekerSwarm:5.5,arcCannon:3.0,pulseMissile:4.0,seismicWave:2.8};
 advancedAbilityTimers={};summonOrbitAngles={};rareLevelItemSpawned=false;
 keys={};pointerId=null;
}
function startGame(){
 if(mode==="stage"){
  if(stageCampaign.shopOpen){openStageShop();return}
  openStageSelect();return;
 }
 releaseAllInputs();initAudio();sfx("start");resize();resetRun();runtimeErrorShown=false;state="playing";
 show(ui.menu,false);show(ui.result,false);show(ui.pause,false);show(ui.level,false);show(ui.bossReward,false);show(ui.stageShop,false);show(ui.stageSelect,false);show($("bossHud"),false);show(ui.book,false);show(ui.help,false);show($("titles"),false);
 show(ui.hud);show(ui.joystick);show(ui.skill);show(ui.skillLabel);show(ui.mobileTip);show(ui.peek);show(ui.combo);show($("miniMapWrap"));show($("pauseBtn"));
 $("hudName").textContent=CHARACTERS[selected].name;levelChoiceLock=false;
 updateHud();draw();startGameLoop();
}
function updateHud(){
 if(!player)return;
 $("hpText").textContent=`${Math.ceil(player.hp)} / ${Math.ceil(player.maxHp)}`;
 $("bloodText").textContent=`${Math.floor(player.blood)} / ${Math.floor(player.maxBlood)}`;
 $("hpBar").style.width=`${clamp(player.hp/player.maxHp*100,0,100)}%`;$("bloodBar").style.width=`${clamp(player.blood/player.maxBlood*100,0,100)}%`;
 $("levelText").textContent=level;$("xpBar").style.width=`${clamp(xp/xpNeed*100,0,100)}%`;
 const activeBoss=enemies.find(e=>e.boss&&!e.dead);const bossHud=$("bossHud");
 if(activeBoss){show(bossHud,true);$("bossHudName").textContent=activeBoss.name;$("bossHudTitle").textContent=activeBoss.title;$("bossHpBar").style.width=`${clamp(activeBoss.hp/activeBoss.maxHp*100,0,100)}%`;$("bossHpText").textContent=`${Math.ceil(activeBoss.hp).toLocaleString()} / ${Math.ceil(activeBoss.maxHp).toLocaleString()}`;$("bossActionText").textContent=`ATTACK PATTERNS ${activeBoss.actionsTotal||5}`}else show(bossHud,false);
 $("timer").textContent=mmss(elapsed);$("killCount").textContent=killCount;
 const band=Math.min(2,Math.floor(player.y/(WORLD_H/3)));
 biomeName=["OVERGROWN GARDEN","OLD TOWN RUINS","INDUSTRIAL FRINGE"][band];
 $("stageLabel").textContent=mode==="stage"?`STAGE ${String(stageCampaign.stage).padStart(2,"0")} / ${STAGE_MAX} · ${stageCampaign.points} PT`:`AREA ${String(stage).padStart(2,"0")} · ${["庭園跡","旧市街","工業外縁"][band]}`;
 const ready=skillTimer<=0&&player.blood>=Math.max(8,CHARACTERS[selected].skillCost*(1-Math.min(.55,upgrades.skillCost||0)));
 $("skillBtn").disabled=!ready;$("skillCooldown").textContent=skillTimer>0?`${skillTimer.toFixed(1)}s`:ready?"READY":"NO BLOOD";
 $("ownedCount").textContent=Object.values(abilityLevels).filter(v=>v>0).length;
 const comboNames=COMBOS.filter(c=>activeCombos[c.id]);
 const comboCount=comboNames.length;
 const comboTitle=$("comboHudTitle"),comboValue=$("comboCount"),buffText=$("attackBuffText");
 if(comboValue)comboValue.textContent=`${comboCount} / ${COMBOS.length}`;
 if(attackBuffTimer>0){
  if(comboTitle)comboTitle.textContent="ATTACK BOOST";
  if(buffText)buffText.textContent=`${attackBuffTimer.toFixed(1)}s ／ 攻撃力 +45%`;
 }else{
  if(comboTitle)comboTitle.textContent=comboCount?"SPECIAL COMBO":"";
  if(buffText)buffText.textContent=comboNames.map(c=>c.name).join(" ／ ");
 }
 show(ui.combo,comboCount>0||attackBuffTimer>0);
}
const SIM_LIMITS=Object.freeze({enemies:112,bullets:220,enemyShots:52,particles:260,vfx:72,gems:260,fields:36,items:5});
function releaseAllInputs(){
 joyActive=false;pointerId=null;joy.x=0;joy.y=0;keys={};
 const stick=$("stick");if(stick)stick.style.transform="translate(0,0)";
}
function addBeam(x1,y1,x2,y2,color,width=3,life=.16){
 if(beamEffects.length>36)beamEffects.splice(0,beamEffects.length-36);
 beamEffects.push({x1,y1,x2,y2,color,width,life,max:life});
}
function addLightningBolt(x1,y1,x2,y2,color="#70e8ff",width=4,life=.24,branchCount=2){
 if(lightningEffects.length>40)lightningEffects.splice(0,lightningEffects.length-40);
 const dx=x2-x1,dy=y2-y1,d=Math.hypot(dx,dy)||1,px=-dy/d,py=dx/d;
 const segments=Math.max(5,Math.min(14,Math.ceil(d/34))),main=[{x:x1,y:y1}];
 for(let i=1;i<segments;i++){const t=i/segments,jitter=rand(-.12,.12)*Math.min(d,210)*(1-Math.abs(.5-t)*.8);main.push({x:x1+dx*t+px*jitter,y:y1+dy*t+py*jitter})}
 main.push({x:x2,y:y2});
 const paths=[main];
 for(let b=0;b<branchCount;b++){
  const idx=1+Math.floor(rand(1,Math.max(2,segments-2))),origin=main[Math.min(main.length-2,idx)],side=rand(-1,1),length=rand(22,58),dir=Math.atan2(dy,dx)+side*rand(.55,1.15);
  const mid={x:origin.x+Math.cos(dir)*length*.52+rand(-8,8),y:origin.y+Math.sin(dir)*length*.52+rand(-8,8)};
  paths.push([origin,mid,{x:origin.x+Math.cos(dir)*length,y:origin.y+Math.sin(dir)*length}]);
 }
 lightningEffects.push({paths,color,width,life,max:life});
}
function drawLightningEffects(){
 for(const fx of lightningEffects){
  const alpha=clamp(fx.life/fx.max,0,1);
  for(const path of fx.paths){
   if(path.length<2)continue;
   ctx.save();ctx.globalAlpha=alpha*.36;ctx.strokeStyle=fx.color;ctx.lineWidth=fx.width*4.2;ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();ctx.moveTo(path[0].x,path[0].y);for(let i=1;i<path.length;i++)ctx.lineTo(path[i].x,path[i].y);ctx.stroke();
   ctx.globalAlpha=alpha;ctx.strokeStyle=fx.color;ctx.lineWidth=fx.width*1.65;ctx.beginPath();ctx.moveTo(path[0].x,path[0].y);for(let i=1;i<path.length;i++)ctx.lineTo(path[i].x,path[i].y);ctx.stroke();
   ctx.globalAlpha=alpha;ctx.strokeStyle="#f5fdff";ctx.lineWidth=Math.max(1,fx.width*.58);ctx.beginPath();ctx.moveTo(path[0].x,path[0].y);for(let i=1;i<path.length;i++)ctx.lineTo(path[i].x,path[i].y);ctx.stroke();ctx.restore();
  }
 }
}
function addVfx(x,y,type,color,scale=1,life=.34,angle=0){
 if(vfx.length>=SIM_LIMITS.vfx)vfx.shift();
 const effect={x,y,type,color,scale,life,max:life,angle,phase:rand(0,Math.PI*2),accent:null};vfx.push(effect);return effect;
}
function drawVfx(){
 for(const f of vfx){
  const t=1-clamp(f.life/f.max,0,1),fade=clamp(f.life/f.max,0,1),r=(10+54*t)*f.scale;
  ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.angle||0);ctx.globalAlpha=fade;
  if(f.type==="ring"||f.type==="nova"){
   ctx.strokeStyle=f.color;ctx.lineWidth=f.type==="nova"?4:2.2;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
   if(f.type==="nova"){ctx.globalAlpha=fade*.18;ctx.fillStyle=f.color;ctx.beginPath();ctx.arc(0,0,r*.82,0,Math.PI*2);ctx.fill()}
   ctx.globalAlpha=fade*.75;ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,r*.72,0,Math.PI*2);ctx.stroke();
  }else if(f.type==="evolution"){
   ctx.strokeStyle=f.color;ctx.lineWidth=3.2;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
   ctx.globalAlpha=fade*.72;ctx.strokeStyle="#fff4c9";ctx.lineWidth=2;
   for(let i=0;i<16;i++){const a=i*Math.PI/8+f.phase*.08,inner=r*(.28+(i%2)*.08),outer=r*(.82+(i%3)*.08);ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);ctx.stroke()}
   ctx.globalAlpha=fade*.55;ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,0,r*.58,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#ffffff";ctx.fillRect(-3,-3,6,6);
  }else if(f.type==="flowerSeal"){
   const spin=f.phase+(1-t)*.85;ctx.rotate(spin);ctx.strokeStyle=f.color;ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(0,0,r*.92,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=fade*.72;ctx.lineWidth=1.1;ctx.beginPath();ctx.arc(0,0,r*.68,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(0,0,r*.31,0,Math.PI*2);ctx.stroke();
   for(let i=0;i<12;i++){const a=i*Math.PI/6,inner=r*.42,outer=r*.88;ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);ctx.stroke();ctx.save();ctx.translate(Math.cos(a)*r*.74,Math.sin(a)*r*.74);ctx.rotate(a);ctx.beginPath();ctx.ellipse(0,0,Math.max(2,r*.075),Math.max(4,r*.14),0,0,Math.PI*2);ctx.stroke();ctx.restore()}
   ctx.globalAlpha=fade*.9;ctx.fillStyle="#fff4cd";ctx.beginPath();ctx.arc(0,0,Math.max(2,r*.09),0,Math.PI*2);ctx.fill();
  }else if(f.type==="petalStorm"){
   const spin=f.phase+(1-t)*1.9;ctx.rotate(spin);for(let i=0;i<18;i++){const a=i*Math.PI/9,orbit=r*(.42+(i%3)*.075);ctx.save();ctx.translate(Math.cos(a)*orbit,Math.sin(a)*orbit);ctx.rotate(a+Math.PI/2);ctx.fillStyle=i%3===0?"#fff2c4":f.color;ctx.globalAlpha=fade*(.45+(i%2)*.2);ctx.beginPath();ctx.ellipse(0,0,Math.max(2,r*.035),Math.max(4,r*.11),0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#fff9e6";ctx.lineWidth=.8;ctx.stroke();ctx.restore()}
  }else if(f.type==="thunderCrest"){
   const spin=f.phase+(1-t)*2.7;ctx.rotate(spin);ctx.strokeStyle=f.color;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,r*.86,0,Math.PI*2);ctx.stroke();ctx.lineWidth=1.8;for(let i=0;i<8;i++){const a=i*Math.PI/4,rr=r*(.55+(i%2)*.16),ex=Math.cos(a)*r*.96,ey=Math.sin(a)*r*.96;ctx.beginPath();ctx.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);ctx.lineTo(Math.cos(a+.12)*rr*.72+Math.cos(a)*r*.18,Math.sin(a+.12)*rr*.72+Math.sin(a)*r*.18);ctx.lineTo(ex,ey);ctx.stroke();}
   ctx.fillStyle="#effcff";ctx.globalAlpha=fade*.85;ctx.beginPath();ctx.arc(0,0,r*.12,0,Math.PI*2);ctx.fill();
  }else if(f.type==="slash"){
   ctx.strokeStyle=f.color;ctx.lineCap="round";ctx.lineWidth=7*(1-t)+1;ctx.beginPath();ctx.moveTo(-r*.9,r*.24);ctx.lineTo(r*.85,-r*.30);ctx.stroke();
   ctx.strokeStyle="#ffffff";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-r*.72,r*.12);ctx.lineTo(r*.72,-r*.22);ctx.stroke();
  }else if(f.type==="muzzle"){
   ctx.fillStyle=f.color;ctx.beginPath();ctx.moveTo(0,-4);ctx.lineTo(r*.95,0);ctx.lineTo(0,4);ctx.lineTo(r*.48,0);ctx.closePath();ctx.fill();
   ctx.fillStyle="#ffffff";ctx.fillRect(r*.28,-1.2,r*.42,2.4);
  }else if(f.type==="abilitySigil"||f.type==="abilityHalo"||f.type==="abilitySpiral"){
   ctx.strokeStyle=f.color;ctx.lineWidth=2.3;ctx.beginPath();ctx.arc(0,0,r*.82,0,Math.PI*2);ctx.stroke();
   ctx.globalAlpha=fade*.72;ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,0,r*.56,0,Math.PI*2);ctx.stroke();
   const turn=f.phase+(1-t)*(f.type==="abilitySpiral"?4:1.2);
   for(let i=0;i<12;i++){const a=turn+i*Math.PI/6,inner=r*(f.type==="abilityHalo"?.30:.46),outer=r*(.72+(i%3)*.08);ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a+.12)*outer,Math.sin(a+.12)*outer);ctx.stroke()}
   ctx.globalAlpha=fade*.9;ctx.fillStyle="#ffffff";ctx.beginPath();ctx.arc(0,0,Math.max(2,r*.10),0,Math.PI*2);ctx.fill();
  }else if(f.type==="fireBurst"){
   ctx.rotate(f.phase);for(let i=0;i<12;i++){const a=i*Math.PI/6,rr=r*(.55+(i%3)*.08);ctx.fillStyle=i%2?f.color:"#fff0b0";ctx.globalAlpha=fade*(.55+(i%3)*.12);ctx.beginPath();ctx.moveTo(Math.cos(a)*r*.20,Math.sin(a)*r*.20);ctx.quadraticCurveTo(Math.cos(a+.22)*rr,Math.sin(a+.22)*rr,Math.cos(a)*r,Math.sin(a)*r);ctx.quadraticCurveTo(Math.cos(a-.22)*rr,Math.sin(a-.22)*rr,Math.cos(a)*r*.20,Math.sin(a)*r*.20);ctx.fill()}
  }else if(f.type==="iceShards"||f.type==="crystalBurst"){
   ctx.rotate(f.phase);for(let i=0;i<10;i++){const a=i*Math.PI/5,rr=r*(.66+(i%2)*.18);ctx.save();ctx.rotate(a);ctx.translate(rr,0);ctx.fillStyle=f.type==="iceShards"?"#eaffff":f.color;ctx.strokeStyle="#ffffff";ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(0,-r*.13);ctx.lineTo(r*.22,0);ctx.lineTo(0,r*.13);ctx.lineTo(-r*.09,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()}
  }else if(f.type==="bloodBurst"||f.type==="venomCloud"){
   for(let i=0;i<12;i++){const a=f.phase+i*Math.PI/6,rr=r*(.38+(i%4)*.16),sz=f.type==="venomCloud"?r*(.055+(i%3)*.02):r*(.035+(i%2)*.025);ctx.globalAlpha=fade*(f.type==="venomCloud"?.32:.75);ctx.fillStyle=i%3===0?"#fff0c8":f.color;ctx.beginPath();ctx.ellipse(Math.cos(a)*rr,Math.sin(a)*rr*.72,sz,sz*(f.type==="venomCloud"?1.25:.58),a,0,Math.PI*2);ctx.fill()}
   ctx.globalAlpha=fade*.8;ctx.strokeStyle=f.color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,r*.42,0,Math.PI*2);ctx.stroke();
  }else if(f.type==="shieldFlash"){
   ctx.rotate(Math.PI/6+f.phase*.04);ctx.strokeStyle=f.color;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r*.72,-r*.55);ctx.lineTo(r*.64,r*.42);ctx.lineTo(0,r);ctx.lineTo(-r*.64,r*.42);ctx.lineTo(-r*.72,-r*.55);ctx.closePath();ctx.stroke();ctx.globalAlpha=fade*.24;ctx.fillStyle=f.color;ctx.fill();
  }else if(f.type==="healPulse"){
   ctx.strokeStyle=f.color;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,r*.78,0,Math.PI*2);ctx.stroke();ctx.fillStyle=f.accent||"#fff";ctx.fillRect(-r*.10,-r*.42,r*.20,r*.84);ctx.fillRect(-r*.42,-r*.10,r*.84,r*.20);ctx.globalAlpha=fade*.55;ctx.beginPath();ctx.arc(0,0,r*.48,0,Math.PI*2);ctx.stroke();
  }else if(f.type==="gravityWell"||f.type==="magnetPulse"){
   ctx.rotate(f.phase+(1-t)*.9);ctx.strokeStyle=f.color;ctx.lineWidth=2.4;for(let i=0;i<4;i++){ctx.beginPath();ctx.ellipse(0,0,r*(.25+i*.17),r*(.13+i*.10),i*.42,0,Math.PI*2);ctx.stroke()}if(f.type==="magnetPulse"){ctx.beginPath();ctx.moveTo(-r*.72,-r*.25);ctx.lineTo(-r*.42,-r*.25);ctx.lineTo(-r*.42,r*.3);ctx.moveTo(r*.72,-r*.25);ctx.lineTo(r*.42,-r*.25);ctx.lineTo(r*.42,r*.3);ctx.stroke()}
  }else if(f.type==="windShear"){
   ctx.strokeStyle=f.color;ctx.lineWidth=3;ctx.lineCap="round";for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(-r*.95,i*r*.22);ctx.quadraticCurveTo(-r*.12,(i-1)*r*.18,r*.95,i*r*.12);ctx.stroke()}
  }else if(f.type==="sonicWave"||f.type==="shockwave"){
   ctx.strokeStyle=f.color;ctx.lineWidth=f.type==="shockwave"?4:2.4;for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(0,0,r*(.28+i*.19),-Math.PI*.82,Math.PI*.82);ctx.stroke();ctx.beginPath();ctx.arc(0,0,r*(.28+i*.19),Math.PI*.18,Math.PI*1.82);ctx.stroke()}
  }else if(f.type==="starBurst"||f.type==="beamFlare"){
   ctx.rotate(f.phase);ctx.strokeStyle=f.color;ctx.lineWidth=f.type==="beamFlare"?3:2.3;for(let i=0;i<(f.type==="beamFlare"?8:12);i++){const a=i*(Math.PI*2/(f.type==="beamFlare"?8:12)),inner=r*(i%2?.26:.1),outer=r*(i%2?.75:1.0);ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);ctx.stroke()}if(f.type==="beamFlare"){ctx.strokeRect(-r*.5,-r*.5,r,r)}
  }else if(f.type==="gearBurst"){
   ctx.rotate(f.phase);ctx.strokeStyle=f.color;ctx.lineWidth=3;for(let ring=0;ring<2;ring++){const rr=r*(ring?.52:.9);ctx.beginPath();for(let i=0;i<16;i++){const a=i*Math.PI/8,rad=rr*(i%2?.88:1);const px=Math.cos(a)*rad,py=Math.sin(a)*rad;if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py)}ctx.closePath();ctx.stroke()}ctx.beginPath();ctx.arc(0,0,r*.2,0,Math.PI*2);ctx.stroke();
  }else{
   ctx.strokeStyle=f.color;ctx.lineWidth=2.5;ctx.lineCap="square";
   for(let i=0;i<8;i++){const a=f.phase+i*Math.PI/4,inner=r*.48,outer=r*(.82+(i%2)*.16);ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);ctx.stroke()}
   ctx.fillStyle="#ffffff";ctx.fillRect(-2,-2,4,4);
  }
  ctx.restore();
 }
}
function launchBullet(x,y,angle,damage,color,r,options={}){
 if(bullets.length>=SIM_LIMITS.bullets)return null;
 const speed=options.speed||360,life=options.life||1.05;
 const b={x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life,damage,color,r,pierce:options.pierce||0,homing:options.homing||0,dead:false,exploded:false,
  ricochetLeft:options.ricochet||0,split:options.split||false,splitDone:false,returning:options.returning||false,returnStarted:false,mini:!!options.mini,fire:!!options.fire,burnPower:options.burnPower||0,homingTarget:null,homingScan:0};
 bullets.push(b);return b;
}

// Ability activation VFX: triggered by the actual effect (attack, hit, defense, pickup, movement, etc.), not by selecting an upgrade.
const ABILITY_EVENT_IDS={
 attack:["power","haste","scope","widebarrel","piercingtip","criticaleye","criticalforce","velocity","heavybullet","blastcharge","shockimpact","scorch","chill","venom","homing","stabilization","laststand","weakening","energyreturn","overload","chainreactor","bloodedge","echoVolley","backshot","crossfire","ricochet","beamLance","marking","armorBreak","finisher","piercingLine","boomerang","chainSpark","splashKill","snipe","stormFan","chargedRound","splitShot","targetLock","novaRound","arcCannon","pulseMissile","seismicWave","petal","wither","rose","herb","pollen","chain","predict","arc","surge","overcharge","cinderShot","prismCore","hellfire","runeSpear","railgun"],
 onHit:["blastcharge","shockimpact","scorch","chill","venom","energyreturn","weakening","bloodedge","ricochet","beamLance","marking","armorBreak","finisher","boomerang","chainSpark","splashKill","splitShot","targetLock","chargedRound","cinderShot","wildfire","pollenBurst"],
 periodic:["pulsewave","orbitweapon","supportdrone","stormcharge","meteor","seekerSwarm","gravityWell","storm","deadleaf","garden","thorn","lightningcoat","overdrive","frostbarrier","firestorm","phoenix","hellfire","summonWisp","summonHound","summonGolem","summonCrow","summonKnight","summonMimic","timeSnare","bloodMine","voidRift","crystalLattice","runeSpear","soulHarvest","sanguinePact","starfall","counterCurrent","vinewall","bloomRain","ancientTree","thunderclap","railgun","staticField"],
 skill:["skillamplifier","costcompression","quickcooling","territory","persistence","root","bloom","flashstep","vinewall","thunderclap"],
 defense:["vital","armor","evasion","barrier","levelrepair","salvage","emergencycore","regen","garden","frostbarrier","phoenix","phaseStep","counterCurrent","staticField"],
 movement:["swift","blitz","overdrive","flashstep","magmaTrail","phaseStep","windShear","afterimage"],
 pickup:["magnet","blood","bloodreservoir","bloodharvest","treasure","crystalShards","energyreturn","soulHarvest"],
 kill:["salvage","shardBurst","splashKill","crystalShards","wildfire","pollenBurst","soulHarvest"]
};
const ABILITY_FX_THEME={
 flower:{type:"petalStorm",secondary:"flowerSeal",color:"#e4cc75",accent:"#c2edac"},
 thunder:{type:"thunderCrest",secondary:"beamFlare",color:"#69dfff",accent:"#effcff"},
 frost:{type:"iceShards",secondary:"ring",color:"#8eeaff",accent:"#f4ffff"},
 fire:{type:"fireBurst",secondary:"shockwave",color:"#ff9a5b",accent:"#fff0b0"},
 blood:{type:"bloodBurst",secondary:"ring",color:"#ee557c",accent:"#ffc0d0"},
 shield:{type:"shieldFlash",secondary:"nova",color:"#9cdbff",accent:"#f3ffff"},
 heal:{type:"healPulse",secondary:"flowerSeal",color:"#a7e7b2",accent:"#fff5cd"},
 gravity:{type:"gravityWell",secondary:"sonicWave",color:"#b89aff",accent:"#efe6ff"},
 crystal:{type:"crystalBurst",secondary:"nova",color:"#9be6ff",accent:"#ffffff"},
 wind:{type:"windShear",secondary:"ring",color:"#c8efff",accent:"#ffffff"},
 poison:{type:"venomCloud",secondary:"bloodBurst",color:"#9dda75",accent:"#efffb1"},
 sonic:{type:"sonicWave",secondary:"shockwave",color:"#e4c7ff",accent:"#ffffff"},
 machine:{type:"gearBurst",secondary:"beamFlare",color:"#e3bd78",accent:"#fff0c3"},
 star:{type:"starBurst",secondary:"nova",color:"#ffe18d",accent:"#ffffff"},
 rune:{type:"abilitySigil",secondary:"nova",color:"#c5b9ff",accent:"#ffffff"}
};
const ABILITY_VFX_OVERRIDES={
 firestorm:{type:"fireBurst",secondary:"starBurst",color:"#ff713f",accent:"#ffe2a0"},magmaTrail:{type:"shockwave",secondary:"fireBurst",color:"#ed6b34",accent:"#ffc16a"},phoenix:{type:"starBurst",secondary:"fireBurst",color:"#ff9d45",accent:"#fff0c5"},hellfire:{type:"beamFlare",secondary:"fireBurst",color:"#ff563d",accent:"#ffd29a"},cinderShot:{type:"windShear",secondary:"fireBurst",color:"#ffad55",accent:"#fff0b0"},wildfire:{type:"venomCloud",secondary:"fireBurst",color:"#ec643a",accent:"#ffd18a"},
 summonWisp:{type:"starBurst",secondary:"crystalBurst",color:"#82e5ff",accent:"#efffff"},summonHound:{type:"slash",secondary:"bloodBurst",color:"#d86b87",accent:"#ffe2e8"},summonGolem:{type:"gearBurst",secondary:"shockwave",color:"#b6a58b",accent:"#fff0c8"},summonCrow:{type:"windShear",secondary:"starBurst",color:"#8e9bb7",accent:"#f3f5ff"},summonKnight:{type:"slash",secondary:"thunderCrest",color:"#c2d8ed",accent:"#ffffff"},summonMimic:{type:"abilitySigil",secondary:"bloodBurst",color:"#d8a56c",accent:"#fff0c5"},
 timeSnare:{type:"gravityWell",secondary:"abilitySigil",color:"#9a8bd9",accent:"#e3dfff"},bloodMine:{type:"bloodBurst",secondary:"shockwave",color:"#d94d70",accent:"#ffcfda"},phaseStep:{type:"windShear",secondary:"starBurst",color:"#c8d8ff",accent:"#ffffff"},voidRift:{type:"gravityWell",secondary:"nova",color:"#9c73df",accent:"#e8d7ff"},crystalLattice:{type:"crystalBurst",secondary:"abilitySpiral",color:"#9ce8ff",accent:"#ffffff"},runeSpear:{type:"beamFlare",secondary:"abilitySigil",color:"#c0a7ff",accent:"#fffaff"},windShear:{type:"windShear",secondary:"sonicWave",color:"#bcecff",accent:"#ffffff"},soulHarvest:{type:"bloodBurst",secondary:"starBurst",color:"#aa9aff",accent:"#fff0ff"},sanguinePact:{type:"bloodBurst",secondary:"abilityHalo",color:"#d94a70",accent:"#ffc1d1"},starfall:{type:"starBurst",secondary:"nova",color:"#ffe18b",accent:"#ffffff"},counterCurrent:{type:"sonicWave",secondary:"shockwave",color:"#9edfff",accent:"#ffffff"},prismCore:{type:"crystalBurst",secondary:"beamFlare",color:"#d2b7ff",accent:"#ffffff"},
 vinewall:{type:"flowerSeal",secondary:"petalStorm",color:"#8ebf74",accent:"#e5efb1"},pollenBurst:{type:"venomCloud",secondary:"petalStorm",color:"#b3d878",accent:"#f5ffd0"},bloomRain:{type:"petalStorm",secondary:"flowerSeal",color:"#e9a7c9",accent:"#fff0d8"},ancientTree:{type:"flowerSeal",secondary:"starBurst",color:"#87b878",accent:"#f6e9a8"},thunderclap:{type:"thunderCrest",secondary:"shockwave",color:"#55d6ff",accent:"#ffffff"},railgun:{type:"beamFlare",secondary:"thunderCrest",color:"#7de7ff",accent:"#ffffff"},afterimage:{type:"windShear",secondary:"thunderCrest",color:"#a4eaff",accent:"#ffffff"},staticField:{type:"thunderCrest",secondary:"gravityWell",color:"#7bdfff",accent:"#ffffff"}
};
function abilityThemeFor(id){
 const text=id.toLowerCase();
 if(/venom|poison|toxin|rose|pollenburst/.test(text))return ABILITY_FX_THEME.poison;
 if(/petal|wither|deadleaf|herb|root|bloom|thorn|garden|pollen|vinewall|ancienttree/.test(text))return ABILITY_FX_THEME.flower;
 if(/lightning|thunder|chain|storm|overdrive|predict|blitz|surge|arc|flashstep|railgun|afterimage|staticfield/.test(text))return ABILITY_FX_THEME.thunder;
 if(/chill|frost|ice/.test(text))return ABILITY_FX_THEME.frost;
 if(/fire|magma|phoenix|hellfire|cinder|wildfire|scorch|burn|meteor|explosion|blast|impact|seismic/.test(text))return ABILITY_FX_THEME.fire;
 if(/blood|harvest|sanguine|bloodmine/.test(text))return ABILITY_FX_THEME.blood;
 if(/armor|shield|evasion|barrier|resist|weakening/.test(text))return ABILITY_FX_THEME.shield;
 if(/regen|heal|vital|salvage|emergency|levelrepair/.test(text))return ABILITY_FX_THEME.heal;
 if(/gravity|magnet|slow|knock|scope|timesnare|voidrift/.test(text))return ABILITY_FX_THEME.gravity;
 if(/crystal|treasure|shard|prismcore/.test(text))return ABILITY_FX_THEME.crystal;
 if(/swift|haste|velocity|speed|recoil|phasestep|windshear/.test(text))return ABILITY_FX_THEME.wind;
 if(/pulse|echo|double|sonic|resonance|countercurrent/.test(text))return ABILITY_FX_THEME.sonic;
 if(/gear|overload|compression|cooling|drone|reservoir|targetlock/.test(text))return ABILITY_FX_THEME.machine;
 if(/nova|star|critical|finisher|charged|starfall/.test(text))return ABILITY_FX_THEME.star;
 return ABILITY_FX_THEME.rune;
}
function activateAbilityVfx(id,x,y,angle=0,intensity=1){
 if(!rankOf(id)||!player)return false;
 const last=abilityFxLast[id]??-99;if(elapsed-last<.42)return false;abilityFxLast[id]=elapsed;
 const baseTheme=abilityThemeFor(id),override=ABILITY_VFX_OVERRIDES[id]||{},theme={...baseTheme,type:override.type||baseTheme.type,secondary:override.secondary||baseTheme.secondary,color:override.color||baseTheme.color,accent:override.accent||baseTheme.accent},power=clamp(intensity,.45,1.55),scale=1.28*power;
 const primary=addVfx(x,y,theme.type,theme.color,scale,.66,angle);if(primary)primary.accent=theme.accent;
 const secondary=addVfx(x,y,theme.secondary,theme.accent,scale*1.08,.58,-angle*.35);if(secondary)secondary.accent=theme.color;
 addVfx(x,y,"abilityHalo",theme.color,scale*1.12,.68,angle);
 if(id!="summonMimic"&&id!="summonCrow")addVfx(x,y,"abilitySpiral",theme.accent,scale*.82,.72,-angle);
 burst(x,y,theme.color,Math.round(6+power*3));
 if(baseTheme===ABILITY_FX_THEME.thunder){
  addLightningBolt(player.x,player.y,x,y,theme.color,2.7,.26,2);
 }else if(baseTheme===ABILITY_FX_THEME.flower){
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;addBeam(x,y,x+Math.cos(a)*54*power,y+Math.sin(a)*54*power,i%2?theme.color:theme.accent,1.6,.24)}
 }else if(baseTheme===ABILITY_FX_THEME.fire||baseTheme===ABILITY_FX_THEME.poison||baseTheme===ABILITY_FX_THEME.blood){
  addVfx(x,y,"shockwave",theme.color,scale*.72,.38,angle);
 }else if(baseTheme===ABILITY_FX_THEME.frost||baseTheme===ABILITY_FX_THEME.crystal){
  addVfx(x,y,"crystalBurst",theme.accent,scale*.82,.48,angle);
 }else if(baseTheme===ABILITY_FX_THEME.gravity){
  addVfx(x,y,"magnetPulse",theme.accent,scale*.72,.55,-angle);
 }
 return true;
}
function activateOwnedAbilityVfx(event,x=player?.x||0,y=player?.y||0,angle=0,intensity=.9){
 const ids=ABILITY_EVENT_IDS[event]||[],owned=ids.filter(id=>rankOf(id)>0);if(!owned.length)return 0;
 let cursor=abilityFxCursor[event]||0,fired=0,checked=0,max=event==="attack"?3:event==="onHit"?2:2;
 while(checked<owned.length&&fired<max){const id=owned[cursor%owned.length];cursor=(cursor+1)%owned.length;checked++;if(activateAbilityVfx(id,x,y,angle,intensity))fired++}
 abilityFxCursor[event]=cursor;return fired;
}
function triggerComboVfx(id,x=player?.x||0,y=player?.y||0,target=null){
 if(!activeCombos[id]||!player)return false;const last=comboFxLast[id]??-99;if(elapsed-last<1.15)return false;comboFxLast[id]=elapsed;
 if(id.startsWith("suzune")){
  addVfx(x,y,"flowerSeal",CHARACTERS.suzune.color,4.6,1.34);addVfx(x,y,"petalStorm",CHARACTERS.suzune.accent,5.2,1.18);addVfx(x,y,"starBurst","#fff2bd",4.1,.92);addVfx(x,y,"nova","#fff2bd",3.65,.95);addVfx(x,y,"abilitySpiral",CHARACTERS.suzune.color,3.8,1.22);
  for(let i=0;i<16;i++){const a=i*Math.PI/8;addBeam(x,y,x+Math.cos(a)*145,y+Math.sin(a)*145,i%3===0?"#fff4cb":CHARACTERS.suzune.color,i%3===0?3.0:1.8,.62)}
  burst(x,y,"#f4d987",66);burst(x,y,"#b7eaa7",38);flash=Math.max(flash,.25);shake=Math.max(shake,9);
  if(target){addVfx(target.x,target.y,"venomCloud","#9bd77a",2.45,.82);addVfx(target.x,target.y,"petalStorm","#fff0bf",2.1,.72);addVfx(target.x,target.y,"flowerSeal",CHARACTERS.suzune.color,1.75,.62)}
 }else{
  addVfx(x,y,"thunderCrest",CHARACTERS.soka.color,5.0,1.28);addVfx(x,y,"beamFlare",CHARACTERS.soka.accent,4.55,1.02);addVfx(x,y,"starBurst","#effcff",4.0,.94);addVfx(x,y,"nova","#effcff",3.75,.90);addVfx(x,y,"abilitySpiral",CHARACTERS.soka.color,4.0,1.15);
  for(let i=0;i<14;i++){const a=i*Math.PI/7;addLightningBolt(x,y,x+Math.cos(a)*150,y+Math.sin(a)*150,i%2?CHARACTERS.soka.color:CHARACTERS.soka.accent,3.1,.40,2)}
  burst(x,y,"#71ddff",78);burst(x,y,"#ffffff",44);flash=Math.max(flash,.30);shake=Math.max(shake,12);
  if(target){addLightningBolt(x,y,target.x,target.y,"#dffaff",5.6,.56,4);addVfx(target.x,target.y,"thunderCrest",CHARACTERS.soka.color,2.25,.78)}
 }
 sfx("combo");return true;
}

function damageArea(x,y,radius,damage,color,source="special"){
 for(const e of enemies){if(!e.dead&&Math.hypot(e.x-x,e.y-y)<=radius+e.r)hurtEnemy(e,damage,source)}
 const impactScale=Math.max(.8,radius/78),motif=selected==="suzune"?"flowerSeal":"thunderCrest";
 burst(x,y,color,Math.min(42,12+Math.floor(radius/10)));
 addVfx(x,y,"nova",color,impactScale*1.18,.62);
 addVfx(x,y,"ring",color,impactScale*1.12,.54);
 addVfx(x,y,motif,CHARACTERS[selected].accent||color,impactScale*.88,.48);
 flash=Math.max(flash,.07);shake=Math.max(shake,2.2);
}
function nearestOther(from,exclude=null,maxDist=190){
 let best=null,bestD=maxDist;
 for(const e of enemies){if(e.dead||e===exclude)continue;const d=Math.hypot(e.x-from.x,e.y-from.y);if(d<bestD){best=e;bestD=d}}
 return best;
}
const SUMMON_ABILITY_DEFS={
 summonWisp:{color:"#84eaff",accent:"#ffffff",speed:1.7,shape:"wisp"},summonHound:{color:"#d86b87",accent:"#ffe1e8",speed:1.15,shape:"hound"},summonGolem:{color:"#b7a58a",accent:"#f6e4be",speed:.55,shape:"golem"},summonCrow:{color:"#8795b2",accent:"#eef2ff",speed:2.1,shape:"crow"},summonKnight:{color:"#b7d8f4",accent:"#ffffff",speed:.82,shape:"knight"},summonMimic:{color:"#d9a56c",accent:"#fff0c8",speed:1.05,shape:"mimic"}
};
function applySpecialBurn(e,duration,damageScale){
 if(!e||e.dead)return;
 e.burn=Math.max(e.burn||0,duration);e.burnTick=Math.min(e.burnTick||.12,.12);
 e.specialBurnDamage=Math.max(e.specialBurnDamage||0,player.damage*damageScale);
}
function damageAlongLine(angle,length,width,damage,color,source="arc"){
 const ux=Math.cos(angle),uy=Math.sin(angle);let hits=0;
 for(const e of enemies){if(e.dead)continue;const vx=e.x-player.x,vy=e.y-player.y,along=vx*ux+vy*uy,side=Math.abs(vx*uy-vy*ux);if(along>0&&along<length&&side<width+e.r){hurtEnemy(e,damage,source);hits++}}
 addBeam(player.x,player.y,player.x+ux*length,player.y+uy*length,color,Math.max(2,width*.16),.20);
 return hits;
}
function tickAdvancedAbilities(dt,moveX=0,moveY=0){
 const moving=Math.hypot(moveX,moveY)>.10;
 const run=(id,base,action,cut=.10,min=.9)=>{
  const rank=upgrades[id]||0;if(rank<=0)return;
  const t=(advancedAbilityTimers[id]===undefined?base:advancedAbilityTimers[id])-dt;
  if(t<=0){action(rank);advancedAbilityTimers[id]=Math.max(min,base-rank*cut)}else advancedAbilityTimers[id]=t;
 };
 const target=nearest();
 run("firestorm",5.6,r=>{if(!target)return;activateAbilityVfx("firestorm",target.x,target.y,0,1.1);const radius=66+r*7;damageArea(target.x,target.y,radius,player.damage*(.48+r*.10),"#ff793e","fire");for(const e of enemies)if(Math.hypot(e.x-target.x,e.y-target.y)<radius+e.r)applySpecialBurn(e,2.2, .055+r*.012)},.14,2.6);
 run("phoenix",22,r=>{if(player.hp/player.maxHp<.30){activateAbilityVfx("phoenix",player.x,player.y,0,1.4);addVfx(player.x,player.y,"starBurst","#fff0b4",3.7,.82);damageArea(player.x,player.y,86+r*7,player.damage*(.7+r*.16),"#ff9b4a","fire");player.invuln=Math.max(player.invuln,.62);player.hp=Math.min(player.maxHp,player.hp+player.maxHp*.025)}},.15,10);
 run("hellfire",6.4,r=>{if(!target)return;const angle=Math.atan2(target.y-player.y,target.x-player.x);activateAbilityVfx("hellfire",player.x,player.y,angle,1.15);damageAlongLine(angle,Math.min(player.range,390),13+r*2,player.damage*(.72+r*.18),"#ff6744","fire");for(const e of enemies){const dx=e.x-player.x,dy=e.y-player.y;if(Math.hypot(dx,dy)<player.range&&Math.abs(dx*Math.sin(angle)-dy*Math.cos(angle))<18+r*2)applySpecialBurn(e,1.8,.045+r*.01)}},.12,3);
 run("bloodMine",5.8,r=>{if(!target||fields.length>=SIM_LIMITS.fields)return;activateAbilityVfx("bloodMine",target.x,target.y,0,1.05);fields.push({x:target.x,y:target.y,r:58+r*5,life:.68,arm:.58,damage:player.damage*(.68+r*.18),tick:.58,kind:"bloodMine",color:"#dc527b"})},.13,3);
 run("timeSnare",7.2,r=>{if(!target||fields.length>=SIM_LIMITS.fields)return;activateAbilityVfx("timeSnare",target.x,target.y,0,.95);fields.push({x:target.x,y:target.y,r:118+r*7,life:2.8,damage:player.damage*(.08+r*.02),tick:.55,kind:"timeSnare",color:"#a899e8"})},.15,3.2);
 run("voidRift",8.2,r=>{if(!target||fields.length>=SIM_LIMITS.fields)return;activateAbilityVfx("voidRift",target.x,target.y,0,1.1);fields.push({x:target.x,y:target.y,r:76+r*7,life:2.3,damage:player.damage*(.17+r*.035),tick:.4,kind:"voidRift",color:"#9d76e8"})},.16,3.7);
 run("crystalLattice",4.8,r=>{if(!target)return;activateAbilityVfx("crystalLattice",player.x,player.y,0,.95);const a=Math.atan2(target.y-player.y,target.x-player.x);for(let i=-1;i<=1;i++)launchBullet(player.x,player.y,a+i*.20,player.damage*(.34+r*.12),"#9cecff",3.2,{speed:340,life:1.1,pierce:1})},.12,2.4);
 run("runeSpear",6.1,r=>{if(!target)return;const a=Math.atan2(target.y-player.y,target.x-player.x);activateAbilityVfx("runeSpear",player.x,player.y,a,1.05);damageAlongLine(a,Math.min(player.range+90,440),17+r*2,player.damage*(.82+r*.20),"#c2a4ff","rune")},.14,2.7);
 run("starfall",6.6,r=>{const victims=enemies.filter(e=>!e.dead).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y)).slice(0,Math.min(4,2+Math.floor(r/2)));if(!victims.length)return;activateAbilityVfx("starfall",player.x,player.y,0,1.05);for(const e of victims){addBeam(e.x,e.y-100,e.x,e.y,"#ffe18b",3.6,.22);damageArea(e.x,e.y,35+r*3,player.damage*(.45+r*.10),"#ffe18b","star")}},.14,3.2);
 run("sanguinePact",5.1,r=>{const cost=2.2+r*.45;if(player.blood>=cost){player.blood-=cost;attackBuffTimer=Math.max(attackBuffTimer,2.1+r*.18);activateAbilityVfx("sanguinePact",player.x,player.y,0,.92);floatText(player.x,player.y-24,"BLOOD PACT","#ff9bb4")}},.07,3.1);
 run("counterCurrent",1.55,r=>{const close=enemies.filter(e=>!e.dead&&Math.hypot(e.x-player.x,e.y-player.y)<86+r*5);if(!close.length)return;activateAbilityVfx("counterCurrent",player.x,player.y,0,.9);for(const e of close){const d=Math.hypot(e.x-player.x,e.y-player.y)||1;e.x+=((e.x-player.x)/d)*(20+r*5);e.y+=((e.y-player.y)/d)*(20+r*5);hurtEnemy(e,player.damage*(.18+r*.07),"counter")}addVfx(player.x,player.y,"sonicWave","#9edfff",1.5,.35)},.06,.82);
 run("bloomRain",5.5,r=>{if(!target)return;activateAbilityVfx("bloomRain",target.x,target.y,0,1.0);const victims=enemies.filter(e=>!e.dead).sort((a,b)=>Math.hypot(a.x-target.x,a.y-target.y)-Math.hypot(b.x-target.x,b.y-target.y)).slice(0,3+Math.floor(r));for(const e of victims){addVfx(e.x,e.y,"petalStorm","#e9a7c9",.95,.34);hurtEnemy(e,player.damage*(.42+r*.10),"flower")}},.13,2.7);
 run("ancientTree",7.4,r=>{if(!target)return;activateAbilityVfx("ancientTree",player.x-34,player.y-28,.0,.92);addBeam(player.x-34,player.y-28,target.x,target.y,"#a4d47b",3.6,.28);hurtEnemy(target,player.damage*(.7+r*.19),"tree")},.14,3.8);
 run("thunderclap",6.3,r=>{activateAbilityVfx("thunderclap",player.x,player.y,0,1.22);for(const e of enemies){const d=Math.hypot(e.x-player.x,e.y-player.y);if(!e.dead&&d<120+r*8){addLightningBolt(player.x,player.y,e.x,e.y,"#75ddff",2.9,.28,2);hurtEnemy(e,player.damage*(.48+r*.13),"thunder")}}},.14,2.8);
 run("railgun",6.8,r=>{if(!target)return;const a=Math.atan2(target.y-player.y,target.x-player.x);activateAbilityVfx("railgun",player.x,player.y,a,1.08);damageAlongLine(a,Math.min(player.range+140,500),8+r*1.4,player.damage*(1.05+r*.23),"#7de7ff","railgun")},.12,3.0);
 run("staticField",5.7,r=>{if(fields.length>=SIM_LIMITS.fields)return;activateAbilityVfx("staticField",player.x,player.y,0,.88);fields.push({x:player.x,y:player.y,r:100+r*8,life:2.6,damage:player.damage*(.10+r*.025),tick:.55,kind:"static",color:"#78dcff"})},.14,3.0);
 run("vinewall",6.0,r=>{if(!target||fields.length>=SIM_LIMITS.fields)return;activateAbilityVfx("vinewall",target.x,target.y,0,.95);fields.push({x:target.x,y:target.y,r:88+r*7,life:2.8,damage:player.damage*(.14+r*.035),tick:.4,kind:"vine",color:"#9fc878"})},.14,3.0);
 // Summoned companions orbit the player and each has its own attack behavior.
 for(const [id,meta] of Object.entries(SUMMON_ABILITY_DEFS)){
  const rank=upgrades[id]||0;if(rank<=0)continue;
  summonOrbitAngles[id]=(summonOrbitAngles[id]||0)+dt*meta.speed;
  run(id,{summonWisp:2.0,summonHound:2.6,summonGolem:3.4,summonCrow:2.8,summonKnight:3.0,summonMimic:3.8}[id],r=>{
   const t=nearest();if(!t)return;const angle=Math.atan2(t.y-player.y,t.x-player.x),count=Math.min(3,1+Math.floor((r-1)/1.8));
   activateAbilityVfx(id,t.x,t.y,angle,.82);
   if(id==="summonWisp")launchBullet(player.x,player.y,angle,player.damage*(.44+r*.14),meta.color,3.2,{speed:285,life:1.7,homing:10});
   else if(id==="summonHound"){addBeam(player.x,player.y,t.x,t.y,meta.color,3,.18);damageArea(t.x,t.y,28+count*8,player.damage*(.54+r*.16),meta.color,"summon")}
   else if(id==="summonGolem"){damageArea(player.x,player.y,62+count*12,player.damage*(.32+r*.10),meta.color,"summon");if(Math.random()<.35)upgrades.shield=Math.min(5,(upgrades.shield||0)+1)}
   else if(id==="summonCrow"){for(let i=-1;i<=1;i++)launchBullet(player.x,player.y,angle+i*.23,player.damage*(.28+r*.09),meta.color,2.8,{speed:350,life:1.0,homing:4})}
   else if(id==="summonKnight"){damageAlongLine(angle,Math.min(330,player.range),20+count*4,player.damage*(.52+r*.15),meta.color,"summon")}
   else{const x=clamp(t.x+Math.cos(angle+Math.PI/2)*34,20,WORLD_W-20),y=clamp(t.y+Math.sin(angle+Math.PI/2)*34,20,WORLD_H-20);addVfx(x,y,"abilitySigil",meta.accent,1.2,.32);hurtEnemy(t,player.damage*(.82+r*.20),"summon");t.markUntil=elapsed+2.2;t.markBonus=.12+r*.035}
  },.10,1.25);
 }
 if(moving){
  run("magmaTrail",2.1,r=>{const d=Math.hypot(moveX,moveY)||1,x=player.x-moveX/d*28,y=player.y-moveY/d*28;if(fields.length<SIM_LIMITS.fields)fields.push({x,y,r:42+r*5,life:2.4,damage:player.damage*(.17+r*.045),tick:.35,kind:"magma",color:"#ed783e"});activateAbilityVfx("magmaTrail",x,y,Math.atan2(moveY,moveX),.9)},.08,.85);
  run("phaseStep",4.6,r=>{player.invuln=Math.max(player.invuln,.20+r*.035);activateAbilityVfx("phaseStep",player.x,player.y,Math.atan2(moveY,moveX),.92);damageArea(player.x-moveX*28,player.y-moveY*28,36+r*4,player.damage*(.20+r*.06),"#c8d8ff","phase")},.08,2.2);
  run("windShear",2.8,r=>{const x=player.x-moveX*42,y=player.y-moveY*42;activateAbilityVfx("windShear",x,y,Math.atan2(moveY,moveX),.85);damageArea(x,y,48+r*5,player.damage*(.22+r*.06),"#bcecff","wind")},.08,1.15);
  run("afterimage",3.2,r=>{const x=player.x-moveX*50,y=player.y-moveY*50;activateAbilityVfx("afterimage",x,y,Math.atan2(moveY,moveX),.92);damageArea(x,y,52+r*5,player.damage*(.26+r*.07),"#a4eaff","afterimage")},.08,1.35);
 }
}
function drawSummonFollowers(){
 if(!player)return;
 for(const [id,meta] of Object.entries(SUMMON_ABILITY_DEFS)){
  const rank=upgrades[id]||0;if(rank<=0)continue;
  const count=Math.min(3,1+Math.floor((rank-1)/1.8)),base=summonOrbitAngles[id]||elapsed*meta.speed;
  for(let i=0;i<count;i++){
   const a=base+i*Math.PI*2/count,r=38+i*11,x=Math.round(player.x+Math.cos(a)*r),y=Math.round(player.y+Math.sin(a)*r);
   ctx.save();ctx.translate(x,y);ctx.fillStyle="#03070d99";ctx.fillRect(-7,7,14,3);ctx.fillStyle=meta.color;ctx.strokeStyle=meta.accent;ctx.lineWidth=1.5;
   if(meta.shape==="wisp"){ctx.beginPath();ctx.arc(0,0,6,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle="#fff";ctx.fillRect(-1,-2,2,3)}
   else if(meta.shape==="hound"){ctx.fillRect(-7,-3,13,8);ctx.fillRect(3,-8,6,6);ctx.fillRect(-6,4,3,5);ctx.fillRect(3,4,3,5);ctx.fillRect(6,-9,3,3)}
   else if(meta.shape==="golem"){ctx.fillRect(-8,-8,16,16);ctx.fillRect(-11,-3,4,8);ctx.fillRect(7,-3,4,8);ctx.fillStyle=meta.accent;ctx.fillRect(-4,-3,3,3);ctx.fillRect(2,-3,3,3)}
   else if(meta.shape==="crow"){ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(-2,-5);ctx.lineTo(0,2);ctx.lineTo(2,-5);ctx.lineTo(10,0);ctx.lineTo(2,4);ctx.lineTo(-2,4);ctx.closePath();ctx.fill();ctx.fillStyle=meta.accent;ctx.fillRect(2,-2,2,2)}
   else if(meta.shape==="knight"){ctx.fillRect(-6,-8,12,14);ctx.fillRect(-5,-12,10,5);ctx.fillStyle=meta.accent;ctx.fillRect(4,-4,3,12);ctx.fillRect(2,6,7,2)}
   else{ctx.fillRect(-9,-6,18,13);ctx.fillStyle="#17101a";ctx.fillRect(-7,-2,14,5);ctx.fillStyle=meta.accent;ctx.fillRect(-4,-4,3,2);ctx.fillRect(2,-4,3,2)}
   ctx.restore();
  }
 }
 if(upgrades.ancientTree>0){const x=Math.round(player.x-56),y=Math.round(player.y+42);ctx.save();ctx.fillStyle="#172317";ctx.fillRect(x-5,y-4,10,24);ctx.fillStyle="#5d9a59";ctx.fillRect(x-17,y-22,34,21);ctx.fillRect(x-11,y-31,22,12);ctx.fillStyle="#c8e78b";ctx.fillRect(x-3,y-21,6,5);ctx.restore()}
 if(upgrades.crystalLattice>0){const count=3+Math.min(3,Math.floor(upgrades.crystalLattice)),spin=elapsed*1.7;ctx.save();ctx.fillStyle="#a8efff";for(let i=0;i<count;i++){const a=spin+i*Math.PI*2/count,x=player.x+Math.cos(a)*30,y=player.y+Math.sin(a)*30;ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(4,0);ctx.lineTo(0,6);ctx.lineTo(-4,0);ctx.closePath();ctx.fill();ctx.restore()}ctx.restore()}
}
function procAttackTimers(dt){
 for(const k of Object.keys(specialTimers))specialTimers[k]-=dt;
 if(upgrades.meteor&&specialTimers.meteor<=0){const t=nearest();if(t){const x=t.x,y=t.y;activateAbilityVfx("meteor",x,y,0,1.25);addBeam(x-22,y-120,x,y,"#ffc27a",5,.32);addVfx(x,y,"nova","#ffb36c",1.9,.55);damageArea(x,y,54+upgrades.meteor*7,player.damage*(1.2+upgrades.meteor*.3),"#ffb36c")}specialTimers.meteor=Math.max(2.2,5.5-upgrades.meteor*.16)}
 if(upgrades.stormFan&&specialTimers.stormFan<=0){const t=nearest();if(t){activateAbilityVfx("stormFan",t.x,t.y,0,1.05);const a=Math.atan2(t.y-player.y,t.x-player.x);for(let i=-2;i<=2;i++)launchBullet(player.x,player.y,a+i*.18,player.damage*.75,"#8ceaff",4,{speed:400,life:1.0})}specialTimers.stormFan=Math.max(2.8,6.8-upgrades.stormFan*.2)}
 if(upgrades.seekerSwarm&&specialTimers.seekerSwarm<=0){const t=nearest();if(t){activateAbilityVfx("seekerSwarm",t.x,t.y,0,1.05);const a=Math.atan2(t.y-player.y,t.x-player.x);for(let i=-1;i<=1;i++)launchBullet(player.x,player.y,a+i*.24,player.damage*.62,"#a8e9ff",3.5,{speed:270,life:1.5,homing:8})}specialTimers.seekerSwarm=Math.max(3.4,7.6-upgrades.seekerSwarm*.22)}
 if(upgrades.arcCannon&&specialTimers.arcCannon<=0){activateAbilityVfx("arcCannon",player.x,player.y,0,1.12);const targets=enemies.filter(e=>!e.dead).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y)).slice(0,Math.min(3,2+Math.floor(upgrades.arcCannon)));let from={x:player.x,y:player.y};for(const e of targets){addBeam(from.x,from.y,e.x,e.y,"#9cecff",4,.22);hurtEnemy(e,player.damage*(.72+upgrades.arcCannon*.28),"arc");from=e}specialTimers.arcCannon=Math.max(1.8,4.8-upgrades.arcCannon*.14)}
 if(upgrades.pulseMissile&&specialTimers.pulseMissile<=0){const t=nearest();if(t){activateAbilityVfx("pulseMissile",player.x,player.y,0,1.12);const a=Math.atan2(t.y-player.y,t.x-player.x);launchBullet(player.x,player.y,a,player.damage*(1.0+upgrades.pulseMissile*.35),"#e5aaff",6,{speed:230,life:2,homing:12,ricochet:1})}specialTimers.pulseMissile=Math.max(2.3,5.8-upgrades.pulseMissile*.18)}
 if(upgrades.seismicWave&&specialTimers.seismicWave<=0){activateAbilityVfx("seismicWave",player.x,player.y,0,1.15);damageArea(player.x,player.y,125+upgrades.seismicWave*10,player.damage*(.7+upgrades.seismicWave*.15),"#d7bf8a");specialTimers.seismicWave=Math.max(2.0,4.7-upgrades.seismicWave*.16)}
}
function getUnlockedEnemyTypes(){
 let available;
 if(mode==="stage")available=Object.values(ENEMY_TYPES).filter(def=>def.unlockStage?def.unlockStage<=stageCampaign.stage:level>=(def.unlockLevel||1));
 else if(mode==="endless"){
  // Stage-exclusive monsters are introduced gradually in Endless instead of appearing at Lv.1.
  const endlessUnlockLevel=def=>def.unlockStage?9+(def.unlockStage-1)*4:(def.unlockLevel||1);
  available=Object.values(ENEMY_TYPES).filter(def=>level>=endlessUnlockLevel(def));
 }else available=Object.values(ENEMY_TYPES).filter(def=>level>=(def.unlockLevel||1));
 // Stage 1 is a close-combat tutorial arena: ranged enemy archetypes are completely excluded.
 if(mode==="stage"&&stageCampaign.stage===1)available=available.filter(def=>def.behavior!=="ranged");
 return available;
}
function getEnemyScaling(){
 if(mode==="endless"){
  // Endless difficulty is driven by the player's level, not by simply surviving for a long time.
  const lv=Math.max(0,level-1),tier=lv/5;
  const hp=1+lv*.045+Math.pow(lv,1.18)*.0025;
  return {tier,levelTier:tier,timeTier:0,hp,lateLevelHp:1,damage:1+lv*.025,speed:1+Math.min(.5,lv*.008),xp:1+lv*.04};
 }
 const complete=level>=25;
 // Keep pressure continuous instead of stepping every five levels / three minutes.
 const levelTier=complete?Math.max(0,(level-25)/5):0;
 const timeTier=complete?Math.max(0,(elapsed-180)/180):0;
 const tier=levelTier+timeTier;
 const baseHp=1+tier*.16+tier*tier*.006;
 const beyond40=Math.max(0,level-40);
 // After level 40, enemy durability keeps accelerating with every level.
 const lateLevelHp=1+beyond40*.035+Math.pow(beyond40,1.20)*.006;
 return {tier,levelTier,timeTier,hp:baseHp*lateLevelHp,lateLevelHp,damage:1,speed:1+Math.min(.65,tier*.025),xp:1+tier*.38+tier*tier*.014};
}
function enemyAttackDamage(baseDamage,difficultyMultiplier=1){
 // Endless enemy damage follows player level; other modes retain their existing time pressure.
 const timePressure=mode==="endless"?0:elapsed/45;
 // A single enemy hit can never exceed 50 HP.
 return Math.min(50,Math.max(1,baseDamage*difficultyMultiplier+timePressure));
}
function pickWeightedEnemy(pool){
 if(!pool.length)return ENEMY_TYPES.shade;
 const total=pool.reduce((sum,def)=>sum+def.weight,0);
 let roll=Math.random()*total;
 for(const def of pool){roll-=def.weight;if(roll<=0)return def}
 return pool[pool.length-1];
}
function spawnEnemy(forceElite=false,forceType=null){
 if(enemies.length>=SIM_LIMITS.enemies)return null;
 const margin=92,side=Math.floor(rand(0,4));let x,y;
 if(side===0){x=cameraX-margin;y=cameraY+rand(0,H)}
 else if(side===1){x=cameraX+W+margin;y=cameraY+rand(0,H)}
 else if(side===2){x=cameraX+rand(0,W);y=cameraY-margin}
 else{x=cameraX+rand(0,W);y=cameraY+H+margin}
 x=clamp(x,24,WORLD_W-24);y=clamp(y,24,WORLD_H-24);
 const pool=getUnlockedEnemyTypes();
 let candidates=pool;
 if(forceElite){
  const topThreat=Math.max(...pool.map(def=>def.threat));
  const elitePool=pool.filter(def=>def.elite||def.threat>=Math.max(3,topThreat-1));
  if(elitePool.length)candidates=elitePool;
 }
 const forcedDef=forceType?pool.find(def=>def.id===forceType)||null:null;
 const def=forcedDef||pickWeightedEnemy(candidates),scaling=getEnemyScaling();
 const difficulty=mode==="endless"?1:mode==="stage"?1+elapsed/420:1+elapsed/900;
 const hard=window.currentDifficulty==="intense"?1.25:1;
 const timePressure=mode==="endless"?1:1+Math.min(.5,elapsed/1200*.36);
 const stageBaseFactor=mode==="stage"?.46:1;
 const stagePower=mode==="stage"?Math.pow(5,Math.max(0,stageCampaign.stage-1))*stageBaseFactor:1;
 const stageTempo=mode==="stage"?(stageCampaign.stage===1?.86:1+(stageCampaign.stage-1)*.035):1;
 const endlessSpeedPressure=mode==="endless"?1:1+Math.min(.28,elapsed/2200*.35);
 const endlessDamageScale=mode==="endless"?scaling.damage:1;
 const hp=def.hp*difficulty*hard*timePressure*scaling.hp*stagePower*(1-Math.min(.28,upgrades.enemyWeaken||0));
 const speed=def.speed*endlessSpeedPressure*(mode==="endless"?1:1+Math.min(.28,elapsed/2200*.35))*scaling.speed*stageTempo;
 const damage=mode==="stage"&&stageCampaign.stage===1?enemyAttackDamage(def.damage,hard)*.68:enemyAttackDamage(def.damage*(mode==="stage"?Math.pow(1.16,stageCampaign.stage-1):endlessDamageScale),hard);
 const xpPressure=mode==="endless"?1:1+elapsed/900*.10;
 const xpValue=Math.max(1,Math.round(def.xp*xpPressure*scaling.xp*(mode==="stage"?1+(stageCampaign.stage-1)*.28:1)));
 const enemy={x,y,r:def.radius,hp,maxHp:hp,speed,damage,hit:0,type:def.id,behavior:def.behavior,threat:def.threat,
  color:def.color,light:def.light,dark:def.dark,visual:def.visual,scale:def.scale,xpValue,armor:def.armor||0,
  slow:0,burn:0,poison:0,dead:false,phase:Math.random()*6.28,anim:Math.random()*6,
  dashCooldown:rand(2.4,4.6),dashTime:0,dashX:0,dashY:0,shotCooldown:rand(1.0,2.2),healCooldown:rand(1.4,2.8),thornTimer:0,zapTimer:0};
 enemies.push(enemy);return enemy;
}
function getBossScaling(){
 if(mode==="endless"){
  const lv=Math.max(0,level-1);
  return {hp:1+lv*.052+Math.pow(lv,1.16)*.002,damage:1+lv*.025,xp:1+lv*.035};
 }
 const levelFactor=1+Math.max(0,level-1)*.055;
 const timeFactor=1+Math.max(0,elapsed-600)/600*.16;
 return {hp:levelFactor*timeFactor,damage:1,xp:1+Math.max(0,level-1)*.035+Math.max(0,elapsed-600)/600*.08};
}
function spawnBoss(){
 if(!BOSS_TYPES.length||enemies.some(e=>e.boss&&!e.dead))return null;
 if(enemies.length>=SIM_LIMITS.enemies){const replaceIndex=enemies.findIndex(e=>!e.boss);if(replaceIndex>=0)enemies.splice(replaceIndex,1);else return null}
 let def;
 if(mode==="stage"&&stageCampaign.stage===10){
  const rivalId=selected==="suzune"?"soka":"suzune",r=CHARACTERS[rivalId];
  const rivalActions=rivalId==="suzune"?[
   {id:"thorn_ring",cooldown:5.4,initial:1.7,count:18},{id:"root_mark",cooldown:7.2,initial:3.8},{id:"regrowth",cooldown:12.0,initial:6.5},{id:"petal_lance",cooldown:7.8,initial:4.6},{id:"flower_cage",cooldown:11.0,initial:8.0,count:5,radius:57,delay:1.0,damageScale:.92}
  ]:[
   {id:"lightning_mark",cooldown:4.8,initial:1.5},{id:"chain_bolts",cooldown:4.5,initial:3.2},{id:"overcharge_dash",cooldown:7.4,initial:5.2},{id:"cross_strike",cooldown:8.4,initial:6.0},{id:"storm_pillars",cooldown:10.5,initial:7.5,count:6,radius:59,delay:.8,damageScale:.95}
  ];
  const rivalBase=BOSS_TYPES.find(b=>b.id==="mirror_rival");
  def={...rivalBase,id:`rival_${rivalId}`,name:r.name+"／最終対抗者",title:"FINAL RIVAL · MIRROR MATCH",color:r.color,light:r.accent,dark:rivalId==="suzune"?"#3b2638":"#142b43",hp:r.hp*18,speed:r.speed*.78,damage:r.damage*1.35,xp:820,radius:34,scale:3.0,art:rivalId==="suzune"?"rival_suzune":"rival_soka",actions:rivalActions};
 }else if(mode==="stage")def=BOSS_TYPES[Math.max(0,Math.min(8,stageCampaign.stage-1))];
 else def=BOSS_TYPES[bossSpawnCount%BOSS_TYPES.length];
 const side=(mode==="stage"?stageCampaign.stage-1:bossSpawnCount)%4,margin=125;let x,y;
 if(side===0){x=cameraX-margin;y=cameraY+H*.5}else if(side===1){x=cameraX+W+margin;y=cameraY+H*.5}else if(side===2){x=cameraX+W*.5;y=cameraY-margin}else{x=cameraX+W*.5;y=cameraY+H+margin}
 x=clamp(x,40,WORLD_W-40);y=clamp(y,40,WORLD_H-40);
 const sc=getBossScaling(),hard=window.currentDifficulty==="intense"?1.22:1;
 const stageBaseFactor=mode==="stage"?.55:1;
 const stagePower=mode==="stage"?Math.pow(5,Math.max(0,stageCampaign.stage-1))*stageBaseFactor:1;
 const hp=def.hp*sc.hp*hard*stagePower;
 const boss={x,y,r:def.radius,hp,maxHp:hp,speed:def.speed*(mode==="stage"?(stageCampaign.stage===1?.86:1+(stageCampaign.stage-1)*.025):1),damage:mode==="stage"&&stageCampaign.stage===1?enemyAttackDamage(def.damage,hard)*.72:enemyAttackDamage(def.damage*(mode==="stage"?Math.pow(1.16,stageCampaign.stage-1):mode==="endless"?sc.damage:1),hard),hit:0,type:def.id,behavior:"boss",threat:10,
  color:def.color,light:def.light,dark:def.dark,visual:"boss",scale:def.scale,xpValue:Math.round(def.xp*sc.xp*(mode==="stage"?1+(stageCampaign.stage-1)*.35:1)),armor:.12,slow:0,burn:0,poison:0,dead:false,phase:Math.random()*6.28,anim:0,
  boss:true,bossId:def.id,name:def.name,title:def.title,bossArt:def.art,bossDashTime:0,bossDashX:0,bossDashY:0,actionsTotal:5,
  bossActions:def.actions.map((a,i)=>({...a,timer:a.initial??(i*2+2)}))};
 enemies.push(boss);bossSpawnCount++;stageBossSpawned=true;sfx("wave");flash=.34;shake=14;toast(`WARNING：${def.name} 接近！`);return boss;
}
function bossShot(e,angle,speed=210,damageScale=.7,color=e.light||"#ff7b9f",r=7,homing=0){
 if(enemyShots.length>=SIM_LIMITS.enemyShots)return;
 enemyShots.push({x:e.x,y:e.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r,damage:Math.min(50,e.damage*damageScale),life:4,color,dead:false,homing,boss:true});
}
function bossFan(e,count=11,spread=1.15,speed=205,damageScale=.72,homing=0){
 const base=Math.atan2(player.y-e.y,player.x-e.x);
 for(let i=0;i<count;i++){const t=count===1?0:(i/(count-1)-.5);bossShot(e,base+t*spread,speed,damageScale,e.light,7,homing)}
 burst(e.x,e.y,e.light,18);
}
function bossRadial(e,count=12,speed=175,damageScale=.58){
 for(let i=0;i<count;i++)bossShot(e,Math.PI*2*i/count+elapsed*.18,speed,damageScale,e.color,6);
 burst(e.x,e.y,e.light,22);
}
function spawnBossHazard(x,y,r,delay,damage,color){
 if(bossHazards.length>=18)bossHazards.shift();
 bossHazards.push({x,y,r,delay,life:delay+.18,damage:Math.min(50,Math.max(1,damage)),color,triggered:false});
}
function summonBossMinions(e,count=3){
 for(let i=0;i<count&&enemies.length<SIM_LIMITS.enemies;i++){
  const minion=spawnEnemy(false,i%2?"runner":"shade");if(!minion)continue;
  const a=Math.PI*2*i/count+e.phase;minion.x=clamp(e.x+Math.cos(a)*(e.r+24),18,WORLD_W-18);minion.y=clamp(e.y+Math.sin(a)*(e.r+24),18,WORLD_H-18);
 }
 burst(e.x,e.y,e.light,20);
}
function bossTargetHazards(e,action,defaultCount=4){
 const count=Math.max(1,Math.min(10,action.count||defaultCount)),r=action.radius||58,delay=action.delay||1.0,scale=action.damageScale||.82;
 for(let i=0;i<count;i++){
  const a=Math.PI*2*i/count+elapsed*.07,dist=48+(i%2)*58;
  const x=clamp(player.x+Math.cos(a)*dist,35,WORLD_W-35),y=clamp(player.y+Math.sin(a)*dist,35,WORLD_H-35);
  spawnBossHazard(x,y,r,delay+(i%3)*.08,e.damage*scale,e.light);
 }
 burst(e.x,e.y,e.light,18);
}
function bossLineHazards(e,dx,dy,count=4,radius=62,delay=1.0,scale=.9,color=e.light){
 const d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
 for(let i=1;i<=count;i++){const t=i/(count+1),x=e.x+ux*d*t,y=e.y+uy*d*t;spawnBossHazard(x,y,radius,delay+i*.07,e.damage*scale,color)}
 addBeam(e.x,e.y,player.x,player.y,color,5,.5);
}
function updateBossAction(e,action,dx,dy,d,ux,uy){
 const count=action.count||12,spread=action.spread||1.2,speed=action.speed||190,scale=action.damageScale||.58;
 switch(action.id){
  case "fan":case "shard_fan":case "tidal_wave":case "gear_volley":case "choir_blast":
   bossFan(e,count,spread,speed,scale,action.id==="shard_fan"?1.6:0);break;
  case "dash":case "overcharge_dash":case "colossus_charge":case "piston_charge":
   e.bossDashTime=action.id==="colossus_charge"||action.id==="piston_charge"?1.0:.72;e.bossDashX=ux;e.bossDashY=uy;burst(e.x,e.y,e.light,28);addVfx(e.x,e.y,"ring",e.light,2.1,.45);break;
  case "summon":case "mirror_split":case "chorus_echo":summonBossMinions(e,action.count||3);break;
  case "thorn_ring":bossRadial(e,action.count||16,155,.42);for(let i=0;i<4;i++){const a=i*Math.PI/2;spawnBossHazard(e.x+Math.cos(a)*118,e.y+Math.sin(a)*118,58,.9,e.damage*1.0,e.light)}break;
  case "root_mark":case "lightning_mark":case "vine_lance":case "prism_lance":case "petal_lance":case "wailing_mark":
   spawnBossHazard(player.x,player.y,action.id==="lightning_mark"?78:92,1.05,e.damage*(action.id==="lightning_mark"?1.15:1.0),e.light);addBeam(e.x,e.y,player.x,player.y,e.light,action.id==="prism_lance"?8:5,.5);burst(player.x,player.y,e.light,16);break;
  case "regrowth":e.hp=Math.min(e.maxHp,e.hp+e.maxHp*.12);floatText(e.x,e.y-e.r-20,"REGEN +12%",e.light);burst(e.x,e.y,e.light,28);break;
  case "chain_bolts":bossFan(e,9,.86,300,.66,3.2);break;
  case "stomp":spawnBossHazard(e.x,e.y,170,1.0,e.damage*1.05,"#e6bf8c");bossRadial(e,12,145,.42);break;
  case "rubble_burst":case "radial":case "ink_burst":case "mirror_burst":case "gear_swarm":bossRadial(e,action.count||18,action.speed||180,scale);break;
  case "gravity_pull":case "undertow":case "singularity":
   e.gravityTime=2.6;spawnBossHazard(player.x,player.y,action.id==="singularity"?120:90,1.0,e.damage*1.05,e.light);floatText(e.x,e.y-e.r-16,action.id==="undertow"?"UNDERTOW":"GRAVITY FIELD",e.light);burst(e.x,e.y,e.light,28);break;
  case "phase_shift":case "rift_burst":
   e.x=clamp(player.x-ux*220+rand(-65,65),40,WORLD_W-40);e.y=clamp(player.y-uy*220+rand(-65,65),40,WORLD_H-40);bossRadial(e,14,205,.48);addVfx(e.x,e.y,"nova",e.light,2.4,.6);break;
  case "void_volley":bossFan(e,11,1.15,195,.58,5.5);break;
  case "blood_rain":case "seed_burst":case "thunderstorm":case "crystal_mine":case "abyss_mine":case "clock_mine":case "storm_pillars":case "flower_cage":case "requiem_rain":
   bossTargetHazards(e,action,5);if(action.id==="flower_cage"||action.id==="storm_pillars")bossRadial(e,8,125,.28);break;
  case "cross_strike":
   bossLineHazards(e,dx,dy,3,58,.95,1.0,e.light);spawnBossHazard(player.x,player.y,72,1.15,e.damage*1.05,e.light);break;
  case "seismic_line":bossLineHazards(e,dx,dy,5,74,1.05,1.0,"#e3c79a");break;
  case "armor_burst":e.armor=Math.min(.55,(e.armor||.12)+.16);bossRadial(e,16,155,.42);floatText(e.x,e.y-e.r-18,"IRON VEIL",e.light);break;
    case "pendulum_sweep":bossFan(e,19,2.05,170,.52);bossFan(e,13,1.4,190,.42);break;
    case "tentacle_slam":spawnBossHazard(player.x,player.y,135,1.0,e.damage*1.12,e.light);for(let i=0;i<3;i++)spawnBossHazard(player.x+rand(-150,150),player.y+rand(-150,150),48,1.1+i*.08,e.damage*.62,e.light);break;
  case "halo_sweep":bossFan(e,21,2.2,185,.48);break;
   }
}
function dtSafePull(d){return clamp((420-d)/420,0,1)}
function tickBoss(e,dt,dx,dy,d,ux,uy){
 e.bossDashTime=Math.max(0,e.bossDashTime-dt);e.gravityTime=Math.max(0,(e.gravityTime||0)-dt);
 for(const action of e.bossActions){action.timer-=dt;if(action.timer<=0){updateBossAction(e,action,dx,dy,d,ux,uy);action.timer=action.cooldown}}
}
function bossDefeated(e){
 if(e.rewardTriggered)return;e.rewardTriggered=true;bossKillCount++;
 if(mode==="stage"){const bossXp=Math.max(1,Math.round(e.xpValue||180));xp+=bossXp;floatText(e.x,e.y-e.r-24,`BOSS EXP +${bossXp.toLocaleString()}`,"#ffe49b");completeStage(e);return}
 const bossDef=BOSS_TYPES.find(b=>b.id===e.bossId);bossHazards=[];releaseAllInputs();state="bossReward";bossRewardLock=true;
 const bossXp=Math.max(1,Math.round(e.xpValue||180));xp+=bossXp;floatText(e.x,e.y-e.r-24,`BOSS EXP +${bossXp.toLocaleString()}`,"#ffe49b");
 show(ui.bossReward,true);show($("bossHud"),false);
 $("bossRewardSub").textContent=`${e.name} を討伐。経験値 +${bossXp.toLocaleString()}。5種類のボス専用能力から1つ選択できる。`;
 const wrap=$("bossRewardChoices");wrap.replaceChildren();
 for(const reward of BOSS_REWARDS){
  const btn=document.createElement("button");btn.type="button";btn.className="boss-reward-card";
  const owned=bossRewardOwned[reward.id]||0;btn.innerHTML=`<span class="boss-reward-icon">${reward.icon}</span><span><b>${reward.name}${owned?`（所持 ${owned}）`:""}</b><small>${reward.desc}</small></span>`;
  btn.addEventListener("click",()=>resolveBossReward(reward),{once:true});wrap.append(btn);
 }
 sfx("combo");
}
function resolveBossReward(reward){
 if(state!=="bossReward"||!bossRewardLock)return;bossRewardLock=false;
 const count=bossRewardOwned[reward.id]||0;bossRewardOwned[reward.id]=count+1;
 if(reward.kind==="damage")player.damage*=1.18;
 else if(reward.kind==="rate")player.rate=Math.max(.075,player.rate*.88);
 else if(reward.kind==="hp"){player.maxHp+=45;player.hp=Math.min(player.maxHp,player.hp+45)}
 else if(reward.kind==="multishot")upgrades.multishot=(upgrades.multishot||0)+1;
 else if(reward.kind==="magnet")upgrades.magnet=(upgrades.magnet||0)+110;
 show(ui.bossReward,false);toast(`BOSS REWARD：${reward.name}`);addVfx(player.x,player.y,"nova","#ffe49b",2.9,.88);flash=.22;shake=7;
 state="playing";updateHud();draw();startGameLoop();
}
function fireEnemyShot(e){
 if(enemyShots.length>=SIM_LIMITS.enemyShots||!player)return;
 const a=Math.atan2(player.y-e.y,player.x-e.x),speed=178+Math.min(48,elapsed*.035);
 enemyShots.push({x:e.x,y:e.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,r:6,damage:Math.min(50,e.damage*.72),life:3,color:e.light||e.color,dead:false});
 burst(e.x,e.y,e.light||e.color,5);
}
function nearest(){
 let best=null,d=Infinity;
 for(const e of enemies){if(e.dead)continue;const q=Math.hypot(e.x-player.x,e.y-player.y);if(q<d&&q<player.range){best=e;d=q}}
 return best;
}
function burst(x,y,color,count){
 const allowed=Math.max(0,Math.min(count,SIM_LIMITS.particles-particles.length));
 for(let i=0;i<allowed;i++){const a=rand(0,Math.PI*2),s=rand(28,170),life=rand(.22,.68);particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life,max:life,color,size:rand(2,4)})}
}
function floatText(x,y,text,color="#fff2b0"){if(floats.length>80)floats.shift();floats.push({x,y,text,color,life:.72,max:.72})}
function hurtEnemy(e,damage,source="bullet"){
 if(!e||e.dead||damage<=0)return;
 let d=damage*(1-clamp(e.armor||0,0,.72));
 if(e.markUntil>elapsed)d*=1+(e.markBonus||0);
 if(e.weakUntil>elapsed)d*=1+(e.weakBonus||0);
 if(source==="bullet"&&Math.random()<(upgrades.critChance||0)){d*=1+(upgrades.critDamage||0);floatText(e.x,e.y-12,"CRITICAL","#fff09d")}
 e.hp-=d;e.hit=.12;
 if(!e.vfxCooldown||e.vfxCooldown<=0){
  const c=e.light||e.color||"#ffffff";
  // Ordinary hits use a compact contact spark; large ability VFX are reserved for the ability's own activation.
  if(source==="skill"){
   addVfx(e.x,e.y,"ring",c,.86,.19,rand(0,Math.PI*2));
   addVfx(e.x,e.y,"abilitySigil",c,.58,.17,rand(0,Math.PI*2));
   burst(e.x,e.y,c,3);
  }else{
   addVfx(e.x,e.y,"ring",c,source==="bullet"?.34:.48,.10,rand(0,Math.PI*2));
   burst(e.x,e.y,c,source==="bullet"?1:2);
  }
  e.vfxCooldown=source==="bullet"?.19:source==="skill"?.25:.22
 }
 if(upgrades.bloodOnHit)player.blood=Math.min(player.maxBlood,player.blood+upgrades.bloodOnHit*.18);
 sfx("hit");
 if(e.hp<=0){
  e.dead=true;killCount++;sfx("kill");
  unlockEnemyCodex(e.bossId||e.type);activateOwnedAbilityVfx("kill",e.x,e.y,0,1.05);
  if(e.boss){burst(e.x,e.y,e.light||"#ffdca4",82);addVfx(e.x,e.y,"nova",e.light||"#ffdca4",4.2,1.15);addVfx(e.x,e.y,"spark","#ffffff",3.2,.85);bossDefeated(e);if(state!=="playing")return}
  if(upgrades.healOnKill&&elapsed-(upgrades.lastKillHealAt||-10)>=.8){const heal=Math.min(.7,.15+upgrades.healOnKill*.16);player.hp=Math.min(player.maxHp,player.hp+heal);upgrades.lastKillHealAt=elapsed;}
  if(upgrades.wildfire&&e.burn>0){
   activateAbilityVfx("wildfire",e.x,e.y,0,.92);
   for(const other of enemies){if(other!==e&&!other.dead&&Math.hypot(other.x-e.x,other.y-e.y)<78+upgrades.wildfire*12)applySpecialBurn(other,1.8, .045+upgrades.wildfire*.012)}
  }
  if(upgrades.pollenBurst){
   activateAbilityVfx("pollenBurst",e.x,e.y,0,.82);
   for(const other of enemies){if(other!==e&&!other.dead&&Math.hypot(other.x-e.x,other.y-e.y)<58+upgrades.pollenBurst*9){other.poison=Math.max(other.poison||0,1.7);other.poisonTick=other.poisonTick||.1;other.flowerPoisonDamage=Math.max(other.flowerPoisonDamage||0,player.damage*(.035+upgrades.pollenBurst*.012))}}
  }
  if(!e.boss){
   unlockEnemyCodex(e.type);
   const value=Math.max(1,Math.round((e.xpValue||1)*(1+(upgrades.dropBonus||0))));
   if(gems.length<SIM_LIMITS.gems)gems.push({x:e.x,y:e.y,value,r:5,type:"xp",phase:rand(0,6)});
   if(gems.length<SIM_LIMITS.gems&&Math.random()<.18)gems.push({x:e.x+rand(-8,8),y:e.y+rand(-8,8),value:3,r:4,type:"blood",phase:rand(0,6)});
  }
  if(upgrades.shardBurst){for(let i=0;i<3;i++){const a=i*Math.PI*2/3+rand(-.12,.12);launchBullet(e.x,e.y,a,player.damage*.32,"#f0d48a",2.8,{speed:230,life:.55,mini:true})}}
  if(upgrades.splashKill&&source==="bullet")damageArea(e.x,e.y,45+upgrades.splashKill*8,player.damage*(.45+upgrades.splashKill*.12),"#ff9d78","splash");
  burst(e.x,e.y,e.color||"#b85b77",Math.min(24,7+Math.floor((e.threat||1)*1.8)));
 }
}
function fire(){
 const target=nearest();if(!target)return;
 const c=CHARACTERS[selected],angle=Math.atan2(target.y-player.y,target.x-player.x);
 player.fireAngle=angle;attackSequence++;
 activateOwnedAbilityVfx("attack",target.x,target.y,angle,.82);
 addVfx(player.x+Math.cos(angle)*17,player.y+Math.sin(angle)*17,"muzzle",c.color,1.55,.24,angle);
 addVfx(target.x,target.y,"slash",c.accent||c.color,1.05,.23,angle);
 if(target===lastAimTarget)targetLockStacks=Math.min(5,targetLockStacks+1);else{lastAimTarget=target;targetLockStacks=0}
 let power=player.damage*(1+(upgrades.surge||0)*.12)*(attackBuffTimer>0?1.45:1);
 if(upgrades.snipe){const distance=Math.hypot(target.x-player.x,target.y-player.y);power*=1+Math.min(.75,distance/player.range*.42*upgrades.snipe)}
 if(upgrades.targetLock)power*=1+Math.min(.65,targetLockStacks*.07*upgrades.targetLock);
 if(upgrades.chargedRound&&attackSequence%Math.max(2,5-Math.floor(upgrades.chargedRound))===0)power*=1.65+upgrades.chargedRound*.22;
 if(upgrades.finisher&&target.hp/target.maxHp<.38)power*=1+Math.min(.9,upgrades.finisher*.3);
 if(upgrades.overcharge&&player.blood/player.maxBlood>.7)power*=1+upgrades.overcharge*.12;
 if(upgrades.lastStand&&player.hp/player.maxHp<.3)power*=1+upgrades.lastStand;
 const count=(c.kind==="leaf"?3+(upgrades.petal||0)*2+(upgrades.wither||0):2+(upgrades.arc||0)+(upgrades.chain||0)+(upgrades.predict||0))+Math.floor(upgrades.multishot||0);
 const spread=(c.kind==="leaf"?.19:.09)/(1+(upgrades.spreadControl||0));
 const speed=(c.kind==="leaf"?285:390)*(1+(upgrades.projectileSpeed||0));
 for(let i=0;i<count;i++)launchBullet(player.x,player.y,angle+(i-(count-1)/2)*spread,power*(c.kind==="leaf"?.72:1),c.color,(c.kind==="leaf"?4.2:3.8)*(1+(upgrades.projectileSize||0)),{speed,life:1.12,pierce:(upgrades.pierce||0)+(c.kind==="leaf"?(upgrades.pollen||0):(upgrades.chain||0)),homing:upgrades.homing||0,ricochet:upgrades.ricochet||0,split:!!upgrades.splitShot,returning:!!upgrades.boomerang});
 if(upgrades.cinderShot&&attackSequence%Math.max(2,5-Math.floor(upgrades.cinderShot))===0){activateAbilityVfx("cinderShot",target.x,target.y,angle,.92);launchBullet(player.x,player.y,angle,power*(.78+upgrades.cinderShot*.16),"#ff8a45",5,{speed:speed*.82,life:1.5,homing:5,fire:true,burnPower:.07+upgrades.cinderShot*.018})}
 if(upgrades.prismCore&&attackSequence%Math.max(2,5-Math.floor(upgrades.prismCore))===0){activateAbilityVfx("prismCore",player.x,player.y,angle,1);for(let i=-2;i<=2;i++)launchBullet(player.x,player.y,angle+i*.16,power*(.38+upgrades.prismCore*.08),["#8eeaff","#c5aaff","#ffe18b","#ff9ec4","#ffffff"][i+2],3.4,{speed:speed*1.1,life:1.05,pierce:1})}
 if(upgrades.overdrive)activateAbilityVfx("overdrive",player.x,player.y,angle,.74);
 if(upgrades.backshot){launchBullet(player.x,player.y,angle+Math.PI,power*.62,c.color,3.2,{speed,life:.8})}
 if(upgrades.crossfire){launchBullet(player.x,player.y,angle+Math.PI/2,power*.52,c.color,3,{speed,life:.8});launchBullet(player.x,player.y,angle-Math.PI/2,power*.52,c.color,3,{speed,life:.8})}
 if(upgrades.echoVolley&&attackSequence%Math.max(2,4-Math.floor(upgrades.echoVolley))===0){for(let i=0;i<count;i++)launchBullet(player.x,player.y,angle+(i-(count-1)/2)*spread,power*.48,c.accent,3,{speed:speed*1.05,life:.9})}
 if(upgrades.novaRound&&attackSequence%Math.max(3,7-Math.floor(upgrades.novaRound))===0){for(let i=0;i<8;i++)launchBullet(player.x,player.y,i*Math.PI/4,power*.42,"#d4b8ff",3.4,{speed:260,life:.8})}
 if(upgrades.beamLance){hurtEnemy(target,power*(.32+upgrades.beamLance*.16),"beam");addBeam(player.x,player.y,target.x,target.y,"#e6faff",2+upgrades.beamLance,.12)}
 if(upgrades.piercingLine&&attackSequence%Math.max(2,5-Math.floor(upgrades.piercingLine))===0){const ux=Math.cos(angle),uy=Math.sin(angle);for(const e of enemies){const vx=e.x-player.x,vy=e.y-player.y,along=vx*ux+vy*uy,side=Math.abs(vx*uy-vy*ux);if(!e.dead&&along>0&&along<player.range&&side<13+upgrades.piercingLine*3)hurtEnemy(e,power*(.42+upgrades.piercingLine*.16),"line")}addBeam(player.x,player.y,player.x+ux*player.range,player.y+uy*player.range,"#bcefff",3,.16)}
 if(upgrades.marking){target.markUntil=elapsed+2.2+upgrades.marking*.3;target.markBonus=.12+upgrades.marking*.07}
 if(upgrades.armorBreak){target.weakUntil=elapsed+1.8+upgrades.armorBreak*.25;target.weakBonus=.12+upgrades.armorBreak*.06}
 if(upgrades.gravityWell&&attackSequence%Math.max(2,6-Math.floor(upgrades.gravityWell))===0&&fields.length<SIM_LIMITS.fields){activateAbilityVfx("gravityWell",target.x,target.y,angle,1.08);fields.push({x:target.x,y:target.y,r:62+upgrades.gravityWell*10,life:2.2+upgrades.gravityWell*.3,damage:player.damage*.18,tick:.28,kind:"gravity"})}
 sfx("shot");
 if(c.kind==="leaf"){
  if(upgrades.deadleaf&&fields.length<SIM_LIMITS.fields){fields.push({x:player.x,y:player.y,r:(70+upgrades.deadleaf*13)*(1+(upgrades.fieldRadius||0)),life:1.25*(1+(upgrades.fieldDuration||0)),damage:player.damage*.24*(1+(upgrades.bloom||0)*.12),tick:.12,kind:"leaf"});activateAbilityVfx("deadleaf",player.x,player.y,angle,.86);if(activeCombos.suzune_leaf)triggerComboVfx("suzune_leaf",player.x,player.y)}
  if(upgrades.rose){
   activateAbilityVfx("rose",target.x,target.y,angle,.82);
   // Rose petals now inflict a lingering venom mark instead of restoring HP on attack.
   target.poison=Math.max(target.poison||0,1.1+upgrades.rose*.28);
   target.poisonTick=target.poisonTick||.1;
   target.flowerPoisonDamage=Math.max(target.flowerPoisonDamage||0,player.damage*(.055+upgrades.rose*.025));
   if(activeCombos.suzune_flower)triggerComboVfx("suzune_flower",target.x,target.y,target);
   player.blood=Math.min(player.maxBlood,player.blood+.025*(upgrades.herb||0));
  }
 }
}

function useSkill(){
 if(state!=="playing"||skillTimer>0)return;
 const c=CHARACTERS[selected],cost=Math.max(8,c.skillCost*(1-Math.min(.55,upgrades.skillCost||0)));
 if(player.blood<cost){toast("血液が不足している");return}
 player.blood-=cost;skillTimer=c.skillCd*(1-Math.min(.55,upgrades.skillCooldown||0));
 activateOwnedAbilityVfx("skill",player.x,player.y,player.fireAngle||0,1.25);
 sfx(c.kind==="leaf"?"skillLeaf":"skillLightning");
 addVfx(player.x,player.y,"nova",c.color,4.5,1.05);addVfx(player.x,player.y,"spark",c.accent||"#ffffff",3.0,.88);addVfx(player.x,player.y,"starBurst",c.accent||c.color,3.7,.82);
 flash=c.kind==="leaf"?.34:.48;shake=c.kind==="leaf"?11:16;
 if(c.kind==="lightning"){
  // Soka: a split-second thunderclap, branching lightning chains and speed sigils.
  addVfx(player.x,player.y,"thunderCrest",c.color,7.0,1.62);addVfx(player.x,player.y,"beamFlare",c.accent||"#ffffff",6.1,1.20);
  addVfx(player.x,player.y,"ring",c.accent||"#ffffff",4.0,1.02);
  for(let i=0;i<4;i++)addVfx(player.x,player.y,"slash","#f5fdff",2.25,.58,i*Math.PI/4);
  const targets=enemies.filter(e=>!e.dead).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y)).slice(0,10+(upgrades.chain||0));
  targets.forEach((e,i)=>{
   addLightningBolt(player.x,player.y,e.x,e.y,c.color,5.2,.62,3);
   if(i>0&&i<targets.length){const prev=targets[i-1];addLightningBolt(prev.x,prev.y,e.x,e.y,c.accent||"#ffffff",3.0,.48,2)}
   hurtEnemy(e,player.damage*3.1*(1+(upgrades.skillPower||0)),"skill");
   burst(e.x,e.y,c.color,18);addVfx(e.x,e.y,"nova",c.accent||"#ffffff",1.8,.46);
  });
  if(upgrades.flashstep)player.invuln=Math.max(player.invuln,1+upgrades.flashstep*.25);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;addLightningBolt(player.x+Math.cos(a)*12,player.y+Math.sin(a)*12,player.x+Math.cos(a)*235,player.y+Math.sin(a)*235,c.color,3.8,.62,2)}
  toast("電迅・刹那 — THUNDER BREAK");burst(player.x,player.y,c.color,78);burst(player.x,player.y,c.accent||"#ffffff",34);addVfx(player.x,player.y,"ring",c.color,5.0,1.10);
 }else{
  // Suzune: an enormous flower seal blooms beneath the player as dead leaves and petals spiral outward.
  const radius=(145+(upgrades.root||0)*18)*(1+(upgrades.fieldRadius||0));
  if(fields.length<SIM_LIMITS.fields)fields.push({x:player.x,y:player.y,r:radius,life:(6+(upgrades.bloom||0)*.8)*(1+(upgrades.fieldDuration||0)),damage:player.damage*(.48+(upgrades.bloom||0)*.10)*(1+(upgrades.skillPower||0)),tick:.05,kind:"garden"});
  if(upgrades.garden)activateAbilityVfx("garden",player.x,player.y,0,1.15);
  addVfx(player.x,player.y,"flowerSeal",c.color,6.4,1.72);
  addVfx(player.x,player.y,"petalStorm",c.accent||"#ffffff",7.0,1.58);addVfx(player.x,player.y,"starBurst","#fff0bd",4.4,1.04);
  addVfx(player.x,player.y,"nova","#fff0bd",4.1,1.05);
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,ix=player.x+Math.cos(a)*18,iy=player.y+Math.sin(a)*18,ox=player.x+Math.cos(a)*radius,oy=player.y+Math.sin(a)*radius;
   addBeam(ix,iy,ox,oy,i%3===0?"#fff2c5":c.color,i%3===0?3.2:2.0,.82);
   addVfx(player.x+Math.cos(a)*radius*.76,player.y+Math.sin(a)*radius*.76,"petalStorm",i%2?c.color:c.accent||"#ffffff",1.35,.82);
  }
  burst(player.x,player.y,c.color,64);burst(player.x,player.y,c.accent||"#ffffff",32);
  toast("落葉の庭 — THOUSAND PETALS");
 }
}
function getLevelChoices(){
 const candidates=weightedAbilityChoices();
 while(candidates.length<3){
  const fallback=eligibleAbilities().filter(a=>!candidates.some(p=>p.id===a.id));
  if(!fallback.length)break;candidates.push(fallback[Math.floor(Math.random()*fallback.length)])
 }
 return candidates;
}
function renderLevelChoices(){
 const wrap=$("upgradeChoices");wrap.replaceChildren();
 const unlockedNow=Object.values(ENEMY_TYPES).filter(def=>def.unlockLevel===level);
 const unlockNote=unlockedNow.length?` ／ 新種解放：${unlockedNow.map(def=>def.name).join("・")}`:"";
 $("levelSub").textContent=`LEVEL ${level} ／ あと${pendingAbilityChoices}回、能力を選択${level%5===0?"（5レベルボーナス）":""}${unlockNote}`;
 let choices=getLevelChoices();
 if(!choices||choices.length===0){
  choices=[
   {id:"__heal",name:"生命回復",desc:"HPを最大値の10%回復",icon:"✚",stat:"__heal"},
   {id:"__blood",name:"血液補給",desc:"血液を最大値の30%回復",icon:"♦",stat:"__blood"},
   {id:"__power",name:"緊急強化",desc:"攻撃力を10%上昇",icon:"✦",stat:"__power"}
  ];
 }
 for(const a of choices){
  const rank=rankOf(a.id),possibleCombo=COMBOS.find(c=>c.owner===selected&&c.needs.includes(a.id)&&c.needs.every(id=>rankOf(id)>0||id===a.id));
  const btn=document.createElement("button");btn.type="button";btn.className="upgrade-card";
  btn.innerHTML=`<span class="upgrade-icon">${a.icon}</span><span><b>${a.name}</b><small>${a.desc}${possibleCombo?`<span class="combo-note">コンボ候補：${possibleCombo.name}</span>`:""}</small></span><span class="tier">${a.id.startsWith("__")?"SPECIAL":rank?`RANK ${rank}→${rank+1}`:"NEW"}<br>${a.id.startsWith("__")?"救済":"MAX 5"}</span>`;
  btn.addEventListener("click",()=>resolveLevelChoice(a),{once:true});wrap.append(btn);
 }
}
function levelUp(){
 if(state!=="playing"||levelChoiceLock)return;
 releaseAllInputs();levelChoiceLock=true;
 level++;xp-=xpNeed;xpNeed=xpRequirementForLevel(level+1);
 player.hp=Math.min(player.maxHp,player.hp+Math.max(1,player.maxHp*.015));
 player.blood=Math.min(player.maxBlood,player.blood+Math.max(3,player.maxBlood*.035));
 player.damage*=1.025;
 if(upgrades.levelHeal){player.hp=Math.min(player.maxHp,player.hp+player.maxHp*Math.min(.06,upgrades.levelHeal*.55));activateAbilityVfx("levelrepair",player.x,player.y,0,1.05)}
 pendingAbilityChoices=level%5===0?3:1;
 state="level";sfx("level");flash=.24;shake=7;
 burst(player.x,player.y,CHARACTERS[selected].color,34);addVfx(player.x,player.y,"nova",CHARACTERS[selected].color,2.7,.82);addVfx(player.x,player.y,"ring","#fff0b4",2.2,.72);
 show(ui.level,true);
 renderLevelChoices();
}
function resolveLevelChoice(a){
 if(state!=="level"||!levelChoiceLock)return;
 levelChoiceLock=false;
 try{
  if(a.id==="__heal")player.hp=Math.min(player.maxHp,player.hp+player.maxHp*.07);
  else if(a.id==="__blood")player.blood=Math.min(player.maxBlood,player.blood+player.maxBlood*.30);
  else if(a.id==="__power")player.damage*=1.10;
  else applyAbility(a);
 }catch(err){
  console.error("Ability application error:",err);
  toast("能力適用時に問題が発生したため、進行を復旧します");
 }
 pendingAbilityChoices=Math.max(0,pendingAbilityChoices-1);
 if(pendingAbilityChoices>0){
  levelChoiceLock=true;
  renderLevelChoices();
  try{updateHud();draw()}catch(err){diagnosticErrors++;console.error("Level-up choice refresh:",err)}
  return;
 }
 show(ui.level,false);state="playing";releaseAllInputs();
 try{updateHud();draw()}catch(err){diagnosticErrors++;console.error("Level-up resume recovery:",err);toast("画面更新を復旧しました")}
 if(xp>=xpNeed){levelUp();return}
 startGameLoop();
}
// MODULE: STAGE PICKUPS — 通常5種＋超激レア1種のフィールドアイテム
const STAGE_ITEM_TYPES={
 medkit:{name:"救急キット",icon:"+",color:"#ff7894",hint:"HPを最大値の15%回復"},
 level:{name:"経験値結晶",icon:"✦",color:"#ffe27a",hint:"次のレベルアップに必要な経験値を補給"},
 attack:{name:"攻撃コア",icon:"⚔",color:"#ffad66",hint:"18秒間、攻撃力+45%"},
 blood:{name:"血液カプセル",icon:"♦",color:"#c68cff",hint:"血液を最大値の45%回復"},
 magnet:{name:"磁気パルス",icon:"◎",color:"#78e8f5",hint:"周囲の経験値・血液結晶を即時回収"},
 level5:{name:"禁断の成長核",icon:"LV+5",color:"#e6a7ff",hint:"その場でレベルを5上昇。必要な能力選択も獲得"}
};
function spawnStageItem(){
 if(stageItems.length>=SIM_LIMITS.items)return;
 // About 180 ordinary spawn attempts occur in an hour. A 0.38% roll gives roughly a 50% chance in 60 minutes; only one per run.
 const rareRoll=!rareLevelItemSpawned&&Math.random()<.0038;
 const types=Object.keys(STAGE_ITEM_TYPES).filter(t=>t!=="level5"),type=rareRoll?"level5":types[Math.floor(Math.random()*types.length)];
 if(rareRoll)rareLevelItemSpawned=true;
 const x=clamp(player.x+rand(-W*.42,W*.42),36,WORLD_W-36);
 const y=clamp(player.y+rand(-H*.42,H*.42),36,WORLD_H-36);
 stageItems.push({x,y,type,phase:rand(0,6.28),age:0});
}
function collectStageItem(item){
 const spec=STAGE_ITEM_TYPES[item.type];
 if(item.type==="medkit"){
  const amount=player.maxHp*.15;player.hp=Math.min(player.maxHp,player.hp+amount);
  floatText(player.x,player.y-28,`+${Math.round(amount)} HP`,spec.color);
 }else if(item.type==="level"){
  xp+=Math.max(1,xpNeed-xp);
  floatText(player.x,player.y-28,"LEVEL CHARGE",spec.color);
 }else if(item.type==="attack"){
  attackBuffTimer=Math.max(attackBuffTimer,18);
  floatText(player.x,player.y-28,"ATTACK UP!",spec.color);
 }else if(item.type==="blood"){
  const amount=player.maxBlood*.45;player.blood=Math.min(player.maxBlood,player.blood+amount);
  floatText(player.x,player.y-28,`+${Math.round(amount)} BLOOD`,spec.color);
 }else if(item.type==="magnet"){
  for(const g of gems){g.x=player.x;g.y=player.y}
  floatText(player.x,player.y-28,"MAGNET PULSE",spec.color);
  burst(player.x,player.y,spec.color,30);
 }else if(item.type==="level5"){
  let required=0;
  for(let i=1;i<=5;i++)required+=xpRequirementForLevel(level+i);
  xp+=required;
  floatText(player.x,player.y-34,"LEVEL +5",spec.color);
  addVfx(player.x,player.y,"starBurst",spec.color,3.2,.9);
  addVfx(player.x,player.y,"nova","#fff2ff",2.6,.75);
  burst(player.x,player.y,spec.color,36);
 }
 sfx("item");shake=2.0;toast(`${spec.name}：${spec.hint}`);
}
function tickCombat(dt){
 const c=CHARACTERS[selected];
 const hpBeforePassive=player.hp;
 if(upgrades.regen)player.hp=Math.min(player.maxHp,player.hp+upgrades.regen*.22*dt);
 if(upgrades.garden)player.hp=Math.min(player.maxHp,player.hp+.009*upgrades.garden*dt);
 passiveFxTimer-=dt;
 if(passiveFxTimer<=0&&player.hp>hpBeforePassive+.015){
  if(upgrades.regen)activateAbilityVfx("regen",player.x,player.y,0,.78);
  else if(upgrades.garden)activateAbilityVfx("garden",player.x,player.y,0,.76);
  passiveFxTimer=.82;
 }
 skillTimer=Math.max(0,skillTimer-dt);player.invuln=Math.max(0,player.invuln-dt);
 attackBuffTimer=Math.max(0,attackBuffTimer-dt);
 procAttackTimers(dt);
 itemSpawnTimer-=dt;
 if(itemSpawnTimer<=0){spawnStageItem();itemSpawnTimer=rand(17,24)}
 if(upgrades.emergencyHeal&&!upgrades.emergencyUsed&&player.hp/player.maxHp<.14){
  activateAbilityVfx("emergencycore",player.x,player.y,0,1.35);player.hp=Math.min(player.maxHp,player.hp+player.maxHp*Math.min(.07,upgrades.emergencyHeal*.60));upgrades.emergencyUsed=true;player.invuln=.65;toast("緊急再起動");flash=.18;addVfx(player.x,player.y,"healPulse","#9eeaff",2.6,.72)
 }
 pulseTimer-=dt;orbitTimer-=dt;droneTimer-=dt;stormTimer-=dt;
 if(upgrades.storm&&stormTimer<=0){
  const target=nearest();
  if(target){activateAbilityVfx("stormcharge",target.x,target.y,0,1.15);hurtEnemy(target,player.damage*(.65+upgrades.storm*.18),"passive");if(activeCombos.soka_chain)triggerComboVfx("soka_chain",player.x,player.y,target);burst(target.x,target.y,"#9aeaff",14);floatText(target.x,target.y-15,"THUNDER","#a8edff")}
  stormTimer=Math.max(.75,2.2-upgrades.storm*.08);
 }
 if(upgrades.pulse&&pulseTimer<=0){activateAbilityVfx("pulsewave",player.x,player.y,0,1);const r=90+upgrades.pulse*8;enemies.forEach(e=>{if(!e.dead&&Math.hypot(e.x-player.x,e.y-player.y)<r)hurtEnemy(e,player.damage*upgrades.pulse*.18,"passive")});burst(player.x,player.y,"#b7dfff",10);pulseTimer=Math.max(.75,2.4-upgrades.pulse*.06)}
 if(upgrades.orbit&&orbitTimer<=0){activateAbilityVfx("orbitweapon",player.x,player.y,0,.9);enemies.forEach(e=>{if(!e.dead&&Math.hypot(e.x-player.x,e.y-player.y)<54+upgrades.orbit*5)hurtEnemy(e,player.damage*upgrades.orbit*.12,"passive")});orbitTimer=.45}
 if(upgrades.drone&&droneTimer<=0){const t=nearest();if(t){activateAbilityVfx("supportdrone",t.x,t.y,0,.95);hurtEnemy(t,player.damage*upgrades.drone*.3,"passive")}droneTimer=Math.max(.35,1.3-upgrades.drone*.05)}
 let dx=joy.x,dy=joy.y;
 if(keys.left)dx-=1;if(keys.right)dx+=1;if(keys.up)dy-=1;if(keys.down)dy+=1;
 let len=Math.hypot(dx,dy);if(len>1){dx/=len;dy/=len}
 if(state!=="playing"){dx=0;dy=0}
 const boost=1+(upgrades.blitz||0)*.045;
 player.x=clamp(player.x+dx*player.speed*boost*1.08*dt,player.r+18,WORLD_W-player.r-18);
 player.y=clamp(player.y+dy*player.speed*boost*1.08*dt,player.r+18,WORLD_H-player.r-18);
 player.anim+=dt*8;movementFxTimer=Math.max(0,movementFxTimer-dt);
 if((Math.abs(dx)+Math.abs(dy))>.1&&movementFxTimer<=0){activateOwnedAbilityVfx("movement",player.x,player.y,Math.atan2(dy,dx),.82);if(activeCombos.soka_blitz)triggerComboVfx("soka_blitz",player.x,player.y);movementFxTimer=.34}
 tickAdvancedAbilities(dt,dx,dy);
 const targetCameraX=clamp(player.x-W/2,0,WORLD_W-W),targetCameraY=clamp(player.y-H/2,0,WORLD_H-H);
 cameraX+=(targetCameraX-cameraX)*Math.min(1,dt*8);
 cameraY+=(targetCameraY-cameraY)*Math.min(1,dt*8);
 spawnTimer-=dt;
 const wave=Math.floor(elapsed/120)+1;
 const stageNo=stageCampaign.stage;
 const spawnInterval=mode==="stage"?(stageNo===1?Math.max(.58,.98-elapsed*.00040):Math.max(.72,1.42-elapsed*.00075-(stageNo-1)*.035)):Math.max(.30,(mode==="endless"?.94:1.05)-elapsed*.00060);
 const spawnBatch=mode==="stage"?(stageNo===1?Math.min(3,1+Math.floor(elapsed/300)):Math.min(5,1+Math.floor(elapsed/240)+Math.floor((stageNo-1)/3))):Math.min(4,1+Math.floor(elapsed/180));
 if(spawnTimer<=0){for(let n=0;n<spawnBatch;n++)spawnEnemy();spawnTimer=spawnInterval}
 if(mode==="stage"){
  stage=stageNo;
  if(elapsed>=STAGE_BOSS_AT&&!stageBossSpawned&&!enemies.some(e=>e.boss&&!e.dead))spawnBoss();
 }else{
  if(elapsed>=bossNextAt&&!enemies.some(e=>e.boss&&!e.dead)){spawnBoss();bossNextAt+=600}
  if(wave!==stage){stage=wave;sfx("wave");toast(`AREA ${String(stage).padStart(2,"0")}：強化波接近`);spawnEnemy(true);if(stage>=3)spawnEnemy(true)}
 }
 attackTimer-=dt;
 if(attackTimer<=0){fire();attackTimer=Math.max(.105,player.rate/(1+(upgrades.overdrive||0)*.055+(upgrades.overload||0)*.04))}
 for(const e of enemies){
  if(e.dead)continue;
  const dxp=player.x-e.x,dyp=player.y-e.y,d=Math.hypot(dxp,dyp)||1,ux=dxp/d,uy=dyp/d;
  e.slow=Math.max(0,(e.slow||0)-dt*.25);
  const frost=upgrades.frostAura&&d<120?upgrades.frostAura*.55:0;
  if(frost>0)activateAbilityVfx("frostbarrier",e.x,e.y,Math.atan2(player.y-e.y,player.x-e.x),.72);
  const slow=Math.min(.80,(e.slow||0)+frost);
  let moveFactor=e.boss?.72:1,sideFactor=0;
  if(e.boss){
   tickBoss(e,dt,dxp,dyp,d,ux,uy);
   if(e.bossDashTime>0){moveFactor=3.1;sideFactor=0;e.bossDashX=Number.isFinite(e.bossDashX)?e.bossDashX:ux;e.bossDashY=Number.isFinite(e.bossDashY)?e.bossDashY:uy}
  }else if(e.behavior==="runner")moveFactor=1.22;
  else if(e.behavior==="stalker")moveFactor=d>150?1.28:1.05;
  else if(e.behavior==="leaper"){
   e.dashCooldown-=dt;e.dashTime=Math.max(0,e.dashTime-dt);
   if(e.dashCooldown<=0&&d>100){e.dashCooldown=rand(3.5,5.2);e.dashTime=.48;e.dashX=ux;e.dashY=uy;burst(e.x,e.y,e.light,7)}
   if(e.dashTime>0){moveFactor=2.65;sideFactor=0}
  }else if(e.behavior==="ranged"){
   e.shotCooldown-=dt;moveFactor=d>235?.72:(d<155?-.78:0);
   if(e.shotCooldown<=0&&d<360){fireEnemyShot(e);e.shotCooldown=2.25}
  }else if(e.behavior==="medic"){
   e.healCooldown-=dt;moveFactor=d>175?.82:1;
   if(e.healCooldown<=0){
    for(const ally of enemies){if(ally!==e&&!ally.dead&&Math.hypot(ally.x-e.x,ally.y-e.y)<115)ally.hp=Math.min(ally.maxHp,ally.hp+ally.maxHp*.075)}
    e.healCooldown=4.2;burst(e.x,e.y,e.light,10);
   }
  }else if(e.behavior==="reaper")moveFactor=1.02+(1-clamp(e.hp/e.maxHp,0,1))*.72;
  else if(e.behavior==="aberrant"){moveFactor=1.04;sideFactor=Math.sin(elapsed*2.3+e.phase)*.34}
  let moveX=ux*moveFactor-uy*sideFactor,moveY=uy*moveFactor+ux*sideFactor;
  if(e.boss&&e.bossDashTime>0){moveX=e.bossDashX*moveFactor;moveY=e.bossDashY*moveFactor}
  if(e.behavior==="leaper"&&e.dashTime>0){moveX=e.dashX*moveFactor;moveY=e.dashY*moveFactor}
  let pullX=0,pullY=0;
  for(const f of fields){const fd=Math.hypot(f.x-e.x,f.y-e.y);if((f.kind==="gravity"||f.kind==="voidRift")&&fd<f.r){const gd=fd||1,pull=f.kind==="voidRift"?88:62;pullX+=(f.x-e.x)/gd*pull;pullY+=(f.y-e.y)/gd*pull}}
  e.x+=(moveX*e.speed*(1-slow)+pullX)*dt;e.y+=(moveY*e.speed*(1-slow)+pullY)*dt;e.hit=Math.max(0,e.hit-dt);
  e.thornTimer=Math.max(0,(e.thornTimer||0)-dt);e.zapTimer=Math.max(0,(e.zapTimer||0)-dt);
  if(e.burn>0){e.burn-=dt;e.burnTick-=dt;if(e.burnTick<=0){const burnDamage=Math.max(player.damage*(upgrades.burn||0)*.12,e.specialBurnDamage||0);if(burnDamage>0)hurtEnemy(e,burnDamage,"dot");e.burnTick=.45}if(e.burn<=0)e.specialBurnDamage=0}
  if(e.poison>0){e.poison-=dt;e.poisonTick-=dt;if(e.poisonTick<=0){const venom=Math.max(player.damage*(upgrades.poison||0)*.12,e.flowerPoisonDamage||0);if(venom>0)hurtEnemy(e,venom,"dot");e.poisonTick=.6}if(e.poison<=0)e.flowerPoisonDamage=0}
  if(e.dead)continue;
  const contact=Math.hypot(e.x-player.x,e.y-player.y);
  if(contact<e.r+player.r+2){
   if(upgrades.thorn&&e.thornTimer<=0){activateAbilityVfx("thorn",e.x,e.y,Math.atan2(e.y-player.y,e.x-player.x),.88);hurtEnemy(e,player.damage*upgrades.thorn*.18,"passive");e.thornTimer=.32}
   if(upgrades.lightningcoat&&e.zapTimer<=0){activateAbilityVfx("lightningcoat",e.x,e.y,0,1);if(activeCombos.soka_drive)triggerComboVfx("soka_drive",player.x,player.y,e);hurtEnemy(e,player.damage*upgrades.lightningcoat*.22,"passive");e.zapTimer=.26;burst(e.x,e.y,"#8ceaff",4)}
   if(player.invuln<=0){
    if(Math.random()<Math.min(.48,upgrades.evasion||0)){activateAbilityVfx("evasion",player.x,player.y,0,1.12);activateOwnedAbilityVfx("defense",player.x,player.y,0,.85);player.invuln=.45;burst(player.x,player.y,"#8deaff",18)}
    else if(upgrades.shield>0){activateAbilityVfx("barrier",player.x,player.y,0,1.25);activateOwnedAbilityVfx("defense",player.x,player.y,0,1.0);upgrades.shield--;player.invuln=.9;burst(player.x,player.y,"#9bdfff",28);addVfx(player.x,player.y,"shieldFlash","#9bdfff",2.6,.68);toast("バリア発動")}
    else{if(upgrades.armor)activateAbilityVfx("armor",player.x,player.y,0,.95);if(rankOf("vital"))activateAbilityVfx("vital",player.x,player.y,0,.72);activateOwnedAbilityVfx("defense",player.x,player.y,0,.8);const resist=Math.min(.78,(upgrades.armor||0)*.10+(upgrades.damageResist||0));player.hp-=Math.max(1,Math.min(50,e.damage)*(1-resist));player.invuln=.72;sfx("damage");shake=5;flash=.12;burst(player.x,player.y,"#d94b65",7)}
   }
  }
 }
 if(state!=="playing"){updateHud();return}
 for(const shot of enemyShots){
  if(shot.dead)continue;
  if(shot.homing>0){const sp=Math.hypot(shot.vx,shot.vy),cur=Math.atan2(shot.vy,shot.vx),want=Math.atan2(player.y-shot.y,player.x-shot.x),ang=cur+Math.atan2(Math.sin(want-cur),Math.cos(want-cur))*Math.min(.42,shot.homing*.045);shot.vx=Math.cos(ang)*sp;shot.vy=Math.sin(ang)*sp}
  shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;shot.life-=dt;
  if(Math.hypot(player.x-shot.x,player.y-shot.y)<player.r+shot.r){
   if(player.invuln<=0){
    if(Math.random()<Math.min(.48,upgrades.evasion||0)){activateAbilityVfx("evasion",player.x,player.y,0,1.12);player.invuln=.45;burst(player.x,player.y,"#8deaff",12)}
    else if(upgrades.shield>0){activateAbilityVfx("barrier",player.x,player.y,0,1.25);upgrades.shield--;player.invuln=.85;burst(player.x,player.y,"#9bdfff",18);addVfx(player.x,player.y,"shieldFlash","#9bdfff",2.3,.64);toast("バリア発動")}
    else{if(upgrades.armor)activateAbilityVfx("armor",player.x,player.y,0,.95);if(rankOf("vital"))activateAbilityVfx("vital",player.x,player.y,0,.72);activateOwnedAbilityVfx("defense",player.x,player.y,0,.8);const resist=Math.min(.78,(upgrades.armor||0)*.10+(upgrades.damageResist||0));player.hp-=Math.max(1,Math.min(50,shot.damage)*(1-resist));player.invuln=.62;sfx("damage");shake=4;flash=.10;burst(player.x,player.y,shot.color,7)}
   }
   shot.dead=true;
  }
 }
 enemyShots=enemyShots.filter(s=>!s.dead&&s.life>0&&s.x>cameraX-80&&s.x<cameraX+W+80&&s.y>cameraY-80&&s.y<cameraY+H+80);
 for(const hazard of bossHazards){
  hazard.delay-=dt;hazard.life-=dt;
  if(hazard.delay<=0&&!hazard.triggered){hazard.triggered=true;if(Math.hypot(player.x-hazard.x,player.y-hazard.y)<hazard.r+player.r&&player.invuln<=0){const resist=Math.min(.78,(upgrades.armor||0)*.10+(upgrades.damageResist||0));player.hp-=Math.max(1,Math.min(50,hazard.damage)*(1-resist));player.invuln=.72;sfx("damage");shake=7;flash=.16;burst(player.x,player.y,hazard.color,16)}burst(hazard.x,hazard.y,hazard.color,26)}
 }
 bossHazards=bossHazards.filter(h=>!h.triggered||h.life>0);
 for(const b of bullets){
  if(b.dead)continue;
  if(b.homing>0){
   b.homingScan-=dt;
   if(b.homingScan<=0||!b.homingTarget||b.homingTarget.dead){
    let target=null,td=Infinity;
    for(const e of enemies){if(e.dead)continue;const dx=e.x-b.x,dy=e.y-b.y,d2=dx*dx+dy*dy;if(d2<td){td=d2;target=e}}
    b.homingTarget=target;b.homingScan=.14;
   }
   const target=b.homingTarget;
   if(target){const speed=Math.hypot(b.vx,b.vy),cur=Math.atan2(b.vy,b.vx),want=Math.atan2(target.y-b.y,target.x-b.x),ang=cur+Math.atan2(Math.sin(want-cur),Math.cos(want-cur))*Math.min(.65,b.homing*.06);b.vx=Math.cos(ang)*speed;b.vy=Math.sin(ang)*speed}
  }
  b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
  if(b.returning&&b.life<.58){b.returnStarted=true;const a=Math.atan2(player.y-b.y,player.x-b.x),sp=Math.max(300,Math.hypot(b.vx,b.vy));b.vx=Math.cos(a)*sp;b.vy=Math.sin(a)*sp;if(Math.hypot(player.x-b.x,player.y-b.y)<player.r+8)b.dead=true}
  if(b.split&&!b.splitDone&&b.life<.58){b.splitDone=true;const a=Math.atan2(b.vy,b.vx);launchBullet(b.x,b.y,a-.22,b.damage*.4,b.color,Math.max(2,b.r*.7),{speed:330,life:.58});launchBullet(b.x,b.y,a+.22,b.damage*.4,b.color,Math.max(2,b.r*.7),{speed:330,life:.58})}
  for(const e of enemies){
   if(b.dead||e.dead)continue;
   if(Math.hypot(e.x-b.x,e.y-b.y)<e.r+b.r){
    const damage=b.damage;
    hurtEnemy(e,damage,"bullet");activateOwnedAbilityVfx("onHit",e.x,e.y,Math.atan2(b.vy,b.vx),.78);burst(e.x,e.y,b.color,upgrades.explosion?8:3);
    if(upgrades.chainSpark){const chained=nearestOther(e,e,100+upgrades.chainSpark*28);if(chained){if(activeCombos.soka_chain)triggerComboVfx("soka_chain",e.x,e.y,chained);activateAbilityVfx("chainSpark",chained.x,chained.y,0,1);addBeam(e.x,e.y,chained.x,chained.y,"#a2efff",2,.14);hurtEnemy(chained,damage*(.18+upgrades.chainSpark*.10),"chain")}}
    if(b.ricochetLeft>0){const next=nearestOther(e,e,180);if(next){const na=Math.atan2(next.y-e.y,next.x-e.x);launchBullet(e.x,e.y,na,b.damage*.68,b.color,Math.max(2,b.r*.78),{speed:360,life:.72,ricochet:b.ricochetLeft-1,homing:2})}b.ricochetLeft=0}
    if(b.split&&!b.splitDone){b.splitDone=true;const aa=Math.atan2(b.vy,b.vx);launchBullet(b.x,b.y,aa-.24,b.damage*.42,b.color,Math.max(2,b.r*.72),{speed:310,life:.58});launchBullet(b.x,b.y,aa+.24,b.damage*.42,b.color,Math.max(2,b.r*.72),{speed:310,life:.58})}
    if(upgrades.boomerang&&!b.returning){b.returning=true;b.returnStarted=false}
    if(upgrades.burn){e.burn=Math.max(e.burn,2.1);e.burnTick=e.burnTick||.1}
    if(b.fire)applySpecialBurn(e,2.6,b.burnPower||.08);
    if(upgrades.poison){e.poison=Math.max(e.poison,3);e.poisonTick=e.poisonTick||.1}
    if(upgrades.slow)e.slow=Math.min(.72,e.slow+upgrades.slow*.35);
    if(upgrades.knockback){const a=Math.atan2(e.y-player.y,e.x-player.x),k=upgrades.knockback*15;e.x+=Math.cos(a)*k;e.y+=Math.sin(a)*k}
    if(upgrades.bloodOnHit)player.blood=Math.min(player.maxBlood,player.blood+upgrades.bloodOnHit*.04);
    if(upgrades.explosion&&!b.exploded){b.exploded=true;for(const o of enemies){if(o!==e&&!o.dead&&Math.hypot(o.x-e.x,o.y-e.y)<32+upgrades.explosion*8)hurtEnemy(o,b.damage*upgrades.explosion*.18,"splash")};burst(e.x,e.y,"#f3b46e",8)}
    if(b.pierce>0)b.pierce--;else if(!b.returning)b.dead=true;
   }
  }
 }
 if(state!=="playing"){updateHud();return}
 bullets=bullets.filter(b=>!b.dead&&b.life>0&&b.x>cameraX-75&&b.x<cameraX+W+75&&b.y>cameraY-75&&b.y<cameraY+H+75);
 for(const f of fields){
  f.life-=dt;f.tick-=dt;
  if(f.kind==="bloodMine"){
   if(f.tick<=0&&!f.exploded){f.exploded=true;damageArea(f.x,f.y,f.r, f.damage,"#db557b","mine");f.life=0}
  }else if(f.tick<=0){
   for(const e of enemies){if(!e.dead&&Math.hypot(e.x-f.x,e.y-f.y)<f.r){hurtEnemy(e,f.damage,"field");if(f.kind==="timeSnare"||f.kind==="vine"||f.kind==="static")e.slow=Math.max(e.slow||0,f.kind==="timeSnare"?.46:f.kind==="vine"?.38:.30)}}
   if(f.kind==="garden"&&activeCombos.suzune_garden)triggerComboVfx("suzune_garden",f.x,f.y);
   if(f.kind==="leaf"&&activeCombos.suzune_leaf)triggerComboVfx("suzune_leaf",f.x,f.y);
   f.tick=f.kind==="garden"?.3:.42;
  }
  f.rotation=(f.rotation||0)+dt;
 }
 fields=fields.filter(f=>f.life>0);
 enemies=enemies.filter(e=>!e.dead&&e.x>-120&&e.y>-120&&e.x<WORLD_W+120&&e.y<WORLD_H+120);
 if(enemies.length>SIM_LIMITS.enemies)enemies.length=SIM_LIMITS.enemies;
 for(const g of gems){
  const d=Math.hypot(player.x-g.x,player.y-g.y),mag=62+(upgrades.magnet||0);
  if(d<mag){g.x+=(player.x-g.x)*Math.min(1,dt*5);g.y+=(player.y-g.y)*Math.min(1,dt*5)}
  if(d<player.r+g.r+5){
   if(g.type==="xp"){
    activateOwnedAbilityVfx("pickup",player.x,player.y,0,.72);xp+=Math.max(1,Math.round(g.value*(1+(upgrades.soulHarvest||0)*.24)));sfx("xp");
    if(upgrades.crystalShards){const t=nearest();if(t){const a=Math.atan2(t.y-player.y,t.x-player.x);for(let n=-1;n<=1;n++)launchBullet(player.x,player.y,a+n*.2,player.damage*(.28+upgrades.crystalShards*.08),"#ffe7a1",3,{speed:300,life:.9,homing:3})}}
   }else{activateOwnedAbilityVfx("pickup",player.x,player.y,0,.78);player.blood=Math.min(player.maxBlood,player.blood+g.value*(1+(upgrades.bloodGain||0)));}
   g.got=true;
  }
 }
 gems=gems.filter(g=>!g.got);
 if(state==="bossReward"||state==="stageShop"){updateHud();return}
 for(const item of stageItems){
  item.age+=dt;
  if(Math.hypot(player.x-item.x,player.y-item.y)<player.r+15){collectStageItem(item);item.got=true}
 }
 stageItems=stageItems.filter(i=>!i.got&&i.age<95);
 for(const beam of beamEffects)beam.life-=dt;beamEffects=beamEffects.filter(b=>b.life>0);
 for(const bolt of lightningEffects)bolt.life-=dt;lightningEffects=lightningEffects.filter(b=>b.life>0);
 for(const fx of vfx)fx.life-=dt;vfx=vfx.filter(fx=>fx.life>0);
 for(const e of enemies)if(e.vfxCooldown>0)e.vfxCooldown=Math.max(0,e.vfxCooldown-dt);
 for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.965;p.vy*=.965;p.life-=dt}
 particles=particles.filter(p=>p.life>0);
 for(const f of floats){f.y-=24*dt;f.life-=dt}floats=floats.filter(f=>f.life>0);
 if(xp>=xpNeed&&!levelChoiceLock){levelUp()}
 if(player.hp<=0){finish(false);return}
 if(mode==="survival"&&elapsed>=600&&!enemies.some(e=>e.boss&&!e.dead)&&state==="playing"){finish(true);return}
 updateHud();
}
// MODULE: CHARACTER RENDERER — キャラクターごとのドット表現はここで独立。
// スプライトの色・装飾・輪郭・アニメーションを個別調整できる。
function drawPixelPlayer(){
 const x=player.x,y=player.y,c=CHARACTERS[selected],step=Math.floor(player.anim)%4;
 ctx.save();ctx.translate(x,y);ctx.imageSmoothingEnabled=false;
 ctx.fillStyle="#02050a99";ctx.beginPath();ctx.ellipse(0,9,18,5,0,0,Math.PI*2);ctx.fill();
 ctx.globalAlpha=.13;ctx.fillStyle=c.color;ctx.beginPath();ctx.ellipse(0,-7,34,43,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
 if(selected==="suzune"){
  const sprite=$("suzuneGameSprite");
  if(sprite&&sprite.complete&&sprite.naturalWidth>0){
   const bob=Math.sin(player.anim*1.15)*1.3;
   const sw=82,sh=92;
   ctx.save();
   ctx.shadowColor="#e8d7ff99";ctx.shadowBlur=5;
   ctx.drawImage(sprite,-sw/2,-sh+9+bob,sw,sh);
   ctx.restore();
  }else{
   // Asset loading fallback: a small, readable Suzune silhouette.
   ctx.fillStyle="#080b13";ctx.fillRect(-10,-21,20,24);ctx.fillStyle="#ded5ed";ctx.fillRect(-9,-20,18,14);
   ctx.fillStyle="#e5c65e";ctx.fillRect(-10,-3,20,12);ctx.fillStyle="#3b3155";ctx.fillRect(-9,8,18,8);
  }
 }else{
  const sprite=$("soukaGameSprite");
  if(sprite&&sprite.complete&&sprite.naturalWidth>0){
   const bob=Math.sin(player.anim*1.15+1.2)*1.3,sw=86,sh=98;
   ctx.save();ctx.shadowColor="#50dfffaa";ctx.shadowBlur=7;
   ctx.drawImage(sprite,-sw/2,-sh+10+bob,sw,sh);ctx.restore();
  }else{
   ctx.fillStyle="#080b13";ctx.fillRect(-11,-24,22,42);
   ctx.fillStyle="#dfe7f4";ctx.fillRect(-10,-23,20,13);
   ctx.fillStyle="#17213b";ctx.fillRect(-10,-8,20,24);
   ctx.fillStyle="#63dfff";ctx.fillRect(-13,-17,4,8);ctx.fillRect(9,8,4,5);
  }
 }
 ctx.restore();
}
// MODULE: ENEMY RENDERER — 敵データはENEMY_TYPES、見た目はこの描画処理。
function drawEnemy(e){
 const x=Math.round(e.x),y=Math.round(e.y),pulse=Math.sin(elapsed*5+e.phase),s=e.scale||1;
 const dark=e.dark||"#271321",body=e.color||"#82405b",light=e.light||"#d78a9b";
 ctx.save();ctx.translate(x,y+Math.sin(elapsed*3+e.phase)*1.3);ctx.scale(s,s);ctx.imageSmoothingEnabled=false;
 if(e.boss){
  const orbit=elapsed*1.35+e.phase;ctx.globalAlpha=.2;ctx.strokeStyle=light;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,1,31+Math.sin(orbit)*3,25,orbit*.12,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
  ctx.fillStyle=dark;ctx.fillRect(-17,-25,7,15);ctx.fillRect(10,-25,7,15);ctx.fillStyle=light;ctx.fillRect(-16,-26,4,10);ctx.fillRect(12,-26,4,10);
  if(e.bossArt==="crown"){ctx.fillStyle=light;ctx.fillRect(-12,-32,24,5);ctx.fillRect(-10,-38,5,7);ctx.fillRect(-2,-41,5,10);ctx.fillRect(7,-38,5,7)}
  else if(e.bossArt==="thorn"){ctx.fillStyle=light;for(let i=-2;i<=2;i++)ctx.fillRect(i*7,-34-Math.abs(i)*2,3,13);ctx.fillRect(-21,-16,7,4);ctx.fillRect(14,-16,7,4)}
  else if(e.bossArt==="thunder"){ctx.fillStyle=light;ctx.fillRect(-20,-26,8,4);ctx.fillRect(-17,-32,4,9);ctx.fillRect(12,-26,8,4);ctx.fillRect(14,-32,4,9)}
  else if(e.bossArt==="colossus"){ctx.fillStyle=dark;ctx.fillRect(-23,-15,10,23);ctx.fillRect(13,-15,10,23);ctx.fillStyle=light;ctx.fillRect(-22,-14,5,12);ctx.fillRect(17,-14,5,12)}
  else if(e.bossArt==="void"){ctx.fillStyle=light;ctx.fillRect(-19,-5,5,5);ctx.fillRect(14,-5,5,5);ctx.globalAlpha=.18;ctx.fillStyle=light;ctx.beginPath();ctx.arc(0,-5,33+Math.sin(orbit)*4,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}
  else if(e.bossArt==="rival_suzune"){
   ctx.save();ctx.rotate(orbit*.18);ctx.fillStyle=light;for(let i=0;i<10;i++){const a=i*Math.PI/5;ctx.save();ctx.rotate(a);ctx.beginPath();ctx.ellipse(0,-42,5,11,0,0,Math.PI*2);ctx.fill();ctx.restore()}ctx.restore();
   ctx.strokeStyle="#fff0c5";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,-4,31+Math.sin(orbit)*3,0,Math.PI*2);ctx.stroke();ctx.fillStyle=light;ctx.fillRect(-22,-29,44,3);
  }
  else if(e.bossArt==="rival_soka"){
   ctx.fillStyle=light;ctx.beginPath();ctx.moveTo(-18,-28);ctx.lineTo(-26,-47);ctx.lineTo(-8,-36);ctx.lineTo(0,-55);ctx.lineTo(8,-36);ctx.lineTo(26,-47);ctx.lineTo(18,-28);ctx.closePath();ctx.fill();
   ctx.strokeStyle="#f1fdff";ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-31,-7);ctx.lineTo(-16,-19);ctx.lineTo(-8,-6);ctx.lineTo(4,-25);ctx.lineTo(14,-10);ctx.lineTo(31,-20);ctx.stroke();
  }
  else if(e.bossArt==="glass"){
   ctx.save();ctx.rotate(orbit*.11);ctx.strokeStyle=light;ctx.lineWidth=3;ctx.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?38:48,px=Math.cos(a)*r,py=Math.sin(a)*r-5;if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py)}ctx.closePath();ctx.stroke();ctx.fillStyle="#e9ffff";for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.beginPath();ctx.moveTo(Math.cos(a)*34,Math.sin(a)*28-8);ctx.lineTo(Math.cos(a)*48,Math.sin(a)*42-8);ctx.lineTo(Math.cos(a+0.22)*32,Math.sin(a+0.22)*27-8);ctx.closePath();ctx.fill()}ctx.restore();
  }
  else if(e.bossArt==="abyss"){
   ctx.strokeStyle=light;ctx.lineWidth=5;ctx.lineCap="round";for(let i=0;i<6;i++){const a=-Math.PI*.88+i*Math.PI*1.76/5;ctx.beginPath();ctx.moveTo(Math.cos(a)*12,Math.sin(a)*12+2);ctx.quadraticCurveTo(Math.cos(a)*35,Math.sin(a)*38-5,Math.cos(a)*48,Math.sin(a)*30+8);ctx.stroke()}ctx.fillStyle="#e0ffff";ctx.fillRect(-20,-29,9,4);ctx.fillRect(12,-29,9,4);
  }
  else if(e.bossArt==="clock"){
   ctx.save();ctx.rotate(orbit*.22);ctx.strokeStyle=light;ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,-5,43,0,Math.PI*2);ctx.stroke();for(let i=0;i<12;i++){const a=i*Math.PI/6;ctx.fillStyle="#fff0c7";ctx.fillRect(Math.cos(a)*39-2,Math.sin(a)*39-7,4,10)}ctx.restore();ctx.strokeStyle=light;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(0,-28);ctx.moveTo(0,-7);ctx.lineTo(15,2);ctx.stroke();
  }
  else if(e.bossArt==="choir"){
   ctx.fillStyle=light;ctx.beginPath();ctx.ellipse(-27,-18,12,25,-.55,0,Math.PI*2);ctx.ellipse(27,-18,12,25,.55,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#fff4ff";ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-8,39,Math.PI,Math.PI*2);ctx.stroke();ctx.fillStyle=dark;ctx.fillRect(-8,-16,16,17);ctx.fillStyle="#fff4ff";ctx.fillRect(-5,-12,3,3);ctx.fillRect(3,-12,3,3);
  }
  else if(e.bossArt==="mirror"){
   ctx.save();ctx.rotate(orbit*.14);ctx.strokeStyle=light;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-48);ctx.lineTo(32,-6);ctx.lineTo(0,31);ctx.lineTo(-32,-6);ctx.closePath();ctx.stroke();ctx.beginPath();ctx.moveTo(0,-37);ctx.lineTo(0,25);ctx.moveTo(-25,-6);ctx.lineTo(25,-6);ctx.stroke();ctx.restore();
  }
 }
 ctx.fillStyle="#02040aa0";ctx.beginPath();ctx.ellipse(0,10,15,5,0,0,Math.PI*2);ctx.fill();
 if(e.behavior==="medic"){
  ctx.strokeStyle=light+"88";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,-4,17+pulse*1.3,0,Math.PI*2);ctx.stroke();
 }
 // Shadow silhouette and core body.
 ctx.fillStyle=dark;ctx.fillRect(-9,-12,18,20);ctx.fillRect(-13,-7,26,13);ctx.fillRect(-8,5,16,7);
 ctx.fillStyle=body;ctx.fillRect(-8,-11,16,17);ctx.fillRect(-11,-6,22,10);ctx.fillRect(-7,4,14,6);
 ctx.fillStyle=light;ctx.fillRect(-6,-9,5,5);ctx.fillRect(2,-9,5,5);ctx.fillRect(-8,-3,16,3);
 ctx.fillStyle="#180f1a";ctx.fillRect(-5,-1,4,4);ctx.fillRect(2,-1,4,4);
 ctx.fillStyle="#fff0e7";ctx.fillRect(-4,0,2,2);ctx.fillRect(3,0,2,2);
 switch(e.visual){
  case "shade":
   ctx.fillStyle=dark;ctx.fillRect(-11,-16,4,7);ctx.fillRect(7,-16,4,7);ctx.fillStyle=light;ctx.fillRect(-10,-15,2,4);ctx.fillRect(8,-15,2,4);
   ctx.fillStyle=body;ctx.fillRect(-13,3,4,8);ctx.fillRect(9,2,4,9);break;
  case "runner":
   ctx.fillStyle=dark;ctx.fillRect(-17,-6,7,4);ctx.fillRect(10,-6,7,4);ctx.fillStyle=light;ctx.fillRect(-18,-8,8,2);ctx.fillRect(10,-8,8,2);ctx.fillRect(-3,-14,6,3);
   ctx.fillStyle=dark;ctx.fillRect(-9,7,5,8);ctx.fillRect(4,7,5,8);break;
  case "stalker":
   ctx.fillStyle=dark;ctx.fillRect(-15,-5,5,7);ctx.fillRect(10,-5,5,7);ctx.fillRect(-3,-18,6,7);
   ctx.fillStyle=light;ctx.fillRect(-2,-17,4,4);ctx.fillRect(-16,-2,4,2);ctx.fillRect(12,-2,4,2);break;
  case "brute":
   ctx.fillStyle=dark;ctx.fillRect(-17,-12,7,16);ctx.fillRect(10,-12,7,16);ctx.fillRect(-12,8,8,5);ctx.fillRect(4,8,8,5);
   ctx.fillStyle=light;ctx.fillRect(-15,-10,4,6);ctx.fillRect(11,-10,4,6);ctx.fillRect(-7,-18,14,4);break;
  case "armor":
   ctx.fillStyle=dark;ctx.fillRect(-16,-10,8,18);ctx.fillRect(8,-10,8,18);ctx.fillStyle=light;ctx.fillRect(-14,-9,5,14);ctx.fillRect(9,-9,5,14);ctx.fillStyle="#f3daa0";ctx.fillRect(-3,-13,6,5);ctx.fillRect(-3,5,6,4);break;
  case "leaper":
   ctx.fillStyle=dark;ctx.fillRect(-14,-13,5,10);ctx.fillRect(9,-13,5,10);ctx.fillRect(-13,7,6,10);ctx.fillRect(7,7,6,10);
   ctx.fillStyle=light;ctx.fillRect(-13,-15,3,7);ctx.fillRect(10,-15,3,7);ctx.fillRect(-8,11,4,3);ctx.fillRect(5,11,4,3);break;
  case "spitter":
   ctx.fillStyle=dark;ctx.fillRect(-12,1,24,10);ctx.fillStyle=light;ctx.fillRect(-7,3,14,6);ctx.fillStyle="#fff0df";ctx.fillRect(-3,4,6,3);
   ctx.fillStyle=dark;ctx.fillRect(-5,-18,10,5);ctx.fillStyle=light;ctx.fillRect(-3,-17,6,3);break;
  case "medic":
   ctx.fillStyle=dark;ctx.fillRect(-3,-19,6,7);ctx.fillRect(-14,-2,5,9);ctx.fillRect(9,-2,5,9);
   ctx.fillStyle="#d8f2b5";ctx.fillRect(-2,-18,4,7);ctx.fillRect(-5,-15,10,2);ctx.fillRect(-1,-11,2,5);
   ctx.fillStyle=light;ctx.fillRect(-16,-4,4,4);ctx.fillRect(12,-4,4,4);break;
  case "reaper":
   ctx.fillStyle=dark;ctx.fillRect(9,-19,5,18);ctx.fillRect(11,-21,10,3);ctx.fillRect(17,-18,4,7);ctx.fillRect(-13,-12,5,9);
   ctx.fillStyle=light;ctx.fillRect(13,-22,7,2);ctx.fillRect(18,-17,2,5);ctx.fillRect(-12,-13,3,5);break;
  case "aberrant":
   ctx.fillStyle=dark;ctx.fillRect(-17,-15,6,14);ctx.fillRect(11,-15,6,14);ctx.fillRect(-12,-20,5,8);ctx.fillRect(7,-20,5,8);
   ctx.fillStyle=light;ctx.fillRect(-14,-12,3,3);ctx.fillRect(-3,-13,3,3);ctx.fillRect(9,-12,3,3);ctx.fillRect(-1,-19,3,4);ctx.fillRect(2,6,7,4);
   ctx.globalAlpha=.22;ctx.fillStyle=light;ctx.beginPath();ctx.arc(0,-3,21+pulse*2,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;break;
 }
 // Stage-exclusive silhouettes: every wave has a recognisable visual motif.
 if(e.visual==="needle"){ctx.fillStyle=light;for(let i=-2;i<=2;i++)ctx.fillRect(i*5,-25-Math.abs(i)*3,2,17);ctx.fillRect(-17,7,34,3)}
 else if(e.visual==="choir"){ctx.fillStyle=light;ctx.beginPath();ctx.moveTo(-9,-13);ctx.lineTo(-18,-32);ctx.lineTo(-2,-20);ctx.lineTo(0,-35);ctx.lineTo(5,-19);ctx.lineTo(18,-31);ctx.lineTo(10,-12);ctx.fill();ctx.fillRect(-3,-4,6,14)}
 else if(e.visual==="membrane"){ctx.strokeStyle=light;ctx.lineWidth=3;for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(i*4,4);ctx.quadraticCurveTo(i*15,15+Math.abs(i)*2,i*13,26);ctx.stroke()}}
 else if(e.visual==="glass"){ctx.fillStyle=light;ctx.beginPath();ctx.moveTo(0,-29);ctx.lineTo(17,-8);ctx.lineTo(9,13);ctx.lineTo(-9,13);ctx.lineTo(-17,-8);ctx.closePath();ctx.fill();ctx.strokeStyle="#f4ffff";ctx.stroke()}
 else if(e.visual==="script"){ctx.fillStyle=light;for(let i=0;i<4;i++){ctx.fillRect(-20+i*11,-27,2,10);ctx.fillRect(-20+i*11,-14,7,2)}ctx.fillRect(-4,8,8,3)}
 else if(e.visual==="serpent"){ctx.strokeStyle=light;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-18,10);ctx.quadraticCurveTo(-27,-15,0,-21);ctx.quadraticCurveTo(25,-28,17,-5);ctx.stroke();ctx.fillStyle=light;ctx.fillRect(10,-9,10,4)}
 else if(e.visual==="ashwing"){ctx.fillStyle=dark;ctx.beginPath();ctx.moveTo(-8,-4);ctx.lineTo(-31,-24);ctx.lineTo(-24,2);ctx.lineTo(-13,8);ctx.fill();ctx.beginPath();ctx.moveTo(8,-4);ctx.lineTo(31,-24);ctx.lineTo(24,2);ctx.lineTo(13,8);ctx.fill();ctx.fillStyle=light;ctx.fillRect(-25,-19,17,3);ctx.fillRect(9,-19,17,3)}
 else if(e.visual==="furnace"){ctx.fillStyle=light;ctx.fillRect(-8,-25,16,7);ctx.fillRect(-13,-17,26,5);ctx.fillStyle="#fff0bd";ctx.fillRect(-4,-22,8,4);ctx.globalAlpha=.25;ctx.fillStyle=light;ctx.beginPath();ctx.arc(0,-4,24+pulse*2,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}
 else if(e.visual==="molten"){ctx.fillStyle=dark;ctx.fillRect(-17,-4,34,15);ctx.fillStyle=light;ctx.fillRect(-12,-16,24,9);ctx.fillStyle="#fff1c7";ctx.fillRect(-5,-14,10,5)}
 else if(e.visual==="warden"){ctx.strokeStyle=light;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-4,21,Math.PI,Math.PI*2);ctx.stroke();for(let i=-2;i<=2;i++)ctx.fillRect(i*7,-28-Math.abs(i)*3,3,13)}
 else if(e.visual==="vine"){ctx.strokeStyle=light;ctx.lineWidth=3;for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo((i-1.5)*7,8);ctx.quadraticCurveTo((i-1.5)*16,-12,(i-1.5)*9,-25);ctx.stroke()}}
 else if(e.visual==="carrion"){ctx.fillStyle=light;for(let i=0;i<7;i++){const a=i*Math.PI*2/7;ctx.save();ctx.translate(Math.cos(a)*14,Math.sin(a)*14-5);ctx.rotate(a);ctx.beginPath();ctx.ellipse(0,0,4,12,0,0,Math.PI*2);ctx.fill();ctx.restore()}}
 else if(e.visual==="mirror"){ctx.strokeStyle=light;ctx.lineWidth=2;ctx.strokeRect(-17,-25,34,45);ctx.strokeRect(-11,-19,22,33);ctx.fillStyle="#ffffff";ctx.fillRect(-3,-14,6,4)}
 else if(e.visual==="echo"){ctx.strokeStyle=light;ctx.lineWidth=2;for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(0,-3,13+i*7,-1.1,1.1);ctx.stroke();ctx.beginPath();ctx.arc(0,-3,13+i*7,Math.PI-1.1,Math.PI+1.1);ctx.stroke()}}
 else if(e.visual==="horse"){ctx.fillStyle=dark;ctx.fillRect(-16,-17,7,22);ctx.fillRect(10,-17,7,22);ctx.fillStyle=light;ctx.fillRect(-19,-25,9,9);ctx.fillRect(10,-25,9,9);ctx.fillRect(-15,8,6,12);ctx.fillRect(9,8,6,12)}
 else if(e.visual==="drowned"){ctx.fillStyle=light;ctx.fillRect(-17,-23,5,13);ctx.fillRect(12,-23,5,13);ctx.strokeStyle=light;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,21,0,Math.PI);ctx.stroke()}
 else if(e.visual==="bubble"){ctx.strokeStyle=light;ctx.lineWidth=2;for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.beginPath();ctx.arc(Math.cos(a)*15,Math.sin(a)*16-12,4+(i%2),0,Math.PI*2);ctx.stroke()}}
 else if(e.visual==="trench"){ctx.fillStyle=dark;ctx.fillRect(-20,-11,9,22);ctx.fillRect(11,-11,9,22);ctx.fillStyle=light;for(let i=-2;i<=2;i++)ctx.fillRect(i*7,-24-Math.abs(i)*3,4,13)}
 else if(e.visual==="pilgrim"){ctx.fillStyle=light;ctx.beginPath();ctx.arc(0,-19,13,Math.PI,Math.PI*2);ctx.fill();ctx.fillRect(-14,-19,28,3);ctx.fillRect(-2,-34,4,11)}
 else if(e.visual==="judge"){ctx.strokeStyle=light;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-4,23,0,Math.PI*2);ctx.stroke();ctx.fillStyle=light;ctx.fillRect(-3,-28,6,5);ctx.fillRect(-3,18,6,5)}
 else if(e.visual==="jaw"){ctx.fillStyle=light;ctx.fillRect(-14,-20,5,10);ctx.fillRect(9,-20,5,10);ctx.fillRect(-16,5,32,5);ctx.fillStyle=dark;ctx.fillRect(-11,1,5,8);ctx.fillRect(6,1,5,8)}
 else if(e.visual==="oracle"){ctx.strokeStyle=light;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,-7,20,0,Math.PI*2);ctx.stroke();ctx.fillStyle=light;ctx.beginPath();ctx.arc(0,-7,5,0,Math.PI*2);ctx.fill();for(let i=0;i<4;i++){const a=i*Math.PI/2;ctx.fillRect(Math.cos(a)*25-2,Math.sin(a)*25-9,4,4)}}
 else if(e.visual==="comet"){ctx.strokeStyle=light;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-26,12);ctx.lineTo(-12,3);ctx.lineTo(1,-7);ctx.lineTo(14,-17);ctx.stroke();ctx.fillStyle="#fff";ctx.fillRect(10,-21,8,8)}
 else if(e.visual==="gravity"){ctx.strokeStyle=light;ctx.lineWidth=2;for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(0,-4,14+i*5,8+i*4,elapsed*.3+i,0,Math.PI*2);ctx.stroke()}}
 else if(e.visual==="mimic"){ctx.fillStyle=light;ctx.fillRect(-14,-24,28,4);ctx.fillRect(-19,-17,4,25);ctx.fillRect(15,-17,4,25);ctx.fillStyle="#fff";ctx.fillRect(-6,-10,4,4);ctx.fillRect(3,-10,4,4)}
 else if(e.visual==="stitch"){ctx.strokeStyle=light;ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<7;i++){const x=-18+i*6;ctx.moveTo(x,-23);ctx.lineTo(x+4,14)}ctx.stroke();ctx.fillStyle=light;ctx.fillRect(-20,-24,40,3)}
 else if(e.visual==="executioner"){ctx.fillStyle=dark;ctx.fillRect(8,-30,4,24);ctx.fillRect(7,-32,21,4);ctx.fillStyle=light;ctx.fillRect(21,-31,4,10);ctx.fillRect(-15,-18,4,12)}
 else if(e.visual==="endguard"){ctx.fillStyle=light;ctx.beginPath();ctx.moveTo(-18,-10);ctx.lineTo(-12,-31);ctx.lineTo(-3,-15);ctx.lineTo(0,-37);ctx.lineTo(5,-15);ctx.lineTo(14,-31);ctx.lineTo(19,-10);ctx.closePath();ctx.fill();ctx.strokeStyle="#fff";ctx.strokeRect(-15,-3,30,9)}
 else if(e.visual==="afterimage"){ctx.globalAlpha=.35;ctx.fillStyle=light;ctx.fillRect(-22,-16,16,30);ctx.fillRect(6,-16,16,30);ctx.globalAlpha=1;ctx.strokeStyle=light;ctx.lineWidth=2;ctx.strokeRect(-16,-22,32,36)}
 else if(e.visual==="final"){ctx.fillStyle=light;ctx.fillRect(-21,-27,42,5);ctx.fillRect(-16,-34,7,12);ctx.fillRect(9,-34,7,12);ctx.strokeStyle=light;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-5,25,0,Math.PI*2);ctx.stroke()}
 if(e.threat>=3){
  ctx.fillStyle="#090c16";ctx.fillRect(-13,-22,26,3);ctx.fillStyle=light;ctx.fillRect(-12,-21,24*clamp(e.hp/e.maxHp,0,1),1.5);
 }
 if(e.hit>0){ctx.globalAlpha=clamp(e.hit/.12,0,1)*.18;ctx.fillStyle=light;ctx.fillRect(-9,-10,18,14)}
 if(e.boss){ctx.fillStyle="#140b17";ctx.fillRect(-35,-49,70,6);ctx.fillStyle=light;ctx.fillRect(-34,-48,68*clamp(e.hp/e.maxHp,0,1),4);ctx.fillStyle="#fff0ec";ctx.font="bold 7px system-ui";ctx.textAlign="center";ctx.fillText("BOSS",0,-53)}
 ctx.restore();
}
function terrainHash(x,y){
 let n=(x*374761393+y*668265263)>>>0;n=(n^(n>>>13))*1274126177>>>0;return (n^(n>>>16))>>>0;
}
// MODULE: MAP RENDERER — 3×3ワールド、ゾーンごとのタイルと環境テクスチャ。
function drawTerrainPatch(target,originX,originY,patchW,patchH){
 const ctx=target,tile=WORLD_CONFIG.tileSize;
 ctx.setTransform(1,0,0,1,-originX,-originY);
 const startX=Math.max(0,Math.floor(originX/tile)),endX=Math.min(Math.ceil(WORLD_W/tile),Math.ceil((originX+patchW)/tile));
 const startY=Math.max(0,Math.floor(originY/tile)),endY=Math.min(Math.ceil(WORLD_H/tile),Math.ceil((originY+patchH)/tile));
 const palettes=[
  ["#18251f","#1b2a23","#24352a","#28372c"],
  ["#202633","#252b38","#2b3340","#303947"],
  ["#182330","#1b2938","#223144","#27384b"]
 ];
 for(let ty=startY;ty<endY;ty++)for(let tx=startX;tx<endX;tx++){
  let seed=terrainHash(tx+11,ty+37),next=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  const band=Math.min(2,Math.floor((ty*tile+tile*.5)/(WORLD_H/3))),palette=palettes[band];
  const x=tx*tile,y=ty*tile,road=(Math.abs(y+tile*.5-WORLD_H/2)<86)||(Math.abs(x+tile*.5-WORLD_W/2)<74);
  ctx.fillStyle=road?(next()>.5?"#35343a":"#302f36"):palette[Math.floor(next()*palette.length)];ctx.fillRect(x,y,tile+1,tile+1);
  ctx.strokeStyle="#090e18aa";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+next()*8,y+tile-1);ctx.lineTo(x+tile-2,y+tile-1);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x+tile-1,y+next()*8);ctx.lineTo(x+tile-1,y+tile-2);ctx.stroke();
  const specks=5+Math.floor(next()*8);
  for(let k=0;k<specks;k++){
   const px=x+4+next()*(tile-10),py=y+4+next()*(tile-10),sz=1+Math.floor(next()*3);
   ctx.fillStyle=band===0?(next()>.5?"#53634866":"#73806055"):(next()>.5?"#68718455":"#0b121d66");ctx.fillRect(px,py,sz,sz);
  }
  const detail=next();
  if(band===0){
   if(detail<.28){const gx=x+10+next()*42,gy=y+12+next()*38;ctx.fillStyle="#0b1510";ctx.fillRect(gx-4,gy+3,9,3);ctx.fillStyle="#59734e";ctx.fillRect(gx-1,gy-5,3,9);ctx.fillRect(gx-6,gy-1,7,3);ctx.fillRect(gx+2,gy-4,6,3);ctx.fillStyle="#a4b77a";ctx.fillRect(gx,gy-5,2,3)}
   else if(detail<.38){const fx=x+next()*56+4,fy=y+next()*56+4;ctx.fillStyle="#b5a66f";ctx.fillRect(fx,fy,3,3);ctx.fillStyle="#6f4a72";ctx.fillRect(fx+3,fy-2,2,2)}
   else if(detail<.47){const sx=x+next()*48+5,sy=y+next()*48+5;ctx.fillStyle="#0c1711";ctx.fillRect(sx,sy,10,7);ctx.fillStyle="#344334";ctx.fillRect(sx+1,sy,7,5)}
  }else if(band===1){
   if(detail<.22){const sx=x+8+next()*37,sy=y+8+next()*37;ctx.fillStyle="#111923";ctx.fillRect(sx,sy,15,12);ctx.fillStyle="#47505a";ctx.fillRect(sx+1,sy+1,12,9);ctx.fillStyle="#77808a";ctx.fillRect(sx+2,sy+2,4,2)}
   else if(detail<.31){ctx.strokeStyle="#0b111b";ctx.lineWidth=2;ctx.beginPath();const cx=x+next()*tile,cy=y+next()*tile;ctx.moveTo(cx,cy);ctx.lineTo(cx+5,cy+5);ctx.lineTo(cx+3,cy+11);ctx.stroke()}
   else if(detail<.39){const px=x+next()*54+5,py=y+next()*54+5;ctx.fillStyle="#6c5962";ctx.fillRect(px,py,4,3);ctx.fillStyle="#a18b8a";ctx.fillRect(px+1,py,2,1)}
  }else{
   if(detail<.24){const bx=x+8+next()*40,by=y+8+next()*40;ctx.fillStyle="#0a121d";ctx.fillRect(bx,by,18,12);ctx.fillStyle="#34495e";ctx.fillRect(bx+1,by+1,15,9);ctx.fillStyle="#7295a7";ctx.fillRect(bx+3,by+2,5,1);ctx.fillRect(bx+3,by+5,10,1)}
   else if(detail<.33){const cx=x+next()*50+6,cy=y+next()*50+6;ctx.fillStyle="#44566a";ctx.fillRect(cx,cy,8,5);ctx.fillStyle="#182638";ctx.fillRect(cx+1,cy+1,6,3)}
   else if(detail<.4){const px=x+next()*56+4,py=y+next()*56+4;ctx.fillStyle="#5c7583";ctx.fillRect(px,py,2,2);ctx.fillRect(px+5,py+3,2,2)}
  }
  const glow=ctx.createRadialGradient(x+tile/2,y+tile/2,2,x+tile/2,y+tile/2,tile*.72);
  glow.addColorStop(0,band===0?"#92ad6410":band===1?"#8b9bb10b":"#69b9d10c");glow.addColorStop(1,"#00000000");ctx.fillStyle=glow;ctx.fillRect(x,y,tile,tile);
 }
 ctx.fillStyle="#b7a77b12";ctx.fillRect(0,WORLD_H/2-2,WORLD_W,4);
 ctx.strokeStyle="#aebed022";ctx.lineWidth=5;ctx.strokeRect(2,2,WORLD_W-4,WORLD_H-4);
}
function drawTerrain(){
 const tile=WORLD_CONFIG.tileSize,stepX=W*.5,stepY=H*.5;
 const originX=Math.max(0,Math.floor(cameraX/stepX)*stepX-W*.25),originY=Math.max(0,Math.floor(cameraY/stepY)*stepY-H*.25);
 const patchW=Math.ceil(W*1.75),patchH=Math.ceil(H*1.75),key=[originX,originY,W,H,WORLD_W,WORLD_H].join(":");
 if(!terrainCache||terrainCacheKey!==key){
  const patch=document.createElement("canvas");patch.width=patchW;patch.height=patchH;
  drawTerrainPatch(patch.getContext("2d"),originX,originY,patchW,patchH);
  terrainCache=patch;terrainCacheKey=key;
 }
 ctx.drawImage(terrainCache,originX,originY);
}
function drawMinimap(){
 miniCtx.clearRect(0,0,118,118);
 miniCtx.fillStyle="#101b2a";miniCtx.fillRect(0,0,118,118);
 miniCtx.fillStyle="#31422e";miniCtx.fillRect(1,1,116,38);
 miniCtx.fillStyle="#343845";miniCtx.fillRect(1,39,116,38);
 miniCtx.fillStyle="#263b4c";miniCtx.fillRect(1,78,116,39);
 miniCtx.strokeStyle="#8999ad66";miniCtx.lineWidth=1;miniCtx.strokeRect(1,1,116,116);
 miniCtx.strokeStyle="#d1d9e033";miniCtx.beginPath();miniCtx.moveTo(39,1);miniCtx.lineTo(39,117);miniCtx.moveTo(78,1);miniCtx.lineTo(78,117);miniCtx.stroke();
 if(player){
  for(const e of enemies){if(e.dead)continue;const x=2+e.x/WORLD_W*114,y=2+e.y/WORLD_H*114;miniCtx.fillStyle=e.color||"#e87891";miniCtx.fillRect(x-1,y-1,2,2)}
  for(const g of gems){const x=2+g.x/WORLD_W*114,y=2+g.y/WORLD_H*114;miniCtx.fillStyle=g.type==="blood"?"#c18aff":"#f0d77c";miniCtx.fillRect(x,y,1.5,1.5)}
  const px=2+player.x/WORLD_W*114,py=2+player.y/WORLD_H*114;
  miniCtx.fillStyle="#ffffff";miniCtx.fillRect(px-2,py-2,5,5);miniCtx.strokeStyle=selected==="suzune"?"#f1d56b":"#65e2ff";miniCtx.strokeRect(px-3,py-3,7,7);
 }
}
function draw(){
 ctx.fillStyle="#080d15";ctx.fillRect(0,0,W,H);
 const left=cameraX-100,right=cameraX+W+100,top=cameraY-100,bottom=cameraY+H+100;
 ctx.save();ctx.translate(-cameraX,-cameraY);
 drawTerrain();
 // Fields and attack zones.
 for(const f of fields){
  if(f.x+f.r<left||f.x-f.r>right||f.y+f.r<top||f.y-f.r>bottom)continue;
  const col=f.kind==="garden"?"#e5ca67":f.kind==="magma"?"#f07a3f":f.kind==="vine"?"#9fc878":f.kind==="static"?"#78dcff":f.kind==="timeSnare"?"#a899e8":f.kind==="voidRift"?"#9d76e8":"#a8dff4";
  ctx.fillStyle=col+"13";ctx.strokeStyle=col+"88";ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.rotation||elapsed);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;ctx.fillStyle=col+"a8";ctx.fillRect(Math.cos(a)*f.r*.82-2,Math.sin(a)*f.r*.82-2,4,4)}
  ctx.restore();
 }
 // Pickups.
 for(const g of gems){
  if(g.x<left||g.x>right||g.y<top||g.y>bottom)continue;
  const pulse=1+Math.sin(elapsed*5+g.phase)*.18;
  ctx.save();ctx.translate(g.x,g.y);ctx.rotate(Math.PI/4);
  ctx.fillStyle=g.type==="xp"?"#d65a83":"#ad79e8";ctx.fillRect(-4*pulse,-4*pulse,8*pulse,8*pulse);
  ctx.fillStyle="#fff1ed";ctx.fillRect(-1,-1,3,3);ctx.fillStyle="#ffffff66";ctx.fillRect(-3,-3,2,2);ctx.restore();
 }
 // Five field pickups: colored halo, dark casing, distinct pixel emblem.
 for(const item of stageItems){
  if(item.x<left||item.x>right||item.y<top||item.y>bottom)continue;
  const spec=STAGE_ITEM_TYPES[item.type],pulse=1+Math.sin(elapsed*4+item.phase)*.10,rare=item.type==="level5";
  ctx.save();ctx.translate(Math.round(item.x),Math.round(item.y));ctx.globalAlpha=rare?.28:.18;
  ctx.fillStyle=spec.color;ctx.beginPath();ctx.arc(0,0,(rare?25:19)*pulse,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  ctx.fillStyle="#080d18";ctx.fillRect(rare?-14:-10,rare?-14:-10,rare?28:20,rare?28:20);
  ctx.strokeStyle=spec.color;ctx.lineWidth=rare?3:2;ctx.strokeRect(rare?-13:-9,rare?-13:-9,rare?26:18,rare?26:18);
  ctx.fillStyle=spec.color;ctx.font=`bold ${rare?10:16}px system-ui`;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(spec.icon,0,1);
  ctx.restore();
 }
 // Boss telegraph zones: a visible warning pulse before each special attack.
 for(const hazard of bossHazards){
  const progress=clamp(1-Math.max(0,hazard.delay)/1.2,0,1),alpha=hazard.triggered?.16:.13+progress*.20;
  ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=hazard.color;ctx.beginPath();ctx.arc(hazard.x,hazard.y,hazard.r,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.85;ctx.strokeStyle=hazard.color;ctx.lineWidth=3;ctx.beginPath();ctx.arc(hazard.x,hazard.y,hazard.r*(1-progress*.24),0,Math.PI*2);ctx.stroke();ctx.restore();
 }
 // Projectiles have a core and a small trail.
 for(const b of bullets){
  if(b.x<left||b.x>right||b.y<top||b.y>bottom)continue;
  const angle=Math.atan2(b.vy,b.vx),len=Math.min(22,7+Math.hypot(b.vx,b.vy)*.025);
  ctx.save();ctx.translate(b.x,b.y);ctx.rotate(angle);
  ctx.globalAlpha=.12;ctx.fillStyle=b.color;ctx.beginPath();ctx.arc(0,0,b.r*3.4,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=.20;ctx.fillStyle=b.color;ctx.fillRect(-len*1.9,-b.r*2.1,len*2.2,b.r*4.2);
  ctx.globalAlpha=.48;ctx.fillStyle=b.color;ctx.fillRect(-len,-b.r*1.1,len+b.r,b.r*2.2);
  ctx.globalAlpha=1;ctx.fillStyle="#080b14";ctx.fillRect(-b.r*1.08,-b.r*1.08,b.r*2.16,b.r*2.16);
  ctx.fillStyle=b.color;ctx.fillRect(-b.r+1,-b.r+1,b.r*2-2,b.r*2-2);
  ctx.fillStyle="#ffffff";ctx.fillRect(-1.6,-1.6,3.2,3.2);
  ctx.restore();
 }
 // Enemy ranged attacks use a distinct warning-colored projectile.
 for(const shot of enemyShots){
  if(shot.x<left||shot.x>right||shot.y<top||shot.y>bottom)continue;
  ctx.globalAlpha=.24;ctx.fillStyle=shot.color;ctx.beginPath();ctx.arc(shot.x,shot.y,shot.r*2.4,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  ctx.fillStyle="#160d1a";ctx.fillRect(shot.x-shot.r-1,shot.y-shot.r-1,(shot.r+1)*2,(shot.r+1)*2);
  ctx.fillStyle=shot.color;ctx.fillRect(shot.x-shot.r,shot.y-shot.r,shot.r*2,shot.r*2);
  ctx.fillStyle="#fff4df";ctx.fillRect(shot.x-1,shot.y-1,2,2);
 }
 // Temporary attack beams are drawn separately from projectile sprites.
 for(const beam of beamEffects){
  const alpha=Math.max(0,beam.life/beam.max);ctx.lineCap="round";
  ctx.globalAlpha=alpha*.20;ctx.strokeStyle=beam.color;ctx.lineWidth=beam.width*3.2;ctx.beginPath();ctx.moveTo(beam.x1,beam.y1);ctx.lineTo(beam.x2,beam.y2);ctx.stroke();
  ctx.globalAlpha=alpha*.58;ctx.strokeStyle=beam.color;ctx.lineWidth=beam.width*1.55;ctx.beginPath();ctx.moveTo(beam.x1,beam.y1);ctx.lineTo(beam.x2,beam.y2);ctx.stroke();
  ctx.globalAlpha=alpha;ctx.strokeStyle="#f4fbff";ctx.lineWidth=Math.max(1,beam.width*.48);ctx.beginPath();ctx.moveTo(beam.x1,beam.y1);ctx.lineTo(beam.x2,beam.y2);ctx.stroke();ctx.globalAlpha=1;
 }
 // Sort the existing enemy list in place; avoid building temporary arrays/closures every frame.
 enemies.sort((a,b)=>a.y-b.y);
 if(player){
  for(const e of enemies){if(e.y<=player.y&&e.x>left&&e.x<right&&e.y>top&&e.y<bottom)drawEnemy(e)}
  drawPixelPlayer();drawSummonFollowers();
  for(const e of enemies){if(e.y>player.y&&e.x>left&&e.x<right&&e.y>top&&e.y<bottom)drawEnemy(e)}
 }else{
  for(const e of enemies){if(e.x>left&&e.x<right&&e.y>top&&e.y<bottom)drawEnemy(e)}
 }
 // Character signature effects and ordinary ability VFX.
 drawLightningEffects();drawVfx();
 // Particles and floating text.
 for(const p of particles){
  if(p.x<left||p.x>right||p.y<top||p.y>bottom)continue;
  const a=clamp(p.life/p.max,0,1),x=Math.round(p.x),y=Math.round(p.y),sz=p.size;
  ctx.globalAlpha=a;ctx.fillStyle=p.color;ctx.fillRect(x,y,sz,sz);
  if(sz>=3){ctx.globalAlpha=a*.62;ctx.fillRect(x+sz*.38,y-1,Math.max(1,sz*.28),sz+2);ctx.fillRect(x-1,y+sz*.38,sz+2,Math.max(1,sz*.28))}
  ctx.globalAlpha=1;
 }
 for(const f of floats){ctx.globalAlpha=clamp(f.life/f.max,0,1);ctx.fillStyle=f.color;ctx.font="bold 12px system-ui";ctx.textAlign="center";ctx.fillText(f.text,f.x,f.y);ctx.globalAlpha=1}
 if(player&&upgrades.shield){
  ctx.strokeStyle="#8be4ff99";ctx.lineWidth=2;ctx.beginPath();ctx.arc(player.x,player.y,player.r+12+Math.sin(elapsed*5)*2,0,Math.PI*2);ctx.stroke();
 }
 ctx.restore();
 drawMinimap();
 // Screen-space vignette only; no hit-triggered screen flash is drawn.
 if(vignetteCanvas)ctx.drawImage(vignetteCanvas,0,0,W,H);
 // Full-screen flashes are intentionally disabled for visual comfort. Local ability VFX remain enabled.
}

// ============================================================
// MODULE 04 / SYSTEM REGISTRY
// データと処理の境界。外部ファイルにせず、index.html内で独立管理。
const GAME_SYSTEMS=Object.freeze({
 camera:{get x(){return cameraX},get y(){return cameraY},worldWidth:()=>W*WORLD_CONFIG.columns,worldHeight:()=>H*WORLD_CONFIG.rows},
 character:{records:GAME_DATA.characters,draw:drawPixelPlayer},
 ability:{records:GAME_DATA.abilities,combos:GAME_DATA.combos,rank:rankOf,apply:applyAbility},
 enemy:{types:GAME_DATA.enemies,spawn:spawnEnemy,draw:drawEnemy},boss:{types:BOSS_TYPES,rewards:BOSS_REWARDS,spawn:spawnBoss},
 terrain:{config:GAME_DATA.world,draw:drawTerrain,minimap:drawMinimap},
 audio:{play:sfx,initialize:initAudio}
});

function finish(win){
 if(state==="result")return;releaseAllInputs();state="result";loopToken++;sfx(win?"combo":"damage");
 if(mode==="stage"&&!win)resetStageCampaign();
 show(ui.level,false);show(ui.bossReward,false);show(ui.stageShop,false);show(ui.stageSelect,false);show($("bossHud"),false);show(ui.pause,false);show(ui.book,false);show(ui.help,false);show($("titles"),false);show(ui.result);show($("miniMapWrap"),false);show(ui.joystick,false);show(ui.skill,false);show(ui.skillLabel,false);show(ui.mobileTip,false);show($("pauseBtn"),false);
 const time=mmss(elapsed),totalRanks=Object.values(abilityLevels).reduce((s,v)=>s+v,0),comboNames=COMBOS.filter(c=>activeCombos[c.id]).map(c=>c.name);
 lifetimeStats.runs++;lifetimeStats.kills+=killCount;lifetimeStats.bosses+=bossKillCount;
 lifetimeStats.bestSurvival=Math.max(lifetimeStats.bestSurvival,elapsed);
 if(mode==="survival"&&win)lifetimeStats.survivalClears++;
 lifetimeStats.evolutions+=Object.values(abilityLevels).filter(v=>v>=5).length;
 lifetimeStats.combos+=comboNames.length;
 newTitlesThisRun=evaluateTitleUnlocks();persistMeta();updateProfile();
 const key=mode+"_"+selected,old=bestRecords[key]||{time:0,kills:0};
 if(mode!=="stage"){bestRecords[key]={time:Math.max(old.time,elapsed),kills:Math.max(old.kills,killCount)};try{localStorage.setItem("bw_survival_records_v09",JSON.stringify(bestRecords))}catch(e){}}
 $("resultTitle").textContent=mode==="stage"?(win?"STAGE CLEAR":"ALL STAGE DATA PURGED"):(win?"SURVIVAL COMPLETE":"RECORD TERMINATED");
 $("resultStats").innerHTML=`<div class="stats-grid">
 <div class="stat-box"><small>生存時間</small><b>${time}</b></div><div class="stat-box"><small>撃破数</small><b>${killCount}</b></div>
 <div class="stat-box"><small>到達レベル</small><b>${level}</b></div><div class="stat-box"><small>取得能力 / 合計ランク</small><b>${Object.values(abilityLevels).filter(v=>v>0).length} / ${totalRanks}</b></div>
 </div><div class="control-note">SPECIAL COMBO：${comboNames.length?comboNames.join(" ／ "):"未発動"}<br>ボス討伐：${bossKillCount} ／ 進化能力：${Object.values(abilityLevels).filter(v=>v>=5).length}<br>称号コレクション：${TITLE_DEFS.filter(t=>unlockedTitles[t.id]).length} / ${TITLE_DEFS.length}<br>装備称号：${equippedTitle()?equippedTitle().name:"なし"}<br>${mode==="stage"?(win?`STAGE CLEAR：${stageCampaign.stage}　｜　所持ポイント：${stageCampaign.points}　｜　解放：${stageCampaign.unlockedStage}/${STAGE_MAX}`:"STAGE CAMPAIGN：進行・ポイント・購入品をすべて消去"):`BEST RECORD：${mmss(bestRecords[key].time)} ／ ${bestRecords[key].kills} KILLS`}</div>${newTitlesThisRun.length?`<div class="title-unlock-result">✦ NEW TITLE UNLOCKED<br>${newTitlesThisRun.map(t=>`「${t.name}」`).join(" ／ ")}</div>`:""}`;
}
function startGameLoop(){
 if(state!=="playing")return;
 const token=++loopToken;
 last=performance.now();
 requestAnimationFrame(t=>loop(t,token));
}

let runtimeErrorShown=false;
function loop(now,token){
 if(token!==loopToken||state!=="playing")return;
 const dt=Math.min(.034,Math.max(0,(now-last)/1000||0));last=now;
 elapsed+=dt;shake=Math.max(0,shake-dt*18);flash=Math.max(0,flash-dt);
 diagnosticFrames++;
 try{tickCombat(dt)}catch(error){
  diagnosticErrors++;
  console.error("BLOODWORLD simulation recovery:",error);
  releaseAllInputs();
  if(!runtimeErrorShown){toast("処理エラーを検知。画面を復旧しています");runtimeErrorShown=true}
 }
 // Keep rendering independent from simulation/HUD failures so the player never vanishes silently.
 try{draw()}catch(error){
  diagnosticErrors++;
  console.error("BLOODWORLD render recovery:",error);
  if(!runtimeErrorShown){toast("描画エラーを検知しました");runtimeErrorShown=true}
 }
 if(state==="playing"&&token===loopToken)requestAnimationFrame(t=>loop(t,token));
}
function pauseGame(){
 if(state!=="playing")return;releaseAllInputs();state="paused";loopToken++;sfx("pause");
 $("pauseTime").textContent=mmss(elapsed);$("pauseKills").textContent=killCount;$("pauseLevel").textContent=level;$("pauseAbilities").textContent=Object.values(abilityLevels).filter(v=>v>0).length;
 show(ui.pause);show($("pauseBtn"),false);
}
function resumeGame(){if(state!=="paused")return;state="playing";sfx("resume");show(ui.pause,false);show($("pauseBtn"));startGameLoop()}
function toTitle(){releaseAllInputs();loopToken++;state="menu";player=null;show(ui.menu);show(ui.stageSelect,false);show(ui.stageShop,false);show(ui.pause,false);show(ui.result,false);show(ui.level,false);show(ui.bossReward,false);show($("bossHud"),false);show(ui.book,false);show(ui.enemyBook,false);show(ui.help,false);show($("titles"),false);show(ui.hud,false);show(ui.peek,false);show(ui.combo,false);show($("miniMapWrap"),false);show(ui.joystick,false);show(ui.skill,false);show(ui.skillLabel,false);show(ui.mobileTip,false);show($("pauseBtn"),false);draw()}
$("startBtn").onclick=startGame;$("pauseBtn").onclick=pauseGame;$("resumeBtn").onclick=resumeGame;$("quitBtn").onclick=toTitle;$("retryBtn").onclick=startGame;$("titleBtn").onclick=toTitle;
$("skillBtn").onclick=useSkill;$("abilityPeek").onclick=()=>openBook(true);
$("soundBtn").onclick=()=>{initAudio();soundMuted=!soundMuted;$("soundBtn").textContent=soundMuted?"♫×":"♫";$("soundBtn").setAttribute("aria-label",soundMuted?"効果音をオン":"効果音をオフ");if(!soundMuted)sfx("ui")};

const joyEl=$("joystick"),stick=$("stick");
function setJoy(e){
 const r=joyEl.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
 const dx=e.clientX-cx,dy=e.clientY-cy,max=Math.max(1,r.width*.34),len=Math.hypot(dx,dy),scale=Math.min(1,max/(len||1));
 joy.x=Math.abs(dx*scale/max)<.07?0:dx*scale/max;joy.y=Math.abs(dy*scale/max)<.07?0:dy*scale/max;
 stick.style.transform=`translate(${dx*scale}px,${dy*scale}px)`;inputLastActive=performance.now();
}
function endJoy(e){if(!joyActive)return;if(e&&pointerId!==null&&e.pointerId!==undefined&&e.pointerId!==pointerId)return;releaseAllInputs()}
joyEl.addEventListener("pointerdown",e=>{
 if(state!=="playing"||joyActive)return;
 e.preventDefault();joyActive=true;pointerId=e.pointerId;
 try{joyEl.setPointerCapture(e.pointerId)}catch(err){console.warn("Pointer capture unavailable",err)}
 setJoy(e);
},{passive:false});
joyEl.addEventListener("pointermove",e=>{if(joyActive&&e.pointerId===pointerId){e.preventDefault();setJoy(e)}},{passive:false});
joyEl.addEventListener("pointerup",endJoy);joyEl.addEventListener("pointercancel",endJoy);joyEl.addEventListener("lostpointercapture",endJoy);
window.addEventListener("pointerup",e=>{if(joyActive&&e.pointerId===pointerId)endJoy(e)},{passive:true});
window.addEventListener("pointercancel",endJoy,{passive:true});
window.addEventListener("blur",releaseAllInputs);
document.addEventListener("visibilitychange",()=>{if(document.hidden)releaseAllInputs()});
const keyMap={ArrowLeft:"left",a:"left",A:"left",ArrowRight:"right",d:"right",D:"right",ArrowUp:"up",w:"up",W:"up",ArrowDown:"down",s:"down",S:"down"};
window.addEventListener("keydown",e=>{
 if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key))e.preventDefault();
 keys[keyMap[e.key]||e.key]=true;
 if((e.key===" "||e.code==="Space")&&state==="playing"&&!e.repeat)useSkill();
 if(e.key==="Escape"){if(state==="playing")pauseGame();else if(state==="paused")resumeGame()}
});
window.addEventListener("keyup",e=>{keys[keyMap[e.key]||e.key]=false});
$("abilityPeek").addEventListener("contextmenu",e=>e.preventDefault());
resize();updateProfile();draw();
window.BW_DIAGNOSTICS={
 version:"0.21",getState:()=>({state,mode,stageLevelResetsToOne:mode==="stage",enemyCodex:{discovered:Object.keys(discoveredEnemyIds).filter(id=>discoveredEnemyIds[id]),discoveredCount:Object.keys(discoveredEnemyIds).filter(id=>discoveredEnemyIds[id]).length,total:ENEMY_TYPES?Object.keys(ENEMY_TYPES).length+BOSS_TYPES.length+2:0},abilityState:{total:ABILITIES.length,owned:Object.keys(abilityLevels).filter(id=>abilityLevels[id]>0),ownedCount:Object.keys(abilityLevels).filter(id=>abilityLevels[id]>0).length,upgradeCount:Object.keys(upgrades).filter(id=>Number(upgrades[id])>0).length,comboCount:Object.keys(activeCombos).filter(id=>activeCombos[id]).length},playerStats:player?{damage:player.damage,speed:player.speed,rate:player.rate,maxHp:player.maxHp,maxBlood:player.maxBlood}:null,rareLevelItem:{chancePerSpawn:.0038,averageSpawnInterval:20.5,approxChanceInOneHour:1-Math.pow(1-.0038,Math.floor((3600-8)/20.5)),spawned:rareLevelItemSpawned},stageCampaign:{...stageCampaign,inventory:[...stageCampaign.inventory],bought:[...stageCampaign.bought]},stageBossSpawned,stageShopItems:STAGE_SHOP_ITEMS.map(x=>x.id),player:player?{x:player.x,y:player.y,hp:player.hp}:null,enemies:enemies.length,enemyShots:enemyShots.length,enemyTypesUnlocked:getUnlockedEnemyTypes().map(e=>e.id),endlessLevelUnlocks:mode==="endless"?Object.values(ENEMY_TYPES).map(def=>({id:def.id,requiredLevel:def.unlockStage?9+(def.unlockStage-1)*4:(def.unlockLevel||1)})):null,stage1RangedExcluded:mode==="stage"&&stageCampaign.stage===1?getUnlockedEnemyTypes().every(e=>e.behavior!=="ranged"):null,enemyTypeCounts:enemies.reduce((o,e)=>(o[e.type]=(o[e.type]||0)+1,o),{}),endlessEnemyTier:getEnemyScaling().tier,enemyScaling:getEnemyScaling(),enemyAttackCap:50,enemyAttackAtCurrentTime:enemyAttackDamage(34,1),enemyXpDrops:enemies.map(e=>({type:e.type,xp:e.xpValue,hp:e.maxHp})),pendingAbilityChoices,bossNextAt,bossSpawnCount,activeBoss:enemies.find(e=>e.boss&&!e.dead)?{id:enemies.find(e=>e.boss&&!e.dead).bossId,hp:enemies.find(e=>e.boss&&!e.dead).hp,maxHp:enemies.find(e=>e.boss&&!e.dead).maxHp,actions:enemies.find(e=>e.boss&&!e.dead).bossActions.map(a=>a.id)}:null,bossRewardsOwned:{...bossRewardOwned},spawnBatch:mode==="stage"?(stageCampaign.stage===1?Math.min(3,1+Math.floor(elapsed/300)):Math.min(5,1+Math.floor(elapsed/240)+Math.floor((stageCampaign.stage-1)/3))):Math.min(4,1+Math.floor(elapsed/180)),spawnInterval:mode==="stage"?(stageCampaign.stage===1?Math.max(.58,.98-elapsed*.00040):Math.max(.72,1.42-elapsed*.00075-(stageCampaign.stage-1)*.035)):Math.max(.30,(mode==="endless"?.94:1.05)-elapsed*.00060),stageBossAt:STAGE_BOSS_AT,bossTypeCount:BOSS_TYPES.length,bossActionCounts:BOSS_TYPES.map(b=>({id:b.id,count:b.actions.length})),unlockedStage:stageCampaign.unlockedStage,bullets:bullets.length,particles:particles.length,vfx:vfx.length,terrainCache:!!terrainCache,level,xp,xpNeed,xpNeedNextLevel:xpRequirementForLevel(level+1),elapsed,bossKillCount,evolvedAbilities:Object.keys(abilityLevels).filter(id=>abilityLevels[id]>=5),lifetimeStats:{...lifetimeStats},unlockedTitles:Object.keys(unlockedTitles).filter(id=>unlockedTitles[id]),frames:diagnosticFrames,errors:diagnosticErrors,rate:player?player.rate:null,attackTimer,upgradeStats:{multishot:upgrades.multishot||0,magnet:upgrades.magnet||0},abilities:ABILITIES.length,common:ABILITIES.filter(a=>a.owner==="all").length,combos:COMBOS.length}),
 selectModeForTest:m=>{mode=m;updateProfile();return mode},failRunForTest:()=>finish(false),openStageShopForTest:()=>{stageCampaign={stage:2,cleared:1,points:1,inventory:[],bought:[],shopOpen:true,carry:null};saveStageCampaign();openStageShop();return stageCampaign},buyStageItemForTest:id=>buyStageItem(id),start:()=>startGame(),openStageSelectForTest:()=>{mode="stage";openStageSelect();return document.querySelectorAll("#stageSelectList .stage-select-card:not(:disabled)").length},selectStageForTest:n=>selectStage(n),move:(x,y)=>{joy.x=clamp(x,-1,1);joy.y=clamp(y,-1,1)},pause:()=>pauseGame(),resume:()=>resumeGame(),choose:()=>{const b=document.querySelector(".upgrade-card");if(b)b.click()},forceLevelUp:()=>{if(state==="playing"){xp=xpNeed;levelUp()}},spawnStress:()=>{for(let i=0;i<500;i++)spawnEnemy();return enemies.length},setLevelForTest:n=>{level=Math.max(1,Math.floor(n));xpNeed=xpRequirementForLevel(level+1);return getUnlockedEnemyTypes().map(e=>e.id)},setStageForTest:n=>{mode="stage";stageCampaign={...stageCampaign,stage:Math.max(1,Math.min(10,Math.floor(n))),unlockedStage:10,shopOpen:false,inventory:[],bought:[],character:selected};if(!player)startSelectedStage();else{stage=stageCampaign.stage;elapsed=0;bossNextAt=STAGE_BOSS_AT;stageBossSpawned=false;enemies=[]}return stageCampaign.stage},setElapsedForTest:n=>{elapsed=Math.max(0,n);return getEnemyScaling()},clearEnemiesForTest:()=>{enemies=[];enemyShots=[];return true},clearGemsForTest:()=>{gems=[];return true},spawnEnemyTypeForTest:id=>{const e=spawnEnemy(false,id);if(e&&player){e.x=player.x+200;e.y=player.y;e.shotCooldown=.05;e.dashCooldown=.05;e.healCooldown=.05}return e?{type:e.type,xp:e.xpValue,hp:e.maxHp}:null},forceBossForTest:()=>spawnBoss()?true:false,forceStageBossTimerForTest:()=>{elapsed=STAGE_BOSS_AT;return {elapsed,bossAt:STAGE_BOSS_AT}},completeStageForTest:()=>{completeStage(null);return {state,stageCampaign:{...stageCampaign}}},damageBossForTest:v=>{const b=enemies.find(e=>e.boss&&!e.dead);if(!b)return false;hurtEnemy(b,Math.max(1,v||b.hp+1),"test");return true},triggerBossActionForTest:id=>{const b=enemies.find(e=>e.boss&&!e.dead);if(!b)return false;const action=b.bossActions.find(a=>a.id===id);if(!action)return false;const dx=player.x-b.x,dy=player.y-b.y,d=Math.hypot(dx,dy)||1;updateBossAction(b,action,dx,dy,d,dx/d,dy/d);return {id,shots:enemyShots.length,hazards:bossHazards.length,minions:enemies.filter(e=>!e.boss).length,dash:b.bossDashTime||0,gravity:b.gravityTime||0,hp:b.hp}},setXpForTest:v=>{xp=Math.max(0,v);return xp},getXpNeedForTest:()=>xpNeed,getXpRequirementForLevelForTest:n=>xpRequirementForLevel(n),getEnemyScalingForTest:()=>getEnemyScaling(),getEnemyAttackDamageForTest:(base=34,hard=1)=>enemyAttackDamage(base,hard),getUnlockedEnemyTypesForTest:()=>getUnlockedEnemyTypes().map(e=>e.id),renderCodexSpriteForTest:id=>{const r=getEnemyCodexRecord(id);return r?renderEnemyCodexSprite(r):null},spawnTypesForTest:()=>{const before=enemies.length;for(const d of getUnlockedEnemyTypes()){if(enemies.length<SIM_LIMITS.enemies){const e=spawnEnemy(false,d.id);if(e)e._testSpawn=true}}return enemies.slice(before).map(e=>e.type)},defeatEnemyForTest:id=>{const e=spawnEnemy(false,id);if(!e)return false;hurtEnemy(e,e.hp+100000,"test");return {id:e.type,discovered:!!discoveredEnemyIds[e.type],count:Object.keys(discoveredEnemyIds).filter(k=>discoveredEnemyIds[k]).length}},unlockEnemyForTest:id=>unlockEnemyCodex(id),openEnemyCodexForTest:()=>openEnemyCodex(false),triggerAbilityVfxForTest:id=>{abilityLevels[id]=Math.max(1,abilityLevels[id]||0);return activateAbilityVfx(id,player?.x||W/2,player?.y||H/2,0,1.25)},triggerComboVfxForTest:id=>{activeCombos[id]=true;return triggerComboVfx(id,player?.x||W/2,player?.y||H/2)},getAbilityVfxCountForTest:()=>vfx.length,grantAbilityForTest:id=>{const a=ABILITIES.find(x=>x.id===id);if(!a)return false;applyAbility(a);return {id,rank:rankOf(id),ownedCount:Object.keys(abilityLevels).filter(k=>abilityLevels[k]>0).length}},collectRareLevelItemForTest:()=>{if(!player)return false;rareLevelItemSpawned=true;const before={level,xp,xpNeed};collectStageItem({type:"level5"});return {before,after:{level,xp,xpNeed},xpAdded:xp-before.xp}},triggerBossActionForTest:id=>{const b=enemies.find(e=>e.boss&&!e.dead);if(!b)return false;const action=b.bossActions.find(a=>a.id===id);if(!action)return false;const dx=player.x-b.x,dy=player.y-b.y,d=Math.hypot(dx,dy)||1;updateBossAction(b,action,dx,dy,d,dx/d,dy/d);return {id,shots:enemyShots.length,hazards:bossHazards.length,minions:enemies.filter(e=>!e.boss).length,dash:b.bossDashTime||0,gravity:b.gravityTime||0,hp:b.hp}},release:()=>releaseAllInputs()
};
})();
