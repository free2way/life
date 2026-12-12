import { CelestialDial } from './components/CelestialDial';
import { ChartPreview } from './components/ChartPreview';
import React, { useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, BookOpen, Compass, MoonStar, Orbit, ScanFace, ScrollText } from 'lucide-react';
import { BaziReportView } from './components/BaziReportView';
import { InputPanel } from './components/InputPanel';
import { PhysiognomyModule } from './components/PhysiognomyModule';
import { SavedCase, TheoryArchiveView } from './components/TheoryArchiveView';
import { analyzeBaziChart } from './engine/analyzer';
import { calculateBaziChart } from './engine/bazi';
import { BirthInput } from './engine/types';

type TabKey = 'bazi' | 'physiognomy' | 'archive';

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
  const [activeTab, setActiveTab] = useState<TabKey>('bazi');
  const [formInput, setFormInput] = useState<BirthInput>(demo);
  const [activeInput, setActiveInput] = useState<BirthInput>(demo);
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
    window.scrollTo(0, 0);
  };
  const showReport = () => {
    setReportOpen(true);
    requestAnimationFrame(() => scrollTo(reportArea.current));
  };

  const report = useMemo(() => {
    const chart = calculateBaziChart(activeInput);
    return analyzeBaziChart(chart);
  }, [activeInput]);

  const handleCalculate = () => {
    const nextChart = calculateBaziChart(formInput);
    const nextReport = analyzeBaziChart(nextChart);
    setActiveInput(formInput);
    setRevision(v => v + 1);
    setFeedback('命盘已更新');
    if (window.matchMedia('(max-width: 760px)').matches) {
      requestAnimationFrame(() => scrollTo(document.getElementById('chart-result')));
    }

    // 自动收录至本地案卷库
    const newCase: SavedCase = {
      id: `case-${Date.now()}`,
      savedAt: new Date().toLocaleString('zh-CN', { hour12: false }),
      input: formInput,
      fourPillars: nextChart.pillars.map((p) => p.ganZhi).join(' '),
      pattern: nextReport.patternName,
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
    setFeedback('已载入研习示例');
    setRevision(v => v + 1);
    setFormInput(demo);
    setActiveInput(demo);
    setActiveTab('bazi');
  };

  const handleLoadCase = (input: BirthInput) => {
    setFeedback('已调阅案卷');
    setRevision(v => v + 1);
    setFormInput(input);
    setActiveInput(input);
    setActiveTab('bazi');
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

  const tabs = [
    {key: 'bazi', title: '四柱推演', Icon: Compass},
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
        <button key={key} className={key===activeTab?'selected':''} aria-current={key===activeTab?'page':undefined} onClick={()=>navigate(key)}><Icon size={16}/>{title}</button>)}</nav>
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
          <div id="chart-result" key={revision}><ChartPreview chart={report.chart} onRead={showReport}/></div>
        </div>
        <div className="report-area" ref={reportArea} hidden={!reportOpen}>
          <BaziReportView key={revision} report={report} onGoPhysiognomy={()=>navigate('physiognomy')}/>
        </div>
      </>}
      {activeTab==='physiognomy' && <><div className="subpage-title"><ScanFace/><h1>命相合参</h1></div><PhysiognomyModule baziReport={report}/></>}
      {activeTab==='archive' && <><div className="subpage-title"><ScrollText/><h1>案卷典籍</h1></div><TheoryArchiveView savedCases={savedCases} onLoadCase={handleLoadCase} onDeleteCase={handleDeleteCase}/></>}
      <footer className="studio-footer no-print"><span><Orbit size={16}/> 玄枢命理</span>传统文化研习 · 推演结果仅供参考</footer>
    </main>
  </div>;
}
