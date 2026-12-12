import { useMemo } from 'react';
import { natalPoints, signs, signThemes } from '../engine/natal';
import { arcana } from '../engine/tarot';
import type { Reading } from '../engine/journal';
import type { BaziReport } from '../engine/types';

export default function ReadingComparison({reading, report, openReport}: {
  reading:Reading; report:BaziReport | null; openReport:()=>void;
}) {
  const [sun,moon] = useMemo(()=>natalPoints(reading.input),[reading.input]);
  const nameOf = (indices: number[])=>indices.map(i=>signs[i]+'座').join(' / ');
  const {spread}=reading;
  if (!spread || spread.picks.length!==3) return null;
  const actionCard=arcana[spread.deck[spread.picks[2]]];
  return <section className="studio-panel comparison">
    <h2>围绕这一问，三种参照</h2><p className="comparison-question">{reading.question}</p>
    <dl><div><dt>四柱 · 阶段</dt><dd>{report ? <>{reading.input.currentYear} 年 · {report.currentYearAnalysis.ganZhi}流年。{report.currentYearAnalysis.summary}
      <button className="report-link" onClick={openReport}>回看这份八字命书 ↗</button></> : '出生时刻待补，暂留空。'}</dd></div>
      <div><dt>星盘 · 习惯</dt><dd>太阳在{nameOf(sun.signs)}，可从「{sun.signs.map(n=>signThemes[n]).join('」或「')}」观察自己的表达方式。月亮在{nameOf(moon.signs)}，可以留意自己需要怎样的支持。</dd></div>
      <div><dt>塔罗 · 行动</dt><dd>下一步翻到了「{actionCard[0]}」。{actionCard[3]}</dd></div></dl>
  </section>;
}
