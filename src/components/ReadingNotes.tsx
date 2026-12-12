import { ArrowRight, BookOpen } from 'lucide-react';
import type { Journal, ReadingPage } from '../engine/journal';

export function ReadingNotes({journal, onPage, page}: {
  journal: Journal; onPage:(page:ReadingPage)=>void; page:'bazi' | ReadingPage;
}) {
  const {reading,update} = journal;
  return <section className="studio-panel reading-notes no-print">
    <div className="panel-heading"><span className="panel-icon"><BookOpen/></span><div>
      <h2>{page==='bazi'?'带着问题继续探索':'合参手记'}</h2><small>READING JOURNAL</small></div></div>
    <div className="notes-fields">
      {page!=='tarot' && <label>这次想探讨的问题<input maxLength={300} value={reading.question} readOnly={!!reading.spread}
        placeholder="例如：换工作之前，我想先弄清什么？" onChange={e=>update(r=>({...r,question:e.target.value}))}/></label>}
      <label>我的下一步<textarea maxLength={3000} rows={2} placeholder="记下一件愿意尝试的小事…" value={reading.note}
        onChange={e=>update(r=>({...r,note:e.target.value}))}/></label>
    </div>
    <div className="journal-actions"><small>随当前账号保存在本机案卷</small>
      {page!=='natal' && <button className="sample-link" onClick={()=>onPage('natal')}>查看本命星盘 <ArrowRight size={14}/></button>}
      {page!=='tarot' && <button className="sample-link" onClick={()=>onPage('tarot')}>进入塔罗问事 <ArrowRight size={14}/></button>}
    </div>
  </section>;
}
