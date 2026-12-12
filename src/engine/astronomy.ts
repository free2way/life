import { SolarTermInfo } from './types';

// 标准格里高利历儒略日数 (正午 UTC)
export function gregorianToJDN(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

// 将北京时间 (UTC+8) 转为 JD (UT)
export function bjtToJD(year: number, month: number, day: number, hour: number, minute: number, second = 0): number {
  const jdn = gregorianToJDN(year, month, day);
  // jdn 对应当日 12:00 UTC，即 20:00 BJT
  const utcHours = hour - 8 + minute / 60 + second / 3600;
  return jdn - 0.5 + utcHours / 24;
}

// 将 JD (UT) 转为 Date（按北京时间各字段构造，避免宿主机本地时区偏移）
export function jdToBjtComponents(jdUt: number): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
} {
  const jdBjt = jdUt + 8 / 24 + 0.5;
  const Z = Math.floor(jdBjt);
  const F = jdBjt - Z;
  let A = Z;
  if (Z >= 2299161) {
    const alpha = Math.floor((Z - 1867216.25) / 36524.25);
    A = Z + 1 + alpha - Math.floor(alpha / 4);
  }
  const B = A + 1524;
  const C = Math.floor((B - 122.1) / 365.25);
  const D = Math.floor(365.25 * C);
  const E = Math.floor((B - D) / 30.6001);

  const day = B - D - Math.floor(30.6001 * E);
  const month = E < 14 ? E - 1 : E - 13;
  const year = month > 2 ? C - 4716 : C - 4715;

  const totalSeconds = Math.round(F * 86400);
  const hour = Math.floor(totalSeconds / 3600) % 24;
  const minute = Math.floor((totalSeconds % 3600) / 60);
  const second = totalSeconds % 60;
  return { year, month, day, hour, minute, second };
}

export function formatBjtComponents(c: {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${c.year}年${pad(c.month)}月${pad(c.day)}日 ${pad(c.hour)}:${pad(c.minute)}`;
}

// Jean Meeus《天文算法》太阳视黄经计算（误差 < 1 角分，对应节气时间误差 < 2 分钟）
export function solarApparentLongitude(jdUt: number): number {
  // 简化 ΔT 估算（1900-2100）
  const yearApprox = 2000 + (jdUt - 2451545.0) / 365.25;
  let deltaT = 65;
  if (yearApprox < 1950) deltaT = 25;
  else if (yearApprox < 2000) deltaT = 30 + (yearApprox - 1950) * 0.68;
  else if (yearApprox < 2050) deltaT = 64 + (yearApprox - 2000) * 0.4;
  else deltaT = 85;

  const jd = jdUt + deltaT / 86400.0;
  const T = (jd - 2451545.0) / 36525.0;
  const L0 = ((280.46646 + 36000.76983 * T + 0.0003032 * T * T) % 360 + 360) % 360;
  const M = ((357.52911 + 35999.05029 * T - 0.0001537 * T * T) % 360 + 360) % 360;
  const mRad = (M * Math.PI) / 180;
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(mRad) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * mRad) +
    0.000289 * Math.sin(3 * mRad);
  const trueLong = L0 + C;
  const omega = 125.04 - 1934.136 * T;
  const appLong = trueLong - 0.00569 - 0.00478 * Math.sin((omega * Math.PI) / 180);
  return ((appLong % 360) + 360) % 360;
}

// 十二节令（定八字月柱）
export const TWELVE_JIE: { name: string; longitude: number; approxMonth: number; approxDay: number }[] = [
  { name: '小寒', longitude: 285, approxMonth: 1, approxDay: 6 },
  { name: '立春', longitude: 315, approxMonth: 2, approxDay: 4 },
  { name: '惊蛰', longitude: 345, approxMonth: 3, approxDay: 6 },
  { name: '清明', longitude: 15, approxMonth: 4, approxDay: 5 },
  { name: '立夏', longitude: 45, approxMonth: 5, approxDay: 6 },
  { name: '芒种', longitude: 75, approxMonth: 6, approxDay: 6 },
  { name: '小暑', longitude: 105, approxMonth: 7, approxDay: 7 },
  { name: '立秋', longitude: 135, approxMonth: 8, approxDay: 8 },
  { name: '白露', longitude: 165, approxMonth: 9, approxDay: 8 },
  { name: '寒露', longitude: 195, approxMonth: 10, approxDay: 8 },
  { name: '立冬', longitude: 225, approxMonth: 11, approxDay: 7 },
  { name: '大雪', longitude: 255, approxMonth: 12, approxDay: 7 },
];

export function findJieMomentJD(year: number, jieIndex: number): number {
  const jie = TWELVE_JIE[jieIndex];
  const center = bjtToJD(year, jie.approxMonth, jie.approxDay, 12, 0, 0);
  let lo = center - 3.5;
  let hi = center + 3.5;
  for (let i = 0; i < 48; i++) {
    const mid = (lo + hi) / 2;
    const lon = solarApparentLongitude(mid);
    let diff = ((lon - jie.longitude + 540) % 360) - 180;
    if (diff < 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export function getSurroundingJie(jdUt: number, refYear: number): {
  prev: SolarTermInfo & { jd: number; jieIndex: number };
  next: SolarTermInfo & { jd: number; jieIndex: number };
} {
  const candidates: { jd: number; name: string; longitude: number; jieIndex: number }[] = [];
  for (const y of [refYear - 1, refYear, refYear + 1]) {
    for (let i = 0; i < 12; i++) {
      const jd = findJieMomentJD(y, i);
      candidates.push({
        jd,
        name: TWELVE_JIE[i].name,
        longitude: TWELVE_JIE[i].longitude,
        jieIndex: i,
      });
    }
  }
  candidates.sort((a, b) => a.jd - b.jd);

  let prevIdx = 0;
  for (let i = 0; i < candidates.length; i++) {
    if (candidates[i].jd <= jdUt) prevIdx = i;
    else break;
  }
  const p = candidates[prevIdx];
  const n = candidates[Math.min(prevIdx + 1, candidates.length - 1)];

  const toInfo = (item: typeof p): SolarTermInfo & { jd: number; jieIndex: number } => {
    const c = jdToBjtComponents(item.jd);
    return {
      name: item.name,
      targetLongitude: item.longitude,
      jd: item.jd,
      jieIndex: item.jieIndex,
      dateBjt: new Date(Date.UTC(c.year, c.month - 1, c.day, c.hour - 8, c.minute, c.second)),
      formattedBjt: formatBjtComponents(c),
    };
  };

  return { prev: toInfo(p), next: toInfo(n) };
}

// 均时差（分钟）近似公式（精度 < 0.5 分钟）
export function equationOfTimeMinutes(year: number, month: number, day: number): number {
  const dayOfYear =
    gregorianToJDN(year, month, day) - gregorianToJDN(year, 1, 1) + 1;
  const B = ((2 * Math.PI) / 365) * (dayOfYear - 81);
  return 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
}

// 真太阳时校正（北京时间默认基准东经 120°）
export function calcTrueSolarTime(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  longitude: number,
  enabled: boolean
): {
  components: { year: number; month: number; day: number; hour: number; minute: number; second: number };
  jdUt: number;
  offsetMinutes: number;
  formatted: string;
} {
  const bjtJd = bjtToJD(year, month, day, hour, minute, 0);
  if (!enabled) {
    const c = { year, month, day, hour, minute, second: 0 };
    return {
      components: c,
      jdUt: bjtJd,
      offsetMinutes: 0,
      formatted: formatBjtComponents(c),
    };
  }
  const lonOffset = (longitude - 120.0) * 4.0;
  const eot = equationOfTimeMinutes(year, month, day);
  const totalOffset = lonOffset + eot;
  const trueJd = bjtJd + totalOffset / 1440.0;
  const c = jdToBjtComponents(trueJd);
  return {
    components: c,
    jdUt: trueJd,
    offsetMinutes: Math.round(totalOffset * 10) / 10,
    formatted: formatBjtComponents(c),
  };
}

// 使用浏览器/Node 原生 ICU 中文农历格式化器安全获取传统农历显示
export function getLunarDescription(year: number, month: number, day: number): string {
  try {
    const dt = new Date(Date.UTC(year, month - 1, day, 4, 0, 0));
    const fmt = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'Asia/Shanghai',
    });
    const parts = fmt.formatToParts(dt);
    const yearName = parts.find((p) => (p.type as string) === 'yearName')?.value || '';
    const monthStr = parts.find((p) => p.type === 'month')?.value || '';
    const dayStr = parts.find((p) => p.type === 'day')?.value || '';
    const dayNames = [
      '', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
      '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
      '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
    ];
    const dayNum = parseInt(dayStr, 10);
    const dayCn = !Number.isNaN(dayNum) && dayNames[dayNum] ? dayNames[dayNum] : dayStr;
    return `${yearName}年${monthStr}${dayCn}`;
  } catch {
    return `${year}年公历对照`;
  }
}
