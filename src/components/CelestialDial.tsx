import { useRef } from 'react';

const branches = [...'子丑寅卯辰巳午未申酉戌亥'];
const trigrams = [...'坎艮震巽离坤兑乾'];
const mountains = [...'子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬'];
const signs = ['010', '100', '001', '110', '101', '000', '011', '111'];

export function CelestialDial() {
  const dial = useRef<HTMLDivElement>(null);
  return (
    <div className="dial-scene" aria-hidden="true" ref={dial}
      onPointerMove={(e) => {
        if (e.pointerType === 'touch') return;
        const box = e.currentTarget.getBoundingClientRect();
        dial.current?.style.setProperty('--turn', ((e.clientX - box.left) / box.width * 14 - 7) + 'deg');
      }}
      onPointerLeave={() => dial.current?.style.removeProperty('--turn')}>
      <svg viewBox="-175 -175 350 350" className="celestial-dial">
        <defs>
          <linearGradient id="dial-metal" x1="0" x2="1" y1="0" y2="1">
            <stop stopColor="#997540"/><stop offset=".33" stopColor="#e9ce8d"/>
            <stop offset=".57" stopColor="#b99b62"/><stop offset="1" stopColor="#81663a"/>
          </linearGradient>
          <radialGradient id="dial-face"><stop stopColor="#21333a"/><stop offset="1" stopColor="#101a22"/></radialGradient>
        </defs>
        <circle r="149" fill="url(#dial-face)" opacity=".91"/>
        <g fill="none" stroke="url(#dial-metal)">
          {[150,147,138,121,118,94,91,67,63,38,34].map((r,i) => <circle key={r} r={r} strokeWidth={i===0||i===5?1.8:.65}/>)}
          <circle r="156" strokeDasharray="1 5" opacity=".7"/>
        </g>
        <g className="dial-ring">
          {Array.from({length:120},(_,i)=><path key={i} d={i%5===0?'M0 -139v7':'M0 -139v3.4'} transform={`rotate(${i*3})`} stroke="#ccac74" strokeWidth={i%5===0?1:.6}/>)}
          {mountains.map((letter,i)=><g key={letter} transform={`rotate(${i*15})`}>
            <text y="-123" className="dial-tiny">{letter}</text><path d="M0 -138v16" transform="rotate(7.5)" stroke="#a88d59" strokeWidth=".55"/>
          </g>)}
          {branches.map((letter,i)=><g key={letter} transform={`rotate(${i*30})`}>
            <text y="-100" className="dial-branch">{letter}</text><path d="M0 -118v24" transform="rotate(15)" stroke="#bca06e" strokeWidth=".65"/>
          </g>)}
        </g>
        {trigrams.map((letter,i)=><g key={letter} transform={`rotate(${i*45})`}>
          <path d="M0 -91v52" transform="rotate(22.5)" stroke="#ac8d59" strokeWidth=".7"/>
          {Array.from(signs[i],(bit,j)=><path key={j} d={bit==='1'?'M-10 0h20':'M-10 0h8m4 0h8'} stroke="#d7bb80" strokeWidth="2.6" transform={`translate(0 ${-84+j*4.8})`}/>)}
          <text y="-44" className="dial-gua">{letter}</text>
        </g>)}
        <g transform="rotate(-24)">
          <circle r="27" fill="#19242b" stroke="#dac089" strokeWidth="1.2"/>
          <path d="M0 -27a27 27 0 0 1 0 54a13.5 13.5 0 0 1 0 -27a13.5 13.5 0 0 0 0 -27" fill="url(#dial-metal)"/>
          <circle cy="-13.5" r="3.4" fill="#dbc28d"/><circle cy="13.5" r="3.4" fill="#18242c"/>
        </g>
        {['北','东','南','西'].map((d,i)=><g key={d} transform={`rotate(${i*90})`}><path d="M0 -153l-2 -4h4z" fill="#c7ab73"/><text y="-162" className="dial-tiny">{d}</text></g>)}
      </svg>
    </div>
  );
}
