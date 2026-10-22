/* 三国策略玩法：编队、羁绊、谋略、主线、试炼塔与回合战斗。 */
(() => {
  'use strict';

  const GC = window.SANGUO_GAMEPLAY_CONFIG;
  if (!GC) {
    console.error('SANGUO_GAMEPLAY_CONFIG missing');
    return;
  }

  const q = (selector, root = document) => root.querySelector(selector);
  const qa = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const clone = value => JSON.parse(JSON.stringify(value));
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const pct = (current, max) => clamp(Math.round((current / Math.max(1, max)) * 100), 0, 100);
  const ownedHeroIds = () => CARD_POOL
    .filter(general => (state.owned[general.id]?.count || 0) > 0)
    .map(general => general.id);
  const roleInfo = general => GC.roleStats[general.role] || { hp: 1, atk: 1, def: 1, speed: 1, archetype: 'warrior' };
  const heroStars = id => starCount(Math.max(1, state.owned[id]?.count || 1));
  const heroLevel = () => Math.max(1, Math.ceil((state.level || 1) / 3));
  const formationCount = () => (state.owned ? ownedHeroIds().length : 0);

  let strategyTab = 'stages';
  let pickerContext = null;
  let battle = null;
  let battleTimer = 0;

  function defaultFormation(name) {
    return { name, front: [null, null], back: [null, null, null], stratagems: [null, null] };
  }

  function ensureGameplayState() {
    if (!Number.isFinite(state.copper)) state.copper = 1200;
    if (!Number.isFinite(state.tickets)) state.tickets = 2;
    if (!Number.isFinite(state.breakthrough)) state.breakthrough = 3;
    if (!state.fragments || typeof state.fragments !== 'object') state.fragments = {};
    if (!state.stratagemPieces || typeof state.stratagemPieces !== 'object') state.stratagemPieces = {};
    if (!Array.isArray(state.stratagems)) state.stratagems = ['huogong'];
    state.stratagems = [...new Set(state.stratagems.filter(id => GC.stratagems[id]))];
    if (!state.stratagems.length) state.stratagems = ['huogong'];
    if (!Number.isFinite(state.stageProgress)) state.stageProgress = 1;
    if (!state.stageStars || typeof state.stageStars !== 'object') state.stageStars = {};
    if (!Number.isFinite(state.towerFloor)) state.towerFloor = 1;
    if (!state.towerClaimDate) state.towerClaimDate = '';
    if (!Number.isFinite(state.battleWins)) state.battleWins = 0;
    if (!Array.isArray(state.formations) || state.formations.length !== 3) {
      const previous = Array.isArray(state.formations) ? state.formations : [];
      state.formations = [0, 1, 2].map(index => {
        const item = previous[index];
        return item && typeof item === 'object'
          ? {
              name: String(item.name || `阵容${index + 1}`),
              front: Array.isArray(item.front) ? [item.front[0] || null, item.front[1] || null] : [null, null],
              back: Array.isArray(item.back) ? [item.back[0] || null, item.back[1] || null, item.back[2] || null] : [null, null, null],
              stratagems: Array.isArray(item.stratagems) ? [item.stratagems[0] || null, item.stratagems[1] || null] : [null, null]
            }
          : defaultFormation(`阵容${index + 1}`);
      });
    }
    state.activeFormation = clamp(Number(state.activeFormation) || 0, 0, 2);
    saveState();
  }

  function getFormation(index = state.activeFormation) {
    const formation = state.formations[clamp(index, 0, 2)];
    const owned = new Set(ownedHeroIds());
    formation.front = [formation.front[0], formation.front[1]].map(id => owned.has(id) ? id : null);
    formation.back = [formation.back[0], formation.back[1], formation.back[2]].map(id => owned.has(id) ? id : null);
    const all = [...formation.front, ...formation.back].filter(Boolean);
    const unique = new Set(all);
    if (unique.size !== all.length) {
      let seen = new Set();
      formation.front = formation.front.map(id => id && !seen.has(id) ? (seen.add(id), id) : null);
      formation.back = formation.back.map(id => id && !seen.has(id) ? (seen.add(id), id) : null);
    }
    formation.stratagems = [formation.stratagems[0], formation.stratagems[1]].map(id => state.stratagems.includes(id) ? id : null);
    if (![...formation.front, ...formation.back].some(Boolean)) autoFormation(index, false);
    return formation;
  }

  function formationIds(formation) {
    return [...formation.front, ...formation.back].filter(Boolean);
  }

  function rolePriority(id) {
    const info = roleInfo(GENERAL_BY_ID[id]);
    return ({ warrior: 4, commander: 3, healer: 2, strategist: 2, archer: 1, cavalry: 1, support: 1 })[info.archetype] || 0;
  }

  function autoFormation(index = state.activeFormation, save = true) {
    const formation = state.formations[index];
    const ids = ownedHeroIds().sort((a, b) => {
      const ga = GENERAL_BY_ID[a], gb = GENERAL_BY_ID[b];
      return (RANK_VALUE[gb.rank] - RANK_VALUE[ga.rank]) || (rolePriority(b) - rolePriority(a)) || ga.name.localeCompare(gb.name, 'zh-CN');
    });
    const front = ids.filter(id => ['warrior', 'commander'].includes(roleInfo(GENERAL_BY_ID[id]).archetype));
    const rest = ids.filter(id => !front.includes(id));
    formation.front = [front[0] || rest.shift() || null, front[1] || rest.shift() || null];
    formation.back = [rest.shift() || front[2] || null, rest.shift() || front[3] || null, rest.shift() || front[4] || null];
    const seen = new Set();
    ['front', 'back'].forEach(key => {
      formation[key] = formation[key].map(id => {
        if (!id || seen.has(id)) return null;
        seen.add(id);
        return id;
      });
    });
    if (!formation.stratagems.some(Boolean) && state.stratagems[0]) formation.stratagems = [state.stratagems[0], state.stratagems[1] || null];
    if (save) {
      saveState();
      renderStrategy();
      renderHub();
    }
  }

  function setFormationSlot(slot, heroId) {
    const formation = getFormation();
    const [row, indexText] = slot.split('-');
    const target = row === 'front' ? formation.front : formation.back;
    const index = Number(indexText);
    for (const key of ['front', 'back']) {
      formation[key] = formation[key].map(id => id === heroId ? null : id);
    }
    target[index] = heroId;
    saveState();
    renderStrategy();
    renderHub();
  }

  function clearFormationSlot(slot) {
    const formation = getFormation();
    const [row, indexText] = slot.split('-');
    (row === 'front' ? formation.front : formation.back)[Number(indexText)] = null;
    saveState();
    renderStrategy();
  }

  function setFormationStratagem(slotIndex, id) {
    const formation = getFormation();
    formation.stratagems[slotIndex] = id;
    saveState();
    renderStrategy();
  }

  function formationPower(formation = getFormation()) {
    return formationIds(formation).reduce((sum, id) => {
      const general = GENERAL_BY_ID[id];
      const rank = GC.rankStats[general.rank];
      const role = roleInfo(general);
      const star = 1 + (heroStars(id) - 1) * .08;
      return sum + Math.round((rank.hp * role.hp * .16) + rank.atk * role.atk * star + rank.def * role.def * 2 + rank.speed * role.speed);
    }, 0);
  }

  function activeBondsForIds(ids) {
    const unique = new Set(ids);
    const active = GC.bonds.filter(bond => bond.heroIds.every(id => unique.has(id)));
    const campCounts = {};
    ids.forEach(id => {
      const camp = GENERAL_BY_ID[id]?.faction;
      if (camp) campCounts[camp] = (campCounts[camp] || 0) + 1;
    });
    Object.entries(campCounts).forEach(([camp, count]) => {
      if (count >= GC.factionBonds.min) {
        active.push({ id: `camp-${camp}`, name: `${camp}阵营`, desc: GC.factionBonds.desc, buff: GC.factionBonds.buff, faction: true });
      }
    });
    return active;
  }

  function currentStageIndex() {
    return clamp((state.stageProgress || 1) - 1, 0, GC.stages.length - 1);
  }

  function currentStage() {
    return GC.stages[currentStageIndex()];
  }

  function stageUnlocked(index) {
    return index < state.stageProgress;
  }

  function towerFloorData() {
    return GC.tower.floors[clamp((state.towerFloor || 1) - 1, 0, GC.tower.floors.length - 1)];
  }

  function artStyle(id, rank) {
    const general = GENERAL_BY_ID[id];
    if (!general) return '';
    const source = cardArtImage(general, rank || general.rank).src;
    return `background-image:url(${source})`;
  }

  function rankBadge(rank) {
    return `<span class="battle-rank" style="--rank-color:${RANK_COLOR[rank]}">${rankLabel(rank)}</span>`;
  }

  function renderHub() {
    const stage = currentStage();
    const cleared = (state.stageProgress || 1) > GC.stages.length;
    const name = q('#hub-stage-name');
    if (name) name.textContent = cleared ? '全章通关' : `${stage.chapter} · ${stage.name}`;
    const meta = q('#hub-stage-meta');
    if (meta) meta.textContent = cleared ? '新的战役正在筹备' : `第 ${state.stageProgress} 关待战 · 已通关 ${Math.max(0, state.stageProgress - 1)} 关`;
    const power = q('#hub-power');
    if (power) power.textContent = `战力 ${formationPower().toLocaleString('en-US')}`;
    const copper = q('#hub-copper');
    if (copper) copper.textContent = formatInt(state.copper || 0);
    const tickets = q('#hub-tickets');
    if (tickets) tickets.textContent = formatInt(state.tickets || 0);
    const breakthrough = q('#hub-breakthrough');
    if (breakthrough) breakthrough.textContent = formatInt(state.breakthrough || 0);
    const badge = q('#strategy-team-badge');
    if (badge) badge.textContent = `${formationIds(getFormation()).length}/5`;
  }

  function stageListMarkup() {
    return GC.stages.map((stage, index) => {
      const unlocked = stageUnlocked(index);
      const stars = Number(state.stageStars[stage.id] || 0);
      const cleared = stars > 0;
      const current = index === currentStageIndex() && !cleared;
      return `<article class="strategy-stage ${unlocked ? '' : 'is-locked'} ${current ? 'is-current' : ''}">
        <div class="strategy-stage__head">
          <span class="strategy-stage__chapter">${stage.chapter}</span>
          <span class="strategy-stage__id">${stage.id}</span>
        </div>
        <div class="strategy-stage__body">
          <div>
            <h3>${stage.name}</h3>
            <p>${stage.desc}</p>
            <div class="strategy-stage__stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
          </div>
          <div class="strategy-stage__rewards">
            <span>铜钱 ${stage.rewards.copper}</span>
            <span>突破丹 ${stage.rewards.breakthrough}</span>
            <span>抽卡券 ${stage.rewards.tickets}</span>
          </div>
        </div>
        <button class="strategy-btn ${current ? 'strategy-btn--primary' : ''}" type="button"
          data-battle-action="start-stage" data-index="${index}" ${unlocked ? '' : 'disabled'}>
          ${unlocked ? (cleared ? '再次征战' : '出战') : '尚未解锁'}
        </button>
      </article>`;
    }).join('');
  }

  function slotMarkup(formation, row, index) {
    const id = formation[row][index];
    const general = id ? GENERAL_BY_ID[id] : null;
    const info = general ? roleInfo(general) : null;
    return `<button class="formation-slot ${general ? 'is-filled' : ''}" type="button" data-battle-action="pick-hero" data-slot="${row}-${index}">
      ${general ? `<span class="formation-slot__art" style="${artStyle(id, general.rank)}"></span>
        <span class="formation-slot__shade"></span>
        ${rankBadge(general.rank)}
        <strong>${general.name}</strong>
        <small>${general.role} · ${info.archetype === 'warrior' ? '前排' : '后排'}</small>` : `<span class="formation-slot__plus">＋</span><small>${row === 'front' ? '前排' : '后排'} ${index + 1}</small>`}
    </button>`;
  }

  function teamMarkup() {
    const formation = getFormation();
    const bonds = activeBondsForIds(formationIds(formation));
    const pieces = formationIds(formation).length;
    return `<div class="strategy-team-head">
      <div><span class="eyebrow">FORMATION</span><h3>${formation.name}</h3><p>前排承伤，后排谋略。速度决定出手顺序。</p></div>
      <button class="strategy-btn strategy-btn--small" type="button" data-battle-action="auto-team">一键编队</button>
    </div>
    <div class="formation-presets">${[0,1,2].map(index => `<button type="button" class="${index === state.activeFormation ? 'is-active' : ''}" data-battle-action="switch-formation" data-index="${index}">${state.formations[index].name}</button>`).join('')}</div>
    <div class="formation-board">
      <div class="formation-row"><span>前排</span><div>${slotMarkup(formation, 'front', 0)}${slotMarkup(formation, 'front', 1)}</div></div>
      <div class="formation-vs">VS</div>
      <div class="formation-row"><span>后排</span><div>${slotMarkup(formation, 'back', 0)}${slotMarkup(formation, 'back', 1)}${slotMarkup(formation, 'back', 2)}</div></div>
    </div>
    <div class="strategy-panel">
      <div class="strategy-panel__head"><b>羁绊</b><span>${bonds.length ? '已激活 ' + bonds.length + ' 组' : '尚未激活'}</span></div>
      <div class="bond-list">${bonds.length ? bonds.map(bond => `<span class="bond-chip"><b>${bond.name}</b><small>${bond.desc}</small></span>`).join('') : '<span class="strategy-empty">尝试上阵同阵营 3 人或成套武将。</span>'}</div>
    </div>
    <div class="strategy-panel">
      <div class="strategy-panel__head"><b>谋略携带</b><span>每局最多释放 1 张</span></div>
      <div class="stratagem-slots">${[0,1].map(index => {
        const id = formation.stratagems[index];
        const item = id ? GC.stratagems[id] : null;
        return `<button type="button" class="stratagem-slot ${item ? 'is-filled' : ''}" data-battle-action="pick-stratagem" data-index="${index}">
          <b>${item ? item.name : '＋ 携带谋略'}</b><small>${item ? item.desc : '选择一张已解锁谋略'}</small>
        </button>`;
      }).join('')}</div>
    </div>
    <div class="strategy-power-line"><span>当前阵容战力</span><b>${formationPower(formation).toLocaleString('en-US')}</b><span>${pieces}/5 上阵</span></div>`;
  }

  function towerMarkup() {
    const floor = towerFloorData();
    const restriction = floor.restriction?.text || '无额外限制';
    const floorRows = GC.tower.floors.slice(Math.max(0, floor.floor - 3), Math.min(GC.tower.floors.length, floor.floor + 3));
    return `<div class="tower-hero">
      <span class="eyebrow">TRIAL TOWER</span>
      <h3>${floor.name}</h3>
      <p>${restriction} · 敌方等级 ${floor.level}</p>
      <div class="tower-rewards"><span>铜钱 ${floor.rewards.copper}</span><span>突破丹 ${floor.rewards.breakthrough}</span>${floor.rewards.tickets ? `<span>抽卡券 ${floor.rewards.tickets}</span>` : ''}</div>
      <button class="strategy-btn strategy-btn--primary strategy-btn--wide" type="button" data-battle-action="start-tower">挑战第 ${floor.floor} 层</button>
    </div>
    <div class="tower-floors">${floorRows.map(item => `<div class="tower-floor ${item.floor < state.towerFloor ? 'is-cleared' : item.floor === state.towerFloor ? 'is-current' : ''}">
      <b>${item.floor}</b><span>${item.restriction?.text || '普通层'}</span><small>${item.floor < state.towerFloor ? '已通关' : item.floor === state.towerFloor ? '当前' : '待挑战'}</small>
    </div>`).join('')}</div>
    <button class="strategy-btn strategy-btn--wide" type="button" data-battle-action="claim-tower-daily" ${towerDailyAvailable() ? '' : 'disabled'}>
      ${towerDailyAvailable() ? '领取每日塔奖' : '今日塔奖已领取'}
    </button>`;
  }

  function towerDailyAvailable() {
    return (state.towerFloor || 1) > GC.tower.dailyMinFloor && state.towerClaimDate !== dateKeyNow();
  }

  function bagMarkup() {
    const fragmentRows = Object.entries(state.fragments || {})
      .filter(([id, count]) => count > 0 && GENERAL_BY_ID[id])
      .sort((a, b) => b[1] - a[1]);
    const stratagemRows = state.stratagems.map(id => GC.stratagems[id]).filter(Boolean);
    return `<div class="bag-resources">
      <div><span>铜钱</span><b>${formatInt(state.copper || 0)}</b></div>
      <div><span>抽卡券</span><b>${formatInt(state.tickets || 0)}</b></div>
      <div><span>突破丹</span><b>${formatInt(state.breakthrough || 0)}</b></div>
    </div>
    <div class="strategy-panel">
      <div class="strategy-panel__head"><b>已解锁谋略</b><span>${stratagemRows.length} 张</span></div>
      <div class="bag-stratagems">${stratagemRows.map(item => `<div class="bag-stratagem"><b>${item.name}</b><small>${item.desc}</small></div>`).join('') || '<span class="strategy-empty">通关主线可获得谋略。</span>'}</div>
    </div>
    <div class="strategy-panel">
      <div class="strategy-panel__head"><b>武将碎片</b><span>${fragmentRows.length} 种</span></div>
      <div class="bag-fragments">${fragmentRows.map(([id, count]) => {
        const general = GENERAL_BY_ID[id];
        return `<div class="bag-fragment"><span style="${artStyle(id, general.rank)}"></span><b>${general.name}</b><small>${count} 片</small></div>`;
      }).join('') || '<span class="strategy-empty">重复武将目前会转化为将魂；碎片会在后续养成中启用。</span>'}</div>
    </div>`;
  }

  function renderStrategy() {
    const content = q('#strategy-content');
    if (!content) return;
    qa('#strategy-tabs button').forEach(button => button.classList.toggle('is-active', button.dataset.tab === strategyTab));
    content.innerHTML = strategyTab === 'team' ? teamMarkup()
      : strategyTab === 'tower' ? towerMarkup()
      : strategyTab === 'bag' ? bagMarkup()
      : stageListMarkup();
    renderHub();
  }

  function openStrategy(tab = 'stages') {
    strategyTab = tab;
    const screen = q('#strategy-screen');
    if (!screen) return;
    ensureGameplayState();
    screen.hidden = false;
    document.body.classList.add('strategy-open');
    renderStrategy();
    requestAnimationFrame(() => screen.classList.add('is-visible'));
    playClick();
  }

  function closeStrategy() {
    const screen = q('#strategy-screen');
    if (!screen) return;
    screen.classList.remove('is-visible');
    document.body.classList.remove('strategy-open');
    setTimeout(() => { screen.hidden = true; }, 260);
  }

  function openHeroPicker(slot) {
    pickerContext = { type: 'hero', slot };
    const sheet = q('#strategy-sheet');
    const content = q('#strategy-sheet-content');
    const ids = ownedHeroIds().sort((a, b) => {
      const ga = GENERAL_BY_ID[a], gb = GENERAL_BY_ID[b];
      return (RANK_VALUE[gb.rank] - RANK_VALUE[ga.rank]) || ga.name.localeCompare(gb.name, 'zh-CN');
    });
    content.innerHTML = `<div class="sheet-head"><div><span class="eyebrow">SELECT HERO</span><h3>选择上阵武将</h3></div><button type="button" data-battle-action="close-sheet">×</button></div>
      <div class="hero-picker">${ids.map(id => {
        const general = GENERAL_BY_ID[id];
        const used = formationIds(getFormation()).includes(id);
        return `<button type="button" class="hero-pick ${used ? 'is-used' : ''}" data-battle-action="select-hero" data-id="${id}">
          <span style="${artStyle(id, general.rank)}"></span>
          <b>${general.name}</b><small>${general.faction} · ${general.role}</small>${rankBadge(general.rank)}${used ? '<i>已上阵</i>' : ''}
        </button>`;
      }).join('') || '<p class="strategy-empty">还没有武将，请先去点将台。</p>'}</div>`;
    sheet.hidden = false;
    requestAnimationFrame(() => sheet.classList.add('is-visible'));
  }

  function openStratagemPicker(index) {
    pickerContext = { type: 'stratagem', index };
    const sheet = q('#strategy-sheet');
    const content = q('#strategy-sheet-content');
    content.innerHTML = `<div class="sheet-head"><div><span class="eyebrow">STRATAGEM</span><h3>选择携带谋略</h3></div><button type="button" data-battle-action="close-sheet">×</button></div>
      <div class="stratagem-picker">${state.stratagems.map(id => {
        const item = GC.stratagems[id];
        return `<button type="button" class="stratagem-pick" data-battle-action="select-stratagem" data-id="${id}"><b>${item.name}</b><small>${item.desc}</small></button>`;
      }).join('') || '<p class="strategy-empty">尚未解锁谋略。</p>'}
      <button type="button" class="stratagem-pick stratagem-pick--clear" data-battle-action="select-stratagem" data-id=""><b>不携带</b><small>空出该谋略位。</small></button></div>`;
    sheet.hidden = false;
    requestAnimationFrame(() => sheet.classList.add('is-visible'));
  }

  function closeSheet() {
    const sheet = q('#strategy-sheet');
    if (!sheet) return;
    sheet.classList.remove('is-visible');
    pickerContext = null;
    setTimeout(() => { sheet.hidden = true; }, 220);
  }
  function makeUnit(id, side, slot, level, boss, player = false) {
    const general = GENERAL_BY_ID[id];
    const rank = general?.rank || 'R';
    const role = roleInfo(general);
    const rankStats = GC.rankStats[rank];
    const stars = player ? heroStars(id) : 1;
    const levelScale = 1 + (level - 1) * .085;
    const starScale = 1 + (stars - 1) * .085;
    const bossScale = boss ? { hp: 1.58, atk: 1.27, def: 1.16, speed: 1.02 } : { hp: 1, atk: 1, def: 1, speed: 1 };
    const baseStats = {
      hp: Math.round(rankStats.hp * role.hp * levelScale * starScale * bossScale.hp),
      atk: Math.round(rankStats.atk * role.atk * levelScale * starScale * bossScale.atk),
      def: Math.round(rankStats.def * role.def * (1 + (level - 1) * .055) * bossScale.def),
      speed: Math.round(rankStats.speed * role.speed + (stars - 1) * 2 + (level - 1) * .35) * bossScale.speed
    };
    const skill = GC.specialSkills[id] || GC.archetypeSkills[role.archetype] || GC.archetypeSkills.warrior;
    return {
      uid: `${side}-${id}-${slot}`,
      id, side, slot, level, stars, boss, player,
      general, name: general?.name || id, rank, role: general?.role || '', faction: general?.faction || '',
      skill,
      baseStats,
      maxHp: baseStats.hp,
      hp: baseStats.hp,
      atk: baseStats.atk,
      def: baseStats.def,
      speed: baseStats.speed,
      energy: 40,
      shield: 0,
      alive: true,
      atkDebuff: null,
      defDebuff: null,
      guard: null,
      bonds: []
    };
  }

  function buildPlayerUnits(formation, restriction) {
    const level = heroLevel();
    const units = [];
    formation.front.forEach((id, index) => {
      if (id) units.push(makeUnit(id, 'player', `front-${index}`, level, false, true));
    });
    formation.back.forEach((id, index) => {
      if (id) units.push(makeUnit(id, 'player', `back-${index}`, level, false, true));
    });
    return units;
  }

  function buildEnemyUnits(enemyConfig, level) {
    const units = [];
    (enemyConfig.front || []).forEach((enemy, index) => {
      units.push(makeUnit(enemy.id, 'enemy', `front-${index}`, level, Boolean(enemy.boss), false));
    });
    (enemyConfig.back || []).forEach((enemy, index) => {
      units.push(makeUnit(enemy.id, 'enemy', `back-${index}`, level, Boolean(enemy.boss), false));
    });
    return units;
  }

  function getBondsForUnits(units) {
    const ids = units.map(unit => unit.id);
    const unique = new Set(ids);
    const active = GC.bonds.filter(bond => bond.heroIds.every(id => unique.has(id)));
    const camps = {};
    ids.forEach(id => {
      const camp = GENERAL_BY_ID[id]?.faction;
      if (camp) camps[camp] = (camps[camp] || 0) + 1;
    });
    Object.entries(camps).forEach(([camp, count]) => {
      if (count >= GC.factionBonds.min) {
        active.push({
          id: `camp-${camp}`,
          name: `${camp}阵营`,
          heroIds: [],
          buff: GC.factionBonds.buff,
          desc: GC.factionBonds.desc,
          faction: true
        });
      }
    });
    return active;
  }

  function recalcUnitStats(unit, bonds, suppressed = false) {
    const totals = { hpPercent: 0, atkPercent: 0, defPercent: 0, speedFlat: 0 };
    if (!suppressed) {
      bonds.forEach(bond => {
        Object.entries(bond.buff || {}).forEach(([key, value]) => {
          if (key in totals) totals[key] += value;
        });
      });
    }
    const oldMax = unit.maxHp;
    unit.maxHp = Math.max(1, Math.round(unit.baseStats.hp * (1 + totals.hpPercent)));
    unit.atk = Math.max(1, Math.round(unit.baseStats.atk * (1 + totals.atkPercent)));
    unit.def = Math.max(0, Math.round(unit.baseStats.def * (1 + totals.defPercent)));
    unit.speed = Math.max(1, Math.round(unit.baseStats.speed + totals.speedFlat));
    if (oldMax > 0) unit.hp = clamp(Math.round(unit.hp / oldMax * unit.maxHp), 1, unit.maxHp);
    unit.bonds = suppressed ? [] : bonds;
  }

  function buildBattleState(source) {
    const formation = getFormation();
    const playerUnits = buildPlayerUnits(formation);
    const enemyUnits = buildEnemyUnits(source.enemies, source.level);
    const playerBonds = getBondsForUnits(playerUnits);
    const enemyBonds = getBondsForUnits(enemyUnits);
    playerUnits.forEach(unit => recalcUnitStats(unit, playerBonds));
    enemyUnits.forEach(unit => recalcUnitStats(unit, enemyBonds));
    return {
      source,
      playerUnits,
      enemyUnits,
      playerBonds,
      enemyBonds,
      enemyBondsSuppressed: false,
      round: 1,
      turnIndex: 0,
      order: [],
      activeId: '',
      auto: false,
      speed: 1,
      waitingForPlayer: false,
      status: 'running',
      stratagemUsed: false,
      stratagems: formation.stratagems.filter(Boolean),
      logs: [],
      result: null,
      formation
    };
  }

  function battleUnitMarkup(unit) {
    if (!unit) return '';
    const active = battle?.activeId === unit.uid && battle.status === 'running';
    return `<div class="battle-unit ${unit.side} ${unit.alive ? '' : 'is-dead'} ${active ? 'is-active' : ''}" data-uid="${unit.uid}" style="--rank-color:${RANK_COLOR[unit.rank]};--hp:${pct(unit.hp, unit.maxHp)}%;--energy:${unit.energy}%">
      <span class="battle-unit__art" style="${artStyle(unit.id, unit.rank)}"></span>
      <span class="battle-unit__veil"></span>
      <span class="battle-unit__rank">${rankLabel(unit.rank)}</span>
      <span class="battle-unit__name">${unit.name}</span>
      <span class="battle-unit__level">Lv.${unit.level}${unit.boss ? ' · BOSS' : ''}</span>
      <span class="battle-unit__hp"><i></i><b>${Math.max(0, Math.ceil(unit.hp))}</b></span>
      <span class="battle-unit__energy"><i></i></span>
      ${unit.shield > 0 ? `<span class="battle-unit__shield">盾 ${Math.ceil(unit.shield)}</span>` : ''}
    </div>`;
  }

  function battleRow(side, row) {
    const units = battle[`${side}Units`].filter(unit => unit.slot.startsWith(row));
    return units.map(unit => battleUnitMarkup(unit)).join('');
  }

  function battleLogMarkup() {
    return (battle.logs || []).slice(0, 8).map(item => `<p class="${item.tone || ''}">${item.text}</p>`).join('') || '<p class="is-muted">战斗即将开始。</p>';
  }

  function renderBattle() {
    if (!battle) return;
    const title = q('#battle-title');
    if (title) title.textContent = battle.source.name;
    const chapter = q('#battle-chapter');
    if (chapter) chapter.textContent = battle.source.chapter;
    const round = q('#battle-round');
    if (round) round.textContent = `第 ${battle.round} 回合`;
    const ef = q('#battle-enemy-front');
    if (ef) ef.innerHTML = battleRow('enemy', 'front');
    const eb = q('#battle-enemy-back');
    if (eb) eb.innerHTML = battleRow('enemy', 'back');
    const pf = q('#battle-player-front');
    if (pf) pf.innerHTML = battleRow('player', 'front');
    const pb = q('#battle-player-back');
    if (pb) pb.innerHTML = battleRow('player', 'back');
    const log = q('#battle-log');
    if (log) log.innerHTML = battleLogMarkup();
    const active = [...battle.playerUnits, ...battle.enemyUnits].find(unit => unit.uid === battle.activeId);
    const turn = q('#battle-turn');
    if (turn) turn.textContent = battle.status === 'running' ? (battle.waitingForPlayer ? `${active?.name || ''}等待你行动` : '行动中…') : (battle.status === 'won' ? '战斗胜利' : '战斗失败');
    const auto = q('#battle-auto');
    if (auto) {
      auto.textContent = battle.auto ? '自动：开' : '自动：关';
      auto.classList.toggle('is-on', battle.auto);
    }
    const speed = q('#battle-speed');
    if (speed) speed.textContent = `${battle.speed}× 速度`;
    const basic = q('#battle-basic');
    const ultimate = q('#battle-ultimate');
    if (basic) basic.disabled = !(battle.status === 'running' && battle.waitingForPlayer);
    if (ultimate) {
      const actor = battle.order[battle.turnIndex];
      ultimate.disabled = !(battle.status === 'running' && battle.waitingForPlayer && actor && actor.energy >= 100);
      ultimate.textContent = actor ? `大招 · ${actor.skill.name}（${Math.floor(actor.energy)}/100）` : '大招';
    }
    const strat = q('#battle-stratagems');
    if (strat) {
      strat.innerHTML = battle.stratagems.map(id => {
        const item = GC.stratagems[id];
        return `<button type="button" class="battle-stratagem" data-battle-action="use-stratagem" data-id="${id}" ${battle.stratagemUsed || battle.status !== 'running' ? 'disabled' : ''}><b>${item.name}</b><small>${battle.stratagemUsed ? '本局已使用' : item.desc}</small></button>`;
      }).join('') || '<span class="battle-no-stratagem">本局未携带谋略</span>';
    }
    if (battle.result) renderBattleResult(battle.result);
  }

  function aliveUnits(side) {
    return (side === 'player' ? battle.playerUnits : battle.enemyUnits).filter(unit => unit.alive);
  }

  function rowTargets(side, row, fallback = true) {
    const units = aliveUnits(side).filter(unit => unit.slot.startsWith(row));
    if (units.length || !fallback) return units;
    return aliveUnits(side);
  }

  function chooseBasicTarget(side) {
    return rowTargets(side, 'front')[0] || rowTargets(side, 'back')[0];
  }

  function chooseBackTarget(side) {
    const back = rowTargets(side, 'back', false);
    return (back.length ? back : rowTargets(side, 'front')).sort((a, b) => a.hp - b.hp)[0];
  }

  function pushBattleLog(text, tone = '') {
    if (!battle) return;
    battle.logs.unshift({ text, tone });
    battle.logs = battle.logs.slice(0, 40);
  }

  function effectiveAtk(unit) {
    const debuff = unit.atkDebuff?.rounds > 0 ? unit.atkDebuff.value : 0;
    return unit.atk * (1 - debuff);
  }

  function effectiveDef(unit) {
    const debuff = unit.defDebuff?.rounds > 0 ? unit.defDebuff.value : 0;
    return unit.def * (1 - debuff);
  }

  function dealDamage(source, target, mult, label) {
    if (!target || !target.alive) return 0;
    let damage = effectiveAtk(source) * mult * 1.52 * (100 / (100 + Math.max(1, effectiveDef(target))));
    damage *= .92 + Math.random() * .16;
    if (target.guard?.rounds > 0) damage *= 1 - target.guard.value;
    damage = Math.max(1, Math.round(damage));
    let absorbed = 0;
    if (target.shield > 0) {
      absorbed = Math.min(target.shield, damage);
      target.shield -= absorbed;
      damage -= absorbed;
    }
    target.hp -= damage;
    target.energy = clamp(target.energy + 12, 0, 100);
    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      pushBattleLog(`${target.name} 倒下了。`, 'is-dead');
    }
    pushBattleLog(`${source.name} 使用${label}，对 ${target.name} 造成 ${damage} 伤害${absorbed ? `（护盾吸收 ${Math.ceil(absorbed)}）` : ''}。`, target.side === 'player' ? 'is-danger' : 'is-hit');
    return damage;
  }

  function healUnit(source, target, mult, label) {
    if (!target || !target.alive) return;
    const amount = Math.round(effectiveAtk(source) * mult);
    const before = target.hp;
    target.hp = Math.min(target.maxHp, target.hp + amount);
    pushBattleLog(`${source.name} 使用${label}，为 ${target.name} 回复 ${Math.round(target.hp - before)} 生命。`, 'is-heal');
  }

  function useSkill(unit) {
    const skill = unit.skill;
    if (unit.energy < 100) {
      basicAttack(unit);
      return;
    }
    unit.energy = 0;
    const targetSide = unit.side === 'player' ? 'enemy' : 'player';
    const enemies = aliveUnits(targetSide);
    const allies = aliveUnits(unit.side);
    if (!enemies.length) return;
    pushBattleLog(`${unit.name} 释放【${skill.name}】。`, 'is-skill');
    switch (skill.type) {
      case 'frontSingle': {
        const target = rowTargets(targetSide, 'front')[0] || chooseBasicTarget(targetSide);
        if (target) {
          dealDamage(unit, target, skill.mult || 1.9, skill.name);
          target.defDebuff = { value: .18, rounds: 2 };
        }
        break;
      }
      case 'frontGroup':
        rowTargets(targetSide, 'front').forEach(target => dealDamage(unit, target, skill.mult || 1.2, skill.name));
        break;
      case 'backGroup':
        rowTargets(targetSide, 'back').forEach(target => dealDamage(unit, target, skill.mult || 1.15, skill.name));
        break;
      case 'backSingle': {
        const target = chooseBackTarget(targetSide);
        if (target) dealDamage(unit, target, skill.mult || 1.8, skill.name);
        break;
      }
      case 'healLowest': {
        const target = allies.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        healUnit(unit, target, skill.mult || 1.5, skill.name);
        break;
      }
      case 'healTeam':
        allies.forEach(target => healUnit(unit, target, skill.mult || .7, skill.name));
        break;
      case 'teamEnergy':
        allies.forEach(target => {
          target.energy = clamp(target.energy + (skill.value || 18), 0, 100);
          if (skill.shield) target.shield += Math.round(target.maxHp * skill.shield);
        });
        pushBattleLog(`${unit.name} 鼓舞全军，全队获得能量${skill.shield ? '与护盾' : ''}。`, 'is-heal');
        break;
      case 'teamShield':
        allies.forEach(target => { target.shield += Math.round(target.maxHp * (skill.value || .2)); });
        pushBattleLog(`${unit.name} 为全队展开护盾。`, 'is-heal');
        break;
      case 'debuffAtk': {
        const target = enemies.sort((a, b) => b.atk - a.atk)[0];
        if (target) {
          target.atkDebuff = { value: skill.value || .2, rounds: skill.rounds || 2 };
          pushBattleLog(`${target.name} 的攻击被削弱。`, 'is-danger');
        }
        break;
      }
      default:
        basicAttack(unit);
    }
  }

  function basicAttack(unit) {
    const targetSide = unit.side === 'player' ? 'enemy' : 'player';
    const target = chooseBasicTarget(targetSide);
    if (!target) return;
    unit.energy = clamp(unit.energy + 22, 0, 100);
    dealDamage(unit, target, 1.0, '普攻');
  }

  function performAction(kind) {
    if (!battle || battle.status !== 'running') return;
    const actor = battle.order[battle.turnIndex];
    if (!actor || !actor.alive) {
      advanceTurn();
      return;
    }
    if (actor.player && !battle.waitingForPlayer && !battle.auto) return;
    battle.waitingForPlayer = false;
    const chosen = kind === 'skill' && actor.energy >= 100 ? 'skill' : 'basic';
    if (chosen === 'skill') useSkill(actor);
    else basicAttack(actor);
    afterAction();
  }

  function afterAction() {
    renderBattle();
    if (checkVictory()) return;
    clearTimeout(battleTimer);
    battleTimer = setTimeout(() => {
      battle.turnIndex += 1;
      beginTurn();
    }, Math.max(180, 430 / battle.speed));
  }

  function checkVictory() {
    const playerAlive = aliveUnits('player').length > 0;
    const enemyAlive = aliveUnits('enemy').length > 0;
    if (!playerAlive) { finishBattle(false); return true; }
    if (!enemyAlive) { finishBattle(true); return true; }
    return false;
  }

  function tickEffects() {
    [...battle.playerUnits, ...battle.enemyUnits].forEach(unit => {
      if (unit.guard) { unit.guard.rounds -= 1; if (unit.guard.rounds <= 0) unit.guard = null; }
      if (unit.atkDebuff) { unit.atkDebuff.rounds -= 1; if (unit.atkDebuff.rounds <= 0) unit.atkDebuff = null; }
      if (unit.defDebuff) { unit.defDebuff.rounds -= 1; if (unit.defDebuff.rounds <= 0) unit.defDebuff = null; }
    });
  }

  function beginTurn() {
    if (!battle || battle.status !== 'running') return;
    if (battle.turnIndex >= battle.order.length) {
      battle.round += 1;
      battle.turnIndex = 0;
      battle.order = [...battle.playerUnits, ...battle.enemyUnits].filter(unit => unit.alive).sort((a, b) => b.speed - a.speed || a.uid.localeCompare(b.uid));
      tickEffects();
      pushBattleLog(`第 ${battle.round} 回合开始。`, 'is-round');
    }
    while (battle.turnIndex < battle.order.length && !battle.order[battle.turnIndex].alive) battle.turnIndex += 1;
    if (battle.turnIndex >= battle.order.length) {
      beginTurn();
      return;
    }
    const actor = battle.order[battle.turnIndex];
    battle.activeId = actor.uid;
    battle.waitingForPlayer = actor.player && !battle.auto;
    renderBattle();
    if (battle.waitingForPlayer) return;
    clearTimeout(battleTimer);
    battleTimer = setTimeout(() => performAction(actor.energy >= 100 ? 'skill' : 'basic'), Math.max(260, 720 / battle.speed));
  }

  function advanceTurn() {
    battle.turnIndex += 1;
    beginTurn();
  }

  function startBattle(source) {
    const formation = getFormation();
    if (formationIds(formation).length === 0) {
      showToast('至少需要上阵 1 名武将');
      openStrategy('team');
      return;
    }
    if (source.restriction?.quality && formationIds(formation).some(id => GENERAL_BY_ID[id].rank !== source.restriction.quality)) {
      showToast(source.restriction.text);
      openStrategy('team');
      return;
    }
    if (source.restriction?.camp && formationIds(formation).some(id => GENERAL_BY_ID[id].faction !== source.restriction.camp)) {
      showToast(source.restriction.text);
      openStrategy('team');
      return;
    }
    battle = buildBattleState(source);
    if (source.restriction?.noStratagem) battle.stratagems = [];
    battle.order = [...battle.playerUnits, ...battle.enemyUnits].sort((a, b) => b.speed - a.speed || a.uid.localeCompare(b.uid));
    pushBattleLog(`${source.chapter} · ${source.name} 开战。`, 'is-round');
    pushBattleLog(`我方羁绊：${battle.playerBonds.map(item => item.name).join('、') || '无'}。`, 'is-round');
    const screen = q('#battle-screen');
    const strategy = q('#strategy-screen');
    if (strategy) { strategy.classList.remove('is-visible'); strategy.hidden = true; }
    if (!screen) return;
    screen.hidden = false;
    screen.classList.add('is-visible');
    document.body.classList.add('battle-open');
    renderBattle();
    setTimeout(() => {
      if (!battle || battle.status !== 'running') return;
      beginTurn();
    }, 520);
  }

  function startStage(index) {
    const stage = GC.stages[index];
    if (!stage || !stageUnlocked(index)) return;
    ensureGameplayState();
    startBattle({
      type: 'stage', index,
      name: stage.name,
      chapter: stage.chapter,
      level: stage.level,
      enemies: clone(stage.enemies),
      rewards: stage.rewards,
      unlockStratagem: stage.unlockStratagem,
      restriction: null
    });
  }

  function startTower() {
    const floor = towerFloorData();
    startBattle({
      type: 'tower', floor: floor.floor,
      name: floor.name,
      chapter: '试炼塔',
      level: floor.level,
      enemies: clone(floor.enemies),
      rewards: floor.rewards,
      restriction: floor.restriction || null
    });
  }

  function applyRewards(rewards) {
    const gained = rewards || {};
    state.copper = (state.copper || 0) + (gained.copper || 0);
    state.tickets = (state.tickets || 0) + (gained.tickets || 0);
    state.breakthrough = (state.breakthrough || 0) + (gained.breakthrough || 0);
    Object.entries(gained.fragments || {}).forEach(([id, amount]) => {
      state.fragments[id] = (state.fragments[id] || 0) + amount;
    });
  }

  function rewardMarkup(rewards) {
    return `<div class="battle-rewards">
      <span>铜钱 +${rewards.copper || 0}</span>
      <span>突破丹 +${rewards.breakthrough || 0}</span>
      ${rewards.tickets ? `<span>抽卡券 +${rewards.tickets}</span>` : ''}
    </div>`;
  }

  function settleBattle(win) {
    if (!battle || battle.result) return;
    const rewards = {};
    if (!win) {
      battle.result = { win: false, title: '兵败', text: '调整站位、羁绊或携带谋略后再战。', rewards: {} };
      return;
    }
    const survivors = aliveUnits('player').length;
    const stars = survivors >= 5 ? 3 : survivors >= 3 ? 2 : 1;
    if (battle.source.type === 'stage') {
      const stage = GC.stages[battle.source.index];
      const first = !(state.stageStars[stage.id] > 0);
      Object.assign(rewards, first ? stage.rewards : {
        copper: Math.round(stage.rewards.copper * .45),
        breakthrough: Math.max(1, Math.round(stage.rewards.breakthrough * .35)),
        tickets: 0
      });
      state.stageStars[stage.id] = Math.max(stars, Number(state.stageStars[stage.id] || 0));
      state.stageProgress = Math.max(state.stageProgress || 1, Math.min(GC.stages.length + 1, battle.source.index + 2));
      if (first && stage.unlockStratagem && !state.stratagems.includes(stage.unlockStratagem)) {
        state.stratagems.push(stage.unlockStratagem);
        pushBattleLog(`解锁谋略：${GC.stratagems[stage.unlockStratagem].name}。`, 'is-heal');
      }
      battle.result = {
        win: true, stars,
        title: first ? '首次通关' : '再次告捷',
        text: first ? `已解锁后续关卡${stage.unlockStratagem ? `，并获得谋略【${GC.stratagems[stage.unlockStratagem].name}】` : ''}。` : '重复征战获得少量资源。',
        rewards
      };
    } else if (battle.source.type === 'tower') {
      const floor = towerFloorData();
      Object.assign(rewards, floor.rewards || {});
      state.towerFloor = Math.max(state.towerFloor || 1, Math.min(GC.tower.floors.length + 1, floor.floor + 1));
      battle.result = { win: true, stars, title: `第 ${floor.floor} 层通关`, text: '试炼塔层数已推进。', rewards };
    }
    state.battleWins = (state.battleWins || 0) + 1;
    applyRewards(rewards);
    saveState();
    renderHub();
  }

  function finishBattle(win) {
    if (!battle || battle.status !== 'running') return;
    clearTimeout(battleTimer);
    battle.status = win ? 'won' : 'lost';
    battle.waitingForPlayer = false;
    battle.activeId = '';
    settleBattle(win);
    renderBattle();
  }

  function renderBattleResult(result) {
    const panel = q('#battle-result');
    const content = q('#battle-result-content');
    if (!panel || !content) return;
    panel.hidden = false;
    const stars = result.stars || 0;
    content.innerHTML = `<div class="battle-result__seal">${result.win ? '胜' : '败'}</div>
      <span class="eyebrow">${result.win ? 'BATTLE WON' : 'BATTLE LOST'}</span>
      <h3>${result.title}</h3>
      <div class="battle-result__stars">${result.win ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '☆☆☆'}</div>
      <p>${result.text}</p>
      ${result.win ? rewardMarkup(result.rewards) : ''}
      <div class="battle-result__actions">
        <button type="button" class="strategy-btn" data-battle-action="battle-retry">再战</button>
        <button type="button" class="strategy-btn strategy-btn--primary" data-battle-action="battle-continue">返回军议</button>
      </div>`;
    requestAnimationFrame(() => panel.classList.add('is-visible'));
  }

  function closeBattle(openStrategyAfter = true) {
    clearTimeout(battleTimer);
    const returnTab = battle?.source?.type === 'tower' ? 'tower' : 'stages';
    const screen = q('#battle-screen');
    if (screen) {
      screen.classList.remove('is-visible');
      setTimeout(() => { screen.hidden = true; }, 240);
    }
    document.body.classList.remove('battle-open');
    const result = q('#battle-result');
    if (result) { result.hidden = true; result.classList.remove('is-visible'); }
    battle = null;
    if (openStrategyAfter) openStrategy(returnTab);
  }

  function useStratagem(id) {
    if (!battle || battle.status !== 'running' || battle.stratagemUsed) return;
    const item = GC.stratagems[id];
    if (!item) return;
    battle.stratagemUsed = true;
    const enemies = aliveUnits('enemy');
    const allies = aliveUnits('player');
    if (item.type === 'backGroupDamage') {
      const sourceUnit = allies[0] || { name: '谋略', atk: 180, side: 'player' };
      rowTargets('enemy', 'back').forEach(target => dealDamage(sourceUnit, target, item.value, item.name));
      pushBattleLog(`谋略【${item.name}】席卷敌方后排。`, 'is-skill');
    } else if (item.type === 'teamShield') {
      allies.forEach(unit => { unit.shield += Math.round(unit.maxHp * item.value); });
      pushBattleLog(`谋略【${item.name}】为全队附加护盾。`, 'is-heal');
    } else if (item.type === 'teamGuard') {
      allies.forEach(unit => { unit.guard = { value: item.value, rounds: item.rounds }; });
      pushBattleLog(`谋略【${item.name}】使全队减伤。`, 'is-heal');
    } else if (item.type === 'suppressBond') {
      battle.enemyBondsSuppressed = true;
      battle.enemyUnits.forEach(unit => recalcUnitStats(unit, battle.enemyBonds, true));
      pushBattleLog(`谋略【${item.name}】切断敌方羁绊。`, 'is-skill');
    } else if (item.type === 'drainEnergy') {
      enemies.forEach(unit => { unit.energy = clamp(unit.energy - item.value, 0, 100); });
      pushBattleLog(`谋略【${item.name}】削减敌方全体能量。`, 'is-skill');
    }
    renderBattle();
    checkVictory();
  }

  function toggleAuto() {
    if (!battle || battle.status !== 'running') return;
    battle.auto = !battle.auto;
    if (battle.auto && battle.waitingForPlayer) {
      battle.waitingForPlayer = false;
      const actor = battle.order[battle.turnIndex];
      performAction(actor.energy >= 100 ? 'skill' : 'basic');
    } else {
      renderBattle();
    }
  }

  function toggleSpeed() {
    if (!battle) return;
    battle.speed = battle.speed === 1 ? 2 : 1;
    renderBattle();
  }

  function claimTowerDaily() {
    if (!towerDailyAvailable()) return;
    applyRewards(GC.tower.dailyReward);
    state.towerClaimDate = dateKeyNow();
    saveState();
    renderStrategy();
    renderHub();
    showToast(`每日塔奖：铜钱 +${GC.tower.dailyReward.copper}，抽卡券 +${GC.tower.dailyReward.tickets}`);
  }
  function handleStrategyAction(event) {
    const button = event.target.closest('[data-battle-action]');
    if (!button) return;
    const action = button.dataset.battleAction;
    if (action === 'start-stage') startStage(Number(button.dataset.index));
    else if (action === 'auto-team') autoFormation(state.activeFormation);
    else if (action === 'switch-formation') {
      state.activeFormation = Number(button.dataset.index) || 0;
      getFormation();
      saveState();
      renderStrategy();
    } else if (action === 'pick-hero') openHeroPicker(button.dataset.slot);
    else if (action === 'pick-stratagem') openStratagemPicker(Number(button.dataset.index));
    else if (action === 'start-tower') startTower();
    else if (action === 'claim-tower-daily') claimTowerDaily();
  }

  function handleSheetAction(event) {
    const button = event.target.closest('[data-battle-action]');
    if (!button) return;
    const action = button.dataset.battleAction;
    if (action === 'close-sheet') closeSheet();
    else if (action === 'select-hero' && pickerContext?.type === 'hero') {
      setFormationSlot(pickerContext.slot, button.dataset.id);
      closeSheet();
    } else if (action === 'select-stratagem' && pickerContext?.type === 'stratagem') {
      setFormationStratagem(pickerContext.index, button.dataset.id || null);
      closeSheet();
    }
  }

  function handleBattleAction(event) {
    const button = event.target.closest('[data-battle-action]');
    if (!button) return;
    const action = button.dataset.battleAction;
    if (action === 'battle-basic') performAction('basic');
    else if (action === 'battle-ultimate') performAction('skill');
    else if (action === 'battle-auto') toggleAuto();
    else if (action === 'battle-speed') toggleSpeed();
    else if (action === 'use-stratagem') useStratagem(button.dataset.id);
    else if (action === 'battle-continue') closeBattle();
    else if (action === 'battle-retry') {
      const source = battle?.source ? clone(battle.source) : null;
      closeBattle(false);
      if (source) {
        const retry = source.type === 'stage'
          ? () => startStage(source.index)
          : () => startBattle(source);
        setTimeout(retry, 180);
      }
    }
  }

  function bindEvents() {
    q('#strategy-hub')?.addEventListener('click', event => {
      const button = event.target.closest('[data-strategy-tab]');
      if (!button) return;
      openStrategy(button.dataset.strategyTab || 'stages');
    });
    q('#strategy-open')?.addEventListener('click', () => openStrategy('stages'));
    q('#strategy-close')?.addEventListener('click', closeStrategy);
    q('#strategy-tabs')?.addEventListener('click', event => {
      const button = event.target.closest('[data-tab]');
      if (!button) return;
      strategyTab = button.dataset.tab;
      renderStrategy();
      playClick();
    });
    q('#strategy-content')?.addEventListener('click', handleStrategyAction);
    q('#strategy-sheet')?.addEventListener('click', event => {
      if (event.target === event.currentTarget) closeSheet();
      else handleSheetAction(event);
    });
    q('#battle-screen')?.addEventListener('click', event => {
      const button = event.target.closest('[data-battle-action]');
      if (button) return handleBattleAction(event);
      if (event.target.id === 'battle-retreat' || event.target.id === 'battle-close') {
        if (battle?.status === 'running') finishBattle(false);
        else closeBattle();
      }
    });
    q('#battle-retreat')?.addEventListener('click', () => {
      if (battle?.status === 'running') finishBattle(false);
      else closeBattle();
    });
    q('#battle-close')?.addEventListener('click', () => {
      if (battle?.status === 'running') finishBattle(false);
      else closeBattle();
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      if (q('#strategy-sheet') && !q('#strategy-sheet').hidden) { closeSheet(); return; }
      if (q('#battle-screen') && !q('#battle-screen').hidden) {
        if (battle?.status === 'running') finishBattle(false);
        else closeBattle();
        return;
      }
      if (q('#strategy-screen') && !q('#strategy-screen').hidden) closeStrategy();
    });
  }

  function init() {
    ensureGameplayState();
    const formation = getFormation();
    if (formationIds(formation).length) saveState();
    bindEvents();
    renderHub();
  }

  init();

  window.SanguoBattle = {
    open: openStrategy,
    state: () => clone({ ...state, battle: battle ? { round: battle.round, status: battle.status, player: battle.playerUnits.map(unit => ({ name: unit.name, hp: unit.hp, maxHp: unit.maxHp, energy: unit.energy, alive: unit.alive })), enemy: battle.enemyUnits.map(unit => ({ name: unit.name, hp: unit.hp, alive: unit.alive })) } : null }),
    formation: () => clone(getFormation()),
    autoFormation: () => autoFormation(state.activeFormation),
    refreshHub: renderHub,
    refreshStrategy: renderStrategy,
    startStage,
    startTower,
    startBattle,
    finishBattle,
    config: GC
  };
})();