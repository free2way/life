import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Briefcase,
  Calendar,
  CheckCircle2,
  Coins,
  Compass,
  Heart,
  Home,
  Printer,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { BaziReport, Element } from '../engine/types';

interface BaziReportViewProps {
  report: BaziReport;
  onGoPhysiognomy: () => void;
}

const WX_CLASS: Record<Element, string> = {
  木: 'wx-wood',
  火: 'wx-fire',
  土: 'wx-earth',
  金: 'wx-metal',
  水: 'wx-water',
};

const WX_COLOR: Record<Element, string> = {
  木: '#2d6a4f',
  火: '#b0362b',
  土: '#94662a',
  金: '#7c6634',
  水: '#245273',
};

export const BaziReportView: React.FC<BaziReportViewProps> = ({ report, onGoPhysiognomy }) => {
  const { chart } = report;
  const currentYear = chart.input.currentYear;

  // 默认选中当前大运与当前流年
  const defaultDayunIdx = useMemo(() => {
    const idx = chart.dayunList.findIndex(
      (d) => currentYear >= d.startYear && currentYear < d.endYear
    );
    return idx >= 0 ? idx : 0;
  }, [chart.dayunList, currentYear]);

  const [selectedDyIdx, setSelectedDyIdx] = useState<number>(defaultDayunIdx);
  const activeDayun = chart.dayunList[selectedDyIdx] || chart.dayunList[0];

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const activeLiunian =
    activeDayun.liunianList.find((l) => l.year === selectedYear) || activeDayun.liunianList[0];

  // 用户校验打分状态（贴合度反馈）
  const [checks, setChecks] = useState<Record<string, 'match' | 'partial' | 'miss'>>({});

  const checkedCount = Object.keys(checks).length;
  const matchScore = useMemo(() => {
    if (checkedCount === 0) return null;
    let pts = 0;
    Object.values(checks).forEach((v) => {
      if (v === 'match') pts += 1;
      else if (v === 'partial') pts += 0.6;
    });
    return Math.round((pts / checkedCount) * 100);
  }, [checks, checkedCount]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* 1. 四柱八字命盘与历法依据 */}
      <section className="scroll-card">
        <div className="card-pad">
          <div className="section-head">
            <h2 className="section-title">
              <span className="section-num">壹</span>
              四柱八字命盘与天文历法校正
            </h2>
            <div className="no-print" style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={onGoPhysiognomy}>
                <Sparkles size={14} /> 叠加面相手相校验
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => window.print()}
              >
                <Printer size={14} /> 打印/存PDF命书
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '8px 18px',
              fontSize: 13,
              color: 'var(--ink-secondary)',
              background: '#f8f3e9',
              padding: '12px 16px',
              borderRadius: 10,
              border: '1px solid var(--border-hairline)',
            }}
          >
            <span>
              <strong>命主：</strong>
              {chart.input.name}（{chart.input.gender === 'male' ? '乾造·男' : '坤造·女'}）
            </span>
            <span>
              <strong>公历（北京时间）：</strong>
              {chart.input.year}年{chart.input.month}月{chart.input.day}日{' '}
              {String(chart.input.hour).padStart(2, '0')}:{String(chart.input.minute).padStart(2, '0')}
            </span>
            <span>
              <strong>农历参考：</strong>
              {chart.lunarDescription}
            </span>
            <span>
              <strong>真太阳时（{chart.input.birthCity}）：</strong>
              {chart.trueSolarFormatted}（校差 {chart.solarOffsetMinutes >= 0 ? '+' : ''}
              {chart.solarOffsetMinutes} 分）
            </span>
            <span>
              <strong>节气交界：</strong>
              {chart.prevTerm.name}（{chart.prevTerm.formattedBjt}）至 {chart.nextTerm.name}（
              {chart.nextTerm.formattedBjt}）
            </span>
            <span>
              <strong>人元司令：</strong>
              {chart.commanderInfo}
            </span>
            <span>
              <strong>起运规则：</strong>
              {chart.yearPolarity}年{chart.input.gender === 'male' ? '男' : '女'}
              <strong>{chart.luckDirection}</strong>，出生后约 {chart.startLuckOffset.years}年
              {chart.startLuckOffset.months}月{chart.startLuckOffset.days}天（
              <strong>
                {chart.startLuckYear}年{chart.startLuckMonth}月
              </strong>
              起运；交运前童限以月柱 {chart.childhoodLimit} 论）
            </span>
          </div>

          <div className="pillar-grid">
            {chart.pillars.map((p) => (
              <div
                key={p.label}
                className={`pillar-box ${p.label === '日柱' ? 'day-master' : ''}`}
              >
                <div className="pillar-label">
                  {p.label} · {p.palace.split(' ')[0]}
                </div>
                <div className="pillar-tengod">
                  {p.label === '日柱' ? `日主（元${chart.input.gender === 'male' ? '男' : '女'}）` : p.tenGod}
                </div>
                <div className="pillar-gz">
                  <div className={`gz-char ${WX_CLASS[p.stemElement]}`} title={`${p.stem}${p.stemElement}`}>
                    {p.stem}
                  </div>
                  <div className={`gz-char ${WX_CLASS[p.branchElement]}`} title={`${p.branch}${p.branchElement}`}>
                    {p.branch}
                  </div>
                </div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                  {p.stemPolarity}
                  {p.stemElement} / {p.branchElement} · 十二长生：<strong>{p.lifeStage}</strong>
                </div>
                <div className="canggan-list">
                  {p.hiddenStems.map((h) => (
                    <div key={`${p.label}-${h.stem}`} style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>
                        藏 {h.stem}({h.element})
                      </span>
                      <span style={{ color: 'var(--ink-muted)' }}>
                        {h.tenGod} · {h.role}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="pillar-meta">
                  <span>纳音：{p.naYin}</span>
                  <span>空亡：{p.xunKong.join('')}</span>
                </div>
              </div>
            ))}
          </div>

          {/* 原局组合与神煞 */}
          <div className="two-col" style={{ marginTop: 14 }}>
            <div className="info-box">
              <h4>原局干支组合与刑冲合拱</h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {chart.natalInteractions.length > 0 ? (
                  chart.natalInteractions.map((item) => (
                    <span key={item} className="badge badge-gold">
                      {item}
                    </span>
                  ))
                ) : (
                  <span style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                    原局地支平顺无剧烈刑冲，气势沉稳内敛。
                  </span>
                )}
              </div>
            </div>
            <div className="info-box">
              <h4>关键神煞提要</h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {chart.shenSha.slice(0, 6).map((s) => (
                  <span key={`${s.name}-${s.position}`} className="badge badge-ink" title={s.meaning}>
                    {s.name} · {s.position}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 日主强弱、格局、寒暖燥湿与喜用神 */}
      <section className="scroll-card">
        <div className="card-pad">
          <div className="section-head">
            <h2 className="section-title">
              <span className="section-num">贰</span>
              日主旺衰、命局格局与喜用神推演
            </h2>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className="badge badge-cinnabar">{report.strengthLevel}（量化分 {report.strengthScore}）</span>
              <span className="badge badge-gold">{report.patternName}</span>
            </div>
          </div>

          <div className="two-col">
            {/* 左侧：五行分布可视化与日主旺衰 */}
            <div className="info-box">
              <h4>五行力量量化分布（含月令司令与藏干权重）</h4>
              <div className="wx-bars" style={{ marginTop: 14 }}>
                {report.elementDistribution.map((el) => (
                  <div key={el.element} className="wx-bar-row">
                    <span style={{ fontWeight: 700, color: WX_COLOR[el.element] }}>
                      {el.element} · {el.status}
                    </span>
                    <div className="wx-track">
                      <div
                        className="wx-fill"
                        style={{
                          width: `${Math.min(100, el.percent * 2.1)}%`,
                          background: WX_COLOR[el.element],
                        }}
                      />
                    </div>
                    <span style={{ textAlign: 'right', color: 'var(--ink-secondary)', fontWeight: 600 }}>
                      {el.percent}%
                    </span>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px dashed var(--border-hairline)' }}>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>日主旺衰推演依据：</div>
                <ul className="clean-list">
                  {report.strengthReasoning.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* 右侧：格局、调候与喜忌结论 */}
            <div className="info-box">
              <h4>格局立论与《穷通宝鉴》调候</h4>
              <p>
                <strong>格局依据：</strong>
                {report.patternBasis}
              </p>
              <div className="classic-quote">{report.qiongTongQuote}</div>
              <p>
                <strong>寒暖燥湿分析：</strong>
                {report.climateAnalysis}
              </p>

              <div
                style={{
                  marginTop: 14,
                  display: 'grid',
                  gridTemplateColumns: '1fr',
                  gap: 10,
                }}
              >
                <div
                  style={{
                    background: 'var(--accent-jade-soft)',
                    border: '1px solid rgba(43,92,80,0.28)',
                    borderRadius: 8,
                    padding: '10px 14px',
                    fontSize: 13,
                  }}
                >
                  <strong style={{ color: 'var(--accent-jade)' }}>
                    第一用神【{report.favorableElements.primary}】 / 次喜【{report.favorableElements.secondary}】：
                  </strong>
                  <div style={{ marginTop: 4 }}>{report.favorableElements.primaryRole}</div>
                  <div style={{ marginTop: 4 }}>{report.favorableElements.secondaryRole}</div>
                  {report.favorableElements.conditional && (
                    <div style={{ marginTop: 4, color: 'var(--ink-secondary)' }}>
                      <strong>条件喜神【{report.favorableElements.conditional}】：</strong>
                      {report.favorableElements.conditionalNote}
                    </div>
                  )}
                </div>

                <div
                  style={{
                    background: 'var(--accent-cinnabar-soft)',
                    border: '1px solid rgba(166,52,41,0.25)',
                    borderRadius: 8,
                    padding: '10px 14px',
                    fontSize: 13,
                  }}
                >
                  <strong style={{ color: 'var(--accent-cinnabar)' }}>
                    主要忌神【{report.favorableElements.unfavorable.join('、')}】：
                  </strong>
                  <div style={{ marginTop: 4 }}>{report.favorableElements.unfavorableReason}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 十神配置与性格心性 */}
      <section className="scroll-card">
        <div className="card-pad">
          <div className="section-head">
            <h2 className="section-title">
              <span className="section-num">叁</span>
              十神配置、性格思维与处事风格
            </h2>
            <span className="badge badge-gold">{report.personality.coreArchetype}</span>
          </div>

          <div className="info-box" style={{ marginBottom: 16 }}>
            <h4>性格底色与十神意象</h4>
            {report.personality.traits.map((t, idx) => (
              <p key={idx}>{t}</p>
            ))}
            <p>
              <strong>思维方式：</strong>
              {report.personality.thinkingStyle}
            </p>
            <p>
              <strong>为人处事风格：</strong>
              {report.personality.interpersonalStyle}
            </p>
          </div>

          <div className="two-col">
            <div className="summary-box opportunity">
              <h4 style={{ margin: 0, color: 'var(--accent-jade)' }} className="serif">
                核心优势与成事壁垒
              </h4>
              <ul className="clean-list">
                {report.personality.strengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
            <div className="summary-box risk">
              <h4 style={{ margin: 0, color: 'var(--accent-cinnabar)' }} className="serif">
                明显短板与自省提示
              </h4>
              <ul className="clean-list">
                {report.personality.shortcomings.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 4. 人生六大核心维度 */}
      <section className="scroll-card">
        <div className="card-pad">
          <div className="section-head">
            <h2 className="section-title">
              <span className="section-num">肆</span>
              事业、财运、婚姻、家庭、子女与健康六维精析
            </h2>
          </div>

          <div className="two-col">
            {[
              { data: report.dimensions.career, icon: <Briefcase size={16} color="#a63429" /> },
              { data: report.dimensions.wealth, icon: <Coins size={16} color="#ad8337" /> },
              { data: report.dimensions.marriage, icon: <Heart size={16} color="#b45372" /> },
              { data: report.dimensions.family, icon: <Home size={16} color="#2b5c50" /> },
              { data: report.dimensions.children, icon: <Users size={16} color="#245273" /> },
              { data: report.dimensions.health, icon: <Activity size={16} color="#a63429" /> },
            ].map(({ data, icon }) => (
              <div key={data.title} className="info-box">
                <h4>
                  {icon}
                  {data.title}
                </h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                  {data.keywords.map((kw) => (
                    <span key={kw} className="badge badge-ink">
                      {kw}
                    </span>
                  ))}
                </div>
                {data.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
                <div
                  style={{
                    marginTop: 10,
                    paddingTop: 10,
                    borderTop: '1px dashed var(--border-hairline)',
                    fontSize: 13,
                    color: 'var(--accent-jade)',
                    fontWeight: 500,
                  }}
                >
                  实务建议：{data.advice}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. 交互式大运与流年走势 */}
      <section className="scroll-card">
        <div className="card-pad">
          <div className="section-head">
            <h2 className="section-title">
              <span className="section-num">伍</span>
              大运流年交互走势图谱（点击任意大运与流年查看详批）
            </h2>
            <span className="badge badge-cinnabar">
              当前 {report.currentYearAnalysis.year} {report.currentYearAnalysis.ganZhi}年（
              {report.currentYearAnalysis.dayunGanZhi}运）
            </span>
          </div>

          <div className="dayun-strip">
            {chart.dayunList.map((dy, idx) => {
              const isCurrent = currentYear >= dy.startYear && currentYear < dy.endYear;
              const isActive = idx === selectedDyIdx;
              return (
                <button
                  key={dy.index}
                  type="button"
                  className={`dayun-item ${isActive ? 'active' : ''} ${isCurrent ? 'current' : ''}`}
                  onClick={() => {
                    setSelectedDyIdx(idx);
                    setSelectedYear(
                      isCurrent ? currentYear : dy.liunianList[0]?.year || dy.startYear
                    );
                  }}
                >
                  <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                    {dy.startAgeZhou}–{dy.endAgeZhou}周岁
                  </div>
                  <div
                    className="serif"
                    style={{
                      fontSize: 22,
                      fontWeight: 700,
                      margin: '4px 0',
                      color: isActive ? 'var(--accent-cinnabar)' : 'var(--ink-primary)',
                    }}
                  >
                    {dy.ganZhi}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--ink-secondary)' }}>
                    {dy.startYear}–{dy.endYear}
                  </div>
                  <div
                    style={{
                      marginTop: 5,
                      fontSize: 11,
                      fontWeight: 600,
                      color:
                        dy.verdict === '上佳运' || dy.verdict === '偏吉运'
                          ? 'var(--accent-jade)'
                          : dy.verdict === '磨砺承压运'
                          ? 'var(--accent-cinnabar)'
                          : '#8a6623',
                    }}
                  >
                    {isCurrent ? '★ ' : ''}
                    {dy.verdict}
                  </div>
                </button>
              );
            })}
          </div>

          {/* 选中大运详析 */}
          <div className="info-box" style={{ marginTop: 14 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
                marginBottom: 8,
              }}
            >
              <h4 style={{ margin: 0 }}>
                <Compass size={16} color="#a63429" />第{activeDayun.index}步大运：【{activeDayun.ganZhi}】（
                {activeDayun.startYear}年{activeDayun.startMonth}月 – {activeDayun.endYear}年 ·{' '}
                {activeDayun.startAgeZhou}–{activeDayun.endAgeZhou}周岁）
              </h4>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <span className="badge badge-gold">{activeDayun.theme}</span>
                {activeDayun.interactions.map((i) => (
                  <span key={i} className="badge badge-ink">
                    {i}
                  </span>
                ))}
              </div>
            </div>
            <p>{activeDayun.summary}</p>

            {/* 该大运下 10 个流年网格 */}
            <div className="liunian-grid">
              {activeDayun.liunianList.map((ln) => {
                const isSel = ln.year === activeLiunian.year;
                const isNow = ln.year === currentYear;
                return (
                  <button
                    key={ln.year}
                    type="button"
                    className={`liunian-pill ${isSel ? 'selected' : ''} ${
                      isNow ? 'highlight' : ''
                    }`}
                    onClick={() => setSelectedYear(ln.year)}
                  >
                    <div style={{ fontWeight: 700, color: isNow ? 'var(--accent-cinnabar)' : 'inherit' }}>
                      {ln.year} {isNow ? '今' : ''}
                    </div>
                    <div className="serif" style={{ fontSize: 16, fontWeight: 700, margin: '2px 0' }}>
                      {ln.ganZhi}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                      {ln.ageZhou}岁 · {ln.tone}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* 选中流年明细条 */}
            <div
              style={{
                marginTop: 14,
                padding: '12px 16px',
                borderRadius: 8,
                background: '#f8f2e6',
                border: '1px solid var(--border-strong)',
                fontSize: 13,
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: 4, color: 'var(--ink-primary)' }}>
                {activeLiunian.year}年【{activeLiunian.ganZhi}】（周岁 {activeLiunian.ageZhou} / 虚岁{' '}
                {activeLiunian.ageXu} · 顺逆评分 {activeLiunian.score >= 0 ? '+' : ''}
                {activeLiunian.score} · 定级：{activeLiunian.tone}）
              </div>
              <div style={{ color: 'var(--ink-secondary)' }}>{activeLiunian.brief}</div>
              {activeLiunian.interactions.length > 0 && (
                <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {activeLiunian.interactions.map((x) => (
                    <span key={x} className="badge badge-cinnabar">
                      {x}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 当下年份专论 */}
          <div className="info-box" style={{ marginTop: 16, borderColor: 'rgba(173,131,55,0.45)' }}>
            <h4>
              <Calendar size={16} color="#ad8337" />
              当下基准年（{report.currentYearAnalysis.year} {report.currentYearAnalysis.ganZhi}年）专题研判
            </h4>
            <p>{report.currentYearAnalysis.summary}</p>
            <div className="two-col" style={{ marginTop: 10 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-jade)' }}>值得把握的发力点</div>
                <ul className="clean-list">
                  {report.currentYearAnalysis.opportunities.map((o, i) => (
                    <li key={i}>{o}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-cinnabar)' }}>务必警惕的风险点</div>
                <ul className="clean-list">
                  {report.currentYearAnalysis.cautions.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. 已发生关键事件精准校验 */}
      <section className="scroll-card">
        <div className="card-pad">
          <div className="section-head">
            <h2 className="section-title">
              <span className="section-num">陆</span>
              「已发生」关键人生事件反推校验表
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {matchScore !== null ? (
                <span className="badge badge-jade">
                  <CheckCircle2 size={13} /> 已校验 {checkedCount}/{report.pastEvents.length} 项 · 现实吻合度 {matchScore}%
                </span>
              ) : (
                <span className="badge badge-gold">可逐条点击右侧按钮自测贴合度</span>
              )}
            </div>
          </div>

          <div className="event-timeline">
            {report.pastEvents.map((ev) => {
              const status = checks[ev.id];
              return (
                <div key={ev.id} className={`event-card type-${ev.tone}`}>
                  <div>
                    <div className="serif" style={{ fontSize: 20, fontWeight: 700, color: 'var(--ink-primary)' }}>
                      {ev.yearRange}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--accent-cinnabar)', fontWeight: 600 }}>
                      {ev.ageRange}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 4 }}>
                      {ev.ganZhiTag}
                      <br />
                      {ev.dayunTag}
                    </div>
                    <div style={{ marginTop: 8 }}>
                      <span className="badge badge-ink">{ev.category}</span>
                    </div>
                  </div>

                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 12,
                        flexWrap: 'wrap',
                      }}
                    >
                      <h4 className="serif" style={{ margin: '0 0 6px', fontSize: 16 }}>
                        {ev.title}
                      </h4>
                      <div className="no-print" style={{ display: 'flex', gap: 4 }}>
                        {(
                          [
                            ['match', '贴合'],
                            ['partial', '部分'],
                            ['miss', '有出入'],
                          ] as const
                        ).map(([k, label]) => (
                          <button
                            key={k}
                            type="button"
                            className={`btn btn-sm ${status === k ? 'btn-primary' : 'btn-outline'}`}
                            style={{ padding: '3px 9px', fontSize: 12 }}
                            onClick={() => setChecks((prev) => ({ ...prev, [ev.id]: k }))}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <p style={{ margin: '0 0 6px', fontSize: 13, color: 'var(--ink-muted)' }}>
                      <strong>命理触发依据：</strong>
                      {ev.mechanism}
                    </p>
                    <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-secondary)' }}>
                      <strong>现实高概率应象：</strong>
                      {ev.manifestation}
                    </p>
                    {ev.migrationMatch && (
                      <div
                        style={{
                          marginTop: 8,
                          padding: '6px 10px',
                          borderRadius: 6,
                          background: 'var(--accent-jade-soft)',
                          color: 'var(--accent-jade)',
                          fontSize: 13,
                          fontWeight: 600,
                        }}
                      >
                        ✓ 轨迹印证：{ev.migrationMatch}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. 未来核心里程碑与终极总结 */}
      <section className="scroll-card">
        <div className="card-pad">
          <div className="section-head">
            <h2 className="section-title">
              <span className="section-num">柒</span>
              未来重要节点前瞻与命局总论
            </h2>
          </div>

          <div className="two-col" style={{ marginBottom: 18 }}>
            {report.futureMilestones.map((m, idx) => (
              <div
                key={idx}
                className={`summary-box ${m.tone === 'peak' ? 'opportunity' : m.tone === 'stress' ? 'risk' : ''}`}
              >
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>{m.period}</div>
                <h4 className="serif" style={{ margin: '4px 0 8px', fontSize: 16 }}>
                  {m.title}
                </h4>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-secondary)' }}>{m.detail}</p>
              </div>
            ))}
          </div>

          <div className="info-box" style={{ marginBottom: 16 }}>
            <h4>
              <Sparkles size={16} color="#ad8337" />
              命局核心特点总括
            </h4>
            <p style={{ fontSize: 15, color: 'var(--ink-primary)', fontWeight: 500 }}>
              {report.finalSummary.coreIdentity}
            </p>
          </div>

          <div className="summary-grid">
            <div className="summary-box risk">
              <h4 className="serif" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6, color: 'var(--accent-cinnabar)' }}>
                <ShieldAlert size={16} /> 一生最需注意的风险点
              </h4>
              <ul className="clean-list">
                {report.finalSummary.topRisks.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>

            <div className="summary-box opportunity">
              <h4 className="serif" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6, color: 'var(--accent-jade)' }}>
                <TrendingUp size={16} /> 最值得把握的发展方向
              </h4>
              <ul className="clean-list">
                {report.finalSummary.bestDirections.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </div>

            <div className="summary-box">
              <h4 className="serif" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertTriangle size={15} color="#ad8337" /> 特别关键的已过校验年份
              </h4>
              <ul className="clean-list">
                {report.finalSummary.keyPastYears.slice(0, 6).map((y, i) => (
                  <li key={i}>{y}</li>
                ))}
              </ul>
            </div>

            <div className="summary-box">
              <h4 className="serif" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Calendar size={15} color="#a63429" /> 特别关键的未来阶段
              </h4>
              <ul className="clean-list">
                {report.finalSummary.keyFutureYears.map((y, i) => (
                  <li key={i}>{y}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
