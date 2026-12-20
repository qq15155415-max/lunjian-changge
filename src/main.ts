import './styles.css';
import {
  APPEARANCE_ORDER,
  APPEARANCES,
  CHAPTERS,
  RARITY_META,
  SECTS,
  TOWN_LINES,
  createMasters,
  isAnimatedSkill,
  playerFighter,
  shouldFlipSprite,
  skillIcon,
} from './data';
import { PORTRAIT_CHOICES } from './story';
import { counterBanner, oddsFor, simulateCombat } from './combat';
import { MASTERS, loadState, saveState } from './state';
import { mountFighterCanvases } from './fighterMount';
import type { AppearanceId, AuraStyleId, BetMatch, Fighter, FrameId, GameState, OwnedSkill, Screen } from './types';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('missing #app');

let state: GameState = loadState();
let masters: Fighter[] = createMasters(state.library);
let selectedHero: Fighter | null = null;
let drawer: 'tavern' | 'bounty' | 'looks' | 'build' | null = null;
let inspect: Fighter | null = null;
let combatTimer: number | null = null;
let liveRound = 0;
let currentFoe: Fighter = masters.find((m) => m.appearance === 'monk') ?? masters[16];
let betMatch: BetMatch = makeMatch(masters[2], masters[19]);
let speechTick = 0;

const townHeroes = [masters[0], masters[9], masters[18], masters[27], masters[40]];
const landmarkPos = [
  { id: 'tavern', label: '醉仙客棧', x: 18, y: 24 },
  { id: 'arena', label: '演武擂台', x: 50, y: 34 },
  { id: 'library', label: '藏經武館', x: 82, y: 24 },
  { id: 'huashan', label: '華山石碑', x: 50, y: 20 },
  { id: 'bounty', label: '每日懸賞', x: 14, y: 78 },
];
const wanderPos = [
  { x: 34, y: 50 },
  { x: 70, y: 48 },
  { x: 32, y: 64 },
  { x: 76, y: 62 },
  { x: 54, y: 60 },
];
const PORTRAIT_POOL = PORTRAIT_CHOICES;
const AURAS: Array<[AuraStyleId, string]> = [
  ['jianqi', '劍氣流雲'], ['lotus', '金蓮梵光'], ['violet', '紫霧幽蘭'],
  ['taiji', '太極清風'], ['maple', '赤紅楓葉'], ['frost', '霜雪寒芒'],
];
const FRAMES: Array<[FrameId, string]> = [
  ['jade', '白玉'], ['bronze', '青銅'], ['silver', '玄銀'], ['gold', '鎏金'], ['mythic', '神級動態龍紋框'],
];
const TITLES = ['論劍新秀', '江湖少俠', '無名劍客', '華山門人', '自在散人'];
let studioDraft = {
  name: state.playerName,
  title: state.playerTitle,
  portrait: state.portrait,
  appearance: state.appearance,
  hue: state.hue,
  auraStyle: state.auraStyle,
  frame: state.frame,
};
let combatTrigger: 'idle' | 'dash' | 'hit' | 'ultimate' = 'idle';

function makeMatch(left: Fighter, right: Fighter): BetMatch {
  const odds = oddsFor(left, right);
  return {
    id: `${left.id}-${right.id}`,
    left,
    right,
    oddsLeft: odds.oddsLeft,
    oddsRight: odds.oddsRight,
    counter: counterBanner(left, right),
  };
}

function persist(): void {
  saveState(state);
}

function setScreen(screen: Screen): void {
  state = { ...state, screen };
  persist();
  render();
}

function player(): Fighter {
  return playerFighter(state);
}

function panelHead(title: string, seal: string): string {
  return `<div class="panel-head"><h2>${title}</h2><span class="zhu">${seal}</span></div>`;
}

function skillHtml(skill: OwnedSkill, compact = false): string {
  const animated = isAnimatedSkill(skill);
  const sparks = animated
    ? '<span class="sparks"><i style="left:8%;top:12%"></i><i style="left:82%;top:18%;animation-delay:.3s"></i><i style="left:18%;top:78%;animation-delay:.6s"></i><i style="left:76%;top:72%;animation-delay:.9s"></i></span>'
    : '';
  return `
    <div class="skill-card rarity-${skill.rarity} ${animated ? 'animated' : ''}" data-skill="${skill.id}">
      <div class="skill-frame">
        <img src="${skillIcon(skill)}" alt="${skill.name}" />
        ${animated && !compact ? '<span class="lv-badge">Lv.150</span>' : ''}
        ${sparks}
      </div>
      ${compact ? '' : `<div class="skill-meta">${skill.name}<div class="lv">Lv.${skill.level} · ${RARITY_META[skill.rarity].label}</div></div>`}
    </div>
  `;
}

function miniBuild(fighter: Fighter): string {
  return `<div class="mini-grid">${fighter.build.map((s) => skillHtml(s, true)).join('')}</div>`;
}

function topbar(): string {
  const p = player();
  return `
    <header class="topbar">
      <button class="portrait-btn frame-${state.frame}" data-act="studio" title="易容創角">
        <img src="${state.portrait}" alt="${p.name}" />
      </button>
      <div class="who">
        <strong>${p.name} · ${state.playerTitle}</strong>
        <span>${p.sect} · 戰力 ${p.power}</span>
      </div>
      <button class="dress-pill" data-act="studio">易容</button>
      <div class="res">銀兩 ${state.silver}<br/>聲望 ${state.fame}</div>
    </header>
  `;
}

function nav(): string {
  const items: Array<[Screen, string]> = [
    ['town', '主城'],
    ['campaign', '歷練'],
    ['library', '武庫'],
    ['tournament', '論劍'],
    ['betting', '押注'],
    ['arena', '演武'],
  ];
  return `<nav class="nav nav6">${items.map(([id, label]) => `<button class="${state.screen === id ? 'active' : ''}" data-screen="${id}">${label}</button>`).join('')}</nav>`;
}

function townView(): string {
  speechTick += 0;
  return `
    <section class="town" style="background-image:url('./assets/bg_main_city.jpg')" data-view="town">
      <div class="town-shade"></div>
      ${landmarkPos.map((lm) => `<button class="landmark" style="left:${lm.x}%;top:${lm.y}%" data-land="${lm.id}"><span class="plaque">${lm.label}</span></button>`).join('')}
      ${townHeroes.map((hero, i) => {
        const showBubble = i === speechTick % townHeroes.length;
        return `
        <button class="wanderer" style="left:${wanderPos[i].x}%;top:${wanderPos[i].y}%;animation-delay:${i * 0.25}s" data-hero="${hero.id}">
          ${showBubble ? `<span class="bubble">${TOWN_LINES[(speechTick + i) % TOWN_LINES.length]}</span>` : ''}
          <span class="hero-face"><img src="${hero.portrait}" alt="${hero.name}" /></span>
          <div class="nm">${hero.name}</div>
          <div class="tt">${hero.sect} · ${hero.title}</div>
        </button>`;
      }).join('')}
      <div class="teahouse">
        <div class="feed">${state.feed.slice(-4).map((m) => `<div><b>${m.author}</b>：${m.text}</div>`).join('')}</div>
        <div class="emotes">
          <button data-emote="抱拳">抱拳</button>
          <button data-emote="敬酒">敬酒</button>
          <button data-emote="求切磋">求切磋</button>
          <button data-emote="押冷門">押冷門</button>
        </div>
        <div class="row" style="margin-top:6px">
          <input id="town-msg" maxlength="40" placeholder="在江湖茶樓說一句…" />
          <button class="primary" data-act="send">送出</button>
        </div>
      </div>
    </section>
  `;
}

function libraryView(): string {
  return `
    <section class="panel cityish" data-view="library" style="background-image:linear-gradient(180deg, rgba(16,10,8,0.74), rgba(16,10,8,0.92)), url('./assets/bg_main_city.jpg')">
      ${panelHead('九宮配招 · 武庫', '武')}
      <p class="muted">點選九宮格可輪換武學。白綠紫金紅與神級皆以彩繪方印呈現。</p>
      <div class="actions">
        <button class="primary" data-act="break150">突破至 150 級</button>
        <button class="primary" data-act="custom">自創功法</button>
      </div>
      <h3>九宮</h3>
      <div class="skill-grid">
        ${state.build.map((skill, i) => `<button data-slot="${i}">${skillHtml(skill)}</button>`).join('')}
      </div>
      <h3 style="margin-top:14px">武學庫</h3>
      <div class="skill-grid">
        ${state.library.map((skill) => skillHtml(skill)).join('')}
      </div>
    </section>
  `;
}

function tournamentView(): string {
  return `
    <section class="panel" data-view="tournament" style="background-image:linear-gradient(180deg, rgba(16,10,8,0.78), rgba(16,10,8,0.92)), url('./assets/bg_huashan_arena.jpg')">
      ${panelHead('華山論劍', '論')}
      <p class="muted">四十八位高手各有形貌，點選即可約戰。</p>
      <div class="skill-grid">
        ${masters.slice(0, 12).map((m) => `
          <button class="foe-card" data-fight="${m.id}">
            <span class="mini-face" style="width:64px;height:64px;margin:0 auto 6px"><img src="${m.portrait}" alt="${m.name}" /></span>
            <div>${m.name}</div>
            <div class="muted">${m.sect} · ${m.power}</div>
          </button>
        `).join('')}
      </div>
    </section>
  `;
}

function bettingView(): string {
  const m = betMatch;
  return `
    <section class="panel" data-view="betting" style="background-image:linear-gradient(180deg, rgba(16,10,8,0.78), rgba(16,10,8,0.92)), url('./assets/bg_huashan_arena.jpg')">
      ${panelHead('助威押注', '賭')}
      <div class="vs">
        <div>
          <div class="mini-face"><img src="${m.left.portrait}" alt="${m.left.name}" /></div>
          <div>${m.left.name}</div>
          <div class="muted">${SECTS[m.left.sectIndex].crest} ${m.left.sect} · ${m.left.power}</div>
          <div class="odds">${m.oddsLeft.toFixed(2)} 倍</div>
        </div>
        <div>VS</div>
        <div>
          <div class="mini-face"><img src="${m.right.portrait}" alt="${m.right.name}" /></div>
          <div>${m.right.name}</div>
          <div class="muted">${SECTS[m.right.sectIndex].crest} ${m.right.sect} · ${m.right.power}</div>
          <div class="odds">${m.oddsRight.toFixed(2)} 倍</div>
        </div>
      </div>
      <div class="banner">${m.counter}</div>
      <div class="row">
        <div style="flex:1"><h3>${m.left.name} 九宮</h3>${miniBuild(m.left)}</div>
        <div style="flex:1"><h3>${m.right.name} 九宮</h3>${miniBuild(m.right)}</div>
      </div>
      <div class="actions">
        ${[10, 50, 100, 500].map((n) => `<button class="chip" data-chip="${n}">${n} 銅籌</button>`).join('')}
      </div>
      <div class="actions">
        <button class="primary" data-bet="left">押 ${m.left.name}</button>
        <button class="primary" data-bet="right">押 ${m.right.name}</button>
        <button class="ghost" data-act="resolve-bet">開盤結算</button>
        <button class="ghost" data-act="new-match">換一場</button>
      </div>
      <p class="muted">${state.pendingBet ? `已押 ${state.pendingBet.amount}，賠率 ${state.pendingBet.odds.toFixed(2)}` : '請先選擇銅籌與押注對象。'}</p>
    </section>
  `;
}

function fighterBlock(fighter: Fighter, side: 'left' | 'right', hp: number, maxHp: number): string {
  const facing = side === 'left' ? 'right' : 'left';
  const trigger = side === 'left' ? combatTrigger : combatTrigger === 'dash' ? 'hit' : combatTrigger;
  return `
    <div class="fighter ${side}" data-side="${side}" data-appearance="${fighter.appearance}">
      <div class="fighter-canvas-host" data-fighter-canvas data-src="${APPEARANCES[fighter.appearance].sprite}" data-facing="${facing}" data-aura="${fighter.auraStyle}" data-hue="none" data-ring="${fighter.aura}" data-slash="${fighter.slash}" data-trigger="${trigger}" data-high="${fighter.highTier ? '1' : '0'}" data-w="200" data-h="250"></div>
      <div class="fighter-name">${fighter.name}</div>
      <div class="gauge-label">生命</div>
      <div class="gauge hp" title="生命"><i style="width:${Math.max(0, (hp / maxHp) * 100)}%"></i></div>
      <div class="gauge-label">內力</div>
      <div class="gauge qi" title="內力"><i style="width:${Math.min(100, fighter.stats.mp / 8)}%"></i></div>
      <div class="gauge-label">聚氣</div>
      <div class="gauge act" title="聚氣"><i style="width:${Math.min(100, fighter.stats.qi)}%"></i></div>
    </div>
  `;
}

function combatView(): string {
  const result = state.lastCombat;
  const left = result?.left ?? player();
  const right = result?.right ?? currentFoe;
  const leftHp = result ? result.leftHp : left.stats.hp;
  const rightHp = result ? result.rightHp : right.stats.hp;
  const tray = state.build.slice(0, 6);
  const chapter = CHAPTERS.find((c) => c.id === right.chapterId) ?? CHAPTERS.find((c) => {
    const foeIndex = masters.findIndex((m) => m.id === right.id);
    return foeIndex >= c.start && foeIndex < c.start + c.count;
  }) ?? CHAPTERS[5];
  return `
    <section class="panel" data-view="combat" style="background-image:linear-gradient(180deg, ${chapter.tint}, rgba(16,10,8,0.92)), url('${chapter.map}')">
      ${panelHead(chapter.title, '戰')}
      <div class="arena" style="background-image:url('${chapter.map}')">
        ${fighterBlock(left, 'left', leftHp, left.stats.hp)}
        ${fighterBlock(right, 'right', rightHp, right.stats.hp)}
        ${result?.rounds.filter((r) => r.damage > 0).slice(-1).map((r) => `<div class="move-banner">『${r.skillName}』</div>`).join('') ?? ''}
      </div>
      <div class="timeline">
        ${right.preBattle ? `<p>${right.preBattle}</p>` : ''}
        ${(result?.rounds ?? []).slice(0, Math.max(liveRound, result ? result.rounds.length : 0)).slice(-4).map((r) => `<p>${r.text}</p>`).join('') || '<p class="muted">雙方抱拳，論劍開始。</p>'}
      </div>
      <div class="tray">
        ${tray.map((s) => skillHtml(s)).join('')}
      </div>
      <div class="actions">
        <button class="primary" data-act="to-analytics">查看戰鬥解析</button>
        <button class="ghost" data-screen="town">返回主城</button>
      </div>
    </section>
  `;
}

function analyticsView(): string {
  const result = state.lastCombat;
  if (!result) {
    return `<section class="panel" data-view="analytics" style="background-image:linear-gradient(180deg, rgba(16,10,8,0.82), rgba(16,10,8,0.94)), url('./assets/bg_huashan_arena.jpg')">${panelHead('戰鬥解析', '析')}<p>尚無戰報。</p><button class="primary" data-screen="town">返回主城</button></section>`;
  }
  const win = result.winner === 'left';
  const stats: Array<[string, number, number]> = [
    ['攻擊', result.left.stats.atk, result.right.stats.atk],
    ['防禦', result.left.stats.def, result.right.stats.def],
    ['生命', result.left.stats.hp, result.right.stats.hp],
    ['內力', result.left.stats.mp, result.right.stats.mp],
    ['聚氣', result.left.stats.qi, result.right.stats.qi],
    ['命中', result.left.stats.hit, result.right.stats.hit],
    ['閃避', result.left.stats.dodge, result.right.stats.dodge],
    ['暴擊', result.left.stats.crit, result.right.stats.crit],
    ['連擊', result.left.stats.combo, result.right.stats.combo],
  ];
  return `
    <section class="panel" data-view="analytics" style="background-image:linear-gradient(180deg, rgba(16,10,8,0.82), rgba(16,10,8,0.94)), url('./assets/bg_huashan_arena.jpg')">
      ${panelHead('戰鬥解析', '析')}
      <div class="seal">
        <div class="stamp">${win ? '勝' : '敗'}</div>
        <div class="vs" style="margin-top:10px">
          <div>
            <div class="mini-face"><img src="${result.left.portrait}" alt="${result.left.name}" /></div>
            <div>${result.left.name}</div>
            <div class="muted">${result.left.sect} · 當前戰力 ${result.left.power}</div>
          </div>
          <div>VS</div>
          <div>
            <div class="mini-face"><img src="${result.right.portrait}" alt="${result.right.name}" /></div>
            <div>${result.right.name}</div>
            <div class="muted">${result.right.sect} · 當前戰力 ${result.right.power}</div>
          </div>
        </div>
      </div>
      <h3>雙方核心屬性對比</h3>
      ${stats.map(([label, l, r]) => {
        const max = Math.max(l, r, 1);
        return `<div class="stat-row"><span>${l}</span><div><div class="muted" style="text-align:center">${label}</div><div class="bar"><b class="l" style="width:${(l / max) * 50}%"></b><b class="r" style="width:${(r / max) * 50}%"></b></div></div><span>${r}</span></div>`;
      }).join('')}
      <h3>武學傷害佔比</h3>
      ${result.leftDamage.filter((r) => r.damage > 0).map((row) => `
        <div class="dmg-row">
          ${skillHtml({ id: row.skillId, name: row.name, kind: row.kind, rarity: row.rarity, power: 0, desc: '', icon: state.library.find((s) => s.id === row.skillId)?.icon || './assets/skills/skill_01.jpg', level: row.level }, true)}
          <div>
            <div>${row.name} · ${row.share}% ${row.crits ? `<span class="badge">暴擊 ${row.crits}</span>` : ''} ${row.combos ? `<span class="badge">連擊 ${row.combos}</span>` : ''}</div>
            <div class="dmg-bar"><i style="width:${row.share}%"></i></div>
          </div>
        </div>
      `).join('')}
      <div class="banner">${result.diagnosis}<br/>${result.advice}</div>
      <div class="actions"><button class="primary" data-act="rebuild">一鍵改招</button></div>
      <h3>逐回合捲軸</h3>
      <div class="timeline">
        ${result.rounds.map((r) => `<p>第${r.round}回合 · ${r.text}</p>`).join('')}
      </div>
      <div class="actions" style="padding-bottom:24px">
        <button class="primary" data-screen="town">返回主城</button>
      </div>
    </section>
  `;
}

function studioView(): string {
  const facing = APPEARANCES[studioDraft.appearance].facesRight ? 'right' : 'left';
  return `
    <section class="panel cityish" data-view="studio" style="background-image:linear-gradient(180deg, rgba(16,10,8,0.78), rgba(16,10,8,0.94)), url('./assets/bg_main_city.jpg')">
      ${panelHead('易容創角', '易')}
      <p class="muted">每位玩家都能創出獨一無二的江湖人物，設定會存於本機。</p>
      <div class="studio-preview">
        <div class="fighter-canvas-host" data-fighter-canvas data-src="${APPEARANCES[studioDraft.appearance].sprite}" data-facing="${facing}" data-aura="${studioDraft.auraStyle}" data-hue="none" data-ring="${APPEARANCES[studioDraft.appearance].aura}" data-slash="${APPEARANCES[studioDraft.appearance].slash}" data-trigger="idle" data-high="1" data-w="220" data-h="280"></div>
        <div class="mini-face frame-${studioDraft.frame}" style="width:72px;height:72px"><img src="${studioDraft.portrait}" alt="頭像預覽" onerror="this.style.display='none'" /></div>
      </div>
      <label>俠名 <input id="studio-name" maxlength="8" value="${studioDraft.name}" /></label>
      <label>江湖稱號
        <select id="studio-title">${TITLES.map((t) => `<option ${t === studioDraft.title ? 'selected' : ''}>${t}</option>`).join('')}</select>
      </label>
      <input id="studio-title-custom" maxlength="10" placeholder="或自訂稱號" />
      <h3>頭像庫 · ${PORTRAIT_POOL.length} 張</h3>
      <div class="portrait-grid">
        ${PORTRAIT_POOL.map((item) => `<button class="portrait-pick ${studioDraft.portrait === item.src ? 'on' : ''}" data-portrait="${item.src}" title="${item.label}"><img src="${item.src}" alt="${item.label}" /><span>${item.label}</span></button>`).join('')}
      </div>
      <h3>全身戰鬥體型</h3>
      <div class="looks">
        ${APPEARANCE_ORDER.map((id) => `<button class="${studioDraft.appearance === id ? 'on' : ''}" data-body="${id}"><img src="${APPEARANCES[id].portrait}" alt="${APPEARANCES[id].label}" /><div>${APPEARANCES[id].label}</div></button>`).join('')}
      </div>
      <h3>周身真氣與飄帶</h3>
      <div class="emotes">${AURAS.map(([id, label]) => `<button class="${studioDraft.auraStyle === id ? 'primary' : ''}" data-aura="${id}">${label}</button>`).join('')}</div>
      <h3>頭像框</h3>
      <div class="emotes">${FRAMES.map(([id, label]) => `<button class="${studioDraft.frame === id ? 'primary' : ''}" data-frame="${id}">${label}</button>`).join('')}</div>
      <div class="actions"><button class="primary" data-act="save-studio">踏入江湖</button></div>
    </section>
  `;
}

function campaignView(): string {
  const chapter = CHAPTERS[Math.max(0, Math.min(5, state.campaignChapter - 1))];
  const foes = masters.slice(chapter.start, chapter.start + chapter.count);
  return `
    <section class="panel" data-view="campaign" style="background-image:linear-gradient(180deg, ${chapter.tint}, rgba(16,10,8,0.9)), url('${chapter.map}')">
      ${panelHead('江湖歷練・主線', '歷')}
      <div class="chapter-tabs">
        ${CHAPTERS.map((c) => `<button class="${c.id === chapter.id ? 'primary' : 'ghost'}" data-chapter="${c.id}">${c.id}</button>`).join('')}
      </div>
      <div class="chapter-banner" style="background-image:url('${chapter.map}')"></div>
      <h3>${chapter.title}</h3>
      <p class="muted">${chapter.subtitle} · ${chapter.region} · 難度 ${chapter.difficulty}</p>
      <p class="story-intro">${chapter.story}</p>
      <div class="skill-grid">
        ${foes.map((m) => `
          <button class="foe-card" data-campaign-fight="${m.id}">
            <span class="mini-face" style="width:72px;height:72px;margin:0 auto 6px"><img src="${m.portrait}" alt="${m.name}" /></span>
            <div>${m.name}</div>
            <div class="muted">${state.campaignCleared.includes(m.id) ? '已勝' : `${m.sect} · ${m.title}`}</div>
            <div class="muted">${m.preBattle ?? ''}</div>
          </button>
        `).join('')}
      </div>
    </section>
  `;
}

function arenaLobby(): string {
  return `
    <section class="panel" data-view="arena" style="background-image:linear-gradient(180deg, rgba(16,10,8,0.78), rgba(16,10,8,0.92)), url('./assets/bg_huashan_arena.jpg')">
      ${panelHead('演武擂台', '演')}
      <p class="muted">選擇對手，立即以不同形貌開戰。</p>
      <div class="actions">
        <button class="primary" data-fight="${(masters.find((m) => m.appearance === 'monk') ?? masters[16]).id}">挑戰少林武僧</button>
        <button class="primary" data-fight="${(masters.find((m) => m.appearance === 'poison') ?? masters[19]).id}">挑戰幽冥刺客</button>
      </div>
    </section>
  `;
}

function modalHtml(): string {
  if (drawer === 'looks') {
    return `
      <div class="modal-back" data-act="close">
        <div class="modal" data-stop>
          <h3>更換人物外觀</h3>
          <div class="looks">
            ${APPEARANCE_ORDER.map((id) => `
              <button data-look="${id}">
                <img src="${APPEARANCES[id].portrait}" alt="${APPEARANCES[id].label}" />
                <div>${APPEARANCES[id].label}</div>
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }
  if (drawer === 'tavern' || drawer === 'bounty') {
    return `
      <div class="modal-back" data-act="close">
        <div class="modal" data-stop>
          <h3>${drawer === 'tavern' ? '醉仙客棧' : '每日懸賞'}</h3>
          <p>${drawer === 'tavern' ? '店小二捧上花雕，江湖消息也在此交換。' : '今日懸賞：戰勝一名華山高手，賞銀八十兩。'}</p>
          <button class="primary" data-act="${drawer === 'tavern' ? 'drink' : 'claim'}">${drawer === 'tavern' ? '喝一碗花雕' : '領取懸賞'}</button>
        </div>
      </div>
    `;
  }
  if (selectedHero) {
    const hero = selectedHero;
    return `
      <div class="modal-back" data-act="close">
        <div class="modal" data-stop>
          <div class="hero-face"><img src="${hero.portrait}" alt="${hero.name}" /></div>
          <h3>${hero.name} · ${hero.title}</h3>
          <p class="muted">${hero.sect} · 戰力 ${hero.power} · 交情 ${state.friendship[hero.id] ?? 0}</p>
          <div class="actions">
            <button class="primary" data-hero-act="salute">抱拳結交</button>
            <button class="primary" data-hero-act="wine">請喝花雕酒</button>
            <button class="primary" data-hero-act="inspect">查看九宮配招</button>
            <button class="primary" data-hero-act="duel">當場約戰切磋</button>
          </div>
        </div>
      </div>
    `;
  }
  if (inspect) {
    return `
      <div class="modal-back" data-act="close">
        <div class="modal" data-stop>
          <h3>${inspect.name} 的九宮配招</h3>
          <div class="skill-grid">${inspect.build.map((s) => skillHtml(s)).join('')}</div>
        </div>
      </div>
    `;
  }
  return '';
}

function render(): void {
  let body = townView();
  if (state.screen === 'library') body = libraryView();
  if (state.screen === 'tournament') body = tournamentView();
  if (state.screen === 'betting') body = bettingView();
  if (state.screen === 'arena') body = arenaLobby();
  if (state.screen === 'combat') body = combatView();
  if (state.screen === 'analytics') body = analyticsView();
  if (state.screen === 'studio') body = studioView();
  if (state.screen === 'campaign') body = campaignView();
  app!.innerHTML = `<div class="shell">${topbar()}${body}${nav()}${modalHtml()}</div>`;
  bind();
  mountFighterCanvases(app!);
  window.scrollTo(0, 0);
}

function startFight(foe: Fighter): void {
  currentFoe = foe;
  combatTrigger = 'dash';
  const result = simulateCombat(player(), foe, `fight-${Date.now()}`);
  state = { ...state, lastCombat: result, screen: 'combat' };
  liveRound = result.rounds.length;
  persist();
  render();
}

function bind(): void {
  app!.querySelectorAll<HTMLElement>('[data-screen]').forEach((el) => {
    el.addEventListener('click', () => setScreen(el.dataset.screen as Screen));
  });
  app!.querySelector('[data-act="studio"]')?.addEventListener('click', () => {
    studioDraft = {
      name: state.playerName,
      title: state.playerTitle,
      portrait: state.portrait,
      appearance: state.appearance,
      hue: state.hue,
      auraStyle: state.auraStyle,
      frame: state.frame,
    };
    setScreen('studio');
  });
  app!.querySelectorAll<HTMLElement>('[data-land]').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.dataset.land;
      if (id === 'tavern') drawer = 'tavern';
      if (id === 'bounty') drawer = 'bounty';
      if (id === 'library') return setScreen('library');
      if (id === 'arena') return setScreen('arena');
      if (id === 'huashan') return setScreen('betting');
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-hero]').forEach((el) => {
    el.addEventListener('click', () => {
      speechTick = (speechTick + 1) % townHeroes.length;
      selectedHero = masters.find((m) => m.id === el.dataset.hero) ?? null;
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-emote]').forEach((el) => {
    el.addEventListener('click', () => {
      state.feed.push({ id: `e-${Date.now()}`, author: state.playerName, text: `${el.dataset.emote}！` });
      persist();
      render();
    });
  });
  app!.querySelector('[data-act="send"]')?.addEventListener('click', () => {
    const input = app!.querySelector<HTMLInputElement>('#town-msg');
    const text = input?.value.trim();
    if (!text) return;
    state.feed.push({ id: `m-${Date.now()}`, author: state.playerName, text });
    persist();
    render();
  });
  app!.querySelector('[data-act="close"]')?.addEventListener('click', (ev) => {
    if ((ev.target as HTMLElement).dataset.act === 'close') {
      drawer = null;
      selectedHero = null;
      inspect = null;
      render();
    }
  });
  app!.querySelector('[data-stop]')?.addEventListener('click', (ev) => ev.stopPropagation());
  app!.querySelectorAll<HTMLElement>('[data-look]').forEach((el) => {
    el.addEventListener('click', () => {
      state = { ...state, appearance: el.dataset.look as AppearanceId };
      drawer = null;
      persist();
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-hero-act]').forEach((el) => {
    el.addEventListener('click', () => {
      if (!selectedHero) return;
      const act = el.dataset.heroAct;
      if (act === 'salute') {
        state.friendship[selectedHero.id] = (state.friendship[selectedHero.id] ?? 0) + 1;
        state.feed.push({ id: `s-${Date.now()}`, author: selectedHero.name, text: '抱拳！今日得見，幸甚。' });
      }
      if (act === 'wine') {
        if (state.wine > 0) {
          state.wine -= 1;
          state.fame += 2;
          state.friendship[selectedHero.id] = (state.friendship[selectedHero.id] ?? 0) + 2;
          state.feed.push({ id: `w-${Date.now()}`, author: selectedHero.name, text: '好酒！改日華山再敘。' });
        }
      }
      if (act === 'inspect') {
        inspect = selectedHero;
        selectedHero = null;
        persist();
        render();
        return;
      }
      if (act === 'duel') {
        const foe = selectedHero;
        selectedHero = null;
        startFight(foe);
        return;
      }
      persist();
      render();
    });
  });
  app!.querySelector('[data-act="drink"]')?.addEventListener('click', () => {
    state.wine += 1;
    state.silver = Math.max(0, state.silver - 20);
    drawer = null;
    persist();
    render();
  });
  app!.querySelector('[data-act="claim"]')?.addEventListener('click', () => {
    state.silver += 80;
    state.fame += 3;
    drawer = null;
    persist();
    render();
  });
  app!.querySelectorAll<HTMLElement>('[data-slot]').forEach((el) => {
    el.addEventListener('click', () => {
      const index = Number(el.dataset.slot);
      const current = state.build[index];
      const at = state.library.findIndex((s) => s.id === current.id);
      const used = new Set(state.build.filter((_, i) => i !== index).map((s) => s.icon));
      let next = state.library[(at + 1) % state.library.length];
      for (let step = 1; step <= state.library.length; step += 1) {
        const candidate = state.library[(at + step) % state.library.length];
        if (!used.has(candidate.icon)) {
          next = candidate;
          break;
        }
      }
      state.build[index] = { ...next };
      persist();
      render();
    });
  });
  app!.querySelector('[data-act="break150"]')?.addEventListener('click', () => {
    state.build = state.build.map((s, i) => (i === 0 ? { ...s, level: 150 } : s));
    state.library = state.library.map((s) => (s.id === state.build[0].id ? { ...s, level: 150 } : s));
    persist();
    render();
  });
  app!.querySelector('[data-act="custom"]')?.addEventListener('click', () => {
    const name = window.prompt('為自創功法命名', '長歌自創劍');
    if (!name) return;
    const used = new Set(state.build.slice(0, 8).map((skill) => skill.icon));
    const icon = ['./assets/skills/skill_40.jpg', ...state.library.map((skill) => skill.icon)].find((src) => !used.has(src)) || './assets/skills/skill_40.jpg';
    const custom: OwnedSkill = {
      id: `custom-${Date.now()}`,
      name,
      kind: 'ultimate',
      rarity: 'mythic',
      power: 58,
      desc: '玩家自創的神級功法。',
      icon,
      level: 150,
      custom: true,
    };
    state.library = [custom, ...state.library];
    state.build[8] = custom;
    persist();
    render();
  });
  app!.querySelectorAll<HTMLElement>('[data-fight]').forEach((el) => {
    el.addEventListener('click', () => {
      const foe = masters.find((m) => m.id === el.dataset.fight);
      if (foe) startFight(foe);
    });
  });
  let chip = 50;
  app!.querySelectorAll<HTMLElement>('[data-chip]').forEach((el) => {
    el.addEventListener('click', () => {
      chip = Number(el.dataset.chip);
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-bet]').forEach((el) => {
    el.addEventListener('click', () => {
      const side = el.dataset.bet as 'left' | 'right';
      if (state.silver < chip) return;
      state.silver -= chip;
      state.pendingBet = {
        matchId: betMatch.id,
        side,
        amount: chip,
        odds: side === 'left' ? betMatch.oddsLeft : betMatch.oddsRight,
      };
      persist();
      render();
    });
  });
  app!.querySelector('[data-act="resolve-bet"]')?.addEventListener('click', () => {
    if (!state.pendingBet) return;
    const result = simulateCombat(betMatch.left, betMatch.right, betMatch.id);
    const won = (result.winner === 'left' && state.pendingBet.side === 'left') || (result.winner === 'right' && state.pendingBet.side === 'right');
    if (won) state.silver += Math.round(state.pendingBet.amount * state.pendingBet.odds);
    state.pendingBet = null;
    state.lastCombat = result;
    persist();
    render();
  });
  app!.querySelector('[data-act="new-match"]')?.addEventListener('click', () => {
    const a = masters[Math.floor(Math.random() * masters.length)];
    let b = masters[Math.floor(Math.random() * masters.length)];
    if (b.appearance === a.appearance) b = masters[(masters.indexOf(b) + 3) % masters.length];
    betMatch = makeMatch(a, b);
    render();
  });
  app!.querySelector('[data-act="to-analytics"]')?.addEventListener('click', () => setScreen('analytics'));
  app!.querySelectorAll<HTMLElement>('[data-portrait]').forEach((el) => {
    el.addEventListener('click', () => {
      studioDraft.portrait = el.dataset.portrait || studioDraft.portrait;
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-body]').forEach((el) => {
    el.addEventListener('click', () => {
      studioDraft.appearance = el.dataset.body as AppearanceId;
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-aura]').forEach((el) => {
    el.addEventListener('click', () => {
      studioDraft.auraStyle = el.dataset.aura as AuraStyleId;
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-frame]').forEach((el) => {
    el.addEventListener('click', () => {
      studioDraft.frame = el.dataset.frame as FrameId;
      render();
    });
  });
  app!.querySelector('[data-act="save-studio"]')?.addEventListener('click', () => {
    const name = app!.querySelector<HTMLInputElement>('#studio-name')?.value.trim() || studioDraft.name;
    const customTitle = app!.querySelector<HTMLInputElement>('#studio-title-custom')?.value.trim();
    const title = customTitle || app!.querySelector<HTMLSelectElement>('#studio-title')?.value || studioDraft.title;
    state = {
      ...state,
      created: true,
      playerName: name,
      playerTitle: title,
      portrait: studioDraft.portrait,
      appearance: studioDraft.appearance,
      hue: 'origin',
      auraStyle: studioDraft.auraStyle,
      frame: studioDraft.frame,
      screen: 'town',
    };
    persist();
    render();
  });
  app!.querySelectorAll<HTMLElement>('[data-chapter]').forEach((el) => {
    el.addEventListener('click', () => {
      state = { ...state, campaignChapter: Number(el.dataset.chapter) };
      persist();
      render();
    });
  });
  app!.querySelectorAll<HTMLElement>('[data-campaign-fight]').forEach((el) => {
    el.addEventListener('click', () => {
      const foe = masters.find((m) => m.id === el.dataset.campaignFight);
      if (!foe) return;
      combatTrigger = 'dash';
      startFight(foe);
      if (state.lastCombat?.winner === 'left' && !state.campaignCleared.includes(foe.id)) {
        state.campaignCleared = [...state.campaignCleared, foe.id];
        persist();
      }
    });
  });
  app!.querySelector('[data-act="rebuild"]')?.addEventListener('click', () => {
    const ranked = [...state.library].sort((a, b) => b.power + b.level - (a.power + a.level));
    const picked: OwnedSkill[] = [];
    const used = new Set<string>();
    for (const skill of ranked) {
      if (used.has(skill.icon)) continue;
      used.add(skill.icon);
      picked.push(skill);
      if (picked.length === 9) break;
    }
    state.build = picked;
    persist();
    setScreen('library');
  });
}

window.setInterval(() => {
  if (state.screen !== 'town' || drawer || selectedHero || inspect) return;
  speechTick = (speechTick + 1) % TOWN_LINES.length;
  render();
}, 4200);

render();

void combatTimer;
void MASTERS;
