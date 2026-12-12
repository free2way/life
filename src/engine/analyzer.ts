import {
  BRANCH_ELEMENT,
  BRANCH_HIDDEN_STEMS,
  CONTROLLED_BY,
  CONTROLS,
  findCityInfo,
  GENERATED_BY,
  GENERATES,
  getTenGod,
  getYiMa,
  STEM_ELEMENT,
} from './constants';
import { DAY_MASTER_ARCHETYPE, getQiongTongGuidance } from './qiongtong';
import {
  BaziChart,
  BaziReport,
  Branch,
  DayunItem,
  Element,
  ElementStrength,
  LiunianItem,
  PastEventPrediction,
  TenGod,
} from './types';

const ELEMENTS: Element[] = ['木', '火', '土', '金', '水'];

const ELEMENT_ORGANS: Record<Element, { system: string; detail: string }> = {
  木: { system: '肝胆、筋骨、四肢与眼目', detail: '长期熬夜、饮酒或情绪郁结最伤肝胆，逢金木冲战年须防颈椎腰背劳损与磕碰外伤' },
  火: { system: '心血管、血压、睡眠与眼目', detail: '火旺引动或水火相激之年易现上火、失眠、心悸或血压波动，宜控酒减压、规律作息' },
  土: { system: '脾胃消化、皮肤与代谢系统', detail: '土旺刑冲或寒湿过重阶段易有胃胀、消化节律紊乱及血糖血脂代谢波动' },
  金: { system: '肺部、呼吸系统、鼻咽与大肠', detail: '秋冬干燥时节易现咽喉、鼻咽、支气管敏感或皮肤偏干，宜润肺养气' },
  水: { system: '肾脏泌尿、腰膝、耳鸣与内分泌', detail: '过劳熬夜或寒水过盛阶段易透支精力，注意腰膝保暖与睡眠恢复' },
};

const ELEMENT_INDUSTRIES: Record<Element, string> = {
  木: '文化内容、教育咨询、AI与软件应用、新能源/环保、大健康、品牌设计、林木生态与创意管理',
  火: '互联网科技、新能源电力、半导体/光电、传媒营销、餐饮文旅、战略领导与高曝光运营',
  土: '不动产与资产管理、基建工程、供应链物流、农业食品、财务风控、实体制造与平台治理',
  金: '金融投研、法务合规、精密制造、硬件工程、机械汽车、审计风控与硬核技术架构',
  水: '贸易流通、跨境电商、航运物流、数据分析、咨询策划、传媒公关与流动性强的商业服务',
};

const ELEMENT_DIRECTIONS: Record<Element, string> = {
  木: '东方、东南方（如长三角、闽浙沪等）',
  火: '南方（如粤港澳大湾区、华南等）',
  土: '中原腹地、西南或本地稳固发展',
  金: '西方、西北方',
  水: '北方、沿海或流动性跨区域发展',
};

// 1. 量化五行分布与日主旺衰
function evaluateElementsAndStrength(chart: BaziChart) {
  const scores: Record<Element, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  const countStems: Record<Element, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  const countBranches: Record<Element, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };

  const branchWeights = [18, 36, 24, 18]; // 年、月(月令最重)、日(坐支次之)、时
  const stemWeights = [12, 14, 12, 12]; // 四天干基础分

  chart.pillars.forEach((p, idx) => {
    countStems[p.stemElement] += 1;
    countBranches[p.branchElement] += 1;

    // 检查天干在地支是否有强根（决定虚透与否）
    let rootBonus = 0;
    chart.pillars.forEach((bp) => {
      bp.hiddenStems.forEach((h) => {
        if (h.element === p.stemElement) {
          rootBonus += h.role === '本气' ? 4 : h.role === '中气' ? 2 : 0.8;
        }
      });
    });
    const effectiveStemScore = stemWeights[idx] * (rootBonus >= 4 ? 1.0 : rootBonus >= 2 ? 0.78 : 0.58);
    scores[p.stemElement] += effectiveStemScore;

    // 地支按藏干权重分配
    const bw = branchWeights[idx];
    p.hiddenStems.forEach((h) => {
      scores[h.element] += bw * h.weight;
    });
  });

  // 暗拱/同支成势加权
  const branches = chart.pillars.map((p) => p.branch);
  if (branches[1] === branches[2]) {
    scores[chart.pillars[1].branchElement] += 10; // 月日同支建禄成势
  }

  const total = ELEMENTS.reduce((acc, el) => acc + scores[el], 0) || 1;
  const distribution: ElementStrength[] = ELEMENTS.map((el) => {
    const pct = Math.round((scores[el] / total) * 1000) / 10;
    let status: ElementStrength['status'] = '中和';
    if (pct >= 32) status = '极旺';
    else if (pct >= 23) status = '偏旺';
    else if (pct >= 14) status = '中和';
    else if (pct >= 7) status = '偏弱';
    else status = '极弱';
    return {
      element: el,
      score: Math.round(scores[el] * 10) / 10,
      percent: pct,
      countStems: countStems[el],
      countBranches: countBranches[el],
      status,
    };
  });

  // 计算日主强弱分（0-100，50为中和）
  const dmEl = chart.dayMasterElement;
  const supportEl = GENERATED_BY[dmEl]; // 印星
  const drainEl = GENERATES[dmEl]; // 食伤
  const wealthEl = CONTROLS[dmEl]; // 财星
  const officerEl = CONTROLLED_BY[dmEl]; // 官杀

  const sameParty = scores[dmEl] + scores[supportEl] * 0.78;
  const oppParty = scores[drainEl] * 0.85 + scores[wealthEl] * 0.85 + scores[officerEl] * 0.95;

  // 得令加分
  const monthBranchEl = chart.pillars[1].branchElement;
  let lingBonus = 0;
  if (monthBranchEl === dmEl) lingBonus = 12;
  else if (monthBranchEl === supportEl) lingBonus = 8;
  else if (monthBranchEl === officerEl) lingBonus = -8;
  else if (monthBranchEl === wealthEl) lingBonus = -6;
  else lingBonus = -5;

  const rawRatio = sameParty / (sameParty + oppParty);
  const strengthScore = Math.max(8, Math.min(95, Math.round(rawRatio * 100 + lingBonus)));

  let strengthLevel: BaziReport['strengthLevel'] = '中和偏旺';
  if (strengthScore >= 72) strengthLevel = '身极旺';
  else if (strengthScore >= 58) strengthLevel = '身偏旺';
  else if (strengthScore >= 50) strengthLevel = '中和偏旺';
  else if (strengthScore >= 42) strengthLevel = '中和偏弱';
  else if (strengthScore >= 28) strengthLevel = '身偏弱';
  else strengthLevel = '身极弱';

  const reasoning: string[] = [];
  const monthLabel = chart.pillars[1].branch;
  const dayBranchLabel = chart.pillars[2].branch;
  if (monthBranchEl === dmEl) {
    reasoning.push(`得令极强：日主${chart.dayMaster}${dmEl}生于${monthLabel}月（${chart.commanderInfo}），本气当令建禄。`);
  } else if (monthBranchEl === supportEl) {
    reasoning.push(`得令受生：生于${monthLabel}月${supportEl}旺印地（${chart.commanderInfo}），印星生身有力。`);
  } else {
    reasoning.push(`月令休囚/克泄：生于${monthLabel}月（${chart.commanderInfo}），月令不直接助身，须看日时根基与透干扶持。`);
  }

  // 检查日支通根
  const dayRoot = chart.pillars[2].hiddenStems.find((h) => h.element === dmEl);
  if (dayRoot) {
    reasoning.push(
      `得地通根：日支坐${dayBranchLabel}（内藏${dayRoot.stem}${dmEl}${dayRoot.role}）${
        monthLabel === dayBranchLabel ? `，且月日双${dayBranchLabel}并立成势，根基深厚刚强` : '，自坐强根'
      }。`
    );
  } else if (chart.pillars[2].branchElement === supportEl) {
    reasoning.push(`坐印得护：日支${dayBranchLabel}为${supportEl}印星贴身相生，底气稳定。`);
  } else {
    reasoning.push(`坐支克耗：日支${dayBranchLabel}为${chart.pillars[2].branchElement}（${chart.pillars[2].hiddenStems[0].tenGod}），坐下耗泄日主。`);
  }

  // 统计透干与虚根
  const otherStems = [chart.pillars[0], chart.pillars[1], chart.pillars[3]];
  const officerStems = otherStems.filter((p) => p.stemElement === officerEl);
  const drainStems = otherStems.filter((p) => p.stemElement === drainEl);
  const wealthStems = otherStems.filter((p) => p.stemElement === wealthEl);
  const supportBranches = chart.pillars.filter((p) => p.branchElement === supportEl);

  if (supportBranches.length >= 2) {
    reasoning.push(
      `印星环护：地支见${supportBranches.map((p) => `${p.label}${p.branch}`).join('、')}共${supportBranches.length}重${supportEl}印生身。`
    );
  }
  if (officerStems.length > 0) {
    const officerRoots = chart.pillars.filter((p) => p.branchElement === officerEl).length;
    reasoning.push(
      `官杀克制：天干透出${officerStems.map((p) => `${p.label}${p.stem}(${p.tenGod})`).join('、')}，${
        officerRoots === 0 ? '然地支无本气强根，属声势虽大而根气偏浅，须木财引生立根' : '且地支有根，制约有力'
      }。`
    );
  }
  if (drainStems.length > 0) {
    reasoning.push(`食伤泄秀：天干透${drainStems.map((p) => `${p.label}${p.stem}(${p.tenGod})`).join('、')}，引通日主精华，主聪慧与专业表达。`);
  }
  if (wealthStems.length === 0) {
    const hiddenWealth = chart.pillars.filter((p) => p.hiddenStems.some((h) => h.element === wealthEl));
    reasoning.push(
      `财星暗藏：原局天干不见明财（${wealthEl}），${
        hiddenWealth.length > 0
          ? `仅暗藏于${hiddenWealth.map((p) => p.branch).join('、')}支之中，属原局五行最弱/最缺之环`
          : '地支亦极微弱，最喜岁运财星填实破局'
      }。`
    );
  }

  return { distribution, strengthScore, strengthLevel, reasoning, scores };
}

// 2. 格局与喜用神推演
function determinePatternAndFavorable(
  chart: BaziChart,
  strengthLevel: BaziReport['strengthLevel'],
  distribution: ElementStrength[]
) {
  const dm = chart.dayMaster;
  const dmEl = chart.dayMasterElement;
  const monthPillar = chart.pillars[1];
  const monthMainHidden = monthPillar.hiddenStems[0];
  const monthTenGod = monthMainHidden.tenGod;
  const qt = getQiongTongGuidance(dm, monthPillar.branch);

  const visibleTenGods = [chart.pillars[0].tenGod, chart.pillars[1].tenGod, chart.pillars[3].tenGod];
  const hasSevenKill = visibleTenGods.includes('七杀');
  const hasOfficer = visibleTenGods.includes('正官');
  const hasShangGuan = visibleTenGods.includes('伤官');
  const hasShiShen = visibleTenGods.includes('食神');
  const hasWealth = visibleTenGods.includes('正财') || visibleTenGods.includes('偏财');
  const hasSeal = visibleTenGods.includes('正印') || visibleTenGods.includes('偏印');

  let patternName = '';
  let patternBasis = '';

  if (monthTenGod === '比肩') {
    const extras: string[] = [];
    if (hasSevenKill) extras.push('透七杀');
    else if (hasOfficer) extras.push('透正官');
    if (hasShangGuan) extras.push('配伤官泄秀');
    else if (hasShiShen) extras.push('配食神吐秀');
    if (hasWealth) extras.push('兼见财星');
    patternName = `建禄格（${extras.length ? extras.join('、') : '身旺建禄'}）`;
    patternBasis = `依《子平真诠》“月令建禄，原无格局，看透出何神以为用”。月支${monthPillar.branch}为日主建禄，${
      hasSevenKill && hasShangGuan
        ? '年月透七杀锻炼顽身、时干透伤官吐秀制衡，成“官杀锻造+食伤泄秀”之复合格局，最喜财星通关使食伤生财、财滋七杀。'
        : hasSevenKill
        ? '透出七杀主魄力担当，喜食伤制杀或财星滋杀成大器。'
        : '身旺得禄，喜财官食伤引通发挥其用。'
    }`;
  } else if (monthTenGod === '劫财') {
    patternName = `月刃格（${hasSevenKill ? '杀刃相济' : hasOfficer ? '官星制刃' : '羊刃驾锋'}）`;
    patternBasis = `月令${monthPillar.branch}为劫财羊刃，气势刚猛，依《子平真诠》最喜官杀制伏或食伤泄其锐气。`;
  } else {
    patternName = `${monthTenGod}格${hasSeal && (hasSevenKill || hasOfficer) ? '（官印/杀印相生）' : hasShangGuan && hasSeal ? '（伤官配印）' : ''}`;
    patternBasis = `月支${monthPillar.branch}本气为${monthMainHidden.stem}（${monthTenGod}），取月令真神立格，并参合年月时三干透出十神成败论高下。`;
  }

  const isStrong = ['身极旺', '身偏旺', '中和偏旺'].includes(strengthLevel);
  const supportEl = GENERATED_BY[dmEl]; // 印
  const drainEl = GENERATES[dmEl]; // 食伤
  const wealthEl = CONTROLS[dmEl]; // 财
  const officerEl = CONTROLLED_BY[dmEl]; // 官杀

  const weakestEl = [...distribution].sort((a, b) => a.score - b.score)[0].element;

  let primary: Element;
  let primaryRole: string;
  let secondary: Element;
  let secondaryRole: string;
  let conditional: Element | undefined;
  let conditionalNote: string | undefined;
  let unfavorable: Element[];
  let unfavorableReason: string;

  if (isStrong) {
    // 特殊经典优化：身旺且原局缺财星（如丙辰 丙申 庚申 癸未），财星一举三得：通食伤与官杀之关、疏厚土、补最缺财星！
    const wealthInfo = distribution.find((d) => d.element === wealthEl)!;
    const officerCount = chart.pillars.filter((p) => p.stemElement === officerEl).length;
    const drainExists = chart.pillars.some((p) => p.stemElement === drainEl);

    if (wealthInfo.percent < 12 && officerCount > 0) {
      primary = wealthEl;
      primaryRole = `财星（第一真药神）—— 既补原局最缺之财星，又能疏通${supportEl}印厚土、引化${drainEl}食伤生助${officerEl}官杀，一举打通全局流通！`;
      secondary = officerEl;
      secondaryRole = `官杀（锻造之神）—— 助原局透干${officerEl}官杀立强根，真正锻炼旺身成大器，主职权、地位与魄力。`;
      conditional = drainEl;
      conditionalNote = `食伤（条件喜神）—— 小见则泄秀生才、利专业表达与创新；但若食伤过旺而无${wealthEl}（财星）通关，反而克伤官杀，易怀才不遇或与权威冲突。`;
      unfavorable = [dmEl, supportEl];
      unfavorableReason = `原局${dmEl}身旺且${supportEl}印暗重：再见${dmEl}比劫极易引发竞争与“比劫夺财”破耗；再见${supportEl}印枭则土厚/印重埋没才华、压抑迟滞、晦克官杀。`;
    } else {
      // 融合《穷通宝鉴》调候与扶抑
      primary = [wealthEl, officerEl, drainEl].includes(qt.primary) ? qt.primary : wealthEl;
      secondary = [wealthEl, officerEl, drainEl].find((e) => e !== primary && (e === qt.secondary || e === officerEl)) || drainEl;
      primaryRole = `兼顾《穷通宝鉴》调候与身旺扶抑之第一用神，主打开事业财源与格局层次。`;
      secondaryRole = `辅助用神，与${primary}相生相济，增强实操落地的变现与权责能量。`;
      conditional = [wealthEl, officerEl, drainEl].find((e) => e !== primary && e !== secondary);
      conditionalNote = conditional ? `适量见${conditional}可增灵活流通，唯须配合用神同行方能发挥最大效用。` : undefined;
      unfavorable = [dmEl, supportEl];
      unfavorableReason = `日主本已${strengthLevel}，再逢${dmEl}比劫易致固执争财，再逢${supportEl}印星则过旺偏枯、施展受阻。`;
    }
  } else {
    // 身弱格局：印比扶身兼顾调候
    primary = [supportEl, dmEl].includes(qt.primary) ? qt.primary : supportEl;
    secondary = primary === supportEl ? dmEl : supportEl;
    primaryRole = `身弱首重扶身培根，${primary}可补足底气、贵人护持与抗压承财能力。`;
    secondaryRole = `协同助力之神，增强自我执行力、团队后盾与抗风险韧性。`;
    conditional = [qt.primary, qt.secondary].find((e) => e !== primary && e !== secondary);
    conditionalNote = conditional ? `作为调候辅助，在身旺流年见之可化压力为实绩。` : undefined;
    unfavorable = [officerEl, wealthEl, drainEl].filter((e) => e !== conditional).slice(0, 2);
    unfavorableReason = `身弱难担过重克泄，逢${unfavorable.join('、')}重压之年易感身心疲惫、财多身弱或压力过载。`;
  }

  return {
    patternName,
    patternBasis,
    qiongTongQuote: qt.quote,
    climateAnalysis: `${qt.climate} ${qt.explanation}${weakestEl === primary ? ` 原局五行最弱为${weakestEl}，恰为第一药神，后运见之立见奇效。` : ''}`,
    favorableElements: {
      primary,
      primaryRole,
      secondary,
      secondaryRole,
      conditional,
      conditionalNote,
      unfavorable,
      unfavorableReason,
    },
  };
}

// 3. 评估大运与流年评分、批注
function scoreAndAnnotateLuck(
  chart: BaziChart,
  fav: BaziReport['favorableElements'],
  strengthLevel: BaziReport['strengthLevel']
) {
  const isStrong = ['身极旺', '身偏旺', '中和偏旺'].includes(strengthLevel);
  const elScore = (el: Element): number => {
    if (el === fav.primary) return 32;
    if (el === fav.secondary) return 24;
    if (el === fav.conditional) return 8;
    if (fav.unfavorable.includes(el)) return -24;
    return 0;
  };

  const dayunList: DayunItem[] = chart.dayunList.map((dy) => {
    const sScore = elScore(dy.stemElement) * 0.45 + elScore(dy.branchElement) * 0.75;
    let penalty = 0;
    if (dy.interactions.some((i) => i.includes('四库全冲') || i.includes('三刑'))) penalty -= 18;
    if (dy.interactions.some((i) => i.includes('相冲'))) penalty -= 8;
    if (dy.interactions.some((i) => i.includes('相穿'))) penalty -= 6;
    if (dy.interactions.some((i) => i.includes('三合') || i.includes('合木') || i.includes('合火'))) {
      // 判断合局五行是否喜用
      if (dy.interactions.some((i) => i.includes(`合${fav.primary}`) || i.includes(`合${fav.secondary}`))) penalty += 14;
    }

    const totalDy = sScore + penalty;
    let verdict: DayunItem['verdict'] = '平中有变';
    if (totalDy >= 22) verdict = '上佳运';
    else if (totalDy >= 8) verdict = '偏吉运';
    else if (totalDy <= -15) verdict = '磨砺承压运';

    const hasClash = dy.interactions.some((i) => i.includes('相冲'));
    const hasHarm = dy.interactions.some((i) => i.includes('相穿'));

    let theme = `${dy.stemTenGod}坐${dy.branchMainTenGod}`;
    let summary = '';
    if (verdict === '上佳运') {
      summary = `此步${dy.ganZhi}大运切入命局核心用神（${dy.branchElement}），打破原有滞塞。${
        hasClash
          ? `唯地支见${dy.interactions.filter((x) => x.includes('冲')).join('、')}，属于“动中求大成、破旧立新”的进取大运，越主动转型外拓越见实功，同时须兼顾家庭沟通与出行安全。`
          : '行运流通舒展，事业变现、资产积累与社会口碑皆可上新台阶。'
      }`;
    } else if (verdict === '偏吉运') {
      summary = `${dy.ganZhi}运中有用神助力，机遇与成长性兼备。${
        dy.interactions.length ? `运支引动${dy.interactions.slice(0, 2).join('、')}，` : ''
      }整体呈螺旋上升态势，逢${fav.primary}、${fav.secondary}流年尤为出彩。`;
    } else if (verdict === '磨砺承压运') {
      summary = `${dy.ganZhi}运偏行忌神${dy.branchElement}${dy.stemElement}之气，${
        dy.interactions.length ? `叠加${dy.interactions.slice(0, 3).join('、')}，` : ''
      }现实体感往往付出多、回报慢，竞争与内耗偏重，极易为合作、资金、家事或体制制约操心；宜守正蓄力，借用神流年局部破局，切忌盲目加杠杆。`;
    } else {
      summary = `${dy.ganZhi}运喜忌交织，平台与动象不小，但内部分化明显。${
        hasHarm || hasClash ? `因${dy.interactions.slice(0, 2).join('、')}，阶段内变动与人际磨合较多，` : ''
      }遇${fav.primary}${fav.secondary}流年可大步跃升，遇${fav.unfavorable.join('')}流年则须稳守风控。`;
    }

    const liunianList: LiunianItem[] = dy.liunianList.map((ln) => {
      let lnScore = Math.round(elScore(ln.stemElement) * 0.4 + elScore(ln.branchElement) * 0.65 + totalDy * 0.25);
      if (ln.interactions.includes('辰戌丑未四库全冲')) lnScore -= 32;
      if (ln.interactions.includes('岁运并临')) lnScore -= 24;
      if (ln.interactions.some((i) => i.includes('伏吟'))) lnScore -= 12;
      if (ln.interactions.some((i) => i.includes('相冲'))) lnScore -= 6;
      if (ln.interactions.some((i) => i.includes('三刑'))) lnScore -= 14;
      if (ln.interactions.some((i) => i.includes(`合${fav.primary}`) || i.includes(`合${fav.secondary}`))) lnScore += 14;

      lnScore = Math.max(-95, Math.min(95, lnScore));
      let tone: LiunianItem['tone'] = '平顺';
      if (lnScore >= 28) tone = '上佳';
      else if (lnScore >= 10) tone = '偏吉';
      else if (lnScore <= -26) tone = '承压';
      else if (lnScore <= -8) tone = '波动';

      const interTag = ln.interactions.length ? `（${ln.interactions.slice(0, 2).join('、')}）` : '';
      let brief = '';
      if (tone === '上佳') {
        brief = `${ln.stemTenGod}坐${ln.branchMainTenGod}${interTag}，用神到位，利事业突破、财运跃升与关键布局。`;
      } else if (tone === '偏吉') {
        brief = `${ln.stemTenGod}坐${ln.branchMainTenGod}${interTag}，气场转顺，适合稳步推进项目、拓展人脉与落地成果。`;
      } else if (tone === '承压') {
        brief = `${ln.stemTenGod}坐${ln.branchMainTenGod}${interTag}，刑冲或忌神叠加，防财务破耗、人际摩擦、长辈/自身健康与剧烈变动。`;
      } else if (tone === '波动') {
        brief = `${ln.stemTenGod}坐${ln.branchMainTenGod}${interTag}，节奏多有反复与竞争，宜谨言慎行、严控成本与情绪。`;
      } else {
        brief = `${ln.stemTenGod}坐${ln.branchMainTenGod}${interTag}，大局平稳，重在积累沉淀与日常维稳。`;
      }

      // 特殊：身旺见财官极旺又逢大运相冲（如子午冲甲午年）
      if (isStrong && (ln.stemElement === fav.primary || ln.branchElement === fav.secondary) && ln.interactions.some((i) => i.includes('相冲'))) {
        brief = `${ln.stemTenGod}坐${ln.branchMainTenGod}${interTag}，用神强势与冲动并见——大机遇与高强度变动同步发生，冰火交织。`;
      }

      return { ...ln, score: lnScore, tone, brief };
    });

    return { ...dy, theme, verdict, summary, liunianList };
  });

  return dayunList;
}

// 4. 自动反推“已发生的关键事件”用于用户校验
function detectPastEvents(
  chart: BaziChart,
  dayunList: DayunItem[],
  fav: BaziReport['favorableElements']
): PastEventPrediction[] {
  const currentYear = chart.input.currentYear;
  const birthYear = chart.input.year;
  const yimaDay = getYiMa(chart.pillars[2].branch);
  const yimaYear = getYiMa(chart.pillars[0].branch);
  const dayStem = chart.dayMaster;
  const dayBranch = chart.pillars[2].branch;
  const wealthEl = CONTROLS[chart.dayMasterElement];
  const officerEl = CONTROLLED_BY[chart.dayMasterElement];
  const spouseEl = chart.input.gender === 'male' ? wealthEl : officerEl;
  const migrations = chart.input.migrations || [];

  const allPastYears: { ln: LiunianItem; dy: DayunItem }[] = [];
  for (const dy of dayunList) {
    for (const ln of dy.liunianList) {
      if (ln.year >= birthYear + 3 && ln.year < currentYear) {
        allPastYears.push({ ln, dy });
      }
    }
  }

  const scoredCandidates: { priority: number; event: PastEventPrediction }[] = [];

  for (const { ln, dy } of allPastYears) {
    const age = ln.ageZhou;
    const isSwitchYear = ln.year === dy.startYear || ln.year === dy.startYear - 1;
    const isYiMa = ln.branch === yimaDay || ln.branch === yimaYear;
    const hasFourVaults = ln.interactions.includes('辰戌丑未四库全冲');
    const hasSuiYun = ln.interactions.includes('岁运并临');
    const hasFuyin = ln.interactions.some((i) => i.includes('伏吟'));
    const hasClash = ln.interactions.some((i) => i.includes('相冲'));
    const hasThreePunish = ln.interactions.some((i) => i.includes('三刑'));
    const spouseCombine =
      ln.interactions.some((i) => i.includes(dayStem) && i.includes('合')) && ln.stemElement === spouseEl;

    // 检查是否与用户提供的迁移年龄段高度重合（允许 ±1 岁换运缓冲）
    const matchedMig = migrations.find((m) => Math.abs(m.startAge - age) <= 1);
    const migNote = matchedMig
      ? `与您提供的迁移轨迹高度呼应：约 ${matchedMig.startAge} 岁迁居「${matchedMig.city}」（${
          findCityInfo(matchedMig.city)?.note || '方位变动'
        }）。`
      : undefined;

    // A. 四库全冲 / 岁运并临（最硬的高压校验点！）
    if (hasFourVaults || hasSuiYun) {
      const tag = hasFourVaults ? '辰戌丑未四库全冲' : '岁运并临';
      scoredCandidates.push({
        priority: 100,
        event: {
          id: `hard-${ln.year}`,
          yearRange: `${ln.year}年`,
          startYear: ln.year,
          ageRange: `${age}周岁 / 虚岁${ln.ageXu}`,
          ganZhiTag: `${ln.ganZhi}（${ln.stemTenGod}/${ln.branchMainTenGod}）`,
          dayunTag: `${dy.ganZhi}运`,
          category: '高压考验',
          tone: 'stress',
          title: `${tag}：人生显著承压与重要变故节点`,
          mechanism: `流年${ln.ganZhi}与${dy.ganZhi}大运及原局触发【${ln.interactions.join('、')}】，能量剧烈震荡。`,
          manifestation:
            age <= 12
              ? '幼年阶段易有一次明显的健康发烧/磕碰外伤，或原生家庭经济/家宅出现较明显波动。'
              : '该年极难风平浪静，高概率出现事业/项目受挫或方向剧变、财务大额支出/投资踩坑、合作生隙，或家宅变动、长辈健康警报与自身情绪/肠胃重压。',
          migrationMatch: migNote,
        },
      });
      continue;
    }

    // B. 驿马星 + 冲动/换运（迁移、工作起步、换城市最强校验点！）
    if ((isYiMa && hasClash && age >= 16) || (matchedMig && (isSwitchYear || isYiMa || hasClash))) {
      scoredCandidates.push({
        priority: matchedMig ? 96 : 82,
        event: {
          id: `move-${ln.year}`,
          yearRange: `${ln.year}年`,
          startYear: ln.year,
          ageRange: `${age}周岁 / 虚岁${ln.ageXu}`,
          ganZhiTag: `${ln.ganZhi}（${ln.stemTenGod}/${ln.branchMainTenGod}）`,
          dayunTag: `${dy.ganZhi}运`,
          category: '迁移变动',
          tone: 'move',
          title: matchedMig
            ? `驿马/换运引动：跨城迁居「${matchedMig.city}」与格局切换`
            : `驿马逢冲：远行离乡、换岗或事业版图大变动`,
          mechanism: `${isYiMa ? `流年地支${ln.branch}为原局驿马星，` : ''}${
            isSwitchYear ? `恰逢大运交脱切换（${dy.ganZhi}运），` : ''
          }触发【${ln.interactions.length ? ln.interactions.join('、') : '岁运干支气场切换'}】，动象极强。`,
          manifestation:
            age <= 25
              ? '非常典型的离开熟悉环境、远赴外地求学或开启独立职业生涯的起点之年，人生轨迹由此彻底打开。'
              : '强烈指向换城市发展、重大跳槽/转行、外派拓展或置业搬家，旧环境已难承载新格局，动中求变方为正解。',
          migrationMatch: migNote,
        },
      });
      continue;
    }

    // C. 17-20岁高考/升学关键期检测
    if (age >= 17 && age <= 19 && (hasClash || hasThreePunish || ln.score <= -12 || ln.score >= 22)) {
      scoredCandidates.push({
        priority: 85,
        event: {
          id: `edu-${ln.year}`,
          yearRange: `${ln.year}年`,
          startYear: ln.year,
          ageRange: `${age}周岁 / 虚岁${ln.ageXu}`,
          ganZhiTag: `${ln.ganZhi}（${ln.stemTenGod}/${ln.branchMainTenGod}）`,
          dayunTag: `${dy.ganZhi}运`,
          category: '学业转折',
          tone: ln.score >= 10 ? 'peak' : 'stress',
          title: ln.score >= 10 ? '升学发力：考运顺遂与求学新起点' : '学业分水岭：考运波动、专业调剂或离家求学',
          mechanism: `正值升学成年节点，大运${dy.ganZhi}叠加流年${ln.ganZhi}，触发【${
            ln.interactions.length ? ln.interactions.join('、') : `${ln.stemTenGod}引动印星`
          }】。`,
          manifestation:
            ln.score >= 10
              ? '思维清晰、临场发挥稳健，利于升学上岸或确定长远专业方向。'
              : '考试发挥易有起伏、志愿或专业方向出现意外调整，或当年伴随离开原籍求学、原生家庭事务/财务波动。',
          migrationMatch: migNote,
        },
      });
      continue;
    }

    // D. 婚恋/成家强信号（22-36岁，配偶星透干合身或伏吟夫妻宫）
    if (
      age >= 22 &&
      age <= 36 &&
      (spouseCombine || (ln.stemElement === spouseEl && (ln.branch === dayBranch || ln.interactions.some((i) => i.includes('合')))))
    ) {
      scoredCandidates.push({
        priority: 88,
        event: {
          id: `marriage-${ln.year}`,
          yearRange: `${ln.year}年`,
          startYear: ln.year,
          ageRange: `${age}周岁 / 虚岁${ln.ageXu}`,
          ganZhiTag: `${ln.ganZhi}（${ln.stemTenGod}/${ln.branchMainTenGod}）`,
          dayunTag: `${dy.ganZhi}运`,
          category: '婚恋成家',
          tone: 'marriage',
          title: spouseCombine ? '配偶星合身：谈婚论嫁、确立重要伴侣或成家强窗口' : '情感宫位引动：重要恋情、成家或家庭规划节点',
          mechanism: `流年天干透出${ln.stem}（${ln.stemTenGod}，属配偶星），${
            spouseCombine ? `直接与日主${dayStem}相合，` : ''
          }触发【${ln.interactions.length ? ln.interactions.join('、') : '夫妻宫感应'}】。`,
          manifestation:
            '高概率出现确定长期伴侣关系、订婚/结婚领证、购置婚房或生育规划；若此前已婚，则该年配偶或家庭经济有重要动作。',
          migrationMatch: migNote,
        },
      });
      continue;
    }

    // E. 用神到位 + 高光跃升（或冰火交织年）
    if (age >= 25 && (ln.branchElement === fav.primary || (ln.stemElement === fav.primary && ln.branchElement === fav.secondary))) {
      const isMixed = hasClash;
      scoredCandidates.push({
        priority: isMixed ? 86 : 84,
        event: {
          id: `peak-${ln.year}`,
          yearRange: `${ln.year}年`,
          startYear: ln.year,
          ageRange: `${age}周岁 / 虚岁${ln.ageXu}`,
          ganZhiTag: `${ln.ganZhi}（${ln.stemTenGod}/${ln.branchMainTenGod}）`,
          dayunTag: `${dy.ganZhi}运`,
          category: dy.verdict === '磨砺承压运' ? '破冰回暖' : '事业跃升',
          tone: 'peak',
          title: isMixed
            ? '用神强势逢冲：大机遇与剧烈变动并存的标志之年'
            : dy.verdict === '磨砺承压运'
            ? '承压运中用神破冰：业务回暖与关键转机'
            : '用神到位大流通：事业上台阶与财运跃升期',
          mechanism: `流年${ln.ganZhi}补足原局核心用神（${fav.primary}/${fav.secondary}），${
            ln.interactions.length ? `并引动【${ln.interactions.join('、')}】` : '使全局五行趋于流畅'
          }。`,
          manifestation: isMixed
            ? '典型“冰火两重天”：一边是职权上升、拿下大项目或财运进账，另一边伴随极高工作强度、激烈人事博弈、换赛道或家庭奔波。'
            : dy.verdict === '磨砺承压运'
            ? '从此前低谷压抑中明显松绑，思路转清，出现新项目、新贵人或阶段性实际收益兑现。'
            : '事业格局打开，利于升职加薪、拓展大业务、资产置业或树立行业口碑，属于回望时收获颇丰的年份。',
          migrationMatch: migNote,
        },
      });
      continue;
    }

    // F. 伏吟月柱/日柱 或 换运前一年大洗牌
    if (age >= 24 && (hasFuyin || (isSwitchYear && ln.score <= -10))) {
      scoredCandidates.push({
        priority: 76,
        event: {
          id: `shift-${ln.year}`,
          yearRange: `${ln.year}年`,
          startYear: ln.year,
          ageRange: `${age}周岁 / 虚岁${ln.ageXu}`,
          ganZhiTag: `${ln.ganZhi}（${ln.stemTenGod}/${ln.branchMainTenGod}）`,
          dayunTag: `${dy.ganZhi}运`,
          category: '财务波动',
          tone: 'stress',
          title: hasFuyin ? '流年伏吟原局：岗位重置、人际洗牌或心境大转折' : '换运关口震荡：旧跑道见顶与战略承压',
          mechanism: `流年${ln.ganZhi}触发【${ln.interactions.join('、') || '换运交脱气场'}】，${dy.ganZhi}运进入交替或震荡期。`,
          manifestation:
            '容易出现团队/公司架构大调整、合作分歧、开销加大，内心强烈感到原有模式到达瓶颈，倒逼反思与转型。',
          migrationMatch: migNote,
        },
      });
    }
  }

  // 按优先级选出最具代表性的 10 个事件（避免同年重复，并按时间先后排序）
  scoredCandidates.sort((a, b) => b.priority - a.priority);
  const picked: PastEventPrediction[] = [];
  const usedYears = new Set<number>();

  for (const item of scoredCandidates) {
    if (picked.length >= 10) break;
    // 尽量分散年份，除非极其硬核（priority >= 95）
    const tooClose = Array.from(usedYears).some((y) => Math.abs(y - item.event.startYear) === 0);
    if (tooClose) continue;
    picked.push(item.event);
    usedYears.add(item.event.startYear);
  }

  picked.sort((a, b) => a.startYear - b.startYear);
  return picked;
}

// 5. 生成完整专业命理报告
export function analyzeBaziChart(chart: BaziChart): BaziReport {
  const { distribution, strengthScore, strengthLevel, reasoning } = evaluateElementsAndStrength(chart);
  const { patternName, patternBasis, qiongTongQuote, climateAnalysis, favorableElements } =
    determinePatternAndFavorable(chart, strengthLevel, distribution);

  const dayunList = scoreAndAnnotateLuck(chart, favorableElements, strengthLevel);
  const enrichedChart: BaziChart = { ...chart, dayunList };

  const dm = chart.dayMaster;
  const dmEl = chart.dayMasterElement;
  const archetype = DAY_MASTER_ARCHETYPE[dm];
  const visibleTenGods = [chart.pillars[0].tenGod, chart.pillars[1].tenGod, chart.pillars[3].tenGod];
  const spousePalaceGod = chart.pillars[2].hiddenStems[0].tenGod;
  const isStrong = ['身极旺', '身偏旺', '中和偏旺'].includes(strengthLevel);

  // 性格与十神推演
  const hasDoubleKill = visibleTenGods.filter((t) => t === '七杀').length >= 2;
  const hasKill = visibleTenGods.includes('七杀');
  const hasShang = visibleTenGods.includes('伤官');
  const hasShi = visibleTenGods.includes('食神');
  const hasWealth = visibleTenGods.includes('正财') || visibleTenGods.includes('偏财');
  const hasSealBranch = chart.pillars.filter((p) => p.branchElement === GENERATED_BY[dmEl]).length >= 2;

  const traits: string[] = [
    `${archetype.classic} 日主${dm}${dmEl}底色鲜明：${archetype.essence}`,
  ];
  if (hasDoubleKill) {
    traits.push('年月双透七杀：骨子里极具血性、危机意识与责任担当，面对硬骨头与高压局势反而冷静果敢，天生不甘平庸。');
  } else if (hasKill) {
    traits.push('天干透七杀：行动力与决断力强，对目标有狠劲，关键时刻扛得住压力。');
  }
  if (hasShang) {
    traits.push('透干带伤官：外刚内秀、思维犀利、洞察底层逻辑能力极强，追求高标准与专业深度，不盲从低效权威。');
  } else if (hasShi) {
    traits.push('透干带食神：思维儒雅有创造力，重专业积累与长期主义，人缘温和而有定力。');
  }
  if (hasSealBranch) {
    traits.push('地支印星深藏：内心重情义、有传统底线，面对压力习惯自己消化复盘，表面沉稳强硬，内里其实思虑深沉。');
  }

  const thinkingStyle =
    hasKill && hasShang
      ? '“问题导向 + 实战批判型”思维：既能一眼看穿系统漏洞（伤官之锐），又敢拍板推进落地（七杀之断），极看重真本事与结果效率，反感虚套客套。'
      : isStrong
      ? '独立决断型思维：主见清晰、逻辑自洽、习惯从第一性原理出发做判断，不易被外界噪音左右。'
      : '审慎整合型思维：善于观察大势、借力协作，谋定而后动，注重安全边际与风险闭环。';

  const interpersonalStyle =
    isStrong && (spousePalaceGod === '比肩' || spousePalaceGod === '劫财')
      ? '边界感强、重义轻利、吃软不吃硬：对认可的朋友和家人极其仗义兜底，但对虚伪奉承或不公平规则绝不迁就，容易因直言不讳或棱角偏硬而错失部分人情红利。'
      : '重信守诺、讲分寸：与人交往看重长久品格与能力互补，不喜浮夸应酬，深交之后极其可靠。';

  const strengths = [
    '抗压与破局能力突出，越到复杂攻坚局面越能显出真本事；',
    hasShang || hasShi ? '专业纵深与独立思考能力强，具备难以替代的技术/策略壁垒；' : '执行落地稳健，重承诺、有信用，具备团队主心骨气质；',
    '人生耐力长，随着阅历沉淀与中晚年行运展开，后劲十足。',
  ];
  const shortcomings = [
    isStrong ? '性格棱角偏硬、原则性极强，有时不屑向上管理或迂回妥协，易出现“事干成了、人得罪了”；' : '容易思虑过多、自我消耗，关键时刻有时过于顾全他人而延迟决断；',
    !hasWealth ? '原局明财不透，早中年往往更重“把事做成/守住原则”，在商业变现与算细账上容易慢半拍；' : '对机会敏感，但须防多线出击分散精力或情绪化决策；',
    '习惯凡事亲力亲为、把重担自己扛下，易长期精神紧绷。',
  ];

  // 地理迁移与事业分析
  const birthCityInfo = findCityInfo(chart.input.birthCity);
  const migrationParagraphs: string[] = [];
  if (chart.input.migrations.length > 0) {
    const migDesc = chart.input.migrations
      .map((m) => {
        const ci = findCityInfo(m.city);
        return `${m.startAge}${m.endAge ? `–${m.endAge}` : '岁至今'}居「${m.city}」（${
          ci ? `${ci.region}·五行属${ci.element}，${ci.note}` : '跨地域发展'
        }）`;
      })
      .join('；');
    migrationParagraphs.push(
      `地域轨迹参合：出生地${chart.input.birthCity}${birthCityInfo ? `（${birthCityInfo.region}·${birthCityInfo.element}）` : ''}，后${migDesc}。您的空间迁徙与大运五行切换高度同步——在北方/水土运段平台视野放大但竞争内卷感亦强；未来若能主动向用神方位【${ELEMENT_DIRECTIONS[favorableElements.primary]}】或【${ELEMENT_DIRECTIONS[favorableElements.secondary]}】延伸业务与合作资源，将事半功倍。`
    );
  }

  // 找未来最旺的两步用神大运
  const currentYear = chart.input.currentYear;
  const currentAge = currentYear - chart.input.year;
  const futureGoodDayuns = dayunList.filter(
    (d) => d.endYear > currentYear && (d.verdict === '上佳运' || d.verdict === '偏吉运')
  );
  const currentDayun =
    dayunList.find((d) => currentYear >= d.startYear && currentYear < d.endYear) ||
    dayunList[dayunList.length - 1];
  const currentLiunian =
    currentDayun.liunianList.find((l) => l.year === currentYear) || currentDayun.liunianList[0];

  const wealthEl = CONTROLS[dmEl];
  const officerEl = CONTROLLED_BY[dmEl];
  const weakestEl = [...distribution].sort((a, b) => a.score - b.score)[0].element;
  const strongestEl = [...distribution].sort((a, b) => b.score - a.score)[0].element;

  const dimensions: BaziReport['dimensions'] = {
    career: {
      title: '事业格局与职业定位',
      keywords: [patternName.split('（')[0], `喜${favorableElements.primary}${favorableElements.secondary}行业`, isStrong ? '硬核操盘手' : '稳健协作型'],
      paragraphs: [
        `您的命局属于【${patternName}】，核心职业基因在于“凭硬实力、专业深度与扛大事能力立身”，而非纯靠圆滑人情。适合担任专业技术权威、攻坚型管理者、战略/风控操盘手，或在中年积淀后转向独立顾问、合伙主事与轻资产创业。`,
        `五行适配赛道：第一优先【${favorableElements.primary}属性】领域（${ELEMENT_INDUSTRIES[favorableElements.primary]}）；次选【${favorableElements.secondary}属性】领域（${ELEMENT_INDUSTRIES[favorableElements.secondary]}）。`,
        ...migrationParagraphs,
      ],
      advice: `当下处于${currentDayun.ganZhi}运（${currentDayun.startAgeZhou}–${currentDayun.endAgeZhou}周岁，${currentDayun.verdict}）。${
        futureGoodDayuns.length
          ? `后续【${futureGoodDayuns[0].ganZhi}运（${futureGoodDayuns[0].startYear}–${futureGoodDayuns[0].endYear}）】将迎来明显破局上升，建议提前完成角色升级：从“事必躬亲执行”转向“掌方向、抓核心资源与专业杠杆”。`
          : '宜深耕既有专业护城河，以稳健口碑与精准合作取胜。'
      }`,
    },
    wealth: {
      title: '财运结构与风控要点',
      keywords: [!hasWealth ? '财藏待发' : '财星明透', isStrong ? '严防比劫夺财' : '身健方能担财', '长线积富'],
      paragraphs: [
        !hasWealth
          ? `原局天干不见明财（${wealthEl}），财气暗藏地支之中，且${isStrong ? '比劫禄神力量较旺' : '需先培植自身底气'}。这意味着您并非靠侥幸投机暴富的命，而是靠专业溢价、长期信用积累与行至【${wealthEl}财星大运】时实现财富台阶跃升。`
          : `原局明财透干，商业嗅觉与变现意识较好，重视实际回报；唯须平衡风险敞口，防财来财去。`,
        isStrong
          ? `最大漏财隐患在于“比劫夺财”：遇${dmEl}比劫或忌神流年，最忌盲目合伙（账目股权不清）、替亲友担保借贷或高杠杆追高，极易前期称兄道弟、后期利益受损甚至替人兜底。`
          : '财富增长与个人精力、平台稳定性强相关，切忌超出自身承受能力的重资产负债，以稳健现金流与复利资产为先。',
      ],
      advice: futureGoodDayuns.length
        ? `真正适合扩大资产配置与商业变现的窗口集中在【${futureGoodDayuns.map((d) => `${d.ganZhi}运(${d.startAgeZhou}–${d.endAgeZhou}岁)`).join('、')}】，此前忌神运段以保本守成、精简低效开支为上策。`
        : '坚持现金流为王、分散配置，忌重仓单一高波动标的。',
    },
    marriage: {
      title: '婚姻感情与伴侣相处',
      keywords: [`夫妻宫坐${spousePalaceGod}`, spousePalaceGod === '比肩' || spousePalaceGod === '劫财' ? '独立务实战友型' : '互补磨合型', '重沟通少硬碰'],
      paragraphs: [
        `日支夫妻宫坐【${chart.pillars[2].branch}】（主气${spousePalaceGod}）。${
          spousePalaceGod === '比肩' || spousePalaceGod === '劫财'
            ? '配偶多半性格独立、务实有主见，夫妻相处更像“并肩扛事的人生合伙人”，少虚浮浪漫、重实际责任；早年感情容易多磨合或偏晚落定。'
            : spousePalaceGod === '正财' || spousePalaceGod === '正官'
            ? '配偶星得位，伴侣通常责任感强、顾家务实，对家庭稳定性有重要支撑。'
            : '夫妻间重精神共鸣与生活节奏契合，平时需注重情绪表达，避免把压力闷在心里。'
        }`,
        `原局中${chart.input.gender === 'male' ? `妻星（${wealthEl}）` : `夫星（${officerEl}）`}${
          distribution.find((d) => d.element === (chart.input.gender === 'male' ? wealthEl : officerEl))!.percent < 12
            ? '在原局偏弱暗藏，往往工作忙碌时容易忽略伴侣的情绪价值，说话偏直，易因小事冷战。'
            : '气场清晰，逢冲合夫妻宫的大运流年（如冲动日支）最需留意沟通与边界感。'
        }`,
      ],
      advice: `在家收起事业上的刚硬与评判心，多用商量与温和肯定代替讲道理；逢冲动日支${chart.pillars[2].branch}的岁运，务必防范因财务分歧或工作高压引发冷战。`,
    },
    family: {
      title: '原生家庭与六亲缘分',
      keywords: [`年柱${chart.pillars[0].ganZhi}`, `月柱${chart.pillars[1].ganZhi}`, '重责担当'],
      paragraphs: [
        `年柱【${chart.pillars[0].ganZhi}】（${chart.pillars[0].tenGod}坐${chart.pillars[0].hiddenStems[0].tenGod}）、月柱【${chart.pillars[1].ganZhi}】主原生家庭底色。父辈或家中长辈多半性格刚直要强、重规矩，一生较为操劳，您与长辈虽彼此牵挂担当，但情感表达偏含蓄严肃。`,
        `命主独立意识强，往往青壮年阶段即离开原籍或凭自己双手建立小家庭格局，中晚年则成为家族中能拿主意、扛大事的核心支柱。`,
      ],
      advice: '逢岁运冲刑年柱（祖籍父母宫）或四库全冲之年，务必多留意长辈体检与慢病管理，提前尽孝陪伴。',
    },
    children: {
      title: '子女缘分与教育互动',
      keywords: [`时柱${chart.pillars[3].ganZhi}`, `${chart.pillars[3].tenGod}坐${chart.pillars[3].hiddenStems[0].tenGod}`, '启发代压制'],
      paragraphs: [
        `时柱为子女宫，落【${chart.pillars[3].ganZhi}】（天干${chart.pillars[3].tenGod}，地支藏${chart.pillars[3].hiddenStems.map((h) => `${h.stem}${h.tenGod}`).join('、')}）。子女多半头脑灵光、有独立想法与进取心，${
          chart.pillars[3].tenGod === '伤官' || chart.pillars[3].tenGod === '七杀'
            ? '个性里也带着几分倔强与主见，青春期前后容易与父母在学业或人生选择上产生理念碰撞。'
            : '整体品行端正、学习与独立生活能力较好，与命主晚年缘分深厚。'
        }`,
        `若大运地支冲穿时支${chart.pillars[3].branch}（子女宫），该十年往往为孩子学业、成长或发展投入大量心力与资金。`,
      ],
      advice: '亲子相处忌用命令式硬压，宜“给尊重、讲逻辑、留空间”，以榜样与平等对话引导，进入晚运后子女独立成才、反哺孝顺可期。',
    },
    health: {
      title: '健康体质与脏腑预警',
      keywords: [`${strongestEl}旺过刚`, `${weakestEl}弱需养`, '防冲战劳损'],
      paragraphs: [
        `五行失衡直接映射体质薄弱处：原局【${weakestEl}】最弱，首重保养「${ELEMENT_ORGANS[weakestEl].system}」（${ELEMENT_ORGANS[weakestEl].detail}）；`,
        `同时原局【${strongestEl}】偏旺，亦须留意「${ELEMENT_ORGANS[strongestEl].system}」（${ELEMENT_ORGANS[strongestEl].detail}），以及土水失衡带来的脾胃与代谢养护。`,
      ],
      advice: `当前年份（${currentYear} ${currentLiunian.ganZhi}）${
        currentLiunian.branchElement === '火' || currentLiunian.stemElement === '火'
          ? '火气较旺，务必严防上火、熬夜失眠与心血管/血压波动，坚持有氧运动与定期全面体检。'
          : '宜保持规律作息、适度舒展筋骨，逢岁运相冲之年注意交通安全与运动防护。'
      }`,
    },
  };

  // 已发生关键事件反推
  const pastEvents = detectPastEvents(enrichedChart, dayunList, favorableElements);

  // 当前年份详解
  const isNearSwitch =
    currentYear === currentDayun.endYear - 1 || currentYear === currentDayun.startYear;
  const nextDayun = dayunList.find((d) => d.index === currentDayun.index + 1);

  const currentYearAnalysis: BaziReport['currentYearAnalysis'] = {
    year: currentYear,
    ganZhi: currentLiunian.ganZhi,
    ageZhou: currentAge,
    ageXu: currentAge + 1,
    dayunGanZhi: currentDayun.ganZhi,
    summary: `当前${currentYear}年为【${currentLiunian.ganZhi}】年（周岁${currentAge} / 虚岁${currentAge + 1}），行【${currentDayun.ganZhi}】大运${
      isNearSwitch && nextDayun
        ? `末期（将于 ${nextDayun.startYear}年${nextDayun.startMonth}月 正式交入【${nextDayun.ganZhi}】新大运，正处十年气运总交脱前夕！）`
        : ''
    }。流年触发【${currentLiunian.interactions.length ? currentLiunian.interactions.join('、') : `${currentLiunian.stemTenGod}坐${currentLiunian.branchMainTenGod}`}】，综合定级【${currentLiunian.tone}】。${currentLiunian.brief}`,
    opportunities: [
      currentLiunian.stemElement === favorableElements.secondary || currentLiunian.branchElement === favorableElements.secondary || currentLiunian.branchElement === favorableElements.primary
        ? '用神气场发力，雄心与行动力明显回升，适合定大方向、梳理核心筹码、争取更大话语权；'
        : '适合沉潜复盘、优化个人专业结构与人脉圈层，清理低效消耗；',
      nextDayun && isNearSwitch
        ? `提前为 ${nextDayun.startYear} 年进入的【${nextDayun.ganZhi}运（${nextDayun.verdict}）】做好项目、资金与角色切换准备。`
        : '借流年契机稳步推进重点事项，不贪多求快，抓最确定的一两件大事。',
    ],
    cautions: [
      isNearSwitch ? '换运前夕气场最易震荡，切忌情绪化冲动辞职、激进加杠杆投资或大额借贷；' : '严守财务与合约底线，避免与人意气用事或口舌争执；',
      currentLiunian.interactions.some((i) => i.includes('穿') || i.includes('冲'))
        ? `流年见【${currentLiunian.interactions.filter((i) => i.includes('穿') || i.includes('冲')).join('、')}】，务必护好睡眠、血压/心血管与家庭沟通耐心。`
        : '注意劳逸结合，避免过度透支体能。',
    ],
  };

  // 未来关键里程碑
  const futureMilestones: BaziReport['futureMilestones'] = [];
  if (nextDayun && nextDayun.startYear > currentYear) {
    futureMilestones.push({
      period: `${nextDayun.startYear}–${nextDayun.endYear}（${nextDayun.startAgeZhou}–${nextDayun.endAgeZhou}周岁 · ${nextDayun.ganZhi}运）`,
      title: `十年大运切换：${nextDayun.verdict}（${nextDayun.theme}）`,
      detail: nextDayun.summary,
      tone: nextDayun.verdict === '上佳运' || nextDayun.verdict === '偏吉运' ? 'peak' : nextDayun.verdict === '磨砺承压运' ? 'stress' : 'neutral',
    });
  }
  const futureYears = dayunList
    .flatMap((d) => d.liunianList.map((l) => ({ l, d })))
    .filter(({ l }) => l.year > currentYear && l.year <= currentYear + 12);

  const bestFuture = [...futureYears].sort((a, b) => b.l.score - a.l.score).slice(0, 2);
  const riskFuture = [...futureYears]
    .filter(({ l }) => l.score <= -12 || l.interactions.some((i) => i.includes('相冲') || i.includes('伏吟')))
    .sort((a, b) => a.l.score - b.l.score)
    .slice(0, 1);

  for (const r of riskFuture) {
    futureMilestones.push({
      period: `${r.l.year}年（${r.l.ageZhou}周岁 · ${r.l.ganZhi}）`,
      title: `未来重点风控年：${r.l.interactions.slice(0, 2).join('、') || '忌神冲克'}`,
      detail: `${r.l.brief} 建议提前降杠杆、稳合作、护好家庭沟通与出行/筋骨健康。`,
      tone: 'stress',
    });
  }
  for (const b of bestFuture) {
    futureMilestones.push({
      period: `${b.l.year}年（${b.l.ageZhou}周岁 · ${b.l.ganZhi}）`,
      title: `未来核心发力窗口：用神到位（${b.l.tone}）`,
      detail: `${b.l.brief} 值得提前布局承接，利于扩大战果、资产增值与名利落地。`,
      tone: 'peak',
    });
  }
  const secondNext = dayunList.find((d) => d.index === currentDayun.index + 2);
  if (secondNext) {
    futureMilestones.push({
      period: `${secondNext.startYear}–${secondNext.endYear}（${secondNext.startAgeZhou}–${secondNext.endAgeZhou}周岁 · ${secondNext.ganZhi}运）`,
      title: `晚运远景：${secondNext.verdict}（${secondNext.theme}）`,
      detail: secondNext.summary,
      tone: secondNext.verdict === '上佳运' || secondNext.verdict === '偏吉运' ? 'peak' : 'neutral',
    });
  }

  // 总结
  const finalSummary: BaziReport['finalSummary'] = {
    coreIdentity: `日主【${dm}${dmEl}】、${strengthLevel}、格局为【${patternName}】，第一真药神为【${favorableElements.primary}】，次喜【${favorableElements.secondary}】，忌【${favorableElements.unfavorable.join('、')}】。整体呈现“专业硬核、抗压扛事、${
      futureGoodDayuns.length ? '先磨后发、中晚年大器晚成' : '稳健深耕、厚积薄发'
    }”的鲜明人生曲线。`,
    topRisks: [
      isStrong ? '比劫夺财风险：忌权责不清的盲目合伙、担保借贷或忌神运重仓加杠杆；' : '财多/杀重身劳风险：忌超出体力与现金流底线的激进扩张；',
      '沟通刚硬风险：职场忌过刚易折，家庭忌把事业压力带回家引发冷战；',
      `健康薄弱点：重点养护${ELEMENT_ORGANS[weakestEl].system}与${ELEMENT_ORGANS[strongestEl].system}，逢冲战年防外伤与血压/睡眠波动；`,
      `换运关口风控：每逢公历尾数 ${chart.startLuckYear % 10} 年前后（大运交脱期）忌情绪化“梭哈”。`,
    ],
    bestDirections: [
      `行业五行补【${favorableElements.primary}${favorableElements.secondary}】：优先深耕${ELEMENT_INDUSTRIES[favorableElements.primary].split('、').slice(0, 4).join('、')}及${ELEMENT_INDUSTRIES[favorableElements.secondary].split('、').slice(0, 3).join('、')}；`,
      `地理方位借势：主动向【${ELEMENT_DIRECTIONS[favorableElements.primary]}】或【${ELEMENT_DIRECTIONS[favorableElements.secondary]}】延伸人脉、客户与业务版图；`,
      '个人角色跃迁：把过往专业壁垒与行业口碑转化为资源杠杆、顾问权或独立操盘能力。',
    ],
    keyPastYears: pastEvents.map((e) => `${e.yearRange}（${e.ageRange.split(' ')[0]} · ${e.category}）`),
    keyFutureYears: futureMilestones.map((m) => `${m.period.split('（')[0]}：${m.title}`),
  };

  return {
    chart: enrichedChart,
    strengthLevel,
    strengthScore,
    strengthReasoning: reasoning,
    elementDistribution: distribution,
    patternName,
    patternBasis,
    qiongTongQuote,
    climateAnalysis,
    favorableElements,
    personality: {
      coreArchetype: archetype.keywords.join(' · '),
      traits,
      thinkingStyle,
      interpersonalStyle,
      strengths,
      shortcomings,
    },
    dimensions,
    currentYearAnalysis,
    pastEvents,
    futureMilestones,
    finalSummary,
  };
}
