/* 三国策略玩法配置：武将战斗参数、羁绊、谋略、关卡与试炼塔。 */
window.SANGUO_GAMEPLAY_CONFIG = {
  rankStats: {
    R:   { hp: 1180, atk: 142, def: 62, speed: 88 },
    SR:  { hp: 1480, atk: 176, def: 78, speed: 92 },
    SSR: { hp: 1810, atk: 214, def: 96, speed: 97 },
    UR:  { hp: 2210, atk: 258, def: 116, speed: 104 }
  },
  roleStats: {
    '猛将': { hp: 1.24, atk: 1.05, def: 1.18, speed: .94, archetype: 'warrior' },
    '武圣': { hp: 1.10, atk: 1.20, def: 1.10, speed: 1.00, archetype: 'warrior' },
    '护卫': { hp: 1.36, atk: .86, def: 1.30, speed: .90, archetype: 'warrior' },
    '蛮王': { hp: 1.30, atk: 1.10, def: 1.05, speed: .92, archetype: 'warrior' },
    '骑将': { hp: 1.00, atk: 1.16, def: .95, speed: 1.16, archetype: 'cavalry' },
    '弓手': { hp: .86, atk: 1.28, def: .80, speed: 1.12, archetype: 'archer' },
    '器械': { hp: 1.06, atk: 1.16, def: 1.08, speed: .82, archetype: 'archer' },
    '谋士': { hp: .82, atk: 1.32, def: .78, speed: 1.08, archetype: 'strategist' },
    '军师': { hp: .85, atk: 1.30, def: .82, speed: 1.10, archetype: 'strategist' },
    '方士': { hp: .88, atk: 1.24, def: .85, speed: 1.05, archetype: 'strategist' },
    '仙人': { hp: .96, atk: 1.24, def: .96, speed: 1.10, archetype: 'strategist' },
    '教主': { hp: .90, atk: 1.30, def: .86, speed: 1.04, archetype: 'strategist' },
    '枭雄': { hp: 1.08, atk: 1.22, def: 1.02, speed: 1.02, archetype: 'commander' },
    '都督': { hp: 1.00, atk: 1.26, def: .95, speed: 1.06, archetype: 'strategist' },
    '主公': { hp: 1.16, atk: 1.04, def: 1.12, speed: 1.00, archetype: 'commander' },
    '统军': { hp: 1.14, atk: 1.10, def: 1.14, speed: 1.00, archetype: 'commander' },
    '名门': { hp: .92, atk: 1.08, def: .92, speed: 1.08, archetype: 'support' },
    '医者': { hp: .94, atk: 1.02, def: .90, speed: 1.04, archetype: 'healer' },
    '才女': { hp: .88, atk: 1.10, def: .84, speed: 1.12, archetype: 'support' },
    '舞姬': { hp: .86, atk: 1.08, def: .82, speed: 1.18, archetype: 'support' }
  },
  archetypeSkills: {
    warrior:    { name: '破阵斩', type: 'frontSingle', mult: 1.92, desc: '对前排单体造成高额伤害并削减其防御。' },
    cavalry:    { name: '突袭',   type: 'backSingle', mult: 1.78, desc: '优先突袭后排残血目标。' },
    archer:     { name: '贯矢',   type: 'backSingle', mult: 1.68, desc: '优先射击后排目标。' },
    strategist: { name: '奇谋',   type: 'backGroup',  mult: 1.14, desc: '对敌方后排全体造成法术伤害。' },
    commander:  { name: '鼓舞',   type: 'teamEnergy', value: 18, shield: .08, desc: '为全队补充能量并获得护盾。' },
    healer:     { name: '回春',   type: 'healLowest', mult: 1.55, desc: '治疗我方生命最低的武将。' },
    support:    { name: '奇策',   type: 'debuffAtk', value: .18, rounds: 2, desc: '削弱敌方攻击最高的武将。' }
  },
  specialSkills: {
    lubu:       { name: '无双乱舞', type: 'frontSingle', mult: 2.42, desc: '方天画戟横扫前排，造成毁灭性伤害。' },
    guanyu:     { name: '青龙偃月', type: 'frontSingle', mult: 2.24, desc: '青龙偃月斩击前排，并附加破甲。' },
    zhaoyun:    { name: '七进七出', type: 'backSingle', mult: 2.08, desc: '突入敌阵，直取后排。' },
    zhangfei:   { name: '当阳断喝', type: 'frontGroup', mult: 1.28, desc: '震慑敌方前排全体。' },
    zhugeliang: { name: '八阵图',   type: 'backGroup', mult: 1.24, desc: '八阵困敌，对后排全体造成法术伤害。' },
    zhouyu:     { name: '火烧连营', type: 'backGroup', mult: 1.32, desc: '烈焰席卷敌方后排。' },
    caocao:     { name: '挟天子',   type: 'teamEnergy', value: 24, shield: .10, desc: '号令全军，为全队补充能量并加护盾。' },
    sunquan:    { name: '制衡',     type: 'teamShield', value: .22, desc: '为全队附加护盾并回复能量。' },
    huatuo:     { name: '青囊济世', type: 'healTeam', mult: .72, desc: '治疗我方全体。' },
    diaochan:   { name: '倾国倾城', type: 'debuffAtk', value: .26, rounds: 2, desc: '大幅削弱敌方攻击最高的武将。' },
    simayi:     { name: '鹰视狼顾', type: 'backSingle', mult: 1.96, desc: '锁定敌方后排，造成高额谋略伤害。' }
  },
  bonds: [
    { id: 'taoyuan', name: '桃园三杰', heroIds: ['liubei','guanyu','zhangfei'], buff: { hpPercent: .20, defPercent: .10 }, desc: '全队生命 +20%，防御 +10%' },
    { id: 'wuhu', name: '五虎上将', heroIds: ['guanyu','zhangfei','zhaoyun','machao','huangzhong'], buff: { atkPercent: .25 }, desc: '全队攻击 +25%' },
    { id: 'weiwu', name: '魏武雄风', heroIds: ['caocao','simayi','zhangliao','xuhuang','zhanghe'], buff: { atkPercent: .15, speedFlat: 4 }, desc: '全队攻击 +15%，速度 +4' },
    { id: 'jiangdong', name: '江东英杰', heroIds: ['sunquan','zhouyu','lvmeng','luxun','ganning'], buff: { hpPercent: .12, atkPercent: .12 }, desc: '全队生命 +12%，攻击 +12%' },
    { id: 'qunxiong', name: '乱世群雄', heroIds: ['lubu','diaochan','chengong','huaxiong','yuanshao'], buff: { atkPercent: .18, speedFlat: 3 }, desc: '全队攻击 +18%，速度 +3' },
    { id: 'huangtian', name: '黄天当立', heroIds: ['zhangjiao','yuji'], buff: { atkPercent: .12, speedFlat: 3 }, desc: '全队攻击 +12%，速度 +3' }
  ],
  factionBonds: { min: 3, buff: { hpPercent: .10, defPercent: .08 }, desc: '同阵营 3 人：生命 +10%，防御 +8%' },
  stratagems: {
    huogong:  { id: 'huogong', name: '火攻', type: 'backGroupDamage', value: 1.06, desc: '对敌方后排全体造成法术伤害。' },
    gushou:   { id: 'gushou', name: '固守', type: 'teamGuard', value: .35, rounds: 2, desc: '全队减伤 35%，持续 2 回合。' },
    kongcheng:{ id: 'kongcheng', name: '空城', type: 'teamShield', value: .28, desc: '全队获得最大生命 28% 的护盾。' },
    lijian:   { id: 'lijian', name: '离间', type: 'suppressBond', desc: '本场战斗清除敌方全部羁绊增益。' },
    jieying:  { id: 'jieying', name: '劫营', type: 'drainEnergy', value: 30, desc: '削减敌方全体 30 点能量。' }
  },
  stages: [
    {
      id: '1-1', chapter: '黄巾之乱', name: '涿郡初阵', level: 1,
      desc: '黄巾流寇袭扰乡里，先稳住阵脚。',
      enemies: { front: [{ id: 'huaxiong' }], back: [{ id: 'zhangjiao' }] },
      rewards: { copper: 360, breakthrough: 2, tickets: 1 },
      unlockStratagem: 'gushou'
    },
    {
      id: '1-2', chapter: '黄巾之乱', name: '广宗妖阵', level: 2,
      desc: '妖术与军阵相合，优先击破后排术士。',
      enemies: { front: [{ id: 'huaxiong' }, { id: 'xuhuang' }], back: [{ id: 'zhangjiao' }, { id: 'yuji' }] },
      rewards: { copper: 440, breakthrough: 3, tickets: 1 },
      unlockStratagem: 'kongcheng'
    },
    {
      id: '1-3', chapter: '黄巾之乱', name: '天公将军', level: 3,
      desc: '张角亲临，黄天妖法笼罩战场。',
      enemies: { front: [{ id: 'zhangjiao', boss: true }, { id: 'huaxiong' }], back: [{ id: 'yuji' }, { id: 'chengong' }] },
      rewards: { copper: 620, breakthrough: 4, tickets: 2 },
      unlockStratagem: 'lijian'
    },
    {
      id: '2-1', chapter: '虎牢关', name: '汜水关前', level: 4,
      desc: '华雄叫阵，前排承压，后排谋士蓄势。',
      enemies: { front: [{ id: 'huaxiong', boss: true }, { id: 'xiahoudun' }], back: [{ id: 'chengong' }, { id: 'simayi' }] },
      rewards: { copper: 760, breakthrough: 5, tickets: 1 },
      unlockStratagem: 'jieying'
    },
    {
      id: '2-2', chapter: '虎牢关', name: '虎牢鏖战', level: 5,
      desc: '吕布军压境，后排输出会成为胜负手。',
      enemies: { front: [{ id: 'lubu', boss: true }, { id: 'dianwei' }], back: [{ id: 'diaochan' }, { id: 'chengong' }] },
      rewards: { copper: 920, breakthrough: 6, tickets: 2 }
    },
    {
      id: '2-3', chapter: '虎牢关', name: '天下无双', level: 6,
      desc: '吕布亲至。没有羁绊与谋略，很难正面取胜。',
      enemies: { front: [{ id: 'lubu', boss: true }, { id: 'dianwei' }], back: [{ id: 'diaochan' }, { id: 'zhangliao' }, { id: 'chengong' }] },
      rewards: { copper: 1200, breakthrough: 8, tickets: 3 }
    }
  ],
  tower: {
    floors: Array.from({ length: 12 }, (_, i) => {
      const floor = i + 1;
      const pools = [
        { front: [{ id: 'huaxiong' }, { id: 'xiahoudun' }], back: [{ id: 'chengong' }] },
        { front: [{ id: 'xuhuang' }, { id: 'dianwei' }], back: [{ id: 'xunyu' }, { id: 'simayi' }] },
        { front: [{ id: 'huaxiong' }, { id: 'zhoutai' }], back: [{ id: 'zhangjiao' }, { id: 'yuji' }] },
        { front: [{ id: 'guanyu' }, { id: 'zhangfei' }], back: [{ id: 'zhaoyun' }, { id: 'zhugeliang' }] },
        { front: [{ id: 'lubu' }, { id: 'dianwei' }], back: [{ id: 'diaochan' }, { id: 'chengong' }, { id: 'zhangliao' }] }
      ];
      const lineup = pools[(floor - 1) % pools.length];
      const restriction = floor === 3 ? { quality: 'R', text: '仅允许凡品上阵' }
        : floor === 6 ? { camp: '蜀', text: '仅允许蜀国上阵' }
        : floor === 9 ? { noStratagem: true, text: '本层禁用谋略' }
        : floor === 12 ? { quality: 'R', noStratagem: true, text: '仅凡品，且禁用谋略' }
        : null;
      const enemies = {
        front: lineup.front.map((enemy, idx) => ({ ...enemy, boss: floor % 5 === 0 && idx === 0 })),
        back: lineup.back.map(enemy => ({ ...enemy }))
      };
      return {
        floor,
        name: floor % 5 === 0 ? `镇塔守将 · ${floor}层` : `试炼塔 · ${floor}层`,
        level: floor + 2,
        enemies,
        restriction,
        rewards: { copper: 240 + floor * 60, breakthrough: floor % 5 === 0 ? 5 : 1, tickets: floor % 5 === 0 ? 2 : 0 }
      };
    }),
    dailyReward: { copper: 500, tickets: 1 },
    dailyMinFloor: 5
  }
};