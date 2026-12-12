import { describe, expect, it } from 'vitest';
import { analyzeBaziChart } from '../analyzer';
import { calculateBaziChart } from '../bazi';
import { analyzeFacePhysiognomy, analyzePalmPhysiognomy, DEFAULT_FACE_TRAITS, DEFAULT_PALM_TRAITS, synthesizeBaziAndPhysiognomy } from '../physiognomy';
import { BirthInput } from '../types';

describe('传统四柱八字排盘与推演引擎核心校验', () => {
  const referenceInput: BirthInput = {
    name: '基准命例',
    formerName: '',
    gender: 'male',
    isAlive: true,
    birthCity: '武汉',
    longitude: 114.3,
    year: 1976,
    month: 9,
    day: 5,
    hour: 14,
    minute: 15,
    currentYear: 2026,
    useTrueSolarTime: true,
    migrations: [
      { id: 'm1', startAge: 22, endAge: 30, city: '珠海' },
      { id: 'm2', startAge: 30, endAge: null, city: '北京' },
    ],
  };

  it('精确校验基准命例四柱八字、节气、真太阳时与顺排大运', () => {
    const chart = calculateBaziChart(referenceInput);

    // 1. 严格按节气(白露前2天)为申月，四柱必须为 丙辰 丙申 庚申 癸未
    expect(chart.pillars.map((p) => p.ganZhi)).toEqual(['丙辰', '丙申', '庚申', '癸未']);
    expect(chart.dayMaster).toBe('庚');
    expect(chart.prevTerm.name).toBe('立秋');
    expect(chart.nextTerm.name).toBe('白露');

    // 2. 武汉真太阳时约 13:53，仍属未时
    expect(chart.solarOffsetMinutes).toBeLessThan(-15);
    expect(chart.pillars[3].branch).toBe('未');

    // 3. 阳年男顺排，起运 1977年6月，前7步大运精确核对
    expect(chart.luckDirection).toBe('顺排');
    expect(chart.startLuckYear).toBe(1977);
    expect(chart.startLuckMonth).toBe(6);
    expect(chart.dayunList.slice(0, 7).map((d) => d.ganZhi)).toEqual([
      '丁酉', '戊戌', '己亥', '庚子', '辛丑', '壬寅', '癸卯',
    ]);
  });

  it('精确校验基准命例格局喜用神、已发生校验事件与迁移呼应', () => {
    const chart = calculateBaziChart(referenceInput);
    const report = analyzeBaziChart(chart);

    expect(['身极旺', '身偏旺']).toContain(report.strengthLevel);
    expect(report.patternName).toContain('建禄格');
    expect(report.favorableElements.primary).toBe('木');
    expect(report.favorableElements.secondary).toBe('火');
    expect(report.favorableElements.unfavorable).toContain('金');
    expect(report.favorableElements.unfavorable).toContain('土');

    // 应自动捕获 1998 驿马赴珠海、2018 四库全冲或 2021 岁运并临等硬节点
    const years = report.pastEvents.map((e) => e.startYear);
    expect(years).toContain(1998);
    expect(years.some((y) => y === 2018 || y === 2021)).toBe(true);
    expect(report.pastEvents.some((e) => e.migrationMatch && e.migrationMatch.includes('珠海'))).toBe(true);
  });

  it('校验阴年男逆排与立春前跨年换年柱规则', () => {
    // 2024年2月3日（立春前一天）应仍为 癸卯年(阴年) 乙丑月
    const preLichun: BirthInput = {
      name: '测试案例',
      gender: 'male',
      isAlive: true,
      birthCity: '北京',
      longitude: 116.41,
      year: 2024,
      month: 2,
      day: 3,
      hour: 10,
      minute: 0,
      currentYear: 2026,
      useTrueSolarTime: true,
      migrations: [],
    };
    const chart = calculateBaziChart(preLichun);
    expect(chart.pillars[0].ganZhi).toBe('癸卯');
    expect(chart.pillars[1].ganZhi).toBe('乙丑');
    expect(chart.luckDirection).toBe('逆排');
    expect(chart.dayunList[0].ganZhi).toBe('甲子');
  });

  it('校验面相手相与命相合参交叉推演', () => {
    const chart = calculateBaziChart(referenceInput);
    const report = analyzeBaziChart(chart);
    const face = analyzeFacePhysiognomy(DEFAULT_FACE_TRAITS, {
      upperRatio: 32,
      middleRatio: 34,
      lowerRatio: 34,
      symmetryScore: 88,
      warmthIndex: 76,
      brightnessIndex: 78,
      hasImage: true,
    });
    const palm = analyzePalmPhysiognomy(DEFAULT_PALM_TRAITS, {
      aspectRatio: 1.26,
      detectedPalmElement: '木',
      detectedShapeName: '木形长掌',
      lineDensityScore: 72,
      edgeClarityScore: 81,
      hasLeftImage: true,
      hasRightImage: true,
    });
    const synthesis = synthesizeBaziAndPhysiognomy(report, face, palm);
    expect(synthesis.consistencyScore).toBeGreaterThanOrEqual(80);
    expect(synthesis.crossChecks.length).toBeGreaterThanOrEqual(4);
    expect(synthesis.crossChecks.some((c) => c.verdict === '相补命缺')).toBe(true);
  });
});
