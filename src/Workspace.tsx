import { CelestialDial } from './components/CelestialDial';
import { ChartPreview } from './components/ChartPreview';
import React, { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, BookOpen, Compass, MoonStar, Orbit, Layers, ScanFace, ScrollText } from 'lucide-react';
import { BaziReportView } from './components/BaziReportView';
import { InputPanel } from './components/InputPanel';
import { PhysiognomyModule } from './components/PhysiognomyModule';
import { SavedCase, TheoryArchiveView } from './components/TheoryArchiveView';
import { analyzeBaziChart } from './engine/analyzer';
import { calculateBaziChart } from './engine/bazi';
import { BirthInput } from './engine/types';

import { useReadingJournal, type ReadingPage } from './engine/journal';
import { beijingBirth, birthDayRange } from './engine/birthTime';
import { ReadingNotes } from './components/ReadingNotes';
import { TarotView } from './components/TarotView';
import './styles/readings.css';

const ReadingComparison = lazy(() => import('./components/ReadingComparison'));
const NatalView = lazy(() => import('./components/NatalView'));
type TabKey = 'bazi' | 'physiognomy' | 'archive' | ReadingPage;

interface WorkspaceProps {
  userId: string;
  username: string;
  demo: BirthInput;
  onLogout: () => void;
  signingOut: boolean;
}

function loadInitialCases(storageKey: string, demo: BirthInput): SavedCase[] {
  const demoChart = calculateBaziChart(demo);
  const demoReport = analyzeBaziChart(demoChart);
  const demoCase: SavedCase = {
    id: 'studio-demo',
    savedAt: '内置典范案卷',
    input: demo,
    fourPillars: demoChart.pillars.map((p) => p.ganZhi).join(' '),
    pattern: demoReport.patternName,
  };
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [demoCase];
    const parsed = JSON.parse(raw) as SavedCase[];
    const filtered = parsed.filter((c) => c.id !== 'studio-demo');
    return [demoCase, ...filtered];
  } catch {
    return [demoCase];
  }
}

export default function Workspace({userId, username, demo, onLogout, signingOut}: WorkspaceProps) {
  const storageKey = 'xuanshu_cases_v2:' + userId;
  const journal = useReadingJournal(userId, demo);
  const tabKey = 'xuanshu_page:' + userId;
  const [activeTab, setActiveTab] = useState<TabKey>(() => {
    try {
      const last = sessionStorage.getItem(tabKey);
      if (last === 'natal' || last === 'tarot') return last;
    } catch { /* start on the reading desk */ }
    return 'bazi';
  });
  const [formInput, setFormInput] = useState<BirthInput>(journal.reading.input);
  const [activeInput, setActiveInput] = useState<BirthInput>(journal.reading.input);
  const [savedCases, setSavedCases] = useState<SavedCase[]>(() => loadInitialCases(storageKey, demo));

  const [revision, setRevision] = useState(0);
  const [reportOpen, setReportOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const reportArea = useRef<HTMLDivElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const scrollTo = (el: HTMLElement | null) => el?.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    block: 'start',
  });
  const navigate = (tab: TabKey) => {
    setActiveTab(tab);
    try { sessionStorage.setItem(tabKey,tab); } catch { /* tab navigation is still available */ }
    window.scrollTo(0, 0);
  };
  const showReport = () => {
    setReportOpen(true);
    requestAnimationFrame(() => scrollTo(reportArea.current));
  };

  const report = useMemo(() => {
    if (activeInput.timeUnknown) return null;
    const chart = calculateBaziChart(beijingBirth(activeInput));
    return analyzeBaziChart(chart);
  }, [activeInput]);

  const handleCalculate = () => {
    let nextInput: BirthInput;
    try {
      if (formInput.timeUnknown) birthDayRange(formInput);
      nextInput = formInput.timeUnknown ? formInput : beijingBirth(formInput);
    } catch {
      setFeedback('请检查出生时区与当地时间。遇到夏令时重复时刻，请填当时的 UTC 偏移（如 -04:00）。');
      return;
    }
    const nextReport = formInput.timeUnknown ? null : analyzeBaziChart(calculateBaziChart(nextInput));
    if (JSON.stringify(formInput)!==JSON.stringify(journal.reading.input)) journal.start(formInput);
    setActiveInput(formInput);
    setRevision(v => v + 1);
    setFeedback(formInput.timeUnknown ? '已保存生辰，可查看日月星座。' : '命盘已更新');
    if (window.matchMedia('(max-width: 760px)').matches) {
      requestAnimationFrame(() => scrollTo(document.getElementById('chart-result')));
    }

    // 自动收录至本地案卷库
    const newCase: SavedCase = {
      id: `case-${Date.now()}`,
      savedAt: new Date().toLocaleString('zh-CN', { hour12: false }),
      input: formInput,
      fourPillars: nextReport?.chart.pillars.map((p) => p.ganZhi).join(' ') || '时刻未知',
      pattern: nextReport?.patternName || '待补出生时刻',
    };
    setSavedCases((prev) => {
      const updated = [
        prev[0], // 保留典范案卷在首条
        newCase,
        ...prev.slice(1).filter((c) => c.input.name !== formInput.name || c.fourPillars !== newCase.fourPillars),
      ].slice(0, 12);
      try {
        localStorage.setItem(storageKey, JSON.stringify(updated));
      } catch {
        // 忽略存储满异常
      }
      return updated;
    });
  };

  const handleLoadDemo = () => {
    journal.start(demo);
    setFeedback('已载入研习示例');
    setRevision(v => v + 1);
    setFormInput(demo);
    setActiveInput(demo);
    navigate('bazi');
  };

  const handleLoadCase = (input: BirthInput) => {
    journal.start(input);
    setFeedback('已调阅案卷');
    setRevision(v => v + 1);
    setFormInput(input);
    setActiveInput(input);
    navigate('bazi');
    requestAnimationFrame(() => scrollTo(workspace.current));
  };

  const handleDeleteCase = (id: string) => {
    setSavedCases((prev) => {
      const next = prev.filter((c) => c.id !== id);
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const editBirth = () => {
    navigate('bazi');
    requestAnimationFrame(() => { scrollTo(workspace.current); document.getElementById('birth-name')?.focus({preventScroll:true}); });
  };
  const explore = (page:ReadingPage) => {
    journal.update(r=>r);
    navigate(page);
  };
  const savedReadings = activeTab==='archive' ? journal.list() : [];
  const tabs = [
    {key: 'bazi', title: '四柱推演', Icon: Compass},
    {key:'natal',title:'本命星盘',Icon:Orbit},
    {key:'tarot',title:'塔罗问事',Icon:Layers},
    {key: 'physiognomy', title: '命相合参', Icon: ScanFace},
    {key: 'archive', title: '案卷典籍', Icon: BookOpen},
  ] as const;
  const lunarParts = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {month: 'long', day: 'numeric'}).formatToParts(new Date());
  const lunarMonth = lunarParts.find(part => part.type === 'month')?.value ?? '';
  const day = Number(lunarParts.find(part => part.type === 'day')?.value);
  const digits = '一二三四五六七八九十';
  const lunarDay = lunarMonth + (day === 20 ? '二十' : day === 30 ? '三十' :
    (day <= 10 ? '初' : day < 20 ? '十' : '廿') + digits[(day - 1) % 10]);
  return <div className="observatory">
    <header className="observatory-header no-print"><div className="observatory-bar">
      <button className="observatory-brand" onClick={()=>navigate('bazi')} aria-label="玄枢命理首页">
        <span className="brand-device"><Compass size={32} strokeWidth={1}/></span>
        <span><strong>玄枢命理</strong><small>XUANSHU STUDIO</small></span>
      </button>
      <nav className="observatory-nav" aria-label="主导航">{tabs.map(({key,title,Icon})=>
        <button key={key} className={key===activeTab?'selected':''} aria-current={key===activeTab?'page':undefined} onClick={()=>key==='natal'||key==='tarot'?explore(key):navigate(key)}><Icon size={16}/>{title}</button>)}</nav>
      <div className="account-tools"><div className="lunar-date"><MoonStar size={16}/> <span>农历 {lunarDay}</span></div>
        <span className="signed-name" title={username}>{username}</span>
        <button className="sample-link" onClick={onLogout} disabled={signingOut}>{signingOut ? '退出中…' : '退出登录'}</button>
      </div>
    </div></header>
    {activeTab==='bazi' && <section className="night-hero no-print">
      <div className="hero-landscape"/>
      <svg className="sky-map" viewBox="0 0 640 280" aria-hidden="true">
        <g fill="none" stroke="#dac69c" strokeWidth=".7">
          <path d="M37 106 64 87 85 91 114 64 146 69 139 98 110 93 114 64"/>
          <path d="m502 182 30 -10 8 -23 20 -8 19 13 30 -22"/>
        </g>
        {[[37,106],[64,87],[85,91],[114,64],[146,69],[139,98],[110,93],[502,182],[532,172],[540,149],[560,141],[579,154],[609,132]].map(([x,y])=><circle key={x} cx={x} cy={y} r={x%2===0?2:1.5} fill="#f3d9a8"/>)}
      </svg>
      <div className="night-interior">
        <div className="night-intro"><div className="hero-kicker"><span/>BAZI ASTROLOGY</div>
          <h1>四柱八字<span>推演</span><em>子平</em></h1>
          <p>以生辰定四柱，循干支察五行。<br/>从节气、真太阳时到大运流年，细读一纸命盘。</p>
          <div className="night-actions"><button onClick={()=>{scrollTo(workspace.current);document.getElementById('birth-name')?.focus({preventScroll:true});}}><Compass size={16}/>录入生辰<ArrowDown size={14}/></button>
            <button onClick={()=>navigate('archive')}><BookOpen size={16}/>查阅案卷<ArrowRight size={14}/></button></div>
        </div>
        <CelestialDial/>
      </div>
    </section>}
    <main className="studio-main">
      {activeTab==='bazi' && <>
        <div className="workspace-title no-print"><div><span className="section-rule"/><h2>推演工作台</h2></div><span className="workspace-en">READING DESK</span></div>
        <div className="reading-desk no-print" ref={workspace}>
          <InputPanel value={formInput} onChange={next=>{setFormInput(next);setFeedback('');}} onSubmit={handleCalculate} onLoadDemo={handleLoadDemo} feedback={feedback}/>
          <div id="chart-result" key={revision}>{report ? <ChartPreview chart={report.chart} onRead={showReport}/> :
            <section className="studio-panel reading-notes"><h2>出生时刻待补</h2><p>完整四柱需要出生时刻。也可以先从这一天的太阳、月亮星座开始。</p>
              <button className="sample-link" onClick={()=>explore('natal')}>查看日月星座 <ArrowRight size={14}/></button></section>}</div>
        </div>
        <div className="report-area" ref={reportArea} hidden={!reportOpen}>
          {report && <><BaziReportView key={revision} report={report} onGoPhysiognomy={()=>navigate('physiognomy')}/><ReadingNotes page="bazi" journal={journal} onPage={explore}/></>}
        </div>
      </>}
      {activeTab==='physiognomy' && <><div className="subpage-title"><ScanFace/><h1>命相合参</h1></div>{report ? <PhysiognomyModule baziReport={report}/> : <div className="studio-panel reading-notes"><p>请先补齐出生时刻，以生成合参所需的四柱命书。</p><button className="sample-link" onClick={editBirth}>补充出生资料</button></div>}</>}
      {activeTab==='natal' && <><Suspense fallback={<p className="session-loading">正在计算星盘…</p>}><NatalView input={activeInput} edit={editBirth} question={journal.reading.question}/></Suspense><ReadingNotes journal={journal} onPage={explore} page="natal"/></>}
      {activeTab==='tarot' && <><TarotView journal={journal}/>{journal.reading.spread?.picks.length===3 && <Suspense fallback={<p className="session-loading">整理合参资料…</p>}>
        <ReadingComparison reading={journal.reading} report={report} openReport={()=>{navigate('bazi');showReport();}}/></Suspense>}<ReadingNotes journal={journal} onPage={explore} page="tarot"/></>}
      {activeTab==='archive' && <><div className="subpage-title"><ScrollText/><h1>案卷典籍</h1></div>{savedReadings.length>0 && <section className="studio-panel combined-archive">
        <h2>合参案卷</h2>{savedReadings.map(r=><article key={r.id}><div><strong>{r.question || r.input.name+'的星盘手记'}</strong>
          <p>{r.input.name} · {new Date(r.updated).toLocaleDateString('zh-CN')}{r.spread && ' · 已揭 '+r.spread.picks.length+'/3 张'}</p>
          {r.note && <p>我的下一步 · {r.note}</p>}</div><button className="sample-link" onClick={()=>{
            journal.select(r);setActiveInput(r.input);setFormInput(r.input);setRevision(n=>n+1);setReportOpen(false);navigate(r.spread?'tarot':'natal');
          }}>调阅合参</button></article>)}</section>}<TheoryArchiveView savedCases={savedCases} onLoadCase={handleLoadCase} onDeleteCase={handleDeleteCase}/></>}
      {journal.warning && <p role="alert" className="form-error">{journal.warning}</p>}
      <footer className="studio-footer no-print"><span><Orbit size={16}/> 玄枢命理</span>传统文化研习 · 推演结果仅供参考</footer>
    </main>
  </div>;
}
