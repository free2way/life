import {
  bjtToJD,
  calcTrueSolarTime,
  findJieMomentJD,
  getLunarDescription,
  getSurroundingJie,
  gregorianToJDN,
} from './astronomy';
import {
  BRANCH_CLASHES,
  BRANCH_ELEMENT,
  BRANCH_HARMS,
  BRANCH_HIDDEN_STEMS,
  BRANCH_SIX_COMBINES,
  BRANCH_THREE_COMBINES,
  BRANCHES,
  getHuaGai,
  getLifeStage,
  getMonthCommander,
  getNaYin,
  getTaoHua,
  getTenGod,
  getXunKong,
  getYiMa,
  STEM_COMBINES,
  STEM_ELEMENT,
  STEM_POLARITY,
  STEMS,
  TIANYI_GUIREN,
  YANG_REN,
} from './constants';
import {
  BaziChart,
  BirthInput,
  Branch,
  DayunItem,
  LiunianItem,
  Pillar,
  Stem,
} from './types';

// 五虎遁月诀：根据年干定寅月（正月）天干索引
function getMonthStem(yearStem: Stem, monthBranch: Branch): Stem {
  const yearIdx = STEMS.indexOf(yearStem);
  const yinStemIdx = ((yearIdx % 5) * 2 + 2) % 10; // 甲己丙(2), 乙庚戊(4), 丙辛庚(6), 丁壬壬(8), 戊癸甲(0)
  const branchOffset = (BRANCHES.indexOf(monthBranch) - 2 + 12) % 12; // 寅=0
  return STEMS[(yinStemIdx + branchOffset) % 10];
}

// 五鼠遁时诀：根据日干定子时天干索引
function getHourStem(dayStem: Stem, hourBranch: Branch): Stem {
  const dayIdx = STEMS.indexOf(dayStem);
  const ziStemIdx = ((dayIdx % 5) * 2) % 10; // 甲己甲(0), 乙庚丙(2), 丙辛戊(4), 丁壬庚(6), 戊癸壬(8)
  const branchIdx = BRANCHES.indexOf(hourBranch);
  return STEMS[(ziStemIdx + branchIdx) % 10];
}

// 由真太阳时小时确定时支（23:00-01:00 子时，以此类推）
function getHourBranch(hour: number): Branch {
  const idx = Math.floor(((hour + 1) % 24) / 2);
  return BRANCHES[idx];
}

// 检测任意干支集合中的显著刑冲合害关系
export function detectPairInteractions(
  targetStem: Stem,
  targetBranch: Branch,
  natalPillars: [Pillar, Pillar, Pillar, Pillar],
  extraBranch?: Branch,
  extraStem?: Stem
): string[] {
  const res: string[] = [];
  const natalStems = natalPillars.map((p) => p.stem);
  const natalBranches = natalPillars.map((p) => p.branch);
  const allBranches = extraBranch ? [...natalBranches, extraBranch, targetBranch] : [...natalBranches, targetBranch];

  // 天干五合
  for (const [s1, s2, , label] of STEM_COMBINES) {
    if (
      (targetStem === s1 && (natalStems.includes(s2) || extraStem === s2)) ||
      (targetStem === s2 && (natalStems.includes(s1) || extraStem === s1))
    ) {
      res.push(label);
    }
  }

  // 地支六冲
  for (const [b1, b2, label] of BRANCH_CLASHES) {
    if (
      (targetBranch === b1 && (natalBranches.includes(b2) || extraBranch === b2)) ||
      (targetBranch === b2 && (natalBranches.includes(b1) || extraBranch === b1))
    ) {
      res.push(label);
    }
  }

  // 地支六合
  for (const [b1, b2, , label] of BRANCH_SIX_COMBINES) {
    if (
      (targetBranch === b1 && (natalBranches.includes(b2) || extraBranch === b2)) ||
      (targetBranch === b2 && (natalBranches.includes(b1) || extraBranch === b1))
    ) {
      res.push(label);
    }
  }

  // 地支相穿（害）
  for (const [b1, b2, label] of BRANCH_HARMS) {
    if (
      (targetBranch === b1 && (natalBranches.includes(b2) || extraBranch === b2)) ||
      (targetBranch === b2 && (natalBranches.includes(b1) || extraBranch === b1))
    ) {
      res.push(label);
    }
  }

  // 三合局
  for (const triad of BRANCH_THREE_COMBINES) {
    if (
      triad.branches.includes(targetBranch) &&
      triad.branches.every((b) => allBranches.includes(b))
    ) {
      res.push(triad.label);
    }
  }

  // 丑戌未三刑 / 寅巳申三刑 / 四库全冲
  const uniqueSet = new Set(allBranches);
  if (['辰', '戌', '丑', '未'].every((b) => uniqueSet.has(b as Branch))) {
    res.push('辰戌丑未四库全冲');
  } else if (
    ['丑', '戌', '未'].includes(targetBranch) &&
    ['丑', '戌', '未'].every((b) => uniqueSet.has(b as Branch))
  ) {
    res.push('丑戌未三刑');
  }
  if (
    ['寅', '巳', '申'].includes(targetBranch) &&
    ['寅', '巳', '申'].every((b) => uniqueSet.has(b as Branch))
  ) {
    res.push('寅巳申三刑');
  }

  // 伏吟检查
  const targetGZ = `${targetStem}${targetBranch}`;
  for (const p of natalPillars) {
    if (p.ganZhi === targetGZ) {
      res.push(`伏吟${p.label}`);
    }
  }
  if (extraStem && extraBranch && `${extraStem}${extraBranch}` === targetGZ) {
    res.push('岁运并临');
  }

  return Array.from(new Set(res));
}

function buildPillar(
  label: Pillar['label'],
  palace: string,
  stem: Stem,
  branch: Branch,
  dayMaster: Stem
): Pillar {
  const hiddenStems = BRANCH_HIDDEN_STEMS[branch].map((h) => ({
    stem: h.stem,
    element: STEM_ELEMENT[h.stem],
    tenGod: getTenGod(dayMaster, h.stem),
    role: h.role,
    weight: h.weight,
  }));
  return {
    label,
    palace,
    stem,
    branch,
    ganZhi: `${stem}${branch}`,
    stemElement: STEM_ELEMENT[stem],
    branchElement: BRANCH_ELEMENT[branch],
    stemPolarity: STEM_POLARITY[stem],
    tenGod: label === '日柱' ? '日主' : getTenGod(dayMaster, stem),
    hiddenStems,
    lifeStage: getLifeStage(dayMaster, branch),
    naYin: getNaYin(stem, branch),
    xunKong: getXunKong(stem, branch),
  };
}

export function calculateBaziChart(input: BirthInput): BaziChart {
  // 1. 真太阳时校正
  const solar = calcTrueSolarTime(
    input.year,
    input.month,
    input.day,
    input.hour,
    input.minute,
    input.longitude,
    input.useTrueSolarTime
  );
  const bjtJd = bjtToJD(input.year, input.month, input.day, input.hour, input.minute, 0);
  // 节气比较使用准确天文时间点 (JD UT)
  const { prev: prevTerm, next: nextTerm } = getSurroundingJie(bjtJd, input.year);

  // 2. 年柱：以当年立春精确时刻为界
  const lichunJd = findJieMomentJD(input.year, 1); // 1 = 立春
  const baziYear = bjtJd < lichunJd ? input.year - 1 : input.year;
  const yearStem = STEMS[((baziYear - 4) % 10 + 10) % 10];
  const yearBranch = BRANCHES[((baziYear - 4) % 12 + 12) % 12];

  // 3. 月柱：依据上一个已交节令确定月支
  // TWELVE_JIE: 0小寒(丑1), 1立春(寅2), 2惊蛰(卯3), ..., 7立秋(申8), 8白露(酉9), ..., 11大雪(子0)
  const jieToBranchIdx = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0];
  const monthBranch = BRANCHES[jieToBranchIdx[prevTerm.jieIndex]];
  const monthStem = getMonthStem(yearStem, monthBranch);

  // 4. 日柱：按真太阳时日期计算儒略日（23点后按子时换日处理）
  let dayYear = solar.components.year;
  let dayMonth = solar.components.month;
  let dayDay = solar.components.day;
  let jdn = gregorianToJDN(dayYear, dayMonth, dayDay);
  if (solar.components.hour >= 23) {
    jdn += 1; // 传统子初换日
  }
  const daySixty = ((jdn + 49) % 60 + 60) % 60;
  const dayStem = STEMS[daySixty % 10];
  const dayBranch = BRANCHES[daySixty % 12];

  // 5. 时柱：五鼠遁
  const hourBranch = getHourBranch(solar.components.hour);
  const hourStem = getHourStem(dayStem, hourBranch);

  // 6. 构建四柱
  const pillars: [Pillar, Pillar, Pillar, Pillar] = [
    buildPillar('年柱', '祖辈 / 童年根基', yearStem, yearBranch, dayStem),
    buildPillar('月柱', '父母 / 事业门户', monthStem, monthBranch, dayStem),
    buildPillar('日柱', '自身 / 夫妻配偶宫', dayStem, dayBranch, dayStem),
    buildPillar('时柱', '子女 / 晚年归宿', hourStem, hourBranch, dayStem),
  ];

  // 7. 人元司令分野
  const daysSinceTerm = Math.max(0.1, bjtJd - prevTerm.jd);
  const commander = getMonthCommander(monthBranch, daysSinceTerm);

  // 8. 排大运（阳年男、阴年女顺排；阴年男、阳年女逆排）
  const yearPolarity = STEM_POLARITY[yearStem];
  const isForward =
    (yearPolarity === '阳' && input.gender === 'male') ||
    (yearPolarity === '阴' && input.gender === 'female');
  const luckDirection = isForward ? '顺排' : '逆排';

  const diffDays = isForward ? nextTerm.jd - bjtJd : bjtJd - prevTerm.jd;
  const luckYears = Math.floor(diffDays / 3);
  const remDays = diffDays - luckYears * 3;
  const luckMonths = Math.floor(remDays * 4);
  const remMonthFrac = remDays * 4 - luckMonths;
  const luckDays = Math.round(remMonthFrac * 30);

  // 起运公历年月
  const totalMonthsOffset = luckYears * 12 + luckMonths + (luckDays >= 15 ? 1 : 0);
  const startMonthTotal = input.year * 12 + (input.month - 1) + totalMonthsOffset;
  const startLuckYear = Math.floor(startMonthTotal / 12);
  const startLuckMonth = (startMonthTotal % 12) + 1;

  const mStemIdx = STEMS.indexOf(monthStem);
  const mBranchIdx = BRANCHES.indexOf(monthBranch);
  const step = isForward ? 1 : -1;

  const dayunList: DayunItem[] = [];
  for (let i = 1; i <= 9; i++) {
    const s = STEMS[((mStemIdx + i * step) % 10 + 10) % 10];
    const b = BRANCHES[((mBranchIdx + i * step) % 12 + 12) % 12];
    const sYear = startLuckYear + (i - 1) * 10;
    const eYear = sYear + 10;
    const mainHidden = BRANCH_HIDDEN_STEMS[b][0].stem;
    const dyInteractions = detectPairInteractions(s, b, pillars);

    const liunianList: LiunianItem[] = [];
    for (let y = sYear; y < eYear; y++) {
      const ls = STEMS[((y - 4) % 10 + 10) % 10];
      const lb = BRANCHES[((y - 4) % 12 + 12) % 12];
      const lMain = BRANCH_HIDDEN_STEMS[lb][0].stem;
      const lnInter = detectPairInteractions(ls, lb, pillars, b, s);
      liunianList.push({
        year: y,
        ageZhou: y - input.year,
        ageXu: y - input.year + 1,
        stem: ls,
        branch: lb,
        ganZhi: `${ls}${lb}`,
        stemElement: STEM_ELEMENT[ls],
        branchElement: BRANCH_ELEMENT[lb],
        stemTenGod: getTenGod(dayStem, ls),
        branchMainTenGod: getTenGod(dayStem, lMain),
        dayunGanZhi: `${s}${b}`,
        interactions: lnInter,
        score: 0,
        tone: '平顺',
        brief: '',
      });
    }

    dayunList.push({
      index: i,
      stem: s,
      branch: b,
      ganZhi: `${s}${b}`,
      stemElement: STEM_ELEMENT[s],
      branchElement: BRANCH_ELEMENT[b],
      stemTenGod: getTenGod(dayStem, s),
      branchMainTenGod: getTenGod(dayStem, mainHidden),
      startYear: sYear,
      startMonth: startLuckMonth,
      endYear: eYear,
      startAgeZhou: Math.max(0, sYear - input.year),
      endAgeZhou: eYear - input.year,
      startAgeXu: Math.max(1, sYear - input.year + 1),
      endAgeXu: eYear - input.year + 1,
      interactions: dyInteractions,
      theme: '',
      verdict: '平中有变',
      summary: '',
      liunianList,
    });
  }

  // 9. 原局神煞提炼
  const shenSha: BaziChart['shenSha'] = [];
  const allB = pillars.map((p) => p.branch);
  const yimaDay = getYiMa(dayBranch);
  const yimaYear = getYiMa(yearBranch);
  const taohuaDay = getTaoHua(dayBranch);
  const huagaiDay = getHuaGai(dayBranch);
  const tianyi = TIANYI_GUIREN[dayStem];
  const yangren = YANG_REN[dayStem];

  pillars.forEach((p) => {
    if (tianyi.includes(p.branch)) {
      shenSha.push({ name: '天乙贵人', position: `${p.label}(${p.branch})`, meaning: '逢凶化吉、关键节点得长辈或贵人相扶' });
    }
    if (p.branch === yangren) {
      shenSha.push({ name: '羊刃', position: `${p.label}(${p.branch})`, meaning: '刚烈果决、抗压极强，须防过刚易折或外伤冲动' });
    }
    if (p.branch === huagaiDay) {
      shenSha.push({ name: '华盖', position: `${p.label}(${p.branch})`, meaning: '聪明好学、善钻研玄理技艺，内心喜静带孤高感' });
    }
    if (p.branch === taohuaDay) {
      shenSha.push({ name: '咸池桃花', position: `${p.label}(${p.branch})`, meaning: '人缘魅力佳、重审美情感，须防感情纠葛' });
    }
    if (p.branch === yimaDay || p.branch === yimaYear) {
      shenSha.push({ name: '驿马', position: `${p.label}(${p.branch})`, meaning: '一生多动、利远行外拓、越动越易见机缘' });
    }
  });
  if (['甲寅', '乙巳', '丙午', '丁巳', '戊午', '戊申', '辛亥', '庚申'].includes(`${dayStem}${dayBranch}`)) {
    shenSha.push({
      name: '专禄/孤鸾之象',
      position: `日柱(${dayStem}${dayBranch})`,
      meaning: '自我意识强、独立有主见，婚恋宜多包容沟通，忌彼此争强',
    });
  }
  // 标注岁运驿马触发字
  if (!allB.includes(yimaDay)) {
    shenSha.push({
      name: `岁运驿马(${yimaDay})`,
      position: '待大运流年引动',
      meaning: `逢${yimaDay}年或${yimaDay}运必主远行、迁居、换岗或版图扩张`,
    });
  }

  // 10. 原局内部组合检测
  const natalInteractions: string[] = [];
  if (monthBranch === dayBranch) {
    natalInteractions.push(`月日双${dayBranch}并立（建禄/伏吟成势）`);
  }
  if (yearStem === monthStem) {
    natalInteractions.push(`年月双${yearStem}（${getTenGod(dayStem, yearStem)}）并透`);
  }
  const bSet = new Set(allB);
  for (const [b1, b2, label] of BRANCH_CLASHES) {
    if (bSet.has(b1) && bSet.has(b2)) natalInteractions.push(label);
  }
  for (const [b1, b2, , label] of BRANCH_SIX_COMBINES) {
    if (bSet.has(b1) && bSet.has(b2)) natalInteractions.push(label);
  }
  for (const [b1, b2, label] of BRANCH_HARMS) {
    if (bSet.has(b1) && bSet.has(b2)) natalInteractions.push(label);
  }
  // 暗拱检测
  for (const triad of BRANCH_THREE_COMBINES) {
    const present = triad.branches.filter((b) => bSet.has(b));
    if (present.length === 3) {
      natalInteractions.push(triad.label);
    } else if (present.length === 2) {
      const missing = triad.branches.find((b) => !bSet.has(b))!;
      natalInteractions.push(`${present.join('')}暗拱${triad.element}局（见${missing}成三合）`);
    }
  }
  // 天干五合
  const sArr = pillars.map((p) => p.stem);
  for (const [s1, s2, , label] of STEM_COMBINES) {
    if (sArr.includes(s1) && sArr.includes(s2)) {
      natalInteractions.push(label);
    }
  }

  const lunarDescription = getLunarDescription(input.year, input.month, input.day);

  return {
    input,
    trueSolarDate: new Date(
      Date.UTC(
        solar.components.year,
        solar.components.month - 1,
        solar.components.day,
        solar.components.hour - 8,
        solar.components.minute
      )
    ),
    trueSolarFormatted: solar.formatted,
    solarOffsetMinutes: solar.offsetMinutes,
    lunarDescription,
    prevTerm,
    nextTerm,
    daysSinceTerm: Math.round(daysSinceTerm * 10) / 10,
    commanderInfo: commander.description,
    pillars,
    dayMaster: dayStem,
    dayMasterElement: STEM_ELEMENT[dayStem],
    dayMasterPolarity: STEM_POLARITY[dayStem],
    yearPolarity,
    luckDirection,
    startLuckOffset: { years: luckYears, months: luckMonths, days: luckDays },
    startLuckYear,
    startLuckMonth,
    childhoodLimit: `${monthStem}${monthBranch}`,
    dayunList,
    shenSha,
    natalInteractions,
  };
}
