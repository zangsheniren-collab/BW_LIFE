window.BW_GAME_DATA=window.BW_GAME_DATA||{};
window.BW_GAME_DATA.bosses=Object.freeze([
 {id:"blood_monarch",name:"血冠王ヴァルグ",title:"CRIMSON SOVEREIGN",color:"#a52f58",light:"#ff9ab4",dark:"#321225",hp:1750,speed:45,damage:18,xp:180,radius:29,scale:2.42,art:"crown",actions:[
  {id:"fan",cooldown:5.2,initial:2.2,count:13,spread:1.35,speed:205,damageScale:.58},
  {id:"blood_rain",cooldown:9.2,initial:4.2,count:4,radius:58,delay:1.0,damageScale:.82},
  {id:"dash",cooldown:8.4,initial:5.2},
  {id:"summon",cooldown:13.5,initial:8.5,count:4},
  {id:"radial",cooldown:10.5,initial:7.0,count:18,speed:160,damageScale:.48}
 ]},
 {id:"thorn_matriarch",name:"棘庭の女王エルダ",title:"THORN GARDEN MATRIARCH",color:"#547d55",light:"#c5ee9e",dark:"#1c3027",hp:1900,speed:40,damage:17,xp:195,radius:30,scale:2.55,art:"thorn",actions:[
  {id:"thorn_ring",cooldown:6.5,initial:2.6,count:16},
  {id:"root_mark",cooldown:9.5,initial:5.0},
  {id:"regrowth",cooldown:14,initial:8.0},
  {id:"vine_lance",cooldown:7.5,initial:4.0},
  {id:"seed_burst",cooldown:11.5,initial:6.5,count:5,radius:52,delay:1.15,damageScale:.9}
 ]},
 {id:"thunder_judge",name:"雷獄の裁定者ゼグ",title:"THUNDER JUDGE",color:"#477eaa",light:"#a4edff",dark:"#172941",hp:1850,speed:54,damage:19,xp:205,radius:28,scale:2.38,art:"thunder",actions:[
  {id:"lightning_mark",cooldown:7,initial:2.0},
  {id:"chain_bolts",cooldown:5.8,initial:4.0},
  {id:"overcharge_dash",cooldown:9.4,initial:6.3},
  {id:"cross_strike",cooldown:10,initial:5.7},
  {id:"thunderstorm",cooldown:12,initial:8.0,count:5,radius:62,delay:.85,damageScale:1.0}
 ]},
 {id:"ruin_colossus",name:"廃都の巨躯グラヴ",title:"RUIN COLOSSUS",color:"#8b7158",light:"#e3c79a",dark:"#30251e",hp:2350,speed:29,damage:23,xp:235,radius:36,scale:2.9,art:"colossus",actions:[
  {id:"stomp",cooldown:7.2,initial:2.4},
  {id:"colossus_charge",cooldown:10.5,initial:5.0},
  {id:"rubble_burst",cooldown:8.5,initial:7.0},
  {id:"seismic_line",cooldown:11.5,initial:6.5},
  {id:"armor_burst",cooldown:14,initial:9.5}
 ]},
 {id:"void_devourer",name:"虚空喰らいネブラ",title:"NEBULA DEVOURER",color:"#67529b",light:"#d5b9ff",dark:"#211b3c",hp:2150,speed:48,damage:22,xp:255,radius:32,scale:2.68,art:"void",actions:[
  {id:"gravity_pull",cooldown:8.0,initial:2.8},
  {id:"phase_shift",cooldown:10.5,initial:5.8},
  {id:"void_volley",cooldown:6.2,initial:4.2},
  {id:"singularity",cooldown:12.5,initial:8.2},
  {id:"rift_burst",cooldown:9.2,initial:6.8}
 ]},
 {id:"glass_oracle",name:"玻璃眼の予言者ミラ",title:"PRISMATIC ORACLE",color:"#4b8791",light:"#b7f8ff",dark:"#142e3a",hp:1980,speed:43,damage:18,xp:250,radius:31,scale:2.62,art:"glass",actions:[
  {id:"shard_fan",cooldown:5.6,initial:2.2,count:15,spread:1.75,speed:235,damageScale:.52},
  {id:"mirror_split",cooldown:12.0,initial:6.4,count:3},
  {id:"prism_lance",cooldown:8.6,initial:4.5},
  {id:"crystal_mine",cooldown:10.5,initial:7.0,count:5,radius:49,delay:1.05,damageScale:.88},
  {id:"mirror_burst",cooldown:9.2,initial:5.8,count:20,speed:185,damageScale:.45}
 ]},
 {id:"abyss_leviathan",name:"海溝の主オルグ",title:"ABYSSAL LEVIATHAN",color:"#286d83",light:"#8ee9ed",dark:"#102834",hp:2250,speed:37,damage:21,xp:260,radius:35,scale:2.86,art:"abyss",actions:[
  {id:"tidal_wave",cooldown:8.2,initial:2.6,count:17,spread:1.8,speed:175,damageScale:.58},
  {id:"abyss_mine",cooldown:10.2,initial:5.4,count:4,radius:67,delay:1.25,damageScale:.92},
  {id:"tentacle_slam",cooldown:7.4,initial:4.0},
  {id:"ink_burst",cooldown:9.0,initial:6.5,count:22,speed:145,damageScale:.5},
  {id:"undertow",cooldown:13.5,initial:8.7}
 ]},
 {id:"clockwork_executioner",name:"刻装の断罪機クロノ",title:"CLOCKWORK EXECUTIONER",color:"#92774d",light:"#f3d18b",dark:"#342817",hp:2150,speed:46,damage:20,xp:265,radius:32,scale:2.7,art:"clock",actions:[
  {id:"gear_volley",cooldown:6.4,initial:2.3,count:12,spread:1.15,speed:230,damageScale:.56},
  {id:"pendulum_sweep",cooldown:8.7,initial:4.8},
  {id:"gear_swarm",cooldown:10.5,initial:6.5,count:16,speed:165,damageScale:.43},
  {id:"clock_mine",cooldown:11.2,initial:7.7,count:4,radius:58,delay:.95,damageScale:.9},
  {id:"piston_charge",cooldown:9.4,initial:5.7}
 ]},
 {id:"pale_choir",name:"白骸の聖歌隊長セレネ",title:"PALE CHOIR CONDUCTOR",color:"#8b829f",light:"#f2dfff",dark:"#29243c",hp:2280,speed:42,damage:22,xp:285,radius:33,scale:2.74,art:"choir",actions:[
  {id:"choir_blast",cooldown:7.0,initial:2.5,count:14,spread:1.45,speed:195,damageScale:.58},
  {id:"wailing_mark",cooldown:9.0,initial:4.6},
  {id:"chorus_echo",cooldown:12.2,initial:7.2,count:5,radius:53,delay:1.0,damageScale:.86},
  {id:"halo_sweep",cooldown:8.4,initial:5.4},
  {id:"requiem_rain",cooldown:13.2,initial:9.0,count:6,radius:46,delay:1.1,damageScale:.82}
 ]},
 {id:"mirror_rival",name:"鏡像の対抗者",title:"MIRROR RIVAL",color:"#b4a8d9",light:"#f2e7ff",dark:"#28243e",hp:2600,speed:48,damage:24,xp:420,radius:34,scale:2.95,art:"mirror",actions:[
  {id:"fan",cooldown:5.0,initial:1.8,count:15,spread:1.5,speed:225,damageScale:.62},
  {id:"phase_shift",cooldown:9.2,initial:4.0},
  {id:"cross_strike",cooldown:9.7,initial:6.0},
  {id:"summon",cooldown:12.5,initial:8.0,count:3},
  {id:"radial",cooldown:10.8,initial:7.3,count:20,speed:190,damageScale:.52}
 ]}
]);
window.BW_GAME_DATA.bossRewards=Object.freeze([
 {id:"crown_force",name:"血冠の覇気",icon:"♛",desc:"攻撃力を永続的に18%強化。重ねて取得可能。",kind:"damage"},
 {id:"chrono_drive",name:"時脈加速器",icon:"⌛",desc:"通常攻撃の間隔を永続的に12%短縮。重ねて取得可能。",kind:"rate"},
 {id:"immortal_core",name:"不滅の心核",icon:"✚",desc:"最大HPを45増加し、HPを同量回復。",kind:"hp"},
 {id:"blood_archive",name:"血晶の大記録庫",icon:"✧",desc:"通常攻撃の追加弾を1発獲得。重ねて取得可能。",kind:"multishot"},
 {id:"gravity_engine",name:"重力収束機関",icon:"◎",desc:"経験値結晶の吸引範囲を永続的に110拡大。",kind:"magnet"}
]);
