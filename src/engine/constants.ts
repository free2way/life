import { Branch, Element, Polarity, Stem, TenGod } from './types';

export const STEMS: Stem[] = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
export const BRANCHES: Branch[] = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

export const STEM_ELEMENT: Record<Stem, Element> = {
  甲: '木', 乙: '木',
  丙: '火', 丁: '火',
  戊: '土', 己: '土',
  庚: '金', 辛: '金',
  壬: '水', 癸: '水',
};

export const STEM_POLARITY: Record<Stem, Polarity> = {
  甲: '阳', 乙: '阴',
  丙: '阳', 丁: '阴',
  戊: '阳', 己: '阴',
  庚: '阳', 辛: '阴',
  壬: '阳', 癸: '阴',
};

export const BRANCH_ELEMENT: Record<Branch, Element> = {
  子: '水', 丑: '土', 寅: '木', 卯: '木',
  辰: '土', 巳: '火', 午: '火', 未: '土',
  申: '金', 酉: '金', 戌: '土', 亥: '水',
};

export const BRANCH_HIDDEN_STEMS: Record<Branch, { stem: Stem; role: '本气' | '中气' | '余气'; weight: number }[]> = {
  子: [{ stem: '癸', role: '本气', weight: 1.0 }],
  丑: [
    { stem: '己', role: '本气', weight: 0.6 },
    { stem: '癸', role: '中气', weight: 0.25 },
    { stem: '辛', role: '余气', weight: 0.15 },
  ],
  寅: [
    { stem: '甲', role: '本气', weight: 0.6 },
    { stem: '丙', role: '中气', weight: 0.25 },
    { stem: '戊', role: '余气', weight: 0.15 },
  ],
  卯: [{ stem: '乙', role: '本气', weight: 1.0 }],
  辰: [
    { stem: '戊', role: '本气', weight: 0.6 },
    { stem: '乙', role: '中气', weight: 0.25 },
    { stem: '癸', role: '余气', weight: 0.15 },
  ],
  巳: [
    { stem: '丙', role: '本气', weight: 0.6 },
    { stem: '庚', role: '中气', weight: 0.25 },
    { stem: '戊', role: '余气', weight: 0.15 },
  ],
  午: [
    { stem: '丁', role: '本气', weight: 0.7 },
    { stem: '己', role: '中气', weight: 0.3 },
  ],
  未: [
    { stem: '己', role: '本气', weight: 0.6 },
    { stem: '丁', role: '中气', weight: 0.25 },
    { stem: '乙', role: '余气', weight: 0.15 },
  ],
  申: [
    { stem: '庚', role: '本气', weight: 0.6 },
    { stem: '壬', role: '中气', weight: 0.25 },
    { stem: '戊', role: '余气', weight: 0.15 },
  ],
  酉: [{ stem: '辛', role: '本气', weight: 1.0 }],
  戌: [
    { stem: '戊', role: '本气', weight: 0.6 },
    { stem: '辛', role: '中气', weight: 0.25 },
    { stem: '丁', role: '余气', weight: 0.15 },
  ],
  亥: [
    { stem: '壬', role: '本气', weight: 0.7 },
    { stem: '甲', role: '中气', weight: 0.3 },
  ],
};

// 五行生克关系
export const GENERATES: Record<Element, Element> = {
  木: '火', 火: '土', 土: '金', 金: '水', 水: '木',
};

export const GENERATED_BY: Record<Element, Element> = {
  木: '水', 火: '木', 土: '火', 金: '土', 水: '金',
};

export const CONTROLS: Record<Element, Element> = {
  木: '土', 土: '水', 水: '火', 火: '金', 金: '木',
};

export const CONTROLLED_BY: Record<Element, Element> = {
  木: '金', 土: '木', 水: '土', 火: '水', 金: '火',
};

export function getTenGod(dayMaster: Stem, target: Stem): TenGod {
  const dmEl = STEM_ELEMENT[dayMaster];
  const tgEl = STEM_ELEMENT[target];
  const samePol = STEM_POLARITY[dayMaster] === STEM_POLARITY[target];

  if (dmEl === tgEl) return samePol ? '比肩' : '劫财';
  if (GENERATES[dmEl] === tgEl) return samePol ? '食神' : '伤官';
  if (CONTROLS[dmEl] === tgEl) return samePol ? '偏财' : '正财';
  if (CONTROLLED_BY[dmEl] === tgEl) return samePol ? '七杀' : '正官';
  return samePol ? '偏印' : '正印';
}

// 十二长生（阳干顺行，阴干逆行）
const LIFE_STAGES = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'];
const CHANGSHENG_START: Record<Stem, Branch> = {
  甲: '亥', 丙: '寅', 戊: '寅', 庚: '巳', 壬: '申',
  乙: '午', 丁: '酉', 己: '酉', 辛: '子', 癸: '卯',
};

export function getLifeStage(stem: Stem, branch: Branch): string {
  const startIdx = BRANCHES.indexOf(CHANGSHENG_START[stem]);
  const bIdx = BRANCHES.indexOf(branch);
  const isYang = STEM_POLARITY[stem] === '阳';
  const offset = isYang ? (bIdx - startIdx + 12) % 12 : (startIdx - bIdx + 12) % 12;
  return LIFE_STAGES[offset];
}

// 六十甲子纳音（30对）
const NAYIN_PAIRS = [
  '海中金', '炉中火', '大林木', '路旁土', '剑锋金',
  '山头火', '涧下水', '城头土', '白蜡金', '杨柳木',
  '泉中水', '屋上土', '霹雳火', '松柏木', '长流水',
  '沙中金', '山下火', '平地木', '壁上土', '金箔金',
  '覆灯火', '天河水', '大驿土', '钗钏金', '桑柘木',
  '大溪水', '沙中土', '天上火', '石榴木', '大海水',
];

export function getSixtyIndex(stem: Stem, branch: Branch): number {
  const s = STEMS.indexOf(stem);
  const b = BRANCHES.indexOf(branch);
  for (let i = 0; i < 60; i++) {
    if (i % 10 === s && i % 12 === b) return i;
  }
  return 0;
}

export function getNaYin(stem: Stem, branch: Branch): string {
  const idx = getSixtyIndex(stem, branch);
  return NAYIN_PAIRS[Math.floor(idx / 2)];
}

export function getXunKong(stem: Stem, branch: Branch): [Branch, Branch] {
  const idx = getSixtyIndex(stem, branch);
  const xun = Math.floor(idx / 10);
  // 甲子旬戌亥空(10,11)，甲戌旬申酉空(8,9)，甲申旬午未空(6,7)，甲午旬辰巳空(4,5)，甲辰旬寅卯空(2,3)，甲寅旬子丑空(0,1)
  const kongStart = (10 - xun * 2 + 12) % 12;
  return [BRANCHES[kongStart], BRANCHES[(kongStart + 1) % 12]];
}

// 《渊海子平》十二月人元司令分野（近似按交节后天数划分）
export const MONTH_COMMANDERS: Record<Branch, { stem: Stem; days: number }[]> = {
  寅: [{ stem: '戊', days: 7 }, { stem: '丙', days: 7 }, { stem: '甲', days: 16 }],
  卯: [{ stem: '甲', days: 10 }, { stem: '乙', days: 20 }],
  辰: [{ stem: '乙', days: 9 }, { stem: '癸', days: 3 }, { stem: '戊', days: 18 }],
  巳: [{ stem: '戊', days: 5 }, { stem: '庚', days: 9 }, { stem: '丙', days: 16 }],
  午: [{ stem: '丙', days: 10 }, { stem: '己', days: 9 }, { stem: '丁', days: 11 }],
  未: [{ stem: '丁', days: 9 }, { stem: '乙', days: 3 }, { stem: '己', days: 18 }],
  申: [{ stem: '戊', days: 7 }, { stem: '壬', days: 7 }, { stem: '庚', days: 16 }],
  酉: [{ stem: '庚', days: 10 }, { stem: '辛', days: 20 }],
  戌: [{ stem: '辛', days: 9 }, { stem: '丁', days: 3 }, { stem: '戊', days: 18 }],
  亥: [{ stem: '戊', days: 7 }, { stem: '甲', days: 5 }, { stem: '壬', days: 18 }],
  子: [{ stem: '壬', days: 10 }, { stem: '癸', days: 20 }],
  丑: [{ stem: '癸', days: 9 }, { stem: '辛', days: 3 }, { stem: '己', days: 18 }],
};

export function getMonthCommander(monthBranch: Branch, daysSinceTerm: number): { stem: Stem; description: string } {
  const segments = MONTH_COMMANDERS[monthBranch];
  let acc = 0;
  for (const seg of segments) {
    acc += seg.days;
    if (daysSinceTerm <= acc) {
      return {
        stem: seg.stem,
        description: `节后第 ${Math.max(1, Math.round(daysSinceTerm))} 天，正值${seg.stem}${STEM_ELEMENT[seg.stem]}司权用事`,
      };
    }
  }
  const last = segments[segments.length - 1];
  return {
    stem: last.stem,
    description: `节后第 ${Math.max(1, Math.round(daysSinceTerm))} 天，正值${last.stem}${STEM_ELEMENT[last.stem]}本气司权用事`,
  };
}

// 干支作用关系表
export const STEM_COMBINES: [Stem, Stem, Element, string][] = [
  ['甲', '己', '土', '甲己合土'],
  ['乙', '庚', '金', '乙庚合金'],
  ['丙', '辛', '水', '丙辛合水'],
  ['丁', '壬', '木', '丁壬合木'],
  ['戊', '癸', '火', '戊癸合火'],
];

export const BRANCH_CLASHES: [Branch, Branch, string][] = [
  ['子', '午', '子午相冲'],
  ['丑', '未', '丑未相冲'],
  ['寅', '申', '寅申相冲'],
  ['卯', '酉', '卯酉相冲'],
  ['辰', '戌', '辰戌相冲'],
  ['巳', '亥', '巳亥相冲'],
];

export const BRANCH_SIX_COMBINES: [Branch, Branch, Element, string][] = [
  ['子', '丑', '土', '子丑六合'],
  ['寅', '亥', '木', '寅亥合木'],
  ['卯', '戌', '火', '卯戌合火'],
  ['辰', '酉', '金', '辰酉合金'],
  ['巳', '申', '水', '巳申刑合'],
  ['午', '未', '火', '午未合火土'],
];

export const BRANCH_HARMS: [Branch, Branch, string][] = [
  ['子', '未', '子未相穿(害)'],
  ['丑', '午', '丑午相穿(害)'],
  ['寅', '巳', '寅巳相刑害'],
  ['卯', '辰', '卯辰相穿(害)'],
  ['申', '亥', '申亥相穿(害)'],
  ['酉', '戌', '酉戌相穿(害)'],
];

export const BRANCH_THREE_COMBINES: { branches: [Branch, Branch, Branch]; element: Element; label: string }[] = [
  { branches: ['申', '子', '辰'], element: '水', label: '申子辰三合水局' },
  { branches: ['亥', '卯', '未'], element: '木', label: '亥卯未三合木局' },
  { branches: ['寅', '午', '戌'], element: '火', label: '寅午戌三合火局' },
  { branches: ['巳', '酉', '丑'], element: '金', label: '巳酉丑三合金局' },
];

// 驿马星（按年支或日支查）
export function getYiMa(branch: Branch): Branch {
  if (['申', '子', '辰'].includes(branch)) return '寅';
  if (['寅', '午', '戌'].includes(branch)) return '申';
  if (['亥', '卯', '未'].includes(branch)) return '巳';
  return '亥';
}

// 桃花（咸池）
export function getTaoHua(branch: Branch): Branch {
  if (['申', '子', '辰'].includes(branch)) return '酉';
  if (['寅', '午', '戌'].includes(branch)) return '卯';
  if (['亥', '卯', '未'].includes(branch)) return '子';
  return '午';
}

// 华盖
export function getHuaGai(branch: Branch): Branch {
  if (['申', '子', '辰'].includes(branch)) return '辰';
  if (['寅', '午', '戌'].includes(branch)) return '戌';
  if (['亥', '卯', '未'].includes(branch)) return '未';
  return '丑';
}

// 天乙贵人
export const TIANYI_GUIREN: Record<Stem, Branch[]> = {
  甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'],
  乙: ['子', '申'], 己: ['子', '申'],
  丙: ['亥', '酉'], 丁: ['亥', '酉'],
  壬: ['卯', '巳'], 癸: ['卯', '巳'],
  辛: ['寅', '午'],
};

// 羊刃
export const YANG_REN: Record<Stem, Branch> = {
  甲: '卯', 乙: '寅', 丙: '午', 丁: '巳', 戊: '午',
  己: '巳', 庚: '酉', 辛: '申', 壬: '子', 癸: '亥',
};

// 中国主要城市经度与传统地理五行属性
export interface CityInfo {
  latitude: number;
  name: string;
  longitude: number;
  region: '北方' | '南方' | '东方' | '东南' | '西方' | '西南' | '中部' | '东北';
  element: Element;
  note: string;
}

export const CHINA_CITIES: CityInfo[] = [
  { name: '武汉', longitude: 114.30, latitude: 30.59, region: '中部', element: '土', note: '华中九省通衢，土水火交汇' },
  { name: '珠海', longitude: 113.58, latitude: 22.27, region: '南方', element: '火', note: '南海滨海暖地，火水相济' },
  { name: '北京', longitude: 116.41, latitude: 39.90, region: '北方', element: '水', note: '正北坎位帝都，水金气厚' },
  { name: '上海', longitude: 121.47, latitude: 31.23, region: '东方', element: '木', note: '正东震位入海口，木水繁盛' },
  { name: '广州', longitude: 113.26, latitude: 23.13, region: '南方', element: '火', note: '岭南离火旺地，商业生气足' },
  { name: '深圳', longitude: 114.06, latitude: 22.54, region: '南方', element: '火', note: '南海离火科创前沿，火木兼旺' },
  { name: '杭州', longitude: 120.15, latitude: 30.27, region: '东南', element: '木', note: '东南巽木雅地，木水清明' },
  { name: '南京', longitude: 118.80, latitude: 32.06, region: '东方', element: '木', note: '江东古都，木火土均衡' },
  { name: '苏州', longitude: 120.58, latitude: 31.30, region: '东方', element: '木', note: '江南水乡震木之地' },
  { name: '成都', longitude: 104.07, latitude: 30.57, region: '西南', element: '土', note: '天府坤土盆地，金土温润' },
  { name: '重庆', longitude: 106.55, latitude: 29.56, region: '西南', element: '火', note: '山城火土江水交会' },
  { name: '西安', longitude: 108.94, latitude: 34.34, region: '西方', element: '金', note: '关中兑金厚土古都' },
  { name: '天津', longitude: 117.20, latitude: 39.09, region: '北方', element: '水', note: '渤海北方坎水商埠' },
  { name: '长沙', longitude: 112.94, latitude: 28.23, region: '南方', element: '火', note: '湘江楚地，火土灵动' },
  { name: '郑州', longitude: 113.62, latitude: 34.75, region: '中部', element: '土', note: '中原厚土腹地' },
  { name: '青岛', longitude: 120.38, latitude: 36.07, region: '东方', element: '木', note: '东方黄海滨城，木水相生' },
  { name: '厦门', longitude: 118.09, latitude: 24.48, region: '东南', element: '火', note: '东南海滨暖地，木火明朗' },
  { name: '福州', longitude: 119.30, latitude: 26.07, region: '东南', element: '木', note: '闽都东南木火温润之地' },
  { name: '合肥', longitude: 117.23, latitude: 31.82, region: '东方', element: '木', note: '江淮之间，木土相承' },
  { name: '南昌', longitude: 115.86, latitude: 28.68, region: '南方', element: '火', note: '赣江水火交汇之地' },
  { name: '济南', longitude: 117.12, latitude: 36.65, region: '东方', element: '水', note: '泉城齐鲁，木水并济' },
  { name: '沈阳', longitude: 123.43, latitude: 41.80, region: '东北', element: '水', note: '东北艮水寒金重镇' },
  { name: '大连', longitude: 121.61, latitude: 38.91, region: '东北', element: '水', note: '黄渤海滨水寒之地' },
  { name: '哈尔滨', longitude: 126.53, latitude: 45.80, region: '东北', element: '水', note: '北国冰城，水寒气盛' },
  { name: '昆明', longitude: 102.83, latitude: 25.04, region: '西南', element: '木', note: '春城高原，木火温和' },
  { name: '南宁', longitude: 108.37, latitude: 22.82, region: '南方', element: '火', note: '邕城南国，木火丰茂' },
  { name: '海口', longitude: 110.20, latitude: 20.04, region: '南方', element: '火', note: '琼州极南离火海岛' },
  { name: '太原', longitude: 112.55, latitude: 37.87, region: '北方', element: '金', note: '三晋金土高原' },
  { name: '石家庄', longitude: 114.51, latitude: 38.04, region: '北方', element: '土', note: '燕赵平原，土水相接' },
  { name: '贵阳', longitude: 106.63, latitude: 26.65, region: '西南', element: '木', note: '黔中林城，木土清凉' },
  { name: '兰州', longitude: 103.83, latitude: 36.06, region: '西方', element: '金', note: '西北黄河金土之地' },
  { name: '乌鲁木齐', longitude: 87.62, latitude: 43.83, region: '西方', element: '金', note: '西域兑金燥土边城' },
  { name: '香港', longitude: 114.17, latitude: 22.32, region: '南方', element: '火', note: '香江离火南海金融港' },
  { name: '澳门', longitude: 113.54, latitude: 22.20, region: '南方', element: '火', note: '濠江滨海火水之地' },
  { name: '台北', longitude: 121.56, latitude: 25.03, region: '东南', element: '木', note: '宝岛东南巽木暖湿之地' },
];

export function findCityInfo(cityName: string): CityInfo | undefined {
  const clean = cityName.trim().replace(/市$/, '');
  if (!clean) return undefined;
  return CHINA_CITIES.find((c) => c.name === clean || clean.includes(c.name) || c.name.includes(clean));
}
