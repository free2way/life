import { EclipticGeoMoon, MakeTime, SiderealTime, SunPosition, e_tilt } from 'astronomy-engine';
import { birthDayRange, birthInstant } from './birthTime';
import { CHINA_CITIES } from './constants';
import type { BirthInput } from './types';

export const signs = ['白羊','金牛','双子','巨蟹','狮子','处女','天秤','天蝎','射手','摩羯','水瓶','双鱼'];
export const signThemes = [
  '率先尝试，边做边找方向', '建立稳定的节奏，留意身体和资源', '交换消息，从不同角度理解事情',
  '照顾感受，为重要的关系留出空间', '主动表达，让自己的创作被看见', '厘清细节，把复杂的事拆小',
  '倾听不同立场，寻找可以协商的安排', '深入问题，确认信任和边界', '打开视野，尝试新的学习路径',
  '确定责任，把目标变成可以执行的计划', '独立观察，探索群体中的新可能', '感受氛围，给想象与同理心留白',
];
export const pointInfo = {
  sun: {name:'太阳', symbol:'☉', focus:'自我表达', prompt:'哪一种选择，最接近你愿意长期投入的事情？'},
  moon: {name:'月亮', symbol:'☽', focus:'情绪需要', prompt:'当压力出现时，怎样的环境能让你恢复平静？'},
  asc: {name:'上升', symbol:'↑', focus:'应对方式', prompt:'走进一个新环境时，你习惯怎样迈出第一步？'},
};
export type PointKey = keyof typeof pointInfo;
export interface NatalPoint { key: PointKey; longitude: number | null; signs: number[] }
const wrap = (n: number) => ((n % 360) + 360) % 360;
const rad = Math.PI / 180;

export function latitudeOf(input: BirthInput) {
  return input.latitude ?? CHINA_CITIES.find(c => c.name === input.birthCity.trim().replace(/市$/, ''))?.latitude;
}

export function risingLongitude(date: Date, latitude: number, longitude: number) {
  if (!Number.isFinite(latitude) || Math.abs(latitude) >= 90) return null;
  const theta = (SiderealTime(date) * 15 + longitude) * rad;
  const eps = e_tilt(MakeTime(date)).tobl * rad;
  const x = Math.sin(theta) * Math.cos(eps) + Math.tan(latitude * rad) * Math.sin(eps);
  const y = -Math.cos(theta);
  if (Math.hypot(x, y) < 1e-10) return null;
  const angle = Math.atan2(y, x);
  const east = -Math.sin(theta) * Math.cos(angle) + Math.cos(theta) * Math.cos(eps) * Math.sin(angle);
  return wrap(angle / rad + (east < 0 ? 180 : 0));
}

export function natalPoints(input: BirthInput): NatalPoint[] {
  const range = input.timeUnknown ? birthDayRange(input) : null;
  const first = range?.[0] ?? new Date(birthInstant(input).epochMilliseconds);
  const points: NatalPoint[] = [];
  for (const key of ['sun', 'moon'] as const) {
    const position = (date: Date) => key === 'sun' ? SunPosition(date).elon : EclipticGeoMoon(date).lon;
    const longitude = position(first);
    const start = Math.floor(wrap(longitude) / 30);
    const end = range ? Math.floor(wrap(position(range[1])) / 30) : start;
    points.push({key, longitude: range ? null : longitude, signs: start === end ? [start] : [start,end]});
  }
  const lat = latitudeOf(input);
  if (!range && lat !== undefined) {
    const asc = risingLongitude(first, lat, input.longitude);
    if (asc !== null) points.push({key:'asc',longitude:asc,signs:[Math.floor(asc / 30)]});
  }
  return points;
}
