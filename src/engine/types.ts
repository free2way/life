export type Gender = 'male' | 'female';
export type Element = '木' | '火' | '土' | '金' | '水';
export type Polarity = '阳' | '阴';

export type Stem = '甲' | '乙' | '丙' | '丁' | '戊' | '己' | '庚' | '辛' | '壬' | '癸';
export type Branch = '子' | '丑' | '寅' | '卯' | '辰' | '巳' | '午' | '未' | '申' | '酉' | '戌' | '亥';

export type TenGod =
  | '日主'
  | '比肩'
  | '劫财'
  | '食神'
  | '伤官'
  | '偏财'
  | '正财'
  | '七杀'
  | '正官'
  | '偏印'
  | '正印';

export interface MigrationRecord {
  id: string;
  startAge: number;
  endAge: number | null; // null 表示至今
  city: string;
}

export interface BirthInput {
  name: string;
  formerName?: string;
  gender: Gender;
  isAlive: boolean;
  birthCity: string;
  latitude?: number;
  timeZone?: string;
  timeUnknown?: boolean;
  longitude: number; // 东经
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour: number; // 0-23
  minute: number; // 0-59
  currentYear: number;
  migrations: MigrationRecord[];
  useTrueSolarTime: boolean;
}

export interface HiddenStemInfo {
  stem: Stem;
  element: Element;
  tenGod: TenGod;
  role: '本气' | '中气' | '余气';
  weight: number;
}

export interface Pillar {
  label: '年柱' | '月柱' | '日柱' | '时柱';
  palace: string;
  stem: Stem;
  branch: Branch;
  ganZhi: string;
  stemElement: Element;
  branchElement: Element;
  stemPolarity: Polarity;
  tenGod: TenGod;
  hiddenStems: HiddenStemInfo[];
  lifeStage: string; // 十二长生
  naYin: string;
  xunKong: [Branch, Branch];
}

export interface SolarTermInfo {
  name: string;
  targetLongitude: number;
  dateBjt: Date;
  formattedBjt: string;
}

export interface LiunianItem {
  year: number;
  ageZhou: number;
  ageXu: number;
  stem: Stem;
  branch: Branch;
  ganZhi: string;
  stemElement: Element;
  branchElement: Element;
  stemTenGod: TenGod;
  branchMainTenGod: TenGod;
  dayunGanZhi: string;
  interactions: string[];
  score: number; // -100 to +100 综合流年顺逆分
  tone: '上佳' | '偏吉' | '平顺' | '波动' | '承压';
  brief: string;
}

export interface DayunItem {
  index: number; // 1..9
  stem: Stem;
  branch: Branch;
  ganZhi: string;
  stemElement: Element;
  branchElement: Element;
  stemTenGod: TenGod;
  branchMainTenGod: TenGod;
  startYear: number;
  startMonth: number;
  endYear: number;
  startAgeZhou: number;
  endAgeZhou: number;
  startAgeXu: number;
  endAgeXu: number;
  interactions: string[];
  theme: string;
  verdict: '上佳运' | '偏吉运' | '平中有变' | '磨砺承压运';
  summary: string;
  liunianList: LiunianItem[];
}

export interface BaziChart {
  input: BirthInput;
  trueSolarDate: Date;
  trueSolarFormatted: string;
  solarOffsetMinutes: number;
  lunarDescription: string;
  prevTerm: SolarTermInfo;
  nextTerm: SolarTermInfo;
  daysSinceTerm: number;
  commanderInfo: string; // 人元司令分野
  pillars: [Pillar, Pillar, Pillar, Pillar];
  dayMaster: Stem;
  dayMasterElement: Element;
  dayMasterPolarity: Polarity;
  yearPolarity: Polarity;
  luckDirection: '顺排' | '逆排';
  startLuckOffset: { years: number; months: number; days: number };
  startLuckYear: number;
  startLuckMonth: number;
  childhoodLimit: string;
  dayunList: DayunItem[];
  shenSha: { name: string; position: string; meaning: string }[];
  natalInteractions: string[];
}

export interface ElementStrength {
  element: Element;
  score: number;
  percent: number;
  countStems: number;
  countBranches: number;
  status: '极旺' | '偏旺' | '中和' | '偏弱' | '极弱';
}

export interface PastEventPrediction {
  id: string;
  yearRange: string;
  startYear: number;
  ageRange: string;
  ganZhiTag: string;
  dayunTag: string;
  category: '迁移变动' | '学业转折' | '婚恋成家' | '事业跃升' | '高压考验' | '财务波动' | '破冰回暖';
  tone: 'peak' | 'stress' | 'move' | 'marriage' | 'neutral';
  title: string;
  mechanism: string; // 命理触发依据
  manifestation: string; // 现实高概率应象
  migrationMatch?: string; // 与用户输入迁移记录的吻合说明
}

export interface DimensionReport {
  title: string;
  keywords: string[];
  paragraphs: string[];
  advice: string;
}

export interface BaziReport {
  chart: BaziChart;
  strengthLevel: '身极旺' | '身偏旺' | '中和偏旺' | '中和偏弱' | '身偏弱' | '身极弱';
  strengthScore: number; // 0-100, 50为中和
  strengthReasoning: string[];
  elementDistribution: ElementStrength[];
  patternName: string;
  patternBasis: string;
  qiongTongQuote: string;
  climateAnalysis: string;
  favorableElements: {
    primary: Element;
    primaryRole: string;
    secondary: Element;
    secondaryRole: string;
    conditional?: Element;
    conditionalNote?: string;
    unfavorable: Element[];
    unfavorableReason: string;
  };
  personality: {
    coreArchetype: string;
    traits: string[];
    thinkingStyle: string;
    interpersonalStyle: string;
    strengths: string[];
    shortcomings: string[];
  };
  dimensions: {
    career: DimensionReport;
    wealth: DimensionReport;
    marriage: DimensionReport;
    family: DimensionReport;
    children: DimensionReport;
    health: DimensionReport;
  };
  currentYearAnalysis: {
    year: number;
    ganZhi: string;
    ageZhou: number;
    ageXu: number;
    dayunGanZhi: string;
    summary: string;
    opportunities: string[];
    cautions: string[];
  };
  pastEvents: PastEventPrediction[];
  futureMilestones: {
    period: string;
    title: string;
    detail: string;
    tone: 'peak' | 'stress' | 'neutral';
  }[];
  finalSummary: {
    coreIdentity: string;
    topRisks: string[];
    bestDirections: string[];
    keyPastYears: string[];
    keyFutureYears: string[];
  };
}

// 面相与手相模型
export interface FaceMarkers {
  hairlineY: number; // 0..1
  browY: number; // 0..1
  noseTipY: number; // 0..1
  chinY: number; // 0..1
}

export interface FaceTraits {
  forehead: '饱满高广' | '平正适中' | '略窄偏低';
  yintang: '开阔明亮' | '平顺适中' | '略窄带纹';
  eyes: '清澈有神' | '沉稳内敛' | '略显疲惫';
  nose: '挺直准头圆厚' | '端正匀称' | '略露骨或偏细';
  cheekbones: '饱满有势' | '平和包肉' | '偏高外露';
  jawChin: '方圆饱满' | '线条适中' | '偏尖偏收';
  complexion: '明润红黄' | '匀净平和' | '偏暗或泛燥';
}

export interface FaceVisionMetrics {
  upperRatio: number; // 上停占比 %
  middleRatio: number; // 中停占比 %
  lowerRatio: number; // 下停占比 %
  symmetryScore: number; // 0-100
  warmthIndex: number; // 气色暖润度 0-100
  brightnessIndex: number; // 明亮度 0-100
  hasImage: boolean;
}

export interface FaceAnalysisResult {
  dominantElement: Element;
  sanTingVerdict: string;
  palaces: {
    palace: string;
    feature: string;
    verdict: string;
  }[];
  summary: string;
  metrics: FaceVisionMetrics;
}

export interface PalmTraits {
  palmShape: '自动测算' | '金形方掌' | '木形长掌' | '水形圆润掌' | '火形尖长掌' | '土形厚实掌';
  lifeLine: '深长环绕有力' | '平顺清晰' | '中段偏浅或有岛纹';
  headLine: '深长平直务实' | '微弯向下富创意' | '短促敏锐果断';
  heartLine: '清晰上扬重情' | '平直克制重理' | '支线多偏细腻';
  fateLine: '自下直上清晰' | '中段起发大器晚成' | '较浅主自由多变';
  mounts: '饱满红润有弹性' | '紧实适中' | '偏平偏薄';
}

export interface PalmVisionMetrics {
  aspectRatio: number; // 掌长/掌宽比
  detectedPalmElement: Element;
  detectedShapeName: string;
  lineDensityScore: number; // 0-100 掌纹丰富度
  edgeClarityScore: number; // 0-100 主纹清晰度
  hasLeftImage: boolean;
  hasRightImage: boolean;
}

export interface PalmAnalysisResult {
  palmElement: Element;
  shapeName: string;
  lines: {
    name: string;
    meaning: string;
  }[];
  leftRightNote: string;
  summary: string;
  metrics: PalmVisionMetrics;
}

export interface CombinedSynthesis {
  consistencyScore: number; // 0-100 命相共振契合度
  headline: string;
  crossChecks: {
    dimension: string;
    baziSignal: string;
    physiognomySignal: string;
    verdict: '高度印证' | '相补命缺' | '交叉预警';
    detail: string;
  }[];
  refinedAdvice: string[];
}
