import { useState } from 'react';
import { ArrowDownRight, Compass } from 'lucide-react';
import type { BaziChart } from '../engine/types';

export function ChartPreview({chart, onRead}: {chart: BaziChart; onRead: () => void}) {
  const [selected, setSelected] = useState(2);
  const p = chart.pillars[selected];
  return <section className="studio-panel chart-panel" aria-label="四柱命盘">
    <div className="panel-heading"><span className="panel-icon"><Compass/></span><div><h2>四柱命盘</h2><small>FOUR PILLARS</small></div>
      <span className="chart-person">{chart.input.name} · {chart.input.gender === 'male' ? '乾造' : '坤造'}</span>
    </div>
    <div className="pillar-tiles">{chart.pillars.map((pillar, i) =>
      <button key={pillar.label} className={'pillar-tile '+(selected===i?'current':'')} aria-pressed={selected===i} onClick={()=>setSelected(i)}>
        <span className="tile-name">{pillar.label}</span>
        <span className="tile-glyph" data-element={pillar.stemElement}>{pillar.stem}</span>
        <span className="tile-glyph" data-element={pillar.branchElement}>{pillar.branch}</span>
        <span className="tile-god">{pillar.tenGod}</span>
      </button>)}</div>
    <div className="pillar-reading" key={p.label} aria-live="polite">
      <span className="reading-tag">{p.label}</span><span>藏干 <b>{p.hiddenStems.map(h=>h.stem).join(' · ')}</b></span><i/><span>纳音 <b>{p.naYin}</b></span>
    </div>
    <button className="report-link" onClick={onRead}>查阅完整命书 <ArrowDownRight size={15}/></button>
  </section>;
}
