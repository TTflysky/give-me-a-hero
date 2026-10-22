'use strict';

/* 三国点将录 — mobile-first gacha demo */

const STORAGE_KEY = 'sanguo-draw-demo-v2';
const APP_VERSION = '1.3.5';
const APP_BUILD = 15;

// 测试期开关：虎符不消耗，可连续点将；正式上线前改为 false 即恢复默认经济系统。
const TEST_MODE = true;
const INFINITE_CURRENCY = TEST_MODE;
const RANK_VALUE = { R: 1, SR: 2, SSR: 3, UR: 4 };
const RANK_COLOR = { R: '#74a9da', SR: '#75d3a0', SSR: '#f5c64c', UR: '#ffad45' };
const RANK_LABEL = { R: '凡', SR: '极品', SSR: '仙品', UR: '神' };
const RANK_FULL = { R: '凡卡', SR: '极品卡', SSR: '仙品卡', UR: '神卡' };
function rankLabel(rank) { return RANK_LABEL[rank] || rank; }
const RANK_SOUL = { R: 5, SR: 12, SSR: 28, UR: 60 };
const DRAW_COST = { one: 1, ten: 9 };
const DRAW_RATES = { UR: 0.10, SSR: 0.90, SR: 5, R: 94 };
const VIDEO_BURST_AT_MS = 2050;
const VIDEO_REVEAL_AT_MS = 2350;
const VIDEO_RESULTS_AT_MS = 5600;
const REGEN_INTERVAL = 3 * 60 * 1000;
const REGEN_CAP = 120;
const DAILY_SUPPLY = 20;
const REPORT_SUPPLY = 10;
const REPORT_COOLDOWN = 3 * 60 * 1000;

const GENERALS = [
  {
    id: 'lubu', name: '吕布', rank: 'UR', faction: '群', role: '猛将', epithet: '人中吕布，马中赤兔',
    title: '无双上将', quote: '布，天下无双。',
    lore: '方天画戟所指之处，诸侯不敢向前。赤兔踏碎烽烟，世人只记得那道如血残阳般的身影。',
    colors: { bg: '#5b100c', robe: '#b82b1d', armor: '#d7a341', accent: '#ffdc77', skin: '#e1ad84', hair: '#241713' },
    headgear: 'feathers', beard: 'goatee', weapon: 'halberd', face: 'fierce', gender: 'm'
  },
  {
    id: 'zhugeliang', name: '诸葛亮', rank: 'UR', faction: '蜀', role: '军师', epithet: '卧龙出山，天下三分',
    title: '卧龙先生', quote: '谋定而后动，知止而有得。',
    lore: '一把羽扇，借东风，定南中，出祁山。他把自己活成了一盘永远看不透的棋。',
    colors: { bg: '#153a38', robe: '#e6ddc4', armor: '#7eb8ad', accent: '#cbeade', skin: '#d9b08c', hair: '#24211f' },
    headgear: 'scholar', beard: 'goatee', weapon: 'fan', face: 'calm', gender: 'm'
  },
  {
    id: 'guanyu', name: '关羽', rank: 'SSR', faction: '蜀', role: '武圣', epithet: '青龙偃月，义薄云天',
    title: '美髯公', quote: '玉可碎而不可改其白。',
    lore: '过五关，斩六将。青龙偃月刀划破长夜，也把“义”字刻进了后世千年的香火。',
    colors: { bg: '#183d2b', robe: '#2f7d50', armor: '#b98936', accent: '#f1c75b', skin: '#d99d78', hair: '#1b1714' },
    headgear: 'greenwrap', beard: 'long', weapon: 'guandao', face: 'stern', gender: 'm'
  },
  {
    id: 'zhaoyun', name: '赵云', rank: 'SSR', faction: '蜀', role: '骑将', epithet: '七进七出，一身是胆',
    title: '常山赵子龙', quote: '吾乃常山赵子龙也！',
    lore: '长坂坡上，银甲白袍逆着千军而行。怀中幼主安睡，而他眼中的枪锋比雪更亮。',
    colors: { bg: '#19384c', robe: '#d8e0de', armor: '#89b9cf', accent: '#9ee6ff', skin: '#e0b18c', hair: '#26211c' },
    headgear: 'silverhelm', beard: 'none', weapon: 'spear', face: 'brave', gender: 'm'
  },
  {
    id: 'caocao', name: '曹操', rank: 'SSR', faction: '魏', role: '枭雄', epithet: '宁我负人，毋人负我',
    title: '乱世奸雄', quote: '设使天下无有孤，不知几人称帝。',
    lore: '他横槊赋诗，也踏碎山河。是非功过被写进史书，却没人能写尽那双俯瞰乱世的眼睛。',
    colors: { bg: '#24151a', robe: '#24202b', armor: '#8e2f29', accent: '#e0a949', skin: '#d5a27d', hair: '#18151a' },
    headgear: 'darkcrown', beard: 'goatee', weapon: 'sword', face: 'shrewd', gender: 'm'
  },
  {
    id: 'zhouyu', name: '周瑜', rank: 'SSR', faction: '吴', role: '都督', epithet: '雄姿英发，羽扇纶巾',
    title: '赤壁都督', quote: '既生瑜，何生亮。',
    lore: '一江火光照亮江东。他站在楼船最高处，听东风穿过琴弦，也听命运拨响下一根弦。',
    colors: { bg: '#50150f', robe: '#8e251d', armor: '#d7a341', accent: '#ffcf62', skin: '#dba883', hair: '#1d1714' },
    headgear: 'redband', beard: 'none', weapon: 'sword', face: 'proud', gender: 'm'
  },
  {
    id: 'zhangfei', name: '张飞', rank: 'SR', faction: '蜀', role: '猛将', epithet: '当阳桥头，一声断喝',
    title: '燕人张翼德', quote: '燕人张翼德在此！谁敢与我决一死战？',
    lore: '蛇矛一横，桥下河水都要倒退。他声如巨雷，心却比谁都重情。',
    colors: { bg: '#2f2924', robe: '#302c2d', armor: '#7b5b39', accent: '#d7a24c', skin: '#b97c5b', hair: '#171311' },
    headgear: 'blackband', beard: 'full', weapon: 'spear', face: 'fierce', gender: 'm'
  },
  {
    id: 'diaochan', name: '貂蝉', rank: 'SR', faction: '群', role: '舞姬', epithet: '闭月之姿，连环之计',
    title: '惊鸿舞姬', quote: '愿以此身，换天下片刻安宁。',
    lore: '她轻启朱唇，便让英雄与枭雄同时失了神。月光藏进袖中，也藏起了那个时代最锋利的一枚棋子。',
    colors: { bg: '#4d1c32', robe: '#b94578', armor: '#e7a8bc', accent: '#ffd0dd', skin: '#e8bf9e', hair: '#20141a' },
    headgear: 'bun', beard: 'none', weapon: 'fan', face: 'beauty', gender: 'f'
  },
  {
    id: 'huangzhong', name: '黄忠', rank: 'SR', faction: '蜀', role: '弓手', epithet: '定军山下，百步穿杨',
    title: '老当益壮', quote: '老夫聊发少年狂。',
    lore: '白发不掩锋芒，弓弦响时，山风都为他让路。年岁只是敌人的错觉。',
    colors: { bg: '#243b25', robe: '#3c693f', armor: '#bd8d40', accent: '#f0c55e', skin: '#c99270', hair: '#d8d3c6' },
    headgear: 'oldhelm', beard: 'white', weapon: 'bow', face: 'stern', gender: 'm'
  },
  {
    id: 'sunshangxiang', name: '孙尚香', rank: 'R', faction: '吴', role: '弓手', epithet: '弓腰姬，红妆亦戎装',
    title: '江东弓腰姬', quote: '女子也可弯弓射天下。',
    lore: '红裙翻飞，箭羽如雨。她是江东最明艳的一抹火，也是一支从不肯回头的箭。',
    colors: { bg: '#50191a', robe: '#bc332f', armor: '#d6a447', accent: '#ffd36e', skin: '#e6b794', hair: '#221618' },
    headgear: 'bowribbon', beard: 'none', weapon: 'bow', face: 'brave', gender: 'f'
  },
  {
    id: 'simayi', name: '司马懿', rank: 'SR', faction: '魏', role: '谋士', epithet: '鹰视狼顾，隐忍成局',
    title: '冢虎', quote: '忍一时，方能赢一世。',
    lore: '他总比所有人慢半步，却总能活到最后。棋局尚未结束，所有人的结局已经写在他的眼里。',
    colors: { bg: '#281d38', robe: '#302440', armor: '#725b95', accent: '#be9cf1', skin: '#d1a27e', hair: '#17131c' },
    headgear: 'scholar', beard: 'goatee', weapon: 'fan', face: 'shrewd', gender: 'm'
  },
  {
    id: 'xiahoudun', name: '夏侯惇', rank: 'SR', faction: '魏', role: '猛将', epithet: '拔矢啖睛，刚烈无双',
    title: '独目将军', quote: '父精母血，不可弃也。',
    lore: '失去一只眼睛，没有让他后退半步。那副黑眼罩下，是比刀锋更硬的意志。',
    colors: { bg: '#1b2239', robe: '#272e4d', armor: '#6b84bd', accent: '#9bbcf5', skin: '#c78e69', hair: '#16151a' },
    headgear: 'eyepatch', beard: 'goatee', weapon: 'blade', face: 'fierce', gender: 'm'
  },
  {
    id: 'liubei', name: '刘备', rank: 'R', faction: '蜀', role: '主公', epithet: '仁德布于四海',
    title: '昭烈皇帝', quote: '惟贤惟德，能服于人。',
    lore: '他半生颠沛，却始终没有放下仁德。织席贩履的少年，最终织起了一面叫“汉”的旗。',
    colors: { bg: '#3e301e', robe: '#6a4d2b', armor: '#b28d4d', accent: '#e7c36d', skin: '#d2a07a', hair: '#1d1713' },
    headgear: 'kingcrown', beard: 'long', weapon: 'sword', face: 'calm', gender: 'm'
  },
  {
    id: 'sunquan', name: '孙权', rank: 'R', faction: '吴', role: '主公', epithet: '碧眼紫髯，坐断东南',
    title: '吴大帝', quote: '江东子弟，何惧于天下。',
    lore: '少年继位，坐镇江东。他不必像父兄那样冲锋，却要把整条长江握在掌心。',
    colors: { bg: '#17362f', robe: '#245c50', armor: '#8dae94', accent: '#8be2c3', skin: '#d7a77e', hair: '#1c1716' },
    headgear: 'crown', beard: 'short', weapon: 'sword', face: 'proud', gender: 'm'
  },
  {
    id: 'xuchu', name: '许褚', rank: 'R', faction: '魏', role: '护卫', epithet: '虎痴之勇，裸衣斗马超',
    title: '虎痴', quote: '主公无忧，俺在。',
    lore: '他没有花哨的兵法，只有一副能挡万军的身体。曹操睡觉时，他握着刀站在门外。',
    colors: { bg: '#3a2b20', robe: '#4e3829', armor: '#8b6847', accent: '#c99a61', skin: '#c88b64', hair: '#201712' },
    headgear: 'bigbald', beard: 'full', weapon: 'mace', face: 'fierce', gender: 'm'
  },
  {
    id: 'daqiao', name: '大乔', rank: 'R', faction: '吴', role: '名门', epithet: '江东二乔，流风回雪',
    title: '国色天香', quote: '乱世之中，愿君平安。',
    lore: '她抚琴时，江水也会安静下来。乱世将所有温柔碾碎，她仍把最后一段清音留给江东。',
    colors: { bg: '#492137', robe: '#a44d70', armor: '#d9a0b5', accent: '#f5c4d4', skin: '#e8c0a0', hair: '#21151b' },
    headgear: 'ladyhair', beard: 'none', weapon: 'fan', face: 'beauty', gender: 'f'
  }
];



const FACTION_PALETTES = {
  '魏': ['#101a2b', '#263a5f', '#8fbde8'],
  '蜀': ['#162a1d', '#416b47', '#e6c069'],
  '吴': ['#301714', '#802821', '#f1bd5d'],
  '群': ['#2b1712', '#5c2821', '#d98c52']
};

function makeGeneral(cfg) {
  const palette = cfg.palette || FACTION_PALETTES[cfg.faction] || FACTION_PALETTES['群'];
  const gender = cfg.gender || 'm';
  return {
    id: cfg.id,
    name: cfg.name,
    rank: cfg.rank,
    faction: cfg.faction,
    role: cfg.role,
    title: cfg.title,
    epithet: cfg.epithet,
    quote: cfg.quote,
    bio: cfg.bio,
    lore: cfg.lore,
    colors: { bg: palette[0], robe: palette[1], armor: palette[2], accent: palette[2], skin: cfg.gender === 'f' ? '#e4b998' : '#d7a57f', hair: '#1a1512' },
    headgear: cfg.headgear || (gender === 'f' ? 'ladyhair' : 'scholar'),
    beard: gender === 'f' ? 'none' : (cfg.beard || 'goatee'),
    weapon: cfg.weapon || 'sword',
    face: cfg.face || 'calm',
    gender
  };
}

const EXPANSION_GENERALS = [
  makeGeneral({ id: 'zhangliao', name: '张辽', rank: 'SSR', faction: '魏', role: '骑将', title: '威震逍遥津', epithet: '八百破十万', quote: '辽来也！', bio: '原属吕布，后归曹操。逍遥津以八百骑破孙权十万军，威震江东。', lore: '他在合肥城下再次披甲时，江东的孩子听见他的名字便不敢夜啼。', headgear: 'blackhelm', beard: 'short', weapon: 'blade', face: 'fierce' }),
  makeGeneral({ id: 'guojia', name: '郭嘉', rank: 'SSR', faction: '魏', role: '谋士', title: '鬼才', epithet: '算无遗策', quote: '天数已定，何必多问。', bio: '曹操帐下鬼才，以十胜十败论定官渡之局，英年早逝。', lore: '他像一枚太早落下的棋子，却替曹操算清了此后十年的山河。', headgear: 'scholar', beard: 'none', weapon: 'fan', face: 'shrewd' }),
  makeGeneral({ id: 'zhanghe', name: '张郃', rank: 'SR', faction: '魏', role: '骑将', title: '巧变之将', epithet: '识地形，善用兵', quote: '兵无常势，水无常形。', bio: '官渡降曹，街亭破马谡。用兵巧变，最善因地制胜。', lore: '他不追求一战成名，只让每一次转进都恰好踩在敌人的空隙上。', headgear: 'silverhelm', beard: 'short', weapon: 'spear', face: 'calm' }),
  makeGeneral({ id: 'xuhuang', name: '徐晃', rank: 'SR', faction: '魏', role: '猛将', title: '周亚夫之风', epithet: '治军如山', quote: '军令如山，不可乱也。', bio: '治军严整，樊城解围，被曹操赞有周亚夫之风。', lore: '他的营地没有喧哗，只有铁甲摩擦的声音。敌军看见那道军阵，就知道退路已断。', headgear: 'blackhelm', beard: 'goatee', weapon: 'blade', face: 'stern' }),
  makeGeneral({ id: 'dianwei', name: '典韦', rank: 'SR', faction: '魏', role: '护卫', title: '古之恶来', epithet: '双戟镇军门', quote: '主公先走，此处有我。', bio: '曹操贴身护卫，宛城死战断后，以血肉之躯守住军门。', lore: '他没有退过一步。哪怕双戟折断，他也用最后的身体把门堵死。', headgear: 'bigbald', beard: 'full', weapon: 'mace', face: 'fierce' }),
  makeGeneral({ id: 'xunyu', name: '荀彧', rank: 'SR', faction: '魏', role: '谋士', title: '王佐之才', epithet: '奉天子以令不臣', quote: '以正合，以奇胜。', bio: '曹操首席谋臣，提出奉天子以令不臣，为魏国奠基，最终忧郁而终。', lore: '他一生替他守住北方的秩序，却没守住自己心中那个汉室。', headgear: 'scholar', beard: 'goatee', weapon: 'fan', face: 'calm' }),
  makeGeneral({ id: 'caopi', name: '曹丕', rank: 'R', faction: '魏', role: '主公', title: '魏文帝', epithet: '受禅开国', quote: '天下，终归有德者。', bio: '曹操之子，受禅称帝，建立魏国，亦以诗文著称。', lore: '他接过的不只是父亲的权柄，还有一整个时代的野心。', headgear: 'darkcrown', beard: 'short', weapon: 'sword', face: 'proud' }),
  makeGeneral({ id: 'dengai', name: '邓艾', rank: 'SR', faction: '魏', role: '统军', title: '偷渡阴平', epithet: '奇兵灭蜀', quote: '兵行险着，方见奇功。', bio: '偷渡阴平，率先攻入成都，灭蜀首功，后遭构陷而死。', lore: '他带着一支几乎不可能的军队，从无人相信能走通的山路里走出了灭国之战。', headgear: 'blackhelm', beard: 'short', weapon: 'spear', face: 'stern' }),
  makeGeneral({ id: 'machao', name: '马超', rank: 'SSR', faction: '蜀', role: '骑将', title: '锦马超', epithet: '西凉铁骑', quote: '西凉男儿，只有战死，没有跪降。', bio: '西凉马超，潼关大战曹操，后归刘备，成为蜀汉五虎上将之一。', lore: '银甲白袍掠过渭水时，曹操割须弃袍，只为避开那道西凉的风。', headgear: 'silverhelm', beard: 'none', weapon: 'spear', face: 'brave' }),
  makeGeneral({ id: 'jiangwei', name: '姜维', rank: 'SSR', faction: '蜀', role: '统军', title: '天水麒麟儿', epithet: '九伐中原', quote: '丞相之志，维不敢忘。', bio: '天水麒麟儿，承诸葛亮遗志，九伐中原，至死仍图兴复汉室。', lore: '蜀汉的最后一盏灯灭了，他仍在剑阁的风里寻找下一次北伐的路。', headgear: 'silverhelm', beard: 'none', weapon: 'spear', face: 'brave' }),
  makeGeneral({ id: 'weiyan', name: '魏延', rank: 'SR', faction: '蜀', role: '猛将', title: '镇北将军', epithet: '子午谷奇谋', quote: '给我五千兵，我取长安。', bio: '蜀汉猛将，镇守汉中，曾提出子午谷奇谋，最终因内乱身死。', lore: '他总在别人不敢走的方向上出刀。有人说他反骨，其实他只是从不相信稳操胜券。', headgear: 'blackband', beard: 'short', weapon: 'blade', face: 'fierce' }),
  makeGeneral({ id: 'pangtong', name: '庞统', rank: 'SSR', faction: '蜀', role: '谋士', title: '凤雏', epithet: '与卧龙齐名', quote: '卧龙凤雏，得一可安天下。', bio: '凤雏庞统，与诸葛亮齐名，入蜀献上中下三策，落凤坡中箭而亡。', lore: '他选了最险的一策，也把自己的名字留在了落凤坡的风声里。', headgear: 'scholar', beard: 'goatee', weapon: 'fan', face: 'shrewd' }),
  makeGeneral({ id: 'huangyueying', name: '黄月英', rank: 'SR', faction: '蜀', role: '器械', title: '机关巧手', epithet: '木牛流马', quote: '机关之术，也可济苍生。', bio: '诸葛亮之妻，聪慧过人，传说精通机关术，助诸葛改良器械。', lore: '她在灯下画出的齿轮，最终变成了山路上不知疲倦的木牛流马。', headgear: 'bun', weapon: 'fan', face: 'beauty', gender: 'f' }),
  makeGeneral({ id: 'fazheng', name: '法正', rank: 'R', faction: '蜀', role: '谋士', title: '奇谋之士', epithet: '定军山献策', quote: '非常之时，当用非常之策。', bio: '蜀汉谋士，助刘备取益州，定军山献策斩夏侯渊。', lore: '他善于在敌人最自信的时候递出一把刀，然后让刘备握住。', headgear: 'scholar', beard: 'goatee', weapon: 'fan', face: 'shrewd' }),
  makeGeneral({ id: 'xushu', name: '徐庶', rank: 'SR', faction: '蜀', role: '谋士', title: '单福先生', epithet: '终身不设一谋', quote: '身在曹营，心在汉。', bio: '先事刘备，后因母亲被挟归曹，终身不为曹操献一计。', lore: '他走进曹营之后，再没有真正替谁出过一策。沉默成了他最后的忠义。', headgear: 'scholar', beard: 'goatee', weapon: 'fan', face: 'calm' }),
  makeGeneral({ id: 'menghuo', name: '孟获', rank: 'R', faction: '蜀', role: '蛮王', title: '南中王', epithet: '七擒七纵', quote: '南中男儿，只服真正的英雄。', bio: '南中蛮王，七擒七纵后心服蜀汉，成为南中稳定的关键。', lore: '他输给诸葛亮七次，却在第八次选择把整片南中交到对方手里。', headgear: 'bigbald', beard: 'full', weapon: 'mace', face: 'fierce' }),
  makeGeneral({ id: 'ganning', name: '甘宁', rank: 'SSR', faction: '吴', role: '猛将', title: '锦帆游侠', epithet: '百骑劫魏营', quote: '锦帆所至，江水让路。', bio: '锦帆贼出身，后投孙权，百骑劫魏营，成为江东最锋利的刀。', lore: '他腰间铃铛一响，魏军便知道今夜不会有安稳觉。', headgear: 'redband', beard: 'short', weapon: 'blade', face: 'fierce' }),
  makeGeneral({ id: 'lvmeng', name: '吕蒙', rank: 'SSR', faction: '吴', role: '都督', title: '白衣渡江', epithet: '士别三日', quote: '士别三日，当刮目相看。', bio: '从一介武夫成长为东吴都督，白衣渡江袭取荆州，擒杀关羽。', lore: '他让士兵穿上白衣，把战船藏进商旅的帆影里，也把荆州的命运悄然改写。', headgear: 'redband', beard: 'short', weapon: 'sword', face: 'shrewd' }),
  makeGeneral({ id: 'huanggai', name: '黄盖', rank: 'SR', faction: '吴', role: '猛将', title: '苦肉老将', epithet: '赤壁火船', quote: '为了江东，这把老骨头算什么。', bio: '东吴老将，献苦肉计诈降曹操，亲率火船点燃赤壁。', lore: '他挨下的每一鞭，都在替赤壁的东风积攒火焰。', headgear: 'oldhelm', beard: 'white', weapon: 'blade', face: 'stern' }),
  makeGeneral({ id: 'luxun', name: '陆逊', rank: 'SSR', faction: '吴', role: '都督', title: '夷陵之火', epithet: '火烧连营七百里', quote: '忍到最后一刻，才有火。', bio: '东吴大都督，夷陵之战火烧刘备连营七百里，一战成名。', lore: '他先退让，再等待，最后用一场火把蜀汉的锐气烧成了灰。', headgear: 'scholar', beard: 'none', weapon: 'fan', face: 'calm' }),
  makeGeneral({ id: 'xiaoqiao', name: '小乔', rank: 'SR', faction: '吴', role: '名门', title: '流风回雪', epithet: '江东二乔', quote: '愿东风，也有归期。', bio: '江东二乔之一，周瑜之妻。乱世中的温柔与风雅，成为江东传奇的一部分。', lore: '她在琴台上等一场东风，也在琴声里等一个再也不会回来的人。', headgear: 'ladyhair', weapon: 'fan', face: 'beauty', gender: 'f' }),
  makeGeneral({ id: 'zhoutai', name: '周泰', rank: 'R', faction: '吴', role: '护卫', title: '江东铁壁', epithet: '身被数十创', quote: '只要主公还站着，我便不会倒下。', bio: '孙权贴身护卫，多次身负重伤救主，被誉为江东铁壁。', lore: '他的铠甲下没有一块完整的皮肤，但每一道伤疤都指向孙权安然站立的位置。', headgear: 'blackband', beard: 'full', weapon: 'blade', face: 'fierce' }),
  makeGeneral({ id: 'taishici', name: '太史慈', rank: 'SR', faction: '吴', role: '弓手', title: '神亭酣战', epithet: '信义无双', quote: '大丈夫当带三尺剑，立不世之功。', bio: '神亭岭与孙策酣战，后归东吴，箭术无双，重信守义。', lore: '他与孙策从对手变成知己，只用了一场酣战和一句承诺。', headgear: 'redband', beard: 'short', weapon: 'bow', face: 'brave' }),
  makeGeneral({ id: 'lusu', name: '鲁肃', rank: 'SR', faction: '吴', role: '谋士', title: '榻上策', epithet: '孙刘联盟', quote: '江东的敌人，从来不止一个。', bio: '东吴战略家，榻上策定江东大计，力主孙刘联盟共抗曹操。', lore: '他看得比战场更远，知道有时最大的胜利，是让两个敌人先成为盟友。', headgear: 'scholar', beard: 'goatee', weapon: 'fan', face: 'calm' }),
  makeGeneral({ id: 'huatuo', name: '华佗', rank: 'SR', faction: '群', role: '医者', title: '神医', epithet: '悬壶济世', quote: '医者眼中，只有病人。', bio: '东汉名医，创麻沸散与五禽戏，悬壶济世，最终死于曹操疑心。', lore: '他能剖开血肉取出病灶，却医不好人心的猜忌。', headgear: 'scholar', beard: 'long', weapon: 'fan', face: 'calm' }),
  makeGeneral({ id: 'huaxiong', name: '华雄', rank: 'SR', faction: '群', role: '猛将', title: '汜水关之虎', epithet: '连斩诸侯', quote: '谁敢与我一战！', bio: '董卓帐下猛将，汜水关连斩诸侯，最终被关羽温酒斩于阵前。', lore: '他在关前叫阵时，十八路诸侯都沉默了。直到那个绿袍长须的人提刀出列。', headgear: 'blackhelm', beard: 'full', weapon: 'blade', face: 'fierce' }),
  makeGeneral({ id: 'yuanshao', name: '袁绍', rank: 'SSR', faction: '群', role: '主公', title: '四世三公', epithet: '河北霸主', quote: '吾乃名门之后，岂能与匹夫同列。', bio: '四世三公之后，统一河北，官渡之战败于曹操，从此一蹶不振。', lore: '他拥有最雄厚的家世与最庞大的军队，却输给了自己迟迟不肯落下的决断。', headgear: 'kingcrown', beard: 'goatee', weapon: 'sword', face: 'proud' }),
  makeGeneral({ id: 'zhangjiao', name: '张角', rank: 'SSR', faction: '群', role: '教主', title: '天公将军', epithet: '苍天已死', quote: '苍天已死，黄天当立。', bio: '太平道领袖，发动黄巾起义，动摇东汉根基。', lore: '他站在黄巾的浪潮中央，身后是饥饿的百姓，面前是整个摇摇欲坠的天下。', headgear: 'scholar', beard: 'goatee', weapon: 'fan', face: 'shrewd' }),
  makeGeneral({ id: 'yuji', name: '于吉', rank: 'SSR', faction: '群', role: '方士', title: '太平道人', epithet: '符水济人', quote: '天地自有其法。', bio: '江东方士，以符水治病，声名远播，因孙策忌惮而被杀。', lore: '他治好了无数百姓，却治不好一位枭雄眼中的恐惧。', headgear: 'scholar', beard: 'long', weapon: 'fan', face: 'calm' }),
  makeGeneral({ id: 'zuoci', name: '左慈', rank: 'UR', faction: '群', role: '仙人', title: '乌角先生', epithet: '仙术莫测', quote: '世间万事，不过一场幻术。', bio: '东汉方士，传说精通仙术，曾戏弄曹操，世人称其乌角先生。', lore: '他让曹操看见满座宾客都变成自己的模样，然后笑着消失在一缕青烟里。', headgear: 'scholar', beard: 'long', weapon: 'fan', face: 'calm' }),
  makeGeneral({ id: 'caiwenji', name: '蔡文姬', rank: 'SR', faction: '群', role: '才女', title: '胡笳十八拍', epithet: '才情绝世', quote: '故乡远，归路长。', bio: '东汉才女，精通音律，作胡笳十八拍，后被曹操以重金赎回。', lore: '她的琴声穿过草原与风沙，把十二年的乡愁写成了十八拍。', headgear: 'ladyhair', weapon: 'fan', face: 'beauty', gender: 'f' }),
  makeGeneral({ id: 'chengong', name: '陈宫', rank: 'R', faction: '群', role: '谋士', title: '白门楼义士', epithet: '弃曹辅吕', quote: '请斩宫，以明军法。', bio: '先随曹操，后因不满其行事转辅吕布，白门楼兵败后慷慨赴死。', lore: '他本可以活，却选择在刑场上看着曹操，最后一次拒绝替自己求情。', headgear: 'scholar', beard: 'goatee', weapon: 'fan', face: 'calm' })
];

GENERALS.push(...EXPANSION_GENERALS);

const CARD_POOL = GENERALS.slice();

const CHARACTER_BIOS = {
  lubu: '弑丁原、诛董卓，虎牢关前独战诸侯。天下无双，也困于自己的锋芒。',
  zhugeliang: '躬耕南阳而知天下，出山辅佐刘备。借东风、定南中，最终鞠躬尽瘁。',
  guanyu: '桃园结义，千里走单骑，水淹七军。忠义二字，贯穿他的一生。',
  zhaoyun: '长坂坡七进七出，于万军中救回阿斗。沉稳忠诚，一身是胆。',
  caocao: '挟天子以令诸侯，官渡破袁绍，统一北方。乱世枭雄，功过至今难评。',
  zhouyu: '江东大都督，赤壁火攻破曹。雄姿英发，琴音与战火并行。',
  diaochan: '王允义女，以连环计离间董卓与吕布。一舞倾城，却也身不由己。',
  zhangfei: '桃园结义，长坂桥上一喝退敌。勇烈直率，最终却倒在部下刀下。',
  sunshangxiang: '孙权之妹，弓马娴熟。红妆与戎装之间，自有不输男儿的江东豪气。',
  liubei: '织席贩履起家，三顾茅庐，据益州建立蜀汉。以仁德聚人，以坚韧成业。',
  huangzhong: '定军山斩夏侯渊，老当益壮。白发不减锋芒，一箭可定军心。',
  sunshangxiang: '孙权之妹，弓马娴熟。红妆与戎装之间，自有不输男儿的江东豪气。',
  simayi: '隐忍数十年，熬过曹氏三代。鹰视狼顾，最终为晋朝奠基。',
  xiahoudun: '曹操宗族猛将，拔矢啖睛。刚烈忠诚，独目仍能镇军。',
  sunquan: '少年继位，坐断东南。赤壁联刘抗曹，终成吴大帝。',
  xuchu: '虎痴许褚，力能拽牛。裸衣斗马超，终身护卫曹操。',
  daqiao: '江东二乔之一，孙策之妻。乱世佳人，琴音与江风相伴。'
};


const CARD_ART_READY = true;
const CARD_ART_VARIANTS_READY = true;
const CARD_ART_VARIANTS = {
  "caiwenji": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "caocao": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "caopi": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "chengong": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "daqiao": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "dengai": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "dianwei": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "diaochan": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "fazheng": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "ganning": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "guanyu": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "guojia": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "huanggai": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "huangyueying": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "huangzhong": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "huatuo": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "huaxiong": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "jiangwei": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "liubei": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "lubu": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "lusu": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "luxun": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "lvmeng": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "machao": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "menghuo": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "pangtong": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "simayi": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "sunquan": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "sunshangxiang": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "taishici": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "weiyan": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "xiahoudun": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "xiaoqiao": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "xuchu": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "xuhuang": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "xunyu": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "xushu": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "yuanshao": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "yuji": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "zhangfei": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "zhanghe": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "zhangjiao": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "zhangliao": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "zhaoyun": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "zhoutai": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "zhouyu": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "zhugeliang": {
    "SR": true,
    "SSR": true,
    "UR": true
  },
  "zuoci": {
    "SR": true,
    "SSR": true,
    "UR": true
  }
};
const CARD_ART_SUFFIX = { R: '', SR: '-excellent', SSR: '-immortal', UR: '-god' };
const CARD_ART = Object.fromEntries(GENERALS.map(general => [general.id, 'assets/cards/' + general.id + '.webp']));

const FEATURED = GENERALS[0];
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

function defaultState() {
  return {
    currency: 120,
    currencyCap: REGEN_CAP,
    lastRegenAt: Date.now(),
    dailyClaimDate: '',
    reportClaimAt: 0,
    level: 1,
    xp: 0,
    pity: 0,
    totalPulls: 0,
    soul: 0,
    owned: {},
    history: [],
    sound: true,
    copper: 1200,
    tickets: 2,
    breakthrough: 3,
    fragments: {},
    stratagemPieces: {},
    stratagems: ['huogong'],
    stageProgress: 1,
    stageStars: {},
    towerFloor: 1,
    towerClaimDate: '',
    battleWins: 0,
    activeFormation: 0,
    formations: [
      { name: '阵容一', front: [null, null], back: [null, null, null], stratagems: [null, null] },
      { name: '阵容二', front: [null, null], back: [null, null, null], stratagems: [null, null] },
      { name: '阵容三', front: [null, null], back: [null, null, null], stratagems: [null, null] }
    ]
  };
}

function loadState() {
  const base = defaultState();
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!parsed || typeof parsed !== 'object') return base;
    return {
      ...base,
      ...parsed,
      owned: parsed.owned && typeof parsed.owned === 'object' ? parsed.owned : {},
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 160) : []
    };
  } catch (error) {
    console.warn('Could not load save:', error);
    return base;
  }
}

let state = loadState();
let currentFilter = 'all';
let uidCounter = 0;
let activeView = null;
let activeModal = null;
let currentPull = null;
let revealTimer = 0;
let packTimer = 0;
let levelTimer = 0;
let vfxTimers = [];
let vfxFrame = 0;
let vfxStart = 0;
let vfxParticles = [];
let vfxRank = 'SSR';
let toastTimer = 0;
let lastFocused = null;
let modalGeneralId = null;
let modalPreviewGrade = null;

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch (error) { console.warn('Could not save:', error); }
}

function xpNeeded(level = state.level) { return 100 + (level - 1) * 60; }
function ownedCount() { return CARD_POOL.filter(general => state.owned[general.id]?.count > 0).length; }
function uid(prefix = 'g') { uidCounter += 1; return `${prefix}${uidCounter}`; }
function starCount(count) { if (count >= 11) return 5; if (count >= 7) return 4; if (count >= 4) return 3; if (count >= 2) return 2; return 1; }
// 稀有度始终由卡池中的基础品阶决定；重复只提升星级，不能把凡卡伪装成神卡。
function cardGrade(general) { return general.rank; }
function rankClass(rank) { return rank.toLowerCase(); }
function formatInt(number) { return new Intl.NumberFormat('en-US').format(number); }

/* --------------------------------------------------------------------------
   Portrait / card art — flat woodcut + arcade card styling
   -------------------------------------------------------------------------- */

function headgearSVG(type, c) {
  const gold = c.armor;
  const dark = c.hair;
  switch (type) {
    case 'feathers': return `<g><path d="M126 120C99 81 80 38 55 20" fill="none" stroke="#9d231a" stroke-width="8" stroke-linecap="round"/><path d="M55 20c-21 8-29 28-24 48 22 0 42-9 58-28" fill="#d8432d" stroke="#2b0b08" stroke-width="3"/><path d="M174 120C201 81 220 38 245 20" fill="none" stroke="#9d231a" stroke-width="8" stroke-linecap="round"/><path d="M245 20c21 8 29 28 24 48-22 0-42-9-58-28" fill="#d8432d" stroke="#2b0b08" stroke-width="3"/><path d="M121 124h58l10 19-39 11-39-11Z" fill="${gold}" stroke="#241008" stroke-width="4"/><path d="m150 107 8 17 19 6-19 6-8 18-8-18-19-6 19-6Z" fill="${c.accent}" stroke="#2c1609" stroke-width="2"/></g>`;
    case 'scholar': return `<g><path d="M113 115c5-30 23-47 37-47s32 17 37 47Z" fill="${dark}" stroke="#18120f" stroke-width="4"/><path d="M99 116h102l-8 18H107Z" fill="#262019" stroke="#15100d" stroke-width="3"/><path d="M98 121c-18 9-28 21-32 38M202 121c18 9 28 21 32 38" fill="none" stroke="${dark}" stroke-width="7" stroke-linecap="round"/><path d="M140 91h20v18h-20Z" fill="${gold}" opacity=".9"/></g>`;
    case 'greenwrap': return `<g><path d="M112 116c5-29 21-44 38-44 18 0 34 15 39 44Z" fill="#286c47" stroke="#14251a" stroke-width="4"/><path d="M105 117h91l-7 17h-78Z" fill="#3d8e5d" stroke="#14251a" stroke-width="3"/><path d="M194 127c12 14 16 28 13 44" fill="none" stroke="#3d8e5d" stroke-width="6" stroke-linecap="round"/></g>`;
    case 'silverhelm': return `<g><path d="M111 116c6-34 23-53 39-53 18 0 35 19 40 53Z" fill="#cad8dc" stroke="#263135" stroke-width="4"/><path d="M105 119h91l-6 15h-79Z" fill="#849caa" stroke="#263135" stroke-width="3"/><path d="M146 58h8v-26h-8Z" fill="#e8f3f1" stroke="#263135" stroke-width="2"/><path d="M150 20c17 8 22 22 16 39-15-5-26-18-16-39Z" fill="${c.accent}" stroke="#263135" stroke-width="2"/><path d="M99 125c-14 17-14 36 3 55M201 125c14 17 14 36-3 55" fill="none" stroke="#8ca4ae" stroke-width="8" stroke-linecap="round"/></g>`;
    case 'darkcrown': return `<g><path d="M120 111c5-26 18-40 30-40s25 14 30 40Z" fill="${dark}" stroke="#131015" stroke-width="4"/><path d="M110 112h80l7 22h-94Z" fill="#17151b" stroke="${gold}" stroke-width="3"/><path d="m122 112 8-24 10 13 10-22 10 22 10-13 8 24Z" fill="#29232e" stroke="${gold}" stroke-width="2"/><circle cx="150" cy="111" r="4" fill="${c.accent}"/></g>`;
    case 'redband': return `<g><path d="M109 116c7-29 23-44 41-44 19 0 35 15 42 44Z" fill="${dark}" stroke="#25100c" stroke-width="4"/><path d="M104 118h93l-5 13h-83Z" fill="#c83c2d" stroke="#3a100c" stroke-width="3"/><path d="M193 127c17 3 26 13 28 29-9-2-18-7-27-16" fill="#b92f24" stroke="#3a100c" stroke-width="2"/><path d="M112 111c13-17 26-25 38-25 14 0 27 8 39 25" fill="none" stroke="${gold}" stroke-width="3"/></g>`;
    case 'blackband': return `<g><path d="M106 117c5-32 22-49 45-49 24 0 41 17 44 49Z" fill="${dark}" stroke="#15100d" stroke-width="4"/><path d="M103 117h94l-2 13h-90Z" fill="#161313" stroke="#0d0a09" stroke-width="2"/><path d="M201 122c10 17 10 33 0 49M99 122c-10 17-10 33 0 49" fill="none" stroke="${dark}" stroke-width="10" stroke-linecap="round"/></g>`;
    case 'bun': return `<g><path d="M111 120c4-32 20-50 40-50 22 0 37 18 40 50Z" fill="${dark}" stroke="#211117" stroke-width="4"/><circle cx="105" cy="98" r="22" fill="${dark}" stroke="#211117" stroke-width="4"/><circle cx="195" cy="98" r="22" fill="${dark}" stroke="#211117" stroke-width="4"/><path d="M103 71h94" stroke="${gold}" stroke-width="3"/><path d="m118 68-16-19M182 68l16-19" stroke="${gold}" stroke-width="4" stroke-linecap="round"/><path d="M134 69c10 7 23 7 33 0" fill="none" stroke="${c.accent}" stroke-width="3"/></g>`;
    case 'oldhelm': return `<g><path d="M108 117c7-33 24-51 42-51 20 0 37 18 43 51Z" fill="#9b743a" stroke="#302110" stroke-width="4"/><path d="M102 118h97l-7 15h-83Z" fill="#c5a25b" stroke="#302110" stroke-width="3"/><path d="M146 61h8V40h-8Z" fill="#d4b36e" stroke="#302110" stroke-width="2"/><path d="M150 38c9-15 20-20 32-15-5 14-16 24-32 29Z" fill="#e3d3b3" stroke="#302110" stroke-width="2"/></g>`;
    case 'bowribbon': return `<g><path d="M108 119c5-31 21-48 43-48 23 0 39 17 43 48Z" fill="${dark}" stroke="#241117" stroke-width="4"/><path d="M194 91c17-13 31-14 43-4-9 13-22 21-38 23Z" fill="#d54136" stroke="#3b0f0c" stroke-width="3"/><path d="M198 113c16-3 28 2 36 15-14 8-28 8-42 1Z" fill="#d54136" stroke="#3b0f0c" stroke-width="3"/><circle cx="195" cy="111" r="6" fill="${gold}" stroke="#3b0f0c" stroke-width="2"/></g>`;
    case 'eyepatch': return `<g><path d="M106 115c7-30 23-46 44-46 22 0 39 16 45 46Z" fill="${dark}" stroke="#101015" stroke-width="4"/><path d="M105 113h91l-3 13h-85Z" fill="#1c2330" stroke="#0e1118" stroke-width="3"/><path d="M103 142c31-10 65-7 96 8" fill="none" stroke="#111015" stroke-width="9"/><path d="M166 142c11-7 20-7 28 1-7 15-18 20-32 15Z" fill="#111015" stroke="#060607" stroke-width="2"/></g>`;
    case 'kingcrown': return `<g><path d="M111 117c7-29 23-44 40-44 18 0 34 15 40 44Z" fill="${dark}" stroke="#1c140f" stroke-width="4"/><path d="M114 115h73l8 18h-89Z" fill="${gold}" stroke="#2d1c0c" stroke-width="3"/><path d="m124 115 6-21 9 10 12-22 11 22 9-10 6 21Z" fill="#d4a43b" stroke="#2d1c0c" stroke-width="2"/><circle cx="150" cy="112" r="4" fill="#6bc3a1"/></g>`;
    case 'crown': return `<g><path d="M112 116c6-29 22-45 39-45 18 0 34 16 39 45Z" fill="${dark}" stroke="#151214" stroke-width="4"/><path d="M111 117h77l6 17h-88Z" fill="#22433b" stroke="${gold}" stroke-width="3"/><path d="m121 117 7-20 11 10 11-20 10 20 11-10 7 20Z" fill="#1b332e" stroke="${gold}" stroke-width="2"/></g>`;
    case 'bigbald': return `<g><path d="M112 116c5-34 23-52 40-52 19 0 36 18 40 52Z" fill="${c.skin}" stroke="#26170f" stroke-width="4"/><path d="M130 72c13-11 28-11 42 0" fill="none" stroke="${c.hair}" stroke-width="6" stroke-linecap="round"/><path d="M146 67h8v-19h-8Z" fill="${dark}" stroke="#26170f" stroke-width="2"/></g>`;
    case 'ladyhair': return `<g><path d="M101 132c1-47 19-71 50-71 32 0 50 25 48 71-10-20-22-31-38-32-20-1-37 10-60 32Z" fill="${dark}" stroke="#211117" stroke-width="4"/><path d="M103 119c-12 28-12 58 0 89M197 119c12 28 12 58 0 89" fill="none" stroke="${dark}" stroke-width="16" stroke-linecap="round"/><path d="M95 93c12-13 24-19 36-18M205 93c-12-13-24-19-36-18" fill="none" stroke="${gold}" stroke-width="3"/><path d="m112 75-15-20M191 75l15-20" stroke="${gold}" stroke-width="4" stroke-linecap="round"/></g>`;
    default: return '';
  }
}

function beardSVG(type, c) {
  const dark = c.hair;
  switch (type) {
    case 'long': return `<path d="M126 204c3 25 12 45 24 58 13-13 21-33 24-58-7 4-15 6-24 6s-17-2-24-6Z" fill="${dark}" stroke="#17100e" stroke-width="3"/><path d="M136 211c8 19 14 31 14 41 3-10 8-22 15-41" fill="none" stroke="#57443b" stroke-width="2" opacity=".5"/>`;
    case 'white': return `<path d="M121 200c2 29 13 54 29 73 17-19 28-44 31-73-10 11-20 17-31 17s-20-6-29-17Z" fill="#dedbd0" stroke="#5b554d" stroke-width="3"/><path d="M132 214c7 22 13 36 18 45 6-11 13-25 19-45" fill="none" stroke="#b9b3a7" stroke-width="2"/>`;
    case 'full': return `<path d="M117 195c3 30 13 54 33 65 21-11 31-35 34-65-10 9-21 15-34 15-12 0-23-6-33-15Z" fill="${dark}" stroke="#15100e" stroke-width="3"/><path d="M128 209c14 15 30 15 44 0" fill="none" stroke="#665247" stroke-width="2" opacity=".5"/>`;
    case 'short': return `<path d="M126 204c4 13 10 22 24 25 14-3 20-12 24-25-7 4-15 6-24 6s-17-2-24-6Z" fill="${dark}" stroke="#17100e" stroke-width="3"/>`;
    case 'goatee': return `<path d="M143 210c4 12 7 23 7 34 4-11 8-22 12-34-6 3-13 3-19 0Z" fill="${dark}" stroke="#17100e" stroke-width="2"/>`;
    default: return '';
  }
}

function weaponSVG(type, c) {
  const steel = '#dce6df'; const dark = '#241b17';
  switch (type) {
    case 'halberd': return `<g opacity=".82"><path d="M250 18 104 391" stroke="#5d3921" stroke-width="8"/><path d="M247 18c20 27 22 52 5 74l-19-12 4-42Z" fill="${steel}" stroke="${dark}" stroke-width="3"/><path d="M237 34c-28 4-48-4-61-24 27-2 48 5 61 24Z" fill="${c.armor}" stroke="${dark}" stroke-width="3"/><path d="M242 58c14 10 17 23 9 39" fill="none" stroke="${c.accent}" stroke-width="5"/></g>`;
    case 'guandao': return `<g opacity=".8"><path d="M62 385 230 28" stroke="#50311f" stroke-width="9"/><path d="M219 57c19-26 38-31 56-14-11 29-29 46-53 52l-10-14Z" fill="${steel}" stroke="${dark}" stroke-width="3"/><path d="M229 65c11-10 21-14 31-13" fill="none" stroke="${c.accent}" stroke-width="2"/></g>`;
    case 'spear': return `<g opacity=".82"><path d="M222 382 83 21" stroke="#4c3424" stroke-width="6"/><path d="M83 21 70 61l16-12 13 12Z" fill="${steel}" stroke="${dark}" stroke-width="3"/><path d="M78 58c-2 11 0 20 6 28" fill="none" stroke="${c.accent}" stroke-width="4"/></g>`;
    case 'sword': return `<g opacity=".78"><path d="M226 368 68 51" stroke="#493021" stroke-width="6"/><path d="M68 51 53 90l16-11 13 10Z" fill="${steel}" stroke="${dark}" stroke-width="3"/><path d="m54 91-12 20 25-9Z" fill="${c.armor}" stroke="${dark}" stroke-width="2"/></g>`;
    case 'blade': return `<g opacity=".8"><path d="M231 385 77 45" stroke="#463022" stroke-width="8"/><path d="M77 45 50 94c18-2 35-8 50-19Z" fill="${steel}" stroke="${dark}" stroke-width="3"/><path d="M61 82c-8 16-9 30-2 43" fill="none" stroke="${c.accent}" stroke-width="4"/></g>`;
    case 'bow': return `<g opacity=".78" fill="none"><path d="M247 64c-45 64-66 134-63 210" stroke="${c.armor}" stroke-width="7"/><path d="M247 64c29 62 26 131-8 205" stroke="${c.armor}" stroke-width="7"/><path d="M247 64c-4 81-7 149-8 205" stroke="#e6e2c9" stroke-width="1.5"/><path d="m224 156 64 12" stroke="${c.accent}" stroke-width="3"/></g>`;
    case 'mace': return `<g opacity=".8"><path d="M60 389 222 61" stroke="#4a3022" stroke-width="9"/><circle cx="229" cy="46" r="27" fill="${c.armor}" stroke="${dark}" stroke-width="4"/><path d="m229 4 5 22 21-5-15 16 14 14-22-1-3 22-9-20-19 10 11-19-17-15 22 2Z" fill="#796048" stroke="${dark}" stroke-width="2"/></g>`;
    case 'fan': return `<g opacity=".82"><path d="M208 311c-31-69-24-130 21-183" fill="none" stroke="#7a5837" stroke-width="5"/><path d="M218 138c28-35 61-43 100-25-20 48-54 70-101 66Z" fill="${c.armor}" stroke="${dark}" stroke-width="3"/><path d="M231 145c26-4 48-16 68-35M236 156c18-14 34-31 48-50M226 158c13-24 24-48 33-73" fill="none" stroke="#f0e5c9" stroke-width="1.6" opacity=".65"/></g>`;
    default: return '';
  }
}

function portraitSVG(general, id = uid('p')) {
  const c = general.colors;
  const key = `${id}${general.id}`.replace(/[^a-zA-Z0-9_-]/g, '');
  const isFemale = general.gender === 'f';
  const brow = general.face === 'fierce' ? 'M122 152 142 158M158 158 178 152' : general.face === 'beauty' ? 'M124 153q13-7 22 1M154 154q10-8 22-1' : 'M124 155q13-6 22 1M154 156q10-7 22-1';
  const eye = isFemale ? `<path d="M127 170q9-8 19 0-10 7-19 0Z" fill="#1b1110"/><path d="M154 170q9-8 19 0-10 7-19 0Z" fill="#1b1110"/><path d="M145 170h-4M180 170h-4" stroke="#1b1110" stroke-width="2"/>` : `<path d="M127 169h19M154 169h20" stroke="#21110e" stroke-width="4" stroke-linecap="round"/><circle cx="137" cy="169" r="2.5" fill="${general.id === 'simayi' ? '#c98936' : '#2b1611'}"/><circle cx="166" cy="169" r="2.5" fill="${general.id === 'sunquan' ? '#58b793' : '#2b1611'}"/>`;
  const eyepatch = general.headgear === 'eyepatch' ? `<path d="M155 153 181 179M157 178l22-22" stroke="#161515" stroke-width="4" opacity=".8"/>` : '';
  const faceShape = isFemale ? 'M114 137c10-27 28-40 37-40 15 0 31 13 38 40l-4 55c-4 22-17 37-35 40-18-3-31-18-35-40Z' : 'M112 139c7-29 24-44 39-44 17 0 33 15 39 44l-5 54c-5 22-18 35-34 38-17-3-30-16-34-38Z';
  const robe = `<path d="M91 389c4-73 22-122 54-143h36c32 21 50 70 54 143Z" fill="${c.robe}" stroke="#1b100c" stroke-width="5"/><path d="M118 249c13 19 26 28 38 28 15 0 28-9 39-28l-15-15h-48Z" fill="${c.skin}" stroke="#1b100c" stroke-width="3"/><path d="M130 243c-15 10-27 31-35 63l35 10 18-72ZM170 244c15 10 27 31 35 62l-34 11-19-73Z" fill="${c.armor}" stroke="#24160e" stroke-width="3"/><path d="M109 290c-18 11-29 31-35 63M191 290c18 11 29 31 35 63" fill="none" stroke="${c.accent}" stroke-width="4" opacity=".55"/><path d="M126 245 150 270l25-26" fill="none" stroke="${c.armor}" stroke-width="5"/>`;
  const shoulders = `<path d="M82 389c4-50 16-86 38-108l31 15-14 93ZM218 389c-4-50-16-86-38-108l-31 15 14 93Z" fill="${c.armor}" stroke="#1b100c" stroke-width="4" opacity=".9"/>`;
  return `<svg viewBox="0 0 300 390" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="bg${key}" x1="18" y1="2" x2="282" y2="388" gradientUnits="userSpaceOnUse"><stop stop-color="${c.bg}"/><stop offset=".55" stop-color="${c.bg}"/><stop offset="1" stop-color="${c.hair}"/></linearGradient><radialGradient id="glow${key}" cx="0" cy="0" r="1" gradientTransform="translate(151 156) rotate(90) scale(132)"><stop stop-color="${c.accent}" stop-opacity=".38"/><stop offset=".54" stop-color="${c.accent}" stop-opacity=".09"/><stop offset="1" stop-color="${c.accent}" stop-opacity="0"/></radialGradient><pattern id="dots${key}" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="${c.accent}" opacity=".18"/></pattern></defs><rect width="300" height="390" fill="url(#bg${key})"/><rect width="300" height="390" fill="url(#dots${key})" opacity=".5"/><circle cx="150" cy="157" r="125" fill="url(#glow${key})"/><circle cx="150" cy="157" r="105" fill="none" stroke="${c.accent}" stroke-opacity=".18"/><path d="M26 340c74-41 154-46 250-11M9 368c94-39 190-42 282-10" fill="none" stroke="${c.accent}" stroke-opacity=".22" stroke-width="2"/><text x="150" y="342" text-anchor="middle" fill="${c.accent}" opacity=".085" font-family="serif" font-size="170" font-weight="900">${general.name.slice(-1)}</text>${weaponSVG(general.weapon, c)}<g stroke-linejoin="round"><path d="M126 215h48v38c-8 15-32 15-48 0Z" fill="${c.skin}" stroke="#1b100c" stroke-width="4"/>${robe}${shoulders}<path d="${faceShape}" fill="${c.skin}" stroke="#1b100c" stroke-width="5"/><path d="M112 145c1-34 18-57 39-57 22 0 39 23 39 57-15-16-28-23-41-23-14 0-25 7-37 23Z" fill="${c.hair}" stroke="#1b100c" stroke-width="3"/><path d="M110 162c-11-1-16 7-14 21 2 9 8 14 15 12M190 162c11-1 16 7 14 21-2 9-8 14-15 12" fill="${c.skin}" stroke="#1b100c" stroke-width="4"/><path d="${brow}" fill="none" stroke="${c.hair}" stroke-width="${general.face === 'fierce' ? 5 : 3}" stroke-linecap="round"/>${eye}${eyepatch}<path d="M151 171c-1 10-3 18-6 24 5 3 10 4 15 2" fill="none" stroke="#875d49" stroke-width="2" stroke-linecap="round"/><path d="M139 211q12-5 23 0" fill="none" stroke="#7d3b34" stroke-width="2.5" stroke-linecap="round"/>${beardSVG(general.beard, c)}${headgearSVG(general.headgear, c)}${isFemale ? `<circle cx="128" cy="193" r="8" fill="#c96571" opacity=".15"/><circle cx="174" cy="193" r="8" fill="#c96571" opacity=".15"/>` : ''}</g><rect width="300" height="390" fill="none" stroke="${c.accent}" stroke-opacity=".13" stroke-width="2"/></svg>`;
}

function bioFor(general) {
  return general.bio || CHARACTER_BIOS[general.id] || general.lore;
}

function cardArtImage(general, grade) {
  const suffix = CARD_ART_SUFFIX[grade] || '';
  const wantsVariant = CARD_ART_VARIANTS_READY && Boolean(suffix);
  const hasVariant = wantsVariant && CARD_ART_VARIANTS[general.id]?.[grade];
  return {
    src: hasVariant ? 'assets/cards/' + general.id + suffix + '.webp' : (CARD_ART[general.id] || ''),
    missingVariant: wantsVariant && !hasVariant
  };
}

function cardArtMarkup(general, id = uid("art"), className = "", options = {}) {
  const grade = options.grade || cardGrade(general, options.stars || 1);
  const art = cardArtImage(general, grade);
  const image = art.src;
  const missingVariant = art.missingVariant;
  const imageStyle = CARD_ART_READY && image ? "background-image:url(" + image + ")" : "";
  const lazyImage = image ? image.replace('assets/cards/', 'assets/cards/thumbs/') : '';
  const lazyAttr = CARD_ART_READY && lazyImage && options.lazy ? 'data-card-image="' + lazyImage + '"' : '';
  const eagerStyle = !options.lazy ? 'style="' + imageStyle + '"' : '';
  return `<div class="card-art ${className} ${missingVariant ? 'is-variant-missing' : ''}">
    <div class="card-art__fallback">${portraitSVG(general, id)}</div>
    <div class="card-art__fill" ${eagerStyle}></div>
    <div class="card-art__image" role="img" aria-label="${general.name}武将卡插画" ${eagerStyle} ${lazyAttr}></div>
    ${missingVariant ? '<span class="art-pending">立绘生成中</span>' : ''}
  </div>`;
}

function preloadResultArt(results) {
  const sources = [...new Set(results.map(result => cardArtImage(
    result.general,
    cardGrade(result.general, starCount(result.totalCount || 1))
  ).src).filter(Boolean))];
  // 在视频演出期间完成解码，结果页只切换可见性，绝不清空卡图制造黑块。
  return Promise.allSettled(sources.map(src => {
    const image = new Image();
    image.decoding = 'async';
    image.src = src;
    return (image.decode ? image.decode() : Promise.resolve()).catch(() => {});
  }));
}

function goldSparkles() {
  return `<span class="gold-spark" style="top:7%;left:5%;--spark-delay:-.2s;--spark-size:7px"></span>
    <span class="gold-spark" style="top:22%;right:3%;--spark-delay:-1.1s;--spark-size:5px"></span>
    <span class="gold-spark" style="bottom:12%;left:4%;--spark-delay:-1.8s;--spark-size:6px"></span>`;
}

function gameCardHTML(general, options = {}) {
  const owned = state.owned[general.id];
  const count = Number(owned?.count) || 0;
  const stars = starCount(Math.max(1, count));
  const grade = cardGrade(general, stars);
  const result = options.result;
  const isNew = Boolean(result?.isNew);
  const duplicate = !isNew && result;
  const style = `--rank-color:${RANK_COLOR[grade]};--card-bg:${general.colors.bg}`;
  return `<article class="game-card game-card--${rankClass(grade)} ${options.className || ''}" style="${style}" data-rank="${grade}" data-stars="${stars}" data-general="${general.id}" aria-label="${rankLabel(grade)} ${general.name}">
    <div class="game-card__art">${cardArtMarkup(general, uid(`card${general.id}`), "", { stars })}</div><div class="game-card__shade"></div><div class="game-card__foil"></div><span class="card-tier-aura" aria-hidden="true"></span>${goldSparkles()}
    <div class="game-card__top"><span class="game-card__rank">${rankLabel(grade)}</span><span class="game-card__faction">${general.faction}</span></div><span class="game-card__stars">${'★'.repeat(stars)}</span>
    ${isNew ? '<span class="game-card__new">NEW</span>' : duplicate ? `<span class="game-card__dupe">重复 +${result.soulGain} 魂</span>` : ''}
    <div class="game-card__bottom"><div class="game-card__name">${general.name}</div><div class="game-card__epithet">${general.epithet}</div></div>
  </article>`;
}

/* --------------------------------------------------------------------------
   UI state and rendering
   -------------------------------------------------------------------------- */

const dom = {
  coin: $('#coin-value'),
  levelValue: $('#level-value'),
  xpCurrent: $('#xp-current'),
  xpNeeded: $('#xp-needed'),
  xpFill: $('#xp-fill'),
  pityCurrent: $('#pity-current'),
  pityFill: $('#pity-fill'),
  pityTrack: $('#pity-track'),
  collectionCount: $('#collection-count'),
  collectionOwned: $('#collection-owned'),
  recentStrip: $('#recent-strip'),
  featuredPortrait: $('#featured-portrait'),
  soundToggle: $('#sound-toggle'),
  collectionView: $('#collection-view'),
  historyView: $('#history-view'),
  viewScrim: $('#app-overlay-scrim'),
  collectionGrid: $('#collection-grid'),
  drawHistory: $('#draw-history'),
  summon: $('#summon-screen'),
  packStage: $('#pack-stage'),
  revealStage: $('#reveal-stage'),
  resultsStage: $('#results-stage'),
  pack: $('#card-pack'),
  packOpen: $('#pack-open-btn'),
  packCount: $('#pack-count'),
  revealLabel: $('#reveal-label'),
  heroReveal: $('#hero-reveal'),
  revealParticles: $('#reveal-particles'),
  summonVfx: $('#summon-vfx'),
  summonVideo: $('#summon-bg-video'),
  summonRitual: $('.summon-ritual'),
  celestialArray: $('#celestial-array'),
  phoenixHalo: $('#phoenix-halo'),
  showAll: $('#show-all'),
  resultsGrid: $('#results-grid'),
  resultsTitle: $('#results-title'),
  resultsXp: $('#results-xp'),
  resultsSummary: $('#results-summary'),
  drawAgain: $('#draw-again'),
  againCost: $('#again-cost'),
  levelup: $('#levelup-banner'),
  levelupValue: $('#levelup-value'),
  levelupReward: $('#levelup-reward'),
  modalScrim: $('#modal-scrim'),
  generalModal: $('#general-modal'),
  generalModalArt: $('#general-modal-art'),
  ratesModal: $('#rates-modal'),
  supplyModal: $('#supply-modal'),
  toast: $('#toast')
};

function updateHeader() {
  dom.coin.textContent = INFINITE_CURRENCY ? '∞' : formatInt(state.currency);
  dom.levelValue.textContent = state.level;
  dom.xpCurrent.textContent = state.xp;
  dom.xpNeeded.textContent = xpNeeded();
  dom.xpFill.style.width = `${Math.min(100, (state.xp / xpNeeded()) * 100)}%`;
  dom.pityCurrent.textContent = state.pity;
  dom.pityFill.style.width = `${Math.min(100, (state.pity / 90) * 100)}%`;
  dom.pityTrack.setAttribute('aria-valuenow', String(state.pity));
  dom.collectionCount.textContent = ownedCount();
  const totalLabel = document.querySelector('#collection-total');
  if (totalLabel) totalLabel.textContent = '/ ' + CARD_POOL.length;
  document.getElementById('draw-ten').querySelector('.draw-button__ribbon').textContent = '十连 · 神将 90 抽保底';
  dom.soundToggle.classList.toggle('is-muted', !state.sound);
  dom.soundToggle.setAttribute('aria-pressed', String(state.sound));
  dom.soundToggle.setAttribute('aria-label', state.sound ? '关闭音效' : '开启音效');
}

function renderFeatured() {
  const unlocked = Boolean(state.owned[FEATURED.id]?.count);
  const kicker = $('.featured-banner__kicker');
  const title = $('#featured-title');
  const copy = $('.featured-banner p');
  const meta = $('.featured-banner__meta');
  const stamp = $('.featured-banner__stamp');
  const detail = $('#featured-detail');
  if (!unlocked) {
    dom.featuredPortrait.innerHTML = '<div class="featured-mystery-card" aria-hidden="true"><b>?</b><span>未识</span></div>';
    kicker.textContent = '无双神将 · 身份未明';
    title.innerHTML = '<small>神秘无双</small>？？？';
    copy.textContent = '点将之后，方可窥见真名。';
    meta.innerHTML = '<span class="rank-badge rank-badge--mystery">?</span><span>神将合计 0.10%</span>';
    stamp.textContent = '?';
    detail.disabled = true;
    detail.innerHTML = '尚未揭晓 <span>?</span>';
    return;
  }
  dom.featuredPortrait.innerHTML = cardArtMarkup(FEATURED, 'featured');
  kicker.textContent = '无双神将 · 已入麾下';
  title.innerHTML = '<small>人中吕布</small>吕布';
  copy.textContent = '马中赤兔，方天画戟。';
  meta.innerHTML = '<span class="rank-badge rank-badge--ur">神</span><span>神将合计 0.10%</span>';
  stamp.textContent = 'UP!';
  detail.disabled = false;
  detail.innerHTML = '查看武将 <span>↗</span>';
}

function renderRecent() {
  if (!state.history.length) {
    dom.recentStrip.innerHTML = '<div class="recent-empty">还没有点将记录<br><span>开一包，看看谁来投奔你</span></div>';
    return;
  }
  dom.recentStrip.innerHTML = state.history.slice(0, 10).map(entry => {
    const general = GENERAL_BY_ID[entry.id];
    if (!general) return '';
    return `<button class="recent-chip" type="button" data-general="${general.id}" data-rank="${cardGrade(general, starCount(state.owned[general.id]?.count || 1))}" data-stars="${starCount(state.owned[general.id]?.count || 1)}" style="--rank-color:${RANK_COLOR[general.rank]}" aria-label="查看 ${general.name}">
      <span class="recent-chip__art">${cardArtMarkup(general, uid(`recent${general.id}`), "", { stars: starCount(state.owned[general.id]?.count || 1) })}</span>
      <small>${rankLabel(cardGrade(general, starCount(state.owned[general.id]?.count || 1)))}</small><b>${general.name}</b>
    </button>`;
  }).join('');
}

const GENERAL_BY_ID = Object.fromEntries(GENERALS.map(general => [general.id, general]));

let cardMotionObserver = null;
function renderCollection() {
  if (cardMotionObserver) cardMotionObserver.disconnect();
  const onlyOwned = $('#owned-only').checked;
  const list = CARD_POOL
    .filter(general => currentFilter === 'all' || cardGrade(general, starCount(state.owned[general.id]?.count || 1)) === currentFilter)
    .filter(general => !onlyOwned || state.owned[general.id])
    .sort((a, b) => RANK_VALUE[cardGrade(b, starCount(state.owned[b.id]?.count || 1))] - RANK_VALUE[cardGrade(a, starCount(state.owned[a.id]?.count || 1))] || a.name.localeCompare(b.name, 'zh-CN'));
  dom.collectionOwned.textContent = ownedCount();
  if (!list.length) {
    dom.collectionGrid.innerHTML = '<div class="collection-empty">这一栏还没有武将。<br>去点将台开一包吧。</div>';
    return;
  }
  dom.collectionGrid.innerHTML = list.map(general => {
    const owned = state.owned[general.id];
    const count = Number(owned?.count) || 0;
    if (!count) {
      return `<button class="collection-card is-locked collection-card--mystery" type="button" data-mystery="true" aria-label="尚未招募的神秘武将">
        <span class="mystery-card__sigil" aria-hidden="true"><i>?</i><small>未识之将</small></span>
        <span class="collection-card__top"><span class="collection-card__rank">未知</span></span>
        <span class="collection-card__info"><strong>？？？</strong><small>尚未点将<i>?</i></small><span class="collection-card__bio"><b>人物志</b> ？？？</span></span>
      </button>`;
    }
    const stars = starCount(Math.max(1, count));
    const grade = cardGrade(general, stars);
    return `<button class="collection-card" type="button" data-general="${general.id}" style="--rank-color:${RANK_COLOR[grade]};--card-bg:${general.colors.bg}" data-rank="${grade}" data-stars="${stars}" aria-label="查看 ${general.name}的人物志">
      <span class="collection-card__art">${cardArtMarkup(general, uid(`collection${general.id}`), "", { lazy: true, stars })}</span><span class="card-tier-aura" aria-hidden="true"></span><span class="card-shine" aria-hidden="true"></span>${goldSparkles()}
      <span class="collection-card__top"><span class="collection-card__rank">${rankLabel(grade)}</span><span class="collection-card__stars">${'★'.repeat(stars)}</span></span>
      ${count > 1 ? `<span class="collection-card__new">重复 ×${count - 1}</span>` : ''}
      <span class="collection-card__info"><strong>${general.name}</strong><small>${general.faction} · ${general.role}<i>×${count}</i></small><span class="collection-card__bio"><b>人物志</b> ${bioFor(general)}</span></span>
    </button>`;
  }).join('');
  observeLazyArt(dom.collectionGrid);
  observeCardMotion(dom.collectionGrid);
}

/* 只让进入视口的卡片播放氛围动效，屏外卡片保持静止，
   避免 48 张卡的动画层同时占用合成器。 */
function observeCardMotion(root) {
  const cards = $$('.collection-card', root);
  if (!cards.length) return;
  if (!('IntersectionObserver' in window)) {
    cards.forEach(card => card.classList.add('is-active'));
    return;
  }
  if (!cardMotionObserver) {
    cardMotionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        entry.target.classList.toggle('is-active', entry.isIntersecting);
      });
    }, { rootMargin: '60px 0px', threshold: 0 });
  }
  cards.forEach(card => cardMotionObserver.observe(card));
}

let cardImageObserver = null;
function observeLazyArt(root) {
  const images = $$('[data-card-image]', root);
  if (!images.length) return;
  if (!('IntersectionObserver' in window)) {
    images.forEach(el => { el.style.backgroundImage = 'url(' + el.dataset.cardImage + ')'; el.removeAttribute('data-card-image'); });
    return;
  }
  if (!cardImageObserver) {
    cardImageObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.style.backgroundImage = 'url(' + el.dataset.cardImage + ')';
        el.removeAttribute('data-card-image');
        cardImageObserver.unobserve(el);
      });
    }, { rootMargin: '240px 0px' });
  }
  images.forEach(el => cardImageObserver.observe(el));
}

function bestRank() {
  const ids = CARD_POOL.map(general => general.id).filter(id => state.owned[id]?.count > 0);
  if (!ids.length) return '—';
  const grades = ids.map(id => { const general = GENERAL_BY_ID[id]; return general ? cardGrade(general, starCount(state.owned[id]?.count || 1)) : null; }).filter(Boolean);
  const rank = grades.sort((a, b) => RANK_VALUE[b] - RANK_VALUE[a])[0];
  return rank ? rankLabel(rank) : '—';
}

function renderHistory() {
  $('#history-level').textContent = state.level;
  $('#history-xp-copy').textContent = `${state.xp} / ${xpNeeded()}`;
  $('#history-xp-fill').style.width = `${Math.min(100, (state.xp / xpNeeded()) * 100)}%`;
  $('#history-total').textContent = state.totalPulls;
  $('#history-best').textContent = bestRank();
  $('#history-soul').textContent = state.soul;
  if (!state.history.length) {
    dom.drawHistory.innerHTML = '<li class="draw-history-empty">乱世还未回应你的召唤。<br>去点将台，开出第一张武将牌。</li>';
    return;
  }
  dom.drawHistory.innerHTML = state.history.slice(0, 60).map(entry => {
    const general = GENERAL_BY_ID[entry.id];
    if (!general) return '';
    return `<li class="history-item">
      <span class="history-item__rank" style="--rank-color:${RANK_COLOR[cardGrade(general, starCount(state.owned[general.id]?.count || 1))]}">${rankLabel(cardGrade(general, starCount(state.owned[general.id]?.count || 1)))}</span>
      <span class="history-item__name">${general.name}<small>${general.faction} · ${general.role} · ${formatClock(entry.time)}</small></span>
      <span class="history-item__tag ${entry.isNew ? '' : 'is-dup'}">${entry.isNew ? '初次收录' : `+${entry.soulGain} 魂`}</span>
    </li>`;
  }).join('');
}

function formatClock(timestamp) {
  return new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(timestamp));
}

function refreshAll() {
  updateHeader();
  renderRecent();
  renderCollection();
  renderHistory();
  window.SanguoBattle?.refreshHub?.();
}

/* --------------------------------------------------------------------------
   Navigation / dialogs
   -------------------------------------------------------------------------- */

function setNav(view) {
  $$('.nav-btn').forEach(button => button.classList.toggle('is-active', button.dataset.view === view));
}

function openView(type) {
  const target = type === 'collection' ? dom.collectionView : dom.historyView;
  const other = type === 'collection' ? dom.historyView : dom.collectionView;
  lastFocused = document.activeElement;
  other.hidden = true;
  other.classList.remove('is-visible');
  activeView = type;
  target.hidden = false;
  dom.viewScrim.hidden = false;
  if (type === 'collection') renderCollection(); else renderHistory();
  setNav(type);
  requestAnimationFrame(() => {
    target.classList.add('is-visible');
    dom.viewScrim.classList.add('is-visible');
    target.querySelector('.back-btn')?.focus({ preventScroll: true });
  });
}

function closeView(restoreFocus = true) {
  if (!activeView) return;
  const target = activeView === 'collection' ? dom.collectionView : dom.historyView;
  target.classList.remove('is-visible');
  dom.viewScrim.classList.remove('is-visible');
  activeView = null;
  setNav('home');
  window.setTimeout(() => {
    target.hidden = true;
    if (!activeView) dom.viewScrim.hidden = true;
  }, 340);
  if (restoreFocus && lastFocused instanceof HTMLElement) lastFocused.focus({ preventScroll: true });
}

function openGeneralModal(id, allowLocked = false) {
  const general = GENERAL_BY_ID[id];
  if (!general || (!allowLocked && !state.owned[id])) return;
  const owned = state.owned[id] || { count: 0 };
  lastFocused = document.activeElement;
  activeModal = 'general';
  const modalStars = starCount(owned.count);
  const modalGrade = cardGrade(general, modalStars);
  modalGeneralId = general.id;
  modalPreviewGrade = modalGrade;
  dom.generalModal.style.setProperty('--rank-color', RANK_COLOR[modalGrade]);
  dom.generalModal.style.setProperty('--gold-2', RANK_COLOR[modalGrade]);
  renderModalArt(general, modalGrade, modalStars);
  updateGradeGallery(modalGrade);
  $('#general-modal-rank').textContent = rankLabel(modalGrade);
  $('#general-modal-rank').style.background = RANK_COLOR[modalGrade];
  $('#general-modal-faction').textContent = `${general.faction} · ${general.title}`;
  $('#general-modal-title').textContent = general.name;
  $('#general-modal-epithet').textContent = general.epithet;
  $('#general-modal-stars').textContent = '★'.repeat(modalStars);
  $('#general-modal-lore').textContent = general.lore;
  $('#general-modal-faction-stat').textContent = general.faction;
  $('#general-modal-role').textContent = general.role;
  $('#general-modal-dup').textContent = `${Math.max(0, owned.count - 1)} 次`;
  $('#general-modal-quote').textContent = `“${general.quote}”`;
  dom.modalScrim.hidden = false;
  dom.generalModal.hidden = false;
  document.body.classList.add('modal-open');
  requestAnimationFrame(() => {
    dom.generalModal.classList.add('is-visible');
    dom.modalScrim.classList.add('is-visible');
    $('#general-modal-close').focus({ preventScroll: true });
  });
}

function dateKeyNow() {
  const now = new Date();
  return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
}

function currencyRoom() {
  return Math.max(0, (state.currencyCap || REGEN_CAP) - state.currency);
}

function applyRegen(now = Date.now()) {
  const cap = state.currencyCap || REGEN_CAP;
  if (state.currency >= cap) { state.lastRegenAt = now; return 0; }
  if (!state.lastRegenAt) state.lastRegenAt = now;
  const elapsed = now - state.lastRegenAt;
  const gained = Math.min(Math.floor(elapsed / REGEN_INTERVAL), cap - state.currency);
  if (gained > 0) {
    state.currency += gained;
    state.lastRegenAt += gained * REGEN_INTERVAL;
    if (state.currency >= cap) state.lastRegenAt = now;
    saveState();
    updateHeader();
    if (activeModal === "supply") updateSupplyUI();
  }
  return gained;
}

function addSupply(amount, label) {
  const gain = Math.min(amount, currencyRoom());
  if (gain <= 0) {
    showToast("虎符已经满了，先去点将消耗一些吧");
    playDenied();
    return 0;
  }
  state.currency += gain;
  if (state.currency >= (state.currencyCap || REGEN_CAP)) state.lastRegenAt = Date.now();
  saveState();
  updateHeader();
  updateSupplyUI();
  showToast(label + " +" + gain + " 虎符");
  playClick();
  return gain;
}

function updateSupplyUI() {
  const cap = state.currencyCap || REGEN_CAP;
  const room = currencyRoom();
  const dailyButton = $("#claim-daily");
  const reportButton = $("#claim-report");
  if (INFINITE_CURRENCY) {
    $("#supply-current").textContent = "∞";
    $("#supply-cap").textContent = "测试模式";
    $("#supply-regen").textContent = "无限供应";
    $("#supply-progress-fill").style.width = "100%";
    dailyButton.disabled = true;
    reportButton.disabled = true;
    $("#daily-status").textContent = "测试期无需领取";
    $("#report-status").textContent = "测试期无需领取";
    return;
  }
  $("#supply-current").textContent = state.currency;
  $("#supply-cap").textContent = cap;
  const regenText = $("#supply-regen");
  const progress = $("#supply-progress-fill");
  if (room <= 0) {
    regenText.textContent = "已满";
    progress.style.width = "100%";
  } else {
    const elapsed = Math.max(0, Date.now() - (state.lastRegenAt || Date.now()));
    const remain = Math.max(0, REGEN_INTERVAL - (elapsed % REGEN_INTERVAL));
    const minutes = String(Math.floor(remain / 60000)).padStart(2, "0");
    const seconds = String(Math.floor((remain % 60000) / 1000)).padStart(2, "0");
    regenText.textContent = minutes + ":" + seconds + " 后 +1";
    progress.style.width = ((1 - remain / REGEN_INTERVAL) * 100).toFixed(1) + "%";
  }
  const dailyDone = state.dailyClaimDate === dateKeyNow();
  dailyButton.disabled = dailyDone || room <= 0;
  $("#daily-status").textContent = dailyDone ? "今日已领取" : room <= 0 ? "虎符已满" : "今日可领取";
  const reportRemain = Math.max(0, REPORT_COOLDOWN - (Date.now() - (state.reportClaimAt || 0)));
  reportButton.disabled = reportRemain > 0 || room <= 0;
  if (reportRemain > 0) {
    const mins = Math.ceil(reportRemain / 60000);
    $("#report-status").textContent = mins + " 分钟后可再次领取";
  } else {
    $("#report-status").textContent = room <= 0 ? "虎符已满" : "可以领取";
  }
}

function openSupplyModal() {
  applyRegen();
  lastFocused = document.activeElement;
  activeModal = "supply";
  updateSupplyUI();
  dom.modalScrim.hidden = false;
  dom.supplyModal.hidden = false;
  document.body.classList.add("modal-open");
  requestAnimationFrame(() => {
    dom.supplyModal.classList.add("is-visible");
    dom.modalScrim.classList.add("is-visible");
    $("#supply-close").focus({ preventScroll: true });
  });
}

function claimDailySupply() {
  if (state.dailyClaimDate === dateKeyNow()) { showToast("今日军饷已经领取过了"); return; }
  if (addSupply(DAILY_SUPPLY, "每日军饷")) state.dailyClaimDate = dateKeyNow();
  saveState();
  updateSupplyUI();
}

function claimReportSupply() {
  const remain = REPORT_COOLDOWN - (Date.now() - (state.reportClaimAt || 0));
  if (remain > 0) { showToast("军报还在路上，请稍后再来"); return; }
  if (addSupply(REPORT_SUPPLY, "军报补给")) state.reportClaimAt = Date.now();
  saveState();
  updateSupplyUI();
}


function renderModalArt(general, grade, stars) {
  dom.generalModalArt.innerHTML = cardArtMarkup(general, uid('modal' + general.id + grade), '', { stars, grade });
}

function updateGradeGallery(activeGrade) {
  $$('#grade-gallery button').forEach(button => {
    const grade = button.dataset.grade;
    const available = grade === 'R' || Boolean(CARD_ART_VARIANTS[modalGeneralId]?.[grade]);
    const active = grade === activeGrade;
    button.disabled = !available;
    button.classList.toggle('is-active', active);
    button.classList.toggle('is-missing', !available);
    button.setAttribute('aria-pressed', String(active));
    button.title = available ? rankLabel(grade) + '立绘' : '该阶立绘生成中';
  });
}

function openRatesModal() {
  lastFocused = document.activeElement;
  activeModal = 'rates';
  dom.modalScrim.hidden = false;
  dom.ratesModal.hidden = false;
  document.body.classList.add('modal-open');
  requestAnimationFrame(() => {
    dom.ratesModal.classList.add('is-visible');
    dom.modalScrim.classList.add('is-visible');
    $('#rates-modal-close').focus({ preventScroll: true });
  });
}

function closeModal(restoreFocus = true) {
  if (!activeModal) return;
  const target = activeModal === 'general' ? dom.generalModal : activeModal === 'rates' ? dom.ratesModal : dom.supplyModal;
  target.classList.remove('is-visible');
  dom.modalScrim.classList.remove('is-visible');
  activeModal = null;
  window.setTimeout(() => {
    target.hidden = true;
    if (!activeModal) {
      dom.modalScrim.hidden = true;
      document.body.classList.remove('modal-open');
    }
  }, 300);
  if (restoreFocus && lastFocused instanceof HTMLElement) lastFocused.focus({ preventScroll: true });
}

function showToast(message) {
  clearTimeout(toastTimer);
  dom.toast.textContent = message;
  dom.toast.classList.add('is-visible');
  toastTimer = window.setTimeout(() => dom.toast.classList.remove('is-visible'), 2300);
}

/* --------------------------------------------------------------------------
   Gacha / duplicate / level systems
   -------------------------------------------------------------------------- */

function rollRank(pityValue) {
  if (pityValue >= 89) return 'UR';
  const roll = Math.random() * 100;
  let threshold = 0;
  for (const rank of ['UR', 'SSR', 'SR']) {
    threshold += DRAW_RATES[rank];
    if (roll < threshold) return rank;
  }
  return 'R';
}

function pickGeneral(rank) {
  const pool = CARD_POOL.filter(general => general.rank === rank);
  if (rank === 'UR' && Math.random() < 0.5) return FEATURED;
  return pool[Math.floor(Math.random() * pool.length)];
}

function preparePull(count) {
  const results = [];
  let pity = state.pity;
  for (let index = 0; index < count; index += 1) {
    const rank = rollRank(pity);
    const general = pickGeneral(rank);
    results.push(general);
    pity = rank === 'UR' ? 0 : Math.min(90, pity + 1);
  }

  return {
    count,
    cost: count === 10 ? DRAW_COST.ten : DRAW_COST.one,
    results,
    finalPity: pity,
    committed: false,
    resultsShown: false
  };
}

function addExperience(amount) {
  state.xp += amount;
  let levels = 0;
  while (state.xp >= xpNeeded(state.level)) {
    state.xp -= xpNeeded(state.level);
    state.level += 1;
    levels += 1;
    if (state.level > 99) { state.xp = 0; break; }
  }
  const reward = levels * 2;
  state.currency = Math.min(state.currencyCap || REGEN_CAP, state.currency + reward);
  return { levels, reward };
}

function commitPull(pull) {
  if (!INFINITE_CURRENCY) {
    state.currency -= pull.cost;
    if (state.currency < (state.currencyCap || REGEN_CAP)) state.lastRegenAt = Date.now();
  }
  let soulGain = 0;
  let newCount = 0;
  const enriched = pull.results.map(general => {
    const previous = state.owned[general.id]?.count || 0;
    const isNew = previous === 0;
    const gained = isNew ? 0 : RANK_SOUL[general.rank];
    state.owned[general.id] = { count: previous + 1 };
    if (!isNew) {
      if (!state.fragments || typeof state.fragments !== 'object') state.fragments = {};
      state.fragments[general.id] = (state.fragments[general.id] || 0) + gained;
    }
    state.soul += gained;
    soulGain += gained;
    if (isNew) newCount += 1;
    return { general, isNew, soulGain: gained, totalCount: previous + 1 };
  });

  state.pity = pull.finalPity;
  state.totalPulls += pull.count;
  const xpGain = pull.count === 10 ? 150 : 12;
  const levelResult = addExperience(xpGain);
  const now = Date.now();
  const entries = enriched.map((result, index) => ({
    id: result.general.id,
    time: now + index,
    isNew: result.isNew,
    soulGain: result.soulGain
  }));
  state.history = [...entries.reverse(), ...state.history].slice(0, 160);
  saveState();
  refreshAll();
  return { results: enriched, soulGain, newCount, xpGain, ...levelResult };
}

/* --------------------------------------------------------------------------
   Summon flow
   -------------------------------------------------------------------------- */

function stopSummonVideo() {
  if (!dom.summonVideo) return;
  try {
    dom.summonVideo.pause();
    dom.summonVideo.currentTime = 0;
  } catch (_) {}
}

function clearSummonTimers() {
  clearTimeout(revealTimer);
  clearTimeout(packTimer);
  clearTimeout(levelTimer);
  vfxTimers.forEach(timer => clearTimeout(timer));
  vfxTimers = [];
  stopSummonVFX();
  stopSummonVideo();
}

function resetSummonClasses() {
  dom.summon.classList.remove('is-visible', 'is-shaking', 'is-results');
  dom.summon.style.removeProperty('--burst-color');
  dom.revealStage.classList.remove('is-revealed', 'is-bursting', 'is-cinematic', 'is-video-mode');
  stopSummonVideo();
  dom.summonRitual.classList.remove('is-visible', 'is-revealed', 'is-bursting');
  dom.resultsStage.classList.remove('is-entering');
  dom.levelup.classList.remove('is-visible');
  dom.levelup.hidden = true;
}

function startDraw(count) {
  if (currentPull && !currentPull.committed && !dom.summon.hidden) return;
  // 提前把演出视频拉起来：reveal-stage 在 display:none 时浏览器不会加载 video，
  // 等真正开包再加载会黑屏 1~2 秒。
  if (dom.summonVideo && dom.summonVideo.readyState === 0) {
    try { dom.summonVideo.load(); } catch (_) {}
  }
  const cost = count === 10 ? DRAW_COST.ten : DRAW_COST.one;
  if (!INFINITE_CURRENCY && state.currency < cost) {
    playDenied();
    openSupplyModal();
    return;
  }
  clearSummonTimers();
  lastFocused = document.activeElement;
  currentPull = preparePull(count);
  resetSummonClasses();
  dom.packStage.hidden = false;
  dom.revealStage.hidden = true;
  dom.resultsStage.hidden = true;
  dom.resultsStage.classList.remove('is-entering');
  dom.pack.classList.remove('is-opening');
  dom.pack.disabled = false;
  dom.packOpen.disabled = false;
  dom.packCount.textContent = count === 10 ? '十连 · 神将 90 抽保底' : '单抽 · 测试免费';
  $('#summon-kicker').textContent = count === 10 ? 'TEN DRAW PACK' : 'SINGLE DRAW PACK';
  $('#summon-title').textContent = '名将匣';
  dom.summon.hidden = false;
  document.body.classList.add('summon-open');
  requestAnimationFrame(() => {
    dom.summon.classList.add('is-visible');
    dom.pack.focus({ preventScroll: true });
  });
  playClick();
}

function openPack() {
  if (!currentPull || currentPull.committed) return;
  currentPull.committed = true;
  const summary = commitPull(currentPull);
  currentPull.summary = summary;
  currentPull.results = summary.results;
  preloadResultArt(currentPull.results);
  dom.pack.disabled = true;
  dom.packOpen.disabled = true;
  dom.pack.classList.add('is-opening');
  playPack();
  vibrate([18, 35, 28]);
  packTimer = window.setTimeout(() => {
    dom.packStage.hidden = true;
    showReveal();
  }, 520);
}

function showReveal() {
  const results = currentPull.results;
  const gradeOf = result => cardGrade(result.general, starCount(result.totalCount || 1));
  const top = [...results].sort((a, b) => RANK_VALUE[gradeOf(b)] - RANK_VALUE[gradeOf(a)])[0];
  const rank = gradeOf(top);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 视频就是主演出：就绪时绝不启动 Canvas / 重型 CSS 动画。
  const useVideo = Boolean(dom.summonVideo && !reduceMotion && dom.summonVideo.readyState >= 2);
  const isNativeFile = location.protocol === 'file:';
  const highRarity = RANK_VALUE[rank] >= RANK_VALUE.SSR && !reduceMotion && !useVideo && !isNativeFile;
  const phrase = rank === "UR" ? "无双降临" : rank === "SSR" ? "神将现世" : rank === "SR" ? "豪杰来投" : "新将入列";

  dom.revealStage.hidden = false;
  dom.resultsStage.hidden = true;
  dom.revealStage.classList.remove("is-revealed", "is-bursting", "is-cinematic");
  dom.revealStage.classList.toggle("is-video-mode", useVideo);
  dom.summonRitual.classList.remove("is-bursting", "is-revealed", "is-visible");
  dom.summon.style.setProperty("--burst-color", RANK_COLOR[rank]);
  dom.revealLabel.innerHTML = "<small>" + rankLabel(rank) + " · " + top.general.title + "</small><strong>" + phrase + "</strong>";
  dom.heroReveal.innerHTML = '<div class="jade-orbit"><div class="jade-flip-card"><div class="jade-card-back"><div class="jade-cloud"></div><span class="jade-core"></span></div><div class="jade-card-front">' + gameCardHTML(top.general, { result: top }) + '</div></div></div>';
  dom.revealParticles.innerHTML = (useVideo || highRarity) ? "" : Array.from({ length: 18 }, (_, index) => {
    const x = 35 + Math.random() * 30;
    const y = 38 + Math.random() * 20;
    const dx = (Math.random() - .5) * 220;
    const dy = (Math.random() - .5) * 250;
    return '<i class="particle" style="--x:' + x + '%;--y:' + y + '%;--s:' + (2 + Math.random() * 6) + 'px;--color:' + (index % 3 === 0 ? "#fff0a5" : RANK_COLOR[rank]) + ';--dx:' + dx + 'px;--dy:' + dy + 'px;--d:' + (1.3 + Math.random() * 1.5) + 's;--delay:' + (Math.random() * .6) + 's;--ease:ease-out"></i>';
  }).join("");

  if (useVideo) {
    try {
      dom.summonVideo.currentTime = 0;
      const playing = dom.summonVideo.play();
      if (playing && playing.catch) playing.catch(() => {});
    } catch (_) {}
    // 视频先推进到光柱爆发，再让卡牌从光中翻出；卡牌在此之前保持隐藏。
    queueVfx(() => {
      dom.revealStage.classList.add("is-bursting");
      playBurst(rank);
      vibrate(rank === "UR" ? [35, 55, 90, 45, 130] : rank === "SSR" ? [25, 45, 65] : 18);
    }, VIDEO_BURST_AT_MS);
    queueVfx(() => {
      dom.revealStage.classList.add("is-revealed");
      playReveal(rank);
    }, VIDEO_REVEAL_AT_MS);
    revealTimer = window.setTimeout(showResults, VIDEO_RESULTS_AT_MS);
    return;
  }

  if (highRarity) {
    dom.revealStage.classList.add("is-cinematic");
    dom.summonRitual.classList.add("is-visible");
    // 非 Android 文件环境可作为降级效果，但不再启动逐帧 Canvas。
    playCinematicCharge(rank);
    queueVfx(() => {
      dom.revealStage.classList.add("is-bursting");
      dom.summonRitual.classList.add("is-bursting");
      dom.summon.classList.add("is-shaking");
      playBurst(rank);
      vibrate(rank === "UR" ? [35, 55, 90, 45, 130] : [25, 45, 65]);
      window.setTimeout(() => dom.summon.classList.remove("is-shaking"), 620);
    }, 2050);
    queueVfx(() => {
      dom.revealStage.classList.add("is-revealed");
      dom.summonRitual.classList.add("is-revealed");
      playReveal(rank);
    }, 2320);
    revealTimer = window.setTimeout(showResults, 6500);
  } else {
    // 视频不可用时也先播放爆发闪光，再揭晓卡牌。
    dom.revealStage.classList.add("is-bursting");
    playBurst(rank);
    vibrate(18);
    queueVfx(() => {
      dom.revealStage.classList.add("is-revealed");
      playReveal(rank);
    }, 260);
    revealTimer = window.setTimeout(showResults, 2200);
  }
}

function queueVfx(callback, delay) {
  const timer = window.setTimeout(callback, delay);
  vfxTimers.push(timer);
  return timer;
}

function vfxProfile(rank) {
  const memory = Number(navigator.deviceMemory) || 4;
  const cores = Number(navigator.hardwareConcurrency) || 4;
  const dpr = Number(window.devicePixelRatio) || 1;
  let tier = "high";
  if (memory <= 3 || cores <= 4 || dpr >= 2.75) tier = "medium";
  if (memory <= 2 || cores <= 2) tier = "low";
  const base = rank === "UR" ? 112 : 80;
  const scale = tier === "high" ? 1 : tier === "medium" ? .76 : .52;
  return {
    tier,
    dprCap: tier === "high" ? 2 : tier === "medium" ? 1.7 : 1.35,
    count: Math.max(32, Math.round(base * scale))
  };
}

function startSummonVFX(rank) {
  stopSummonVFX();
  const canvas = dom.summonVfx;
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const profile = vfxProfile(rank);
  const dpr = Math.min(window.devicePixelRatio || 1, profile.dprCap);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const width = rect.width;
  const height = rect.height;
  let particleLimit = profile.count;
  const count = profile.count;
  vfxRank = rank;
  vfxStart = performance.now();
  vfxParticles = Array.from({ length: count }, (_, index) => ({
    angle: Math.random() * Math.PI * 2,
    baseRadius: Math.min(width, height) * (.14 + Math.random() * .32),
    speed: .012 + Math.random() * .035,
    orbit: 52 + Math.random() * 116,
    size: .55 + Math.random() * 2.3,
    alpha: .22 + Math.random() * .72,
    gold: index % 5 !== 0,
    ink: index % 11 === 0
  }));
  let lastFrame = 0;
  let sampleTime = 0;
  let sampleFrames = 0;
  const render = now => {
    if (dom.revealStage.hidden || !dom.revealStage.classList.contains("is-cinematic")) { vfxFrame = 0; return; }
    const t = (now - vfxStart) / 1000;
    const delta = lastFrame ? Math.min(100, now - lastFrame) : 16.7;
    lastFrame = now;
    if (t < 5.5) {
      sampleTime += delta;
      sampleFrames += 1;
      if (sampleTime >= 700) {
        const average = sampleTime / Math.max(1, sampleFrames);
        if (average > 24 && particleLimit > 34) particleLimit = Math.max(34, Math.floor(particleLimit * .68));
        else if (average > 19 && particleLimit > 48) particleLimit = Math.max(48, Math.floor(particleLimit * .84));
        sampleTime = 0;
        sampleFrames = 0;
      }
    }
    const centerX = width / 2;
    const centerY = height * .46;
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = "lighter";
    const core = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, Math.min(width, height) * .38);
    const coreAlpha = t < 2.15 ? .035 + Math.min(t, 2.1) * .035 : .1;
    core.addColorStop(0, "rgba(255, 239, 180, " + coreAlpha + ")");
    core.addColorStop(.38, "rgba(255, 190, 62, " + coreAlpha * .34 + ")");
    core.addColorStop(1, "rgba(255, 120, 36, 0)");
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, width, height);
    vfxParticles.slice(0, particleLimit).forEach(particle => {
      particle.angle += particle.speed;
      let x; let y; let radius;
      if (t < 2.15) {
        const progress = Math.min(1, t / 2.15);
        radius = particle.baseRadius * (1 - progress * .78);
        x = centerX + Math.cos(particle.angle + t * 1.8) * radius;
        y = centerY + Math.sin(particle.angle + t * 1.8) * radius * .72 - progress * 36;
      } else {
        radius = particle.orbit + Math.sin(t * 1.4 + particle.angle) * 16;
        x = centerX + Math.cos(particle.angle + t * 1.7) * radius;
        y = centerY + Math.sin(particle.angle + t * 1.35) * radius * .92;
      }
      const tail = 5 + particle.size * 4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(centerX + Math.cos(particle.angle + t * 1.8 - .08) * (radius + tail), centerY + Math.sin(particle.angle + t * 1.8 - .08) * (radius + tail) * .78);
      ctx.strokeStyle = particle.gold ? "rgba(255, 217, 112, " + particle.alpha * .6 + ")" : "rgba(232, 76, 38, " + particle.alpha * .4 + ")";
      ctx.lineWidth = particle.size;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, particle.size * .58, 0, Math.PI * 2);
      ctx.fillStyle = particle.ink ? "rgba(188, 115, 36, " + particle.alpha * .28 + ")" : particle.gold ? "rgba(255, 242, 193, " + particle.alpha + ")" : "rgba(255, 116, 51, " + particle.alpha * .82 + ")";
      ctx.fill();
    });
    if (t > 2.2) {
      for (let i = 0; i < 24; i += 1) {
        const drift = (t - 2.2) * (8 + (i % 5) * 3);
        const x = (i * 71 + drift * (.4 + (i % 4) * .1)) % width;
        const y = (height * .22 + i * 37 + drift * .6) % height;
        ctx.fillStyle = "rgba(255, 221, 134, " + (.12 + (i % 6) * .04) + ")";
        ctx.beginPath();
        ctx.arc(x, y, .5 + (i % 3) * .45, 0, Math.PI * 2);
        ctx.fill();
      }
      const arcCount = profile.tier === "low" ? 3 : profile.tier === "medium" ? 5 : 7;
      for (let arc = 0; arc < arcCount; arc += 1) {
        const angle = arc * Math.PI * 2 / arcCount + Math.sin(t * 2.7 + arc) * .18;
        const reach = Math.min(width, height) * (.18 + (arc % 3) * .055) * Math.min(1, (t - 2.2) * 1.6);
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        for (let step = 1; step <= 5; step += 1) {
          const p = step / 5;
          const jitter = Math.sin(t * 19 + arc * 4.1 + step * 2.6) * (7 + step * 2.2) * (1 - p * .45);
          const px = centerX + Math.cos(angle) * reach * p + Math.cos(angle + Math.PI / 2) * jitter;
          const py = centerY + Math.sin(angle) * reach * p * .72 + Math.sin(angle + Math.PI / 2) * jitter;
          ctx.lineTo(px, py);
        }
        ctx.strokeStyle = arc % 2 ? "rgba(117, 238, 244, .7)" : "rgba(255, 224, 139, .82)";
        ctx.lineWidth = arc % 3 === 0 ? 1.8 : .9;
        // PERF: 不再用 shadowBlur（每帧多次高斯模糊，移动 GPU 上极重），
        // 改为先描一条半透明粗线当柔光，再描细亮线，观感接近但便宜得多。
        ctx.save();
        ctx.globalAlpha = .2;
        ctx.lineWidth = (arc % 3 === 0 ? 1.8 : .9) * 3.4;
        ctx.strokeStyle = arc % 2 ? "#66dce8" : "#ffd472";
        ctx.stroke();
        ctx.restore();
        ctx.stroke();
      }
      const fragmentCount = profile.tier === "low" ? 10 : profile.tier === "medium" ? 16 : 24;
      for (let i = 0; i < fragmentCount; i += 1) {
        const angle = i * 2.39996 + .7;
        const travel = Math.min(1, (t - 2.2) / 2.7);
        const dist = travel * (40 + (i % 7) * 17) + 18;
        const x = centerX + Math.cos(angle) * dist;
        const y = centerY + Math.sin(angle) * dist * .76 - travel * 18;
        const fade = Math.max(0, 1 - travel * .9) * (.38 + (i % 4) * .12);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle + t * (1.2 + (i % 3) * .4));
        ctx.fillStyle = i % 3 === 0 ? "rgba(126, 235, 239, " + fade + ")" : "rgba(255, 213, 112, " + fade + ")";
        ctx.fillRect(-2.2, -5.2, 4.4, 10.4);
        ctx.restore();
      }
    }
    ctx.globalCompositeOperation = "source-over";
    vfxFrame = requestAnimationFrame(render);
  };
  vfxFrame = requestAnimationFrame(render);
}

function stopSummonVFX() {
  if (vfxFrame) cancelAnimationFrame(vfxFrame);
  vfxFrame = 0;
  vfxParticles = [];
  const canvas = dom.summonVfx;
  if (canvas) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
}


function showResults() {
  if (!currentPull || !currentPull.results || currentPull.resultsShown) return;
  currentPull.resultsShown = true;
  clearTimeout(revealTimer);
  vfxTimers.forEach(timer => clearTimeout(timer));
  vfxTimers = [];
  stopSummonVFX();
  stopSummonVideo();
  dom.revealStage.classList.remove('is-cinematic', 'is-bursting', 'is-revealed', 'is-video-mode');
  dom.summonRitual.classList.remove('is-visible', 'is-revealed', 'is-bursting');
  const summary = currentPull.summary;
  const results = [...currentPull.results].sort((a, b) => RANK_VALUE[cardGrade(b.general, starCount(b.totalCount || 1))] - RANK_VALUE[cardGrade(a.general, starCount(a.totalCount || 1))]);
  dom.resultsTitle.textContent = currentPull.count === 10 ? '十连战果' : '单抽战果';
  dom.resultsXp.textContent = `+${summary.xpGain}`;
  dom.resultsGrid.innerHTML = results.map(result => gameCardHTML(result.general, { result })).join('');
  dom.resultsSummary.innerHTML = `共获得 ${results.length} 位武将 · <b>${summary.newCount}</b> 位初次收录${summary.soulGain ? ` · 重复转魂 <b>+${summary.soulGain}</b>` : ''}`;
  dom.drawAgain.innerHTML = `再来一包 <span id="again-cost">${INFINITE_CURRENCY ? '∞ 测试免费' : `◆ ${currentPull.count === 10 ? DRAW_COST.ten : DRAW_COST.one}`}</span>`;
  // Fill the result screen before swapping visibility, so the player never sees an empty frame.
  dom.summon.classList.add('is-results');
  dom.revealStage.hidden = true;
  dom.resultsStage.hidden = false;
  dom.resultsStage.scrollTop = 0;
  dom.resultsStage.classList.remove('is-entering');
  void dom.resultsStage.offsetWidth;
  dom.resultsStage.classList.add('is-entering');
  $$('.results-grid .game-card').forEach(card => card.classList.add('is-visible'));
  if (summary.levels > 0) {
    levelTimer = window.setTimeout(() => showLevelUp(summary), 380);
  }
}

function showLevelUp(summary) {
  dom.levelup.hidden = false;
  dom.levelup.classList.remove('is-visible');
  dom.levelupValue.textContent = state.level;
  dom.levelupReward.textContent = `+${summary.reward}`;
  requestAnimationFrame(() => dom.levelup.classList.add('is-visible'));
  playLevelUp();
  levelTimer = window.setTimeout(() => {
    dom.levelup.classList.remove('is-visible');
    window.setTimeout(() => { dom.levelup.hidden = true; }, 260);
  }, 1850);
}

function closeSummon() {
  if (dom.summon.hidden) return;
  clearSummonTimers();
  stopSummonVFX();
  dom.summon.classList.remove('is-visible', 'is-shaking', 'is-results');
  dom.summonRitual.classList.remove('is-visible', 'is-revealed');
  document.body.classList.remove('summon-open');
  window.setTimeout(() => {
    dom.summon.hidden = true;
    dom.levelup.hidden = true;
    dom.levelup.classList.remove('is-visible');
    currentPull = null;
    if (lastFocused instanceof HTMLElement) lastFocused.focus({ preventScroll: true });
  }, 320);
}

/* --------------------------------------------------------------------------
   Audio and haptics
   -------------------------------------------------------------------------- */

let audioContext = null;
function ensureAudio() {
  if (!state.sound) return null;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  if (!audioContext) audioContext = new AudioCtor();
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function tone(freq, delay = 0, duration = .3, volume = .03, type = 'sine', target = null) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (target) osc.frequency.exponentialRampToValueAtTime(Math.max(20, target), start + duration);
  gain.gain.setValueAtTime(.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + .015);
  gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + .03);
}

function noise(duration = .3, volume = .04) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.buffer = buffer;
  source.connect(gain).connect(ctx.destination);
  source.start();
}

function playClick() { tone(500, 0, .08, .018, 'square', 720); }
function playDenied() { tone(150, 0, .18, .028, 'sawtooth', 90); }
function playPack() { noise(.35, .055); tone(90, 0, .4, .045, 'sine', 42); tone(700, .18, .4, .015, 'triangle', 1200); }
function playReveal(rank) {
  if (rank === 'UR') {
    [220, 330, 440, 660, 880].forEach((freq, i) => tone(freq, i * .075, 1.15 - i * .08, .032 - i * .003, 'sine'));
    tone(55, 0, .9, .05, 'sine', 38);
  } else if (rank === 'SSR') {
    [330, 440, 660, 880].forEach((freq, i) => tone(freq, i * .07, .8, .024, 'triangle'));
  } else if (rank === 'SR') {
    tone(440, 0, .4, .018, 'sine');
    tone(660, .08, .55, .015, 'sine');
  } else {
    tone(300, 0, .2, .012, 'square', 420);
  }
}

function playCinematicCharge(rank) {
  tone(72, 0, 2.15, .04, 'sine', 178);
  tone(146, .2, 1.9, .022, 'triangle', 438);
  tone(293, .55, 1.5, .014, 'sine', 880);
  tone(440, 1.05, 1.05, .01, 'sine', 1320);
  if (rank === 'UR') tone(55, 0, 2.2, .026, 'sawtooth', 92);
}

function playBurst(rank) {
  noise(.32, .06);
  tone(52, 0, .85, .055, 'sine', 32);
  tone(220, 0, .7, .028, 'triangle', 880);
  if (rank === 'UR') {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => tone(freq, .06 + i * .055, 1.15, .02, 'sine'));
  } else {
    [392, 523.25, 659.25].forEach((freq, i) => tone(freq, .06 + i * .06, .85, .016, 'triangle'));
  }
}

function playLevelUp() {
  [523, 659, 784, 1046].forEach((freq, i) => tone(freq, i * .09, .65, .022, 'triangle'));
}
function vibrate(pattern) {
  if (navigator.vibrate && state.sound) navigator.vibrate(pattern);
}


/* --------------------------------------------------------------------------
   Events
   -------------------------------------------------------------------------- */

$('#draw-one').addEventListener('click', () => startDraw(1));
$('#draw-ten').addEventListener('click', () => startDraw(10));
dom.pack.addEventListener('click', openPack);
dom.packOpen.addEventListener('click', openPack);
dom.showAll.addEventListener('click', showResults);
$('#results-confirm').addEventListener('click', closeSummon);
$('#summon-close').addEventListener('click', closeSummon);
dom.drawAgain.addEventListener('click', () => {
  const count = currentPull?.count || 10;
  const cost = count === 10 ? DRAW_COST.ten : DRAW_COST.one;
  if (!INFINITE_CURRENCY && state.currency < cost) {
    playDenied();
    openSupplyModal();
    return;
  }
  startDraw(count);
});

$$('.nav-btn').forEach(button => {
  button.addEventListener('click', () => {
    const view = button.dataset.view;
    if (view === 'home') closeView(false);
    else openView(view);
  });
});

$('#close-collection').addEventListener('click', () => closeView());
$('#close-history').addEventListener('click', () => closeView());
dom.viewScrim.addEventListener('click', () => closeView());
$('#level-strip').addEventListener('click', () => openView('history'));
$('#history-shortcut').addEventListener('click', () => openView('history'));
$('#featured-detail').addEventListener('click', () => {
  if (!state.owned[FEATURED.id]?.count) { showToast('尚未点将，身份不可窥探'); return; }
  openGeneralModal(FEATURED.id);
});
$('#rate-button').addEventListener('click', openRatesModal);

$('#coin-button').addEventListener('click', openSupplyModal);

dom.soundToggle.addEventListener('click', () => {
  state.sound = !state.sound;
  saveState();
  updateHeader();
  if (state.sound) {
    tone(660, 0, .22, .018, 'sine');
    tone(990, .07, .3, .012, 'sine');
  }
  showToast(state.sound ? '音效已开启' : '音效已关闭');
});

$$('.filter-btn').forEach(button => {
  button.addEventListener('click', () => {
    currentFilter = button.dataset.filter;
    $$('.filter-btn').forEach(item => item.classList.toggle('is-active', item === button));
    renderCollection();
    playClick();
  });
});

$('#owned-only').addEventListener('change', renderCollection);

dom.collectionGrid.addEventListener('click', event => {
  const card = event.target.closest('.collection-card');
  if (!card) return;
  if (card.dataset.mystery === 'true' || !card.dataset.general) {
    showToast('尚未点将，身份不可窥探');
    return;
  }
  openGeneralModal(card.dataset.general);
});

dom.recentStrip.addEventListener('click', event => {
  const chip = event.target.closest('.recent-chip');
  if (chip) openGeneralModal(chip.dataset.general);
});

$('#general-modal-close').addEventListener('click', () => closeModal());
$('#rates-modal-close').addEventListener('click', () => closeModal());
$('#grade-gallery').addEventListener('click', event => {
  const button = event.target.closest('button[data-grade]');
  if (!button || !modalGeneralId) return;
  const general = GENERAL_BY_ID[modalGeneralId];
  if (!general) return;
  modalPreviewGrade = button.dataset.grade;
  const owned = state.owned[general.id] || { count: 1 };
  renderModalArt(general, modalPreviewGrade, starCount(owned.count));
  updateGradeGallery(modalPreviewGrade);
  dom.generalModal.style.setProperty('--rank-color', RANK_COLOR[modalPreviewGrade]);
  $('#general-modal-rank').textContent = rankLabel(modalPreviewGrade);
  $('#general-modal-rank').style.background = RANK_COLOR[modalPreviewGrade];
});
$('#rates-confirm').addEventListener('click', () => closeModal());
$('#supply-close').addEventListener('click', () => closeModal());
$('#supply-confirm').addEventListener('click', () => closeModal());
$('#claim-daily').addEventListener('click', claimDailySupply);
$('#claim-report').addEventListener('click', claimReportSupply);

dom.modalScrim.addEventListener('click', () => closeModal());

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if (activeModal) { closeModal(); return; }
    if (!dom.summon.hidden) { closeSummon(); return; }
    if (activeView) { closeView(); return; }
  }
  if (event.key !== 'Tab') return;
  const trap = activeModal
    ? (activeModal === 'general' ? dom.generalModal : activeModal === 'rates' ? dom.ratesModal : dom.supplyModal)
    : activeView
      ? (activeView === 'collection' ? dom.collectionView : dom.historyView)
      : !dom.summon.hidden
        ? dom.summon
        : null;
  if (!trap) return;
  const focusable = $$('button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])', trap)
    .filter(element => element.offsetParent !== null && !element.hidden);
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

/* PWA install hint / service worker */
let deferredInstallPrompt = null;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  const hint = $('#install-hint');
  hint.hidden = false;
});
$('#install-hint').addEventListener('click', event => {
  if (event.target.id === 'install-dismiss') {
    $('#install-hint').hidden = true;
    return;
  }
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    deferredInstallPrompt = null;
    $('#install-hint').hidden = true;
  }
});
$('#install-dismiss').addEventListener('click', () => { $('#install-hint').hidden = true; });
$('#install-footer').addEventListener('click', () => {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    deferredInstallPrompt = null;
    return;
  }
  showToast('请从浏览器菜单中选择“添加到主屏幕”');
});

/* Native Android hot update bridge */
function setHotUpdateStatus(message, tone = 'idle') {
  const status = $('#hot-update-status');
  if (!status) return;
  status.textContent = message;
  status.dataset.tone = tone;
}

function refreshHotUpdateVersion() {
  const version = $('#app-version');
  const bridge = window.AndroidHotUpdate;
  if (!version) return;
  const hotCode = Number(bridge?.getHotVersionCode?.() || 0);
  const hotName = bridge?.getHotVersionName?.() || '';
  version.textContent = hotCode > 0 ? `热更新 ${hotName || ('#' + hotCode)}` : `内置 v${APP_VERSION}`;
}

function requestHotUpdateCheck() {
  const bridge = window.AndroidHotUpdate;
  if (!bridge || typeof bridge.checkForUpdates !== 'function') {
    setHotUpdateStatus('网页版随缓存自动更新', 'idle');
    showToast('网页版无需手动热更新');
    return;
  }
  setHotUpdateStatus('正在检查 Gitee…', 'checking');
  bridge.checkForUpdates();
}

window.SanguoDrawHotUpdate = {
  onStatus(message) { setHotUpdateStatus(String(message || '正在检查…'), 'checking'); },
  onResult(message, success = true) { setHotUpdateStatus(String(message || ''), success ? 'ready' : 'error'); },
  onDownloaded(versionName, notes) {
    refreshHotUpdateVersion();
    setHotUpdateStatus(`v${versionName} 已下载，下次启动生效`, 'ready');
    showToast(`热更新 v${versionName} 已就绪`);
  }
};

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

/* --------------------------------------------------------------------------
   Countdown and initialization
   -------------------------------------------------------------------------- */

let seasonSeconds = 6 * 60 * 60 + 18 * 60 + 42;
function renderCountdown() {
  seasonSeconds = Math.max(0, seasonSeconds - 1);
  const h = String(Math.floor(seasonSeconds / 3600)).padStart(2, '0');
  const m = String(Math.floor((seasonSeconds % 3600) / 60)).padStart(2, '0');
  const s = String(seasonSeconds % 60).padStart(2, '0');
  $('#season-timer').textContent = `${h} : ${m} : ${s}`;
}

applyRegen();
if (location.protocol === 'file:') {
  document.body.classList.add('android-app');
  const installFooter = document.querySelector('#install-footer');
  const installHint = document.querySelector('#install-hint');
  if (installFooter) installFooter.hidden = true;
  if (installHint) installHint.hidden = true;
}
renderFeatured();
refreshAll();
renderCountdown();
refreshHotUpdateVersion();
window.setTimeout(() => {
  if (!dom.summonVideo || dom.summonVideo.readyState !== 0) return;
  try { dom.summonVideo.load(); } catch (_) {}
}, 350);
$('#check-update')?.addEventListener('click', requestHotUpdateCheck);
window.setInterval(() => {
  renderCountdown();
  applyRegen();
  if (activeModal === 'supply') updateSupplyUI();
}, 1000);

window.SanguoDraw = {
  resetSave() {
    state = defaultState();
    saveState();
    refreshAll();
    showToast('演示存档已重置');
  },
  state: () => JSON.parse(JSON.stringify(state)),
  addCurrency(amount = 20) {
    state.currency += Number(amount) || 0;
    saveState();
    updateHeader();
    showToast(`虎符 +${amount}`);
  },
  previewPull(count = 10) {
    startDraw(count === 1 ? 1 : 10);
  }
};




