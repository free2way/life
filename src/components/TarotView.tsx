import { Compass, Layers, RotateCcw, Sparkles } from 'lucide-react';
import type { Journal } from '../engine/journal';
import { arcana, newSpread, pickCard, positions } from '../engine/tarot';

export function TarotView({journal}:{journal:Journal}) {
  const {reading,update} = journal;
  const {spread}=reading;
  const picked=spread?.picks.length ?? 0;
  return <section className="studio-panel tarot-room">
    <div className="tarot-header"><div><div className="hero-kicker"><span/>THREE-CARD SPREAD</div><h1>塔罗问事</h1>
      <p className="birth-caption">大阿卡纳二十二张 · 正位三牌阵</p></div>
      {spread && <button className="sample-link" onClick={()=>journal.start(reading.input)}><RotateCcw size={14}/>另开一问</button>}
    </div>
    {!spread ? <form className="tarot-question" onSubmit={e=>{e.preventDefault();if(reading.question.trim())update(r=>({...r,question:r.question.trim(),spread:newSpread()}));}}>
      <label>这次想探讨的问题<input required maxLength={300} value={reading.question} onChange={e=>update(r=>({...r,question:e.target.value}))} placeholder="此刻，什么事情值得再想一想？"/></label>
      <button className="calculate" disabled={!reading.question.trim()}><Layers size={16}/>洗牌并开始</button>
    </form>:<h2 className="spread-question">「{reading.question}」</h2>}
    <div className="spread-table">{positions.map((position,i)=>{
      const index=spread?.picks[i];
      const id=index===undefined?undefined:spread?.deck[index];
      const card=id===undefined?undefined:arcana[id];
      return <div className="spread-slot" key={position}><div className={'tarot-card '+(card?'revealed':'')}>
        {card?<img src={'/art/tarot/'+String(id).padStart(2,'0')+'.jpg'} alt={card[0]+'牌面'}/>:<div className="card-back"><span><Compass strokeWidth={1}/></span></div>}
        </div><span className="slot-label">{position}</span><strong>{card?.[0] ?? '待揭牌'}</strong></div>;
    })}</div>
    {spread && picked<3 && <fieldset className="choose-deck"><legend>为「{positions[picked]}」选一张牌</legend>
      <div>{spread.deck.map((_,i)=><button key={i} type="button" disabled={spread.picks.includes(i)} aria-label={'选第 '+(i+1)+' 张牌'}
        onClick={()=>update(r=>r.spread?{...r,spread:pickCard(r.spread,i)}:r)}><Sparkles size={13}/>{i+1}</button>)}</div>
    </fieldset>}
    {picked>0 && <div className="card-readings" aria-live="polite">{spread?.picks.map((index,i)=>{
      const card=arcana[spread.deck[index]];
      return <article key={index}><h3>{positions[i]} · {card[0]}</h3><p>{card[i+1]}</p></article>;
    })}</div>}
    <details className="art-credit"><summary>牌面来源</summary><p>韦特塔罗，Pamela Colman Smith 绘，1909 年。<a href="https://commons.wikimedia.org/wiki/Category:Rider-Waite_tarot_deck">查看公版图集</a> · <a href="https://github.com/metabismuth/tarot-json">图集镜像</a></p></details>
  </section>;
}
