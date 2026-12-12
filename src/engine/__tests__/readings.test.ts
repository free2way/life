import { describe, expect, it } from 'vitest';
import type { BirthInput } from '../types';
import { beijingBirth, birthDayRange, birthInstant } from '../birthTime';
import { natalPoints } from '../natal';
import { newSpread, pickCard } from '../tarot';

const input: BirthInput = {
  name:'测试', gender:'male', isAlive:true, birthCity:'格林尼治', latitude:0, longitude:0,
  year:2000, month:1, day:1, hour:12, minute:0, timeZone:'UTC',
  currentYear:2026, migrations:[], useTrueSolarTime:false,
};

describe('出生资料与本命星盘', () => {
  it('J2000 时刻的太阳、月亮与赤道东方交点在正确象限', () => {
    const [sun,moon,asc]=natalPoints(input);
    expect(sun.longitude).toBeCloseTo(280.37,1);
    expect(moon.longitude).toBeCloseTo(223.32,1);
    expect(asc.longitude).toBeCloseTo(11.38,1);
  });
  it('旧案卷按固定 UTC+8 读取，海外资料换算北京时间可跨日',()=>{
    expect(birthInstant({...input,timeZone:undefined}).epochMilliseconds).toBe(Date.UTC(2000,0,1,4));
    expect(beijingBirth({...input,timeZone:'America/Los_Angeles'})).toMatchObject({day:2,hour:4});
  });
  it('按时区处理夏令时；跳过和重复时刻须澄清',()=>{
    const us={...input,year:2024,timeZone:'America/New_York'};
    expect(()=>birthInstant({...us,month:3,day:10,hour:2,minute:30})).toThrow();
    expect(()=>birthInstant({...us,month:11,day:3,hour:1,minute:30})).toThrow();
    const [start,end]=birthDayRange({...us,month:3,day:10});
    expect(end.getTime()+1-start.getTime()).toBe(23*3600000);
  });
  it('春分换座日的未知时刻显示双候选，缺纬度隐藏上升',()=>{
    const points=natalPoints({...input,year:2024,month:3,day:20,timeUnknown:true});
    expect(points.map(p=>p.key)).toEqual(['sun','moon']);
    expect(points[0]).toMatchObject({longitude:null,signs:[11,0]});
    expect(natalPoints({...input,latitude:undefined})).toHaveLength(2);
  });
});
it('整副牌无重复，相同牌位无法重复抽取，最多保留三张',()=>{
  let spread = newSpread();
  expect([...spread.deck].sort((a,b)=>a-b)).toEqual(Array.from({length:22},(_,i)=>i));
  for (const i of [0,0,12,21,5]) spread=pickCard(spread,i);
  expect(spread.picks).toEqual([0,12,21]);
});
