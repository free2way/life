import { useMemo, useState } from 'react';
import { Orbit, PencilLine } from 'lucide-react';
import { natalPoints, pointInfo, signs, signThemes, type PointKey } from '../engine/natal';
import { DEFAULT_ZONE } from '../engine/birthTime';
import type { BirthInput } from '../engine/types';

const polar = (degree:number,r:number) => {
  const angle=(180-degree)*Math.PI/180;
  return {x:180+r*Math.cos(angle), y:180-r*Math.sin(angle)};
};
const description = (ids:number[]) => ids.map(i=>signs[i]+'座').join(' / ');

export default function NatalView({input,edit,question}:{input:BirthInput; edit:()=>void; question:string}) {
  const points=useMemo(()=>natalPoints(input),[input]);
  const [selected,setSelected]=useState<PointKey>('sun');
  const current=points.find(p=>p.key===selected) ?? points[0];
  const info=pointInfo[current.key];
  const degrees=(longitude:number|null)=> longitude===null?'时刻待定':(Math.floor((longitude%30)*10)/10).toFixed(1)+'°';
  return <section className="studio-panel natal-layout">
    <div className="natal-wheel">
      <svg viewBox="0 0 360 360" aria-label="热带黄道十二星座轮盘">
        <circle cx="180" cy="180" r="169" className="outer-ring"/>
        {[160,137,121,91,62].map(r=><circle key={r} cx="180" cy="180" r={r}/>)}
        {Array.from({length:120},(_,i)=>{const a=polar(i*3,160),b=polar(i*3,i%10===0?122:i%5===0?151:157);return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y}/>;})}
        {signs.map((g,i)=>{const p=polar(i*30+15,148);return <text key={g} x={p.x} y={p.y} className={'wheel-sign '+(current.signs.includes(i)?'lit':'')}>{g}</text>;})}
        {points.flatMap((p,i)=>(p.longitude===null?p.signs.map(n=>n*30+15):[p.longitude]).map((v,j)=>{
          const pos=polar(v,115-i*22),outer=polar(v,135);
          return <g key={p.key+j}><line x1={pos.x} y1={pos.y} x2={outer.x} y2={outer.y}/><g className={'star-marker '+(current.key===p.key?'lit':'')} onClick={()=>setSelected(p.key)}
            role="button" aria-label={'在轮盘选择'+pointInfo[p.key].name} tabIndex={0} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setSelected(p.key);}}}>
            <circle cx={pos.x} cy={pos.y} r="12"/><text x={pos.x} y={pos.y}>{pointInfo[p.key].symbol}</text>
          </g></g>;
        }))}
        <text x="180" y="175" className="wheel-center">{info.symbol}</text><text x="180" y="205" className="wheel-caption">{info.focus}</text>
      </svg>
    </div>
    <div className="natal-reading"><div className="hero-kicker"><span/>NATAL CHART</div>
      <h1>本命星盘</h1>
      <p className="birth-caption">{input.name} · {input.birthCity} · {input.year}.{input.month}.{input.day} · {input.timeUnknown?'时间未知':[input.hour,input.minute].map(n=>String(n).padStart(2,'0')).join(':')}（{input.timeZone||DEFAULT_ZONE}）</p>
      <button className="sample-link" onClick={edit}><PencilLine size={13}/>修改出生资料</button>
      <div className="point-list">{points.map(p=><button key={p.key} aria-pressed={p.key===current.key} onClick={()=>setSelected(p.key)}>
        <span>{pointInfo[p.key].name}</span><b>{description(p.signs)}</b><small>{degrees(p.longitude)}</small></button>)}</div>
      <div className="point-detail" aria-live="polite"><h2><Orbit size={17}/>{info.name} · {info.focus}</h2>
        <p>{current.signs.map(i=>signs[i]+'座的象征主题是「'+signThemes[i]+'」').join('；')}。</p>
        <p>{question.trim() && <>回到「{question.trim()}」，</>}{info.prompt}</p>
      </div>
      {input.timeUnknown && <p className="precision-note">按出生地整日检查日月星座。跨星座时并列两种可能，轮盘仅标星座区间；上升和宫位需确切时刻。</p>}
      {!input.timeUnknown && points.length<3 && <p className="precision-note">上升点需要有效的出生地纬度与可确定的东方地平线。可在出生资料中补充纬度。</p>}
    </div>
  </section>;
}
