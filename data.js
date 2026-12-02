/* ONE LIFE - 血の時代を生きる | Prototype data pack
   All files are intentionally kept in the project root. */
(() => {
  'use strict';
  window.BLOOD_AGE_DATA = {
    version: '0.1.0-alpha',
    world: {
      startYear: 3015,
      startMonth: 6,
      startDay: 6,
      cataclysmDate: '3000年6月6日',
      intro: '人類が「血の飢え」に襲われてから十五年。食事の味は残っている。けれど、生命を支えるものはもう別の場所にある。魔力を含む血液や体液、そしてごくわずかな空気中の魔力。文明の名残が息づく三つの都市で、あなたの人生が始まる。',
      cities: [
        { id: 'kikyo', name: '祈京', reading: 'ききょう', alias: '飢京', description: 'かつて国最大の都。人の往来は多いが、街路には互いを測るような視線が絶えない。', danger: 3, economy: '交換市場・修理・情報', districts: [
          { id: 'kikyo_center', name: '旧中央街', description: '崩れた看板と、まだ灯る街灯。人々が集まる祈京の中心。', danger: 2, features: ['市場','休憩所','掲示板'] },
          { id: 'kikyo_market', name: '交換市場', description: '通貨ではなく、物と技術と約束が行き交う場所。', danger: 2, features: ['物々交換','仕事','噂'] },
          { id: 'kikyo_residential', name: '集合住宅区', description: '古い集合住宅が連なり、小さな共同生活圏ができている。', danger: 2, features: ['住居','住民','休息'] },
          { id: 'kikyo_station', name: '旧駅前', description: '列車は止まったまま。駅舎の一角は待ち合わせ場所になった。', danger: 3, features: ['移動','情報','探索'] },
          { id: 'kikyo_clinic', name: '診療所跡', description: '医療器具の一部が残る建物。今は手当てのできる人々が共同で使う。', danger: 2, features: ['手当て','休息','仕事'] },
          { id: 'kikyo_rooftop', name: '屋上菜園群', description: '食べても飢えは癒えない。それでも味や気分を求めて作物を育てる人はいる。', danger: 1, features: ['食事','交流','採集'] }
        ]},
        { id: 'hikawa', name: '緋川', reading: 'ひかわ', alias: '港町', description: '祈京に隣接する港町。海と古い倉庫を利用した交換網が、今も街を支えている。', danger: 2, economy: '漁業・港湾・貿易品', districts: [
          { id: 'hikawa_port', name: '旧港湾', description: '動かない船と、使われ続ける桟橋。海風が塩の匂いを運ぶ。', danger: 2, features: ['港仕事','移動','噂'] },
          { id: 'hikawa_market', name: '魚市場跡', description: '魚や保存食、道具の交換が盛んな広場。', danger: 1, features: ['交換市場','食事','仕事'] },
          { id: 'hikawa_warehouse', name: '倉庫街', description: '古い倉庫を拠点にする運び屋や修理屋が多い。', danger: 3, features: ['仕事','探索','修理'] },
          { id: 'hikawa_lighthouse', name: '灯台丘', description: '港を見渡せる丘。静かな時間を過ごす人もいる。', danger: 1, features: ['休息','交流','景色'] },
          { id: 'hikawa_residential', name: '潮風居住区', description: '海沿いの家々。比較的まとまった住民共同体がある。', danger: 1, features: ['住居','住民','休息'] },
          { id: 'hikawa_shipyard', name: '造船所跡', description: '新しい船を造る設備は失われたが、修理に使える資材は残る。', danger: 3, features: ['修理','仕事','探索'] }
        ]},
        { id: 'shikka', name: '漆花', reading: 'しっか', alias: '水没地下街', description: '地下道と地下街が発達していた都市。排水設備の停止で、地下の半分ほどが水に沈んだ。', danger: 4, economy: '回収品・地下資材・古物', districts: [
          { id: 'shikka_surface', name: '地上商店街', description: '地上部分には小さな店と住居が残る。', danger: 2, features: ['交換市場','仕事','住民'] },
          { id: 'shikka_entrance', name: '地下入口広場', description: '地下へ向かう人々が情報を交換する場所。', danger: 3, features: ['探索','噂','移動'] },
          { id: 'shikka_arcade', name: '乾いた地下街', description: '浸水を免れた区画。古い店舗の名残が並んでいる。', danger: 3, features: ['探索','回収品','休息'] },
          { id: 'shikka_flooded', name: '浸水区画の縁', description: '水没した地下街の境界。奥へ進むには準備と判断が必要。', danger: 5, features: ['危険区域','探索'] },
          { id: 'shikka_shelter', name: '共同避難所', description: '避難者たちが維持する共同生活の拠点。', danger: 1, features: ['休息','交流','住民'] },
          { id: 'shikka_tunnel', name: '旧連絡通路', description: '都市の各区画をつないでいた地下通路。通れる場所は限られる。', danger: 4, features: ['移動','探索','噂'] }
        ]}
      ],
      ranks: [
        { id: 'slave', name: 'スレイブ', description: '最も非力な階級。戦闘能力を一切持たず、上位ランクに支配されて血を捧げることを求められる。能力があっても、戦闘ではなく感知・記録・生活補助などに限られる。', weight: 72 },
        { id: 'civil', name: 'シビル', description: '人口の大半を占める階級。単独ではドミナントに及ばないが、複数人が能力と役割を連携させれば対抗しうる。対抗組織を作る者も多い。', weight: 26 },
        { id: 'dominant', name: 'ドミナント', description: '一人でシビル三人を上回るほどの力を持つ少数者。身体能力は常人を大きく超えるのではなく、能力の威力・制御・応用が脅威となる。小規模組織の長になることもある。', weight: 1.8 },
        { id: 'lord', name: 'ロード', description: '最上位の存在。多数のスレイブを従え、多くのシビルやドミナントをねじ伏せうる。身体能力だけでなく、能力の規模・精度・魔力運用が圧倒的な脅威となる。孤独に生きる者もいる。', weight: 0.2 }
      ],
      backgrounds: [
        { id: 'ordinary', name: '一般家庭', description: '小さな共同生活圏で暮らしてきた。', effects: { supplies: 2, health: 0 } },
        { id: 'poor', name: '困窮家庭', description: '物資に余裕はなかったが、工夫して暮らす術を知っている。', effects: { supplies: 1, barter: 2 } },
        { id: 'orphan', name: '孤児', description: '幼い頃から自分で生活を整えてきた。', effects: { supplies: 1, caution: 2 } },
        { id: 'craft', name: '職人の家', description: '修理や道具の扱いを身近に見て育った。', effects: { supplies: 2, craft: 2 } },
        { id: 'community', name: '共同体育ち', description: '助け合いを重んじる集団で育った。', effects: { supplies: 3, social: 2 } }
      ],
      abilityTypes: [
        { id: 'body', name: '身体強化', description: '身体の動きや感覚を補助する系統。' },
        { id: 'matter', name: '物質操作', description: '身近な物質に小さく干渉する系統。' },
        { id: 'energy', name: 'エネルギー', description: '熱や光などの現象に干渉する系統。' },
        { id: 'mind', name: '精神干渉', description: '感情や集中に微細な影響を与える系統。' },
        { id: 'sense', name: '感覚系', description: '遠くの音や微かな変化を捉える系統。' },
        { id: 'space', name: '空間干渉', description: '距離や位置にごく限定的な作用を及ぼす希少系統。' },
        { id: 'special', name: '特殊系', description: '既存分類に当てはまりにくい個別の性質。' }
      ],
      abilities: [
        { id: 'keen_ear', name: '微音聴取', type: 'sense', description: '周囲の小さな音を拾いやすい。探索で情報を得ることがある。', cost: 2, power: 1, growth: 1.3 },
        { id: 'steady_hands', name: '精密動作', type: 'body', description: '細かな作業で手元が安定する。修理や仕事に向く。', cost: 3, power: 1, growth: 1.2 },
        { id: 'warm_glow', name: '微光', type: 'energy', description: '手元に小さな光を灯す。暗所で落ち着いて行動できる。', cost: 4, power: 1, growth: 1.1 },
        { id: 'soft_touch', name: '柔質化', type: 'matter', description: '小さな物の硬さを一時的に和らげる。', cost: 5, power: 2, growth: 1.1 },
        { id: 'calm_voice', name: '静穏の声', type: 'mind', description: '声を通じて相手の緊張を和らげやすい。', cost: 4, power: 1, growth: 1.2 },
        { id: 'long_step', name: '軽歩', type: 'body', description: '移動時の疲労を少し抑える。', cost: 4, power: 2, growth: 1.2 },
        { id: 'trace_memory', name: '残響記憶', type: 'special', description: '一度見聞きした情報を細部まで思い出しやすい。', cost: 3, power: 1, growth: 1.4 },
        { id: 'air_sense', name: '気流感知', type: 'sense', description: '空気の流れと微細な魔力の偏りを感じる。', cost: 3, power: 1, growth: 1.3 },
        { id: 'minor_shift', name: '微小転位', type: 'space', description: '手の届く範囲の小物の位置をわずかにずらす。', cost: 9, power: 3, growth: 0.9 },
        { id: 'heat_thread', name: '熱糸', type: 'energy', description: '細い熱の筋を短時間だけ生み出す。', cost: 8, power: 3, growth: 1.0 },
        { id: 'root_hold', name: '定着', type: 'matter', description: '小さな物が動きにくくなるよう一時的に作用する。', cost: 7, power: 2, growth: 1.0 },
        { id: 'pulse_read', name: '気配読み', type: 'mind', description: '相手の緊張や迷いに気づきやすい。', cost: 6, power: 2, growth: 1.2 },
        { id: 'quiet_field', name: '静音域', type: 'special', description: '狭い範囲の物音を弱める。', cost: 10, power: 3, growth: 0.9 },
        { id: 'surface_walk', name: '水面歩', type: 'body', description: '短時間だけ足元の安定性を高める。', cost: 8, power: 2, growth: 1.0 },
        { id: 'air_breath', name: '息喰い', type: 'special', description: '空気中の魔力だけで生命維持に必要な魔力を補える特殊体質。能力使用分は別途必要。', cost: 0, power: 0, growth: 0.5, innate: true }
      ],
      items: [
        { id: 'sealed_reserve', name: '封入魔力パック', category: '生活物資', description: '共同体で管理される、魔力を含む保存供給品。', value: 5, magic: 24, stack: true },
        { id: 'simple_meal', name: '簡素な食事', category: '食料', description: '味や満足感を得るための食事。魔力飢餓は満たさない。', value: 2, magic: 0, stack: true },
        { id: 'clean_water', name: '浄水ボトル', category: '生活物資', description: '飲用に適した水。', value: 2, magic: 0, stack: true },
        { id: 'cloth', name: '丈夫な布', category: '素材', description: '補修や交換に使える布。', value: 3, magic: 0, stack: true },
        { id: 'scrap_metal', name: '金属片', category: '素材', description: '小さな修理に使える金属片。', value: 4, magic: 0, stack: true },
        { id: 'herb', name: '乾燥薬草', category: '素材', description: '手当てや保存に使われる薬草。', value: 3, magic: 0, stack: true },
        { id: 'toolkit', name: '簡易工具', category: '道具', description: '軽作業用の工具一式。', value: 10, magic: 0, stack: false },
        { id: 'notebook', name: '記録帳', category: '道具', description: '見聞きしたことを書き留める帳面。', value: 4, magic: 0, stack: false },
        { id: 'warm_coat', name: '防寒外套', category: '衣類', description: '冷えや風をしのぐ外套。', value: 8, magic: 0, stack: false },
        { id: 'battery', name: '小型蓄電池', category: '素材', description: '古い機器の補修に使われる。', value: 9, magic: 0, stack: true },
        { id: 'map_fragment', name: '古地図の断片', category: '情報', description: '古い街区の位置が記された紙片。', value: 6, magic: 0, stack: true },
        { id: 'sweet_candy', name: '甘味菓子', category: '食料', description: '甘い香りのする小さな菓子。魔力は含まない。', value: 3, magic: 0, stack: true }
      ],
      professions: [
        { id: 'repair', name: '修理手伝い', description: '道具や設備の簡単な補修を手伝う。', reward: { scrap_metal: 1, cloth: 1 }, stat: 'craft' },
        { id: 'porter', name: '運搬手伝い', description: '荷物を運び、交換市場の流れを支える。', reward: { simple_meal: 1, clean_water: 1 }, stat: 'strength' },
        { id: 'archive', name: '記録整理', description: '古い帳面や掲示物を分類する。', reward: { notebook: 1, map_fragment: 1 }, stat: 'focus' },
        { id: 'gardener', name: '屋上菜園の手伝い', description: '作物の世話や道具の片付けをする。', reward: { simple_meal: 2, herb: 1 }, stat: 'care' },
        { id: 'lookout', name: '見回り補助', description: '共同体の周辺を確認し、異変を伝える。', reward: { clean_water: 1, cloth: 1 }, stat: 'perception' },
        { id: 'dock', name: '港の仕分け', description: '港に届いた物資の仕分けを手伝う。', reward: { simple_meal: 1, scrap_metal: 1 }, stat: 'strength' }
      ],
      npcs: [
        { id: 'nagi', name: '凪', age: 22, gender: '女性', rank: 'civil', city: 'kikyo', district: 'kikyo_market', job: '交換市場の世話役', personality: '現実的で面倒見がよい', goal: '市場の秩序を守る', bio: '交換市場の取りまとめをしている。言葉は少し厳しいが、困っている人を放っておけない。', affinity: 4, trust: 2, caution: 1, fear: 0, likes: ['約束を守る人','記録'], schedule: '昼は市場、夕方は共同住宅へ戻る。', important: true },
        { id: 'itsuki', name: '樹', age: 19, gender: '男性', rank: 'slave', city: 'kikyo', district: 'kikyo_residential', job: '修理見習い', personality: '慎重で観察好き', goal: '古い道具を直せるようになる', bio: '壊れた機器を拾っては、時間をかけて直している。', affinity: 1, trust: 1, caution: 3, fear: 0, likes: ['道具','静かな場所'], schedule: '午前は修理、夜は記録をつける。', important: true },
        { id: 'suzu', name: '鈴', age: 17, gender: '女性', rank: 'civil', city: 'hikawa', district: 'hikawa_lighthouse', job: '港の案内', personality: '好奇心旺盛で朗らか', goal: '知らない街を見て回る', bio: '港のことなら何でも知っていると自称する。', affinity: 2, trust: 1, caution: 1, fear: 0, likes: ['海','新しい話'], schedule: '昼は港、夕方は灯台丘にいることが多い。', important: true },
        { id: 'ren', name: '蓮', age: 28, gender: '男性', rank: 'civil', city: 'hikawa', district: 'hikawa_warehouse', job: '倉庫管理', personality: '寡黙で公平', goal: '倉庫の物資を長く保たせる', bio: '交換品の管理を任されている。曖昧な約束を嫌う。', affinity: 0, trust: 1, caution: 2, fear: 0, likes: ['正確さ','働く人'], schedule: '朝から倉庫、夜は早めに休む。', important: true },
        { id: 'kohaku', name: '琥珀', age: 24, gender: '女性', rank: 'civil', city: 'shikka', district: 'shikka_shelter', job: '避難所の世話係', personality: '穏やかで芯が強い', goal: '避難所の居場所を守る', bio: '人の話を聞くのが得意。必要なときははっきり意見を言う。', affinity: 3, trust: 2, caution: 1, fear: 0, likes: ['助け合い','温かい食事'], schedule: '朝から避難所、午後は地上商店街へ。', important: true },
        { id: 'iori', name: '庵', age: 35, gender: '男性', rank: 'dominant', city: 'shikka', district: 'shikka_entrance', job: '地下区画の案内人', personality: '警戒心が強く、知識豊富', goal: '危険区域の変化を記録する', bio: '地下の通路に詳しい。無理な探索を勧めることはない。', affinity: -1, trust: 0, caution: 4, fear: 0, likes: ['準備','慎重な判断'], schedule: '昼は地下入口、夜は地上で休む。', important: true }
      ],
      events: [
        { id: 'first_morning', title: '新しい朝', text: '窓の外から、遠くの生活音が聞こえる。街はまだ壊れたまま。それでも、人々は今日の暮らしを始めている。', choices: [{ label: '窓を開けて空気を確かめる', effect: 'calm' }, { label: '今日の予定を書き出す', effect: 'focus' }] },
        { id: 'market_rumor', title: '市場の噂', text: '交換市場で「緋川から珍しい保存物資が届いた」という話を聞いた。真偽はまだわからない。', choices: [{ label: '噂を記録する', effect: 'record' }, { label: '詳しい人を探す', effect: 'social' }] },
        { id: 'quiet_evening', title: '静かな夕暮れ', text: '街の明かりが一つ、また一つと灯る。誰かの笑い声が、建物の間を通り抜けた。', choices: [{ label: '少し休む', effect: 'rest' }, { label: '近くの人に挨拶する', effect: 'social' }] },
        { id: 'lost_package', title: '落とし物', text: '道の端に小さな包みが落ちている。持ち主を探すための目印が添えられていた。', choices: [{ label: '掲示板に届ける', effect: 'kind' }, { label: '周囲に持ち主を尋ねる', effect: 'social' }] },
        { id: 'air_current', title: '空気の偏り', text: 'ふと、空気の流れに混じる魔力の濃淡が気になった。いつもより少しだけ吸収しやすい気がする。', choices: [{ label: '深呼吸して落ち着く', effect: 'magic' }, { label: '気づきを記録する', effect: 'record' }] },
        { id: 'old_notice', title: '古い掲示', text: '壁に残された古い告知を見つけた。崩壊前の催し物について書かれている。', choices: [{ label: '内容を読んでみる', effect: 'focus' }, { label: '記録帳に写す', effect: 'record' }] },
        { id: 'neighbor_offer', title: '小さな手伝い', text: '近所の住民から、短い手伝いを頼まれた。大きな報酬ではないが、関係を築くきっかけになりそうだ。', choices: [{ label: '手伝う', effect: 'kind' }, { label: '今日は断る', effect: 'neutral' }] },
        { id: 'supply_check', title: '物資の確認', text: '共同体の保管庫で、物資の数を確認する時間になった。', choices: [{ label: '一緒に数える', effect: 'kind' }, { label: '自分の備蓄を確認する', effect: 'record' }] },
        { id: 'old_radio', title: '沈黙した無線機', text: '古い無線機が棚の上に置かれている。電源は入らないが、誰かが丁寧に手入れをしていたようだ。', choices: [{ label: '状態を記録する', effect: 'record' }, { label: '詳しい人に尋ねる', effect: 'social' }] },
        { id: 'shared_meal', title: '分け合う食事', text: '共同住宅の一角で、住民たちが簡素な食事を分け合っている。', choices: [{ label: '一緒に食べる', effect: 'calm' }, { label: '片付けを手伝う', effect: 'kind' }] },
        { id: 'market_argument', title: '交換条件の食い違い', text: '交換所で、品物の価値について意見が食い違っている。周囲の人々も様子を見ている。', choices: [{ label: '双方の話を聞く', effect: 'social' }, { label: '記録係に任せる', effect: 'neutral' }] },
        { id: 'roof_wind', title: '屋上を渡る風', text: '屋上に出ると、街の向こうから風が吹いてきた。遠くの建物の輪郭が少し霞んで見える。', choices: [{ label: '景色を眺める', effect: 'calm' }, { label: '風の様子を記録する', effect: 'record' }] },
        { id: 'broken_sign', title: '壊れた案内板', text: '地区の案内板が傾いている。道に迷う人が出る前に、直したほうがよさそうだ。', choices: [{ label: '直すのを手伝う', effect: 'kind' }, { label: '場所を記録して伝える', effect: 'record' }] },
        { id: 'stranger_question', title: '見知らぬ訪問者', text: 'この地区に不慣れな訪問者が、交換所の場所を探している。', choices: [{ label: '道を教える', effect: 'kind' }, { label: '掲示板を案内する', effect: 'social' }] },
        { id: 'quiet_library', title: '静かな書棚', text: '古い建物の隅に、少しだけ本が残っている。背表紙には崩壊前の題名が並ぶ。', choices: [{ label: '一冊を読んでみる', effect: 'focus' }, { label: '本の一覧を記録する', effect: 'record' }] },
        { id: 'water_schedule', title: '水の配分表', text: '共同体の水の配分表が更新されている。今週は少し余裕があるらしい。', choices: [{ label: '配分の確認を手伝う', effect: 'kind' }, { label: '自分の備蓄を確認する', effect: 'record' }] },
        { id: 'distant_lights', title: '遠くの明かり', text: '夜の向こうに、小さな明かりがいくつか見えた。別の地区でも誰かが生活を続けている。', choices: [{ label: 'しばらく眺める', effect: 'calm' }, { label: '方角を記録する', effect: 'record' }] },
        { id: 'repair_request', title: '修理の相談', text: '住民が、古い生活道具の修理について相談している。すぐに直るものではないが、知恵を出し合えそうだ。', choices: [{ label: '一緒に考える', effect: 'social' }, { label: '手伝える人を探す', effect: 'kind' }] },
        { id: 'lost_child_note', title: '伝言の紙片', text: '掲示板に、家族への短い伝言が貼られている。誰かが探している相手に届くことを願っているようだ。', choices: [{ label: '目につく場所に貼り直す', effect: 'kind' }, { label: '内容を記録する', effect: 'record' }] },
        { id: 'windy_harbor', title: '港の強い風', text: '緋川の港では風が強く、荷の受け渡しが少し遅れている。人々は慌てずに順番を調整している。', choices: [{ label: '荷の整理を手伝う', effect: 'kind' }, { label: '港の様子を見ておく', effect: 'focus' }] },
        { id: 'warehouse_label', title: '倉庫の古いラベル', text: '倉庫の棚に、昔の輸送先が書かれたラベルが残っている。今は使われていない地名もある。', choices: [{ label: 'ラベルを写し取る', effect: 'record' }, { label: '管理人に尋ねる', effect: 'social' }] },
        { id: 'underground_echo', title: '地下からの反響', text: '漆花の地下入口で、遠くから水音のような反響が聞こえた。立ち入らずとも、地下の状態が変わっているのかもしれない。', choices: [{ label: '安全な場所から記録する', effect: 'record' }, { label: '案内人に確認する', effect: 'social' }] },
        { id: 'shelter_cleaning', title: '避難所の掃除', text: '避難所の共有スペースを掃除する人手が足りない。短い時間でも助けになる。', choices: [{ label: '掃除を手伝う', effect: 'kind' }, { label: '別の人を探す', effect: 'social' }] },
        { id: 'small_garden', title: '小さな芽', text: '屋上の容器から、小さな芽が顔を出している。食料としてはわずかでも、育つ様子は人々を元気づける。', choices: [{ label: '水やりを手伝う', effect: 'kind' }, { label: '成長を記録する', effect: 'record' }] },
        { id: 'old_calendar', title: '古い暦', text: '壁の裏から、崩壊前の暦が見つかった。そこには、今では祝われなくなった行事が記されている。', choices: [{ label: '日付を確かめる', effect: 'focus' }, { label: '誰かと話題にする', effect: 'social' }] },
        { id: 'trade_advice', title: '交換の助言', text: '旅人が、この街で価値の高い品について教えてくれた。地域によって需要は異なるらしい。', choices: [{ label: '詳しく聞く', effect: 'social' }, { label: '覚え書きを作る', effect: 'record' }] },
        { id: 'evening_song', title: '小さな歌声', text: '夕方、誰かが古い歌を口ずさんでいる。歌詞を知らなくても、聞き覚えのある旋律だ。', choices: [{ label: '静かに聞く', effect: 'calm' }, { label: '話しかけてみる', effect: 'social' }] },
        { id: 'clinic_queue', title: '診療所の順番', text: '診療所跡の前に、相談を待つ人たちが並んでいる。手当てをできる人は限られている。', choices: [{ label: '順番の整理を手伝う', effect: 'kind' }, { label: '案内を記録する', effect: 'record' }] },
        { id: 'street_map', title: '街路の変化', text: '以前は通れた道が、荷物や崩れた設備で狭くなっている。街は少しずつ姿を変えている。', choices: [{ label: '新しい道順を記録する', effect: 'record' }, { label: '周囲の人に知らせる', effect: 'social' }] },
        { id: 'shared_tools', title: '共有工具', text: '共同体の工具箱が整理されている。使った人が元の場所へ戻す習慣が根づいてきた。', choices: [{ label: '整理を手伝う', effect: 'kind' }, { label: '使い方を確認する', effect: 'focus' }] },
        { id: 'rain_shelter', title: '雨宿り', text: '雨が降り始め、何人かが同じ軒下に集まった。短い会話が自然に始まる。', choices: [{ label: '一緒に雨宿りする', effect: 'social' }, { label: '雨音を聞いて休む', effect: 'calm' }] },
        { id: 'new_arrival', title: '新しい住民', text: '別の地区から移ってきた人がいる。街の暮らしに慣れるまで、少し時間がかかりそうだ。', choices: [{ label: '地区を案内する', effect: 'kind' }, { label: '街の情報を交換する', effect: 'social' }] }
      ]
    }
  };
  const D = window.BLOOD_AGE_DATA;
  // α版コンテンツ拡張：生活品48種、能力45種、職業18種、地区固有イベント180種を追加。
  {
    const extraItems = [
      ['utility_cord','丈夫な細紐','素材','結束や簡単な補修に使える。',2,true],
      ['repair_wire','補修用配線','素材','古い照明や小型機器の修理に使う。',5,true],
      ['ceramic_filter','陶製フィルター','生活物資','水を扱う設備の手入れに使う。',6,true],
      ['spare_bulb','予備電球','素材','まだ使える古い電球。',4,true],
      ['field_notes','調査メモ','情報','街区の変化が簡潔に記されている。',5,true],
      ['old_manual','旧式の説明書','情報','崩壊前の生活機器の扱いが記されている。',7,false],
      ['preserved_fruit','保存果実','食料','甘酸っぱい味が残る保存食。魔力は含まない。',4,true],
      ['dry_bread','乾燥パン','食料','硬めだが保存のきく食料。魔力は含まない。',2,true],
      ['herbal_tea','薬草茶','飲料','香りの強い温かな飲み物。魔力は含まない。',3,true],
      ['salt_pack','小袋の塩','食料','食材の味を整えるための塩。',2,true],
      ['grain_bag','穀物袋','食料','共同体で分けられる穀物。',5,true],
      ['dried_fish','干し魚','食料','緋川でよく交換される保存食。魔力は含まない。',5,true],
      ['cloth_roll','布地の巻物','素材','衣類や寝具の補修に使う。',6,true],
      ['leather_strip','革紐','素材','道具の持ち手や留め具に使える。',4,true],
      ['wood_piece','木材片','素材','簡単な棚や道具の補修に使う。',3,true],
      ['glass_piece','厚ガラス片','素材','窓や小型容器の補修に向く。',5,true],
      ['copper_coil','銅線コイル','素材','電気設備の軽い補修に使える。',8,true],
      ['small_gear','小型歯車','素材','旧式機器の内部部品。',7,true],
      ['spring_set','ばねの詰め合わせ','素材','機械仕掛けの道具に使う部品。',6,true],
      ['fastener_box','留め具の箱','素材','釘やねじなどの小さな部品。',5,true],
      ['tool_oil','工具用油','道具','古い工具の手入れに使う。',4,true],
      ['hand_lamp','手持ち灯','道具','暗い場所を照らす小型の灯り。',9,false],
      ['work_gloves','作業手袋','衣類','手元を保護する丈夫な手袋。',6,false],
      ['rain_cape','雨除け外套','衣類','雨風をしのぐための簡易外套。',7,false],
      ['sleeping_mat','簡易寝具','生活用品','床の冷たさを和らげる敷物。',8,false],
      ['storage_case','小型収納箱','道具','道具や記録品をまとめて保管できる。',7,false],
      ['water_container','水容器','生活用品','浄水を運ぶための容器。',4,false],
      ['soap_piece','石鹸片','衛生用品','身の回りを清潔に保つための石鹸。',3,true],
      ['clean_bandage','清潔な包帯','衛生用品','手当てに使う清潔な布。',5,true],
      ['warm_blanket','毛布','衣類','休息時に身体を温める。',8,false],
      ['small_mirror','小さな鏡','道具','身だしなみや道具の確認に使う。',4,false],
      ['chalk_bundle','チョーク束','道具','道や設備に目印を残せる。',2,true],
      ['ink_bottle','インク瓶','道具','記録や地図の書き込みに使う。',4,true],
      ['paper_bundle','紙束','素材','記録や掲示に使う紙。',5,true],
      ['route_map','街区案内図','情報','複数の街区をつなぐ道順が記されている。',9,false],
      ['harbor_manifest','港湾記録','情報','緋川の荷の出入りをまとめた古い記録。',8,false],
      ['tunnel_sketch','地下通路の見取図','情報','漆花の一部通路を描いた手書き図。',10,false],
      ['community_ledger','共同体の台帳','情報','物資と役割の記録がまとめられている。',8,false],
      ['weather_log','気象記録','情報','風や雨の変化を長期的に記録した帳面。',7,false],
      ['music_box','古い小箱','装飾品','小さな旋律を奏でる古い品。',12,false],
      ['ceramic_cup','陶器のカップ','生活用品','欠けの少ない丈夫なカップ。',4,false],
      ['tea_set','茶器の一部','生活用品','温かな飲み物を楽しむための道具。',9,false],
      ['woven_basket','編みかご','道具','小さな物資を運ぶかご。',5,false],
      ['fishing_line','釣り糸','素材','緋川の港で交換される細い糸。',4,true],
      ['net_piece','網の補修布','素材','漁具の補修に使う。',6,true],
      ['shell_button','貝のボタン','装飾品','古い衣服から外された小さな飾り。',2,true],
      ['polished_stone','磨かれた石','装飾品','手の中で滑らかな感触の小石。',3,true],
      ['archive_key','保管庫の鍵','情報','古い保管棚の鍵。対応する場所は限られる。',11,false]
    ].map(([id,name,category,description,value,stack])=>({id,name,category,description,value,magic:0,stack}));
    D.world.items.push(...extraItems);

    const extraAbilities = [
      ['balanced_step','均衡歩','body','狭い足場でも姿勢を保ちやすい。',4,1,1.2],
      ['swift_recovery','回復呼吸','body','短い休息で疲労を整えやすくする。',7,2,1.1],
      ['quiet_stride','静歩','body','移動時の足音を小さく抑える。',6,2,1.0],
      ['fine_control','精密制御','body','細かな動作を安定させる。',5,1,1.3],
      ['steady_balance','重心調整','body','荷物を持ったときの姿勢が安定する。',6,1,1.2],
      ['long_breath','長息','body','呼吸を整え、長時間の作業に集中する。',5,1,1.2],
      ['soft_landing','柔着地','body','段差を下りる際の衝撃を和らげる。',7,2,1.0],
      ['stone_soften','石質調整','matter','小さな石の表面を一時的に柔らかくする。',8,2,1.0],
      ['thread_weave','糸編み','matter','細い素材を一時的に絡み合わせる。',7,2,1.1],
      ['surface_smooth','表面平滑','matter','小さな範囲の凹凸をならす。',6,1,1.2],
      ['dust_gather','塵集め','matter','周囲の軽い塵を一か所へ集める。',5,1,1.2],
      ['paper_fold','紙折り','matter','紙の形を一時的に整えやすくする。',4,1,1.3],
      ['wood_resonance','木鳴り','matter','木材の内部状態を音で確かめる。',7,2,1.0],
      ['metal_tune','金属調律','matter','小さな金属片の振動を整える。',9,2,1.0],
      ['warm_palm','温掌','energy','手のひらに穏やかな熱を生み出す。',5,1,1.2],
      ['cool_breeze','涼風','energy','狭い範囲に弱い風を起こす。',6,1,1.2],
      ['glimmer','燐光','energy','小さな光点を数秒だけ灯す。',4,1,1.3],
      ['heat_balance','熱調整','energy','小さな物の温度変化を緩やかにする。',8,2,1.0],
      ['static_thread','静電糸','energy','弱い静電気を細く走らせる。',7,2,1.0],
      ['sound_tone','音律','energy','短い音の高さを変化させる。',6,1,1.1],
      ['light_bend','光屈折','energy','光の見え方をわずかに変える。',10,3,0.9],
      ['empathy_echo','感情反響','mind','相手の気分の変化に気づきやすくなる。',7,2,1.2],
      ['steady_heart','心拍整調','mind','自分の緊張を落ち着かせる。',6,1,1.2],
      ['focus_thread','集中糸','mind','短時間だけ注意を一点に集める。',5,1,1.3],
      ['dream_trace','夢想追跡','mind','断片的な記憶や連想をたどる。',8,2,1.0],
      ['mood_tuning','気分調律','mind','会話の空気を穏やかに整えやすい。',9,2,1.0],
      ['thought_pause','思考静止','mind','考えを一度整理し、焦りを抑える。',7,1,1.2],
      ['memory_anchor','記憶留め','mind','直前に見た情報を忘れにくくする。',8,2,1.1],
      ['scent_trace','微香感知','sense','空気に混じるわずかな匂いを捉える。',4,1,1.3],
      ['ground_vibration','地響感知','sense','足元から伝わる小さな振動に気づく。',6,2,1.2],
      ['far_sight','遠見','sense','遠くの動きや輪郭を見分けやすい。',8,2,1.0],
      ['temperature_sense','温度感知','sense','触れずに周囲の温度差を感じ取る。',5,1,1.2],
      ['magic_scent','魔力香','sense','魔力の濃淡を匂いのように感じる。',6,2,1.2],
      ['echo_location','反響定位','sense','音の反響から空間の広さを推測する。',7,2,1.1],
      ['color_memory','色彩記憶','sense','色の違いを細かく覚えておける。',4,1,1.3],
      ['near_shift','近接転位','space','小物の位置を手の届く距離でずらす。',11,3,0.9],
      ['distance_fold','距離折り','space','短い距離の感覚を一瞬だけ縮める。',14,4,0.8],
      ['corner_peek','角越し視認','space','遮蔽物の向こうの一部を短く把握する。',12,3,0.8],
      ['pocket_space','小空間','space','小物を一時的に置ける狭い空間を作る。',16,4,0.8],
      ['position_mark','位置標','space','目印をつけた場所の方向を感じ取る。',10,2,1.0],
      ['quiet_boundary','静寂境界','special','狭い範囲の音の伝わり方を変える。',12,3,0.9],
      ['dream_light','夢灯','special','眠る前の不安を和らげる淡い光を生む。',7,1,1.1],
      ['trace_touch','残留感知','special','物に残った扱われ方の痕跡を感じ取る。',9,2,1.0],
      ['air_thread','気流編み','special','空気の流れを一時的に束ねる。',11,3,0.9],
      ['moment_hold','瞬間留め','special','小さな物の動きをごく短く遅らせる。',15,4,0.8]
    ].map(([id,name,type,description,cost,power,growth])=>({id,name,type,description,cost,power,growth}));
    D.world.abilities.push(...extraAbilities);

    const extraJobs = [
      {id:'kikyo_sorter',city:'kikyo',name:'交換品の仕分け',description:'市場に届いた品物を種類ごとに整理する。',reward:{paper_bundle:1,cloth:1},stat:'focus'},
      {id:'kikyo_sign',city:'kikyo',name:'掲示板の整備',description:'掲示板の紙を貼り替え、古い案内を整理する。',reward:{chalk_bundle:1,ink_bottle:1},stat:'care'},
      {id:'kikyo_water',city:'kikyo',name:'水容器の点検',description:'共同住宅で使う水容器を洗い、状態を確かめる。',reward:{water_container:1,clean_water:1},stat:'care'},
      {id:'kikyo_archive',city:'kikyo',name:'旧記録の分類',description:'崩壊前の資料を年代や用途ごとにまとめる。',reward:{old_manual:1,paper_bundle:1},stat:'focus'},
      {id:'kikyo_lamp',city:'kikyo',name:'街灯の見回り',description:'点灯している街灯を確認し、簡単な手入れをする。',reward:{spare_bulb:1,repair_wire:1},stat:'craft'},
      {id:'kikyo_cloth',city:'kikyo',name:'衣類の補修',description:'共同体の衣類や寝具を繕う。',reward:{cloth_roll:1,soap_piece:1},stat:'craft'},
      {id:'hikawa_net',city:'hikawa',name:'網の補修',description:'港で使う網のほつれを直す。',reward:{net_piece:1,fishing_line:1},stat:'craft'},
      {id:'hikawa_record',city:'hikawa',name:'荷の記録',description:'港に届いた荷の行き先を記録する。',reward:{harbor_manifest:1,paper_bundle:1},stat:'focus'},
      {id:'hikawa_store',city:'hikawa',name:'保存品の管理',description:'保存食の状態を確かめ、棚を整える。',reward:{dried_fish:1,salt_pack:1},stat:'care'},
      {id:'hikawa_rope',city:'hikawa',name:'係留具の点検',description:'船着き場の紐や留め具を点検する。',reward:{utility_cord:2,leather_strip:1},stat:'strength'},
      {id:'hikawa_lamp',city:'hikawa',name:'灯台の手入れ',description:'灯台丘の照明器具を清掃し、記録をつける。',reward:{tool_oil:1,spare_bulb:1},stat:'craft'},
      {id:'hikawa_market',city:'hikawa',name:'市場の案内',description:'市場を訪れた人に交換場所や休憩所を案内する。',reward:{preserved_fruit:1,herbal_tea:1},stat:'social'},
      {id:'shikka_map',city:'shikka',name:'地下図面の整理',description:'安全に確認された地下通路の図面を整理する。',reward:{tunnel_sketch:1,chalk_bundle:1},stat:'focus'},
      {id:'shikka_basket',city:'shikka',name:'回収品の梱包',description:'地上で回収された品を壊さないよう梱包する。',reward:{woven_basket:1,utility_cord:1},stat:'craft'},
      {id:'shikka_shelter',city:'shikka',name:'避難所の寝具管理',description:'寝具を干し、使いやすいように並べ直す。',reward:{sleeping_mat:1,warm_blanket:1},stat:'care'},
      {id:'shikka_filter',city:'shikka',name:'浄水設備の確認',description:'水を扱う設備の部品やフィルターを点検する。',reward:{ceramic_filter:1,clean_water:1},stat:'craft'},
      {id:'shikka_ledger',city:'shikka',name:'避難者台帳の整理',description:'避難所の記録を確認し、古い情報をまとめる。',reward:{community_ledger:1,ink_bottle:1},stat:'focus'},
      {id:'shikka_route',city:'shikka',name:'地上経路の案内',description:'浸水区画を避けた安全な道順を案内する。',reward:{route_map:1,herb:1},stat:'perception'}
    ];
    D.world.professions.push(...extraJobs);

    // 各地区に10本ずつ、場所に根ざした小さな出来事を追加。全180本。
    const sceneTemplates = [
      {title:'掲示板の更新',text:'新しい紙片が掲示板に貼られた。共同体の小さな知らせのようだ。',a:'内容を読み、必要な情報を覚える',ae:'focus',b:'記録帳に写しておく',be:'record'},
      {title:'物資棚の確認',text:'共同体の物資棚で、数が合わない品が見つかった。大きな問題ではないが確認が必要だ。',a:'一緒に数を確かめる',ae:'kind',b:'管理している人に話を聞く',be:'social'},
      {title:'道具の不調',text:'住民が使っている道具の調子が悪いらしい。詳しい人を交えて確認している。',a:'状態を一緒に確かめる',ae:'focus',b:'修理できる人を探す',be:'social'},
      {title:'道に迷った訪問者',text:'この地区に慣れていない訪問者が、目的の場所を探している。',a:'目的地まで案内する',ae:'kind',b:'地図や掲示を見せる',be:'record'},
      {title:'古い品の持ち主',text:'建物の片隅で、誰かの名前が書かれた古い品が見つかった。',a:'持ち主を探す手伝いをする',ae:'kind',b:'品の特徴を記録する',be:'record'},
      {title:'休憩所の静けさ',text:'休憩所には人が少なく、窓から穏やかな風が入ってくる。',a:'少し腰を下ろす',ae:'rest',b:'近くの人に声をかける',be:'social'},
      {title:'魔力のゆらぎ',text:'空気中の魔力の濃淡が、いつもと少し違うように感じられる。',a:'呼吸を整えて様子を見る',ae:'magic',b:'変化を記録しておく',be:'record'},
      {title:'交換所の相談',text:'交換所で、品物の状態や使い道について相談している人たちがいる。',a:'双方の話を聞く',ae:'social',b:'品物の情報を整理する',be:'focus'},
      {title:'小さな手伝い',text:'近所の住民が、短い作業を手伝ってくれる人を探している。',a:'作業を手伝う',ae:'kind',b:'今日は休息を優先する',be:'rest'},
      {title:'街路の変化',text:'見慣れた通りの様子が少し変わっている。人の流れや物の置き場所が変わったようだ。',a:'変化を記録する',ae:'record',b:'周囲の人に尋ねる',be:'social'}
    ];
    for(const city of D.world.cities){
      for(const district of city.districts){
        sceneTemplates.forEach((scene,i)=>{
          D.world.events.push({
            id:`district_${city.id}_${district.id}_${i+1}`,
            city:city.id,
            district:district.id,
            title:`${scene.title} — ${district.name}`,
            text:`${city.name}の${district.name}で、${scene.text}`,
            choices:[{label:scene.a,effect:scene.ae},{label:scene.b,effect:scene.be}]
          });
        });
      }
    }
  }

})();
