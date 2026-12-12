import React from 'react';
import { BookOpen, Clock, FolderOpen, Trash2 } from 'lucide-react';
import { BirthInput } from '../engine/types';

export interface SavedCase {
  id: string;
  savedAt: string;
  input: BirthInput;
  fourPillars: string;
  pattern: string;
}

interface TheoryArchiveViewProps {
  savedCases: SavedCase[];
  onLoadCase: (input: BirthInput) => void;
  onDeleteCase: (id: string) => void;
}

export const TheoryArchiveView: React.FC<TheoryArchiveViewProps> = ({
  savedCases,
  onLoadCase,
  onDeleteCase,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* 本地保存的推演案卷 */}
      <section className="scroll-card">
        <div className="card-pad">
          <div className="section-head">
            <h3 className="section-title">
              <FolderOpen size={20} color="#a63429" />
              命理案卷库（本地浏览器留存）
            </h3>
            <span className="badge badge-ink">共 {savedCases.length} 份案卷</span>
          </div>

          {savedCases.length === 0 ? (
            <p style={{ fontSize: 14, color: 'var(--ink-muted)' }}>
              暂无自定义保存记录，在排盘推演后系统会自动为您收录近期案卷。
            </p>
          ) : (
            <div className="two-col">
              {savedCases.map((c) => (
                <div key={c.id} className="info-box">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <strong className="serif" style={{ fontSize: 17 }}>
                        {c.input.name}（{c.input.gender === 'male' ? '乾造' : '坤造'}）
                      </strong>
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                        {c.input.year}年{c.input.month}月{c.input.day}日 {c.input.timeUnknown?'时刻未知':String(c.input.hour).padStart(2,'0')+':'+String(c.input.minute).padStart(2,'0')+'（'+(c.input.timeZone || '+08:00')+'）'} · {c.input.birthCity}
                      </div>
                    </div>
                    <span className="badge badge-cinnabar serif">{c.fourPillars}</span>
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 8 }}>
                    格局：{c.pattern}
                  </div>
                  <div
                    style={{
                      marginTop: 12,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span style={{ fontSize: 11, color: 'var(--ink-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={12} /> {c.savedAt}
                    </span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => onLoadCase(c.input)}
                      >
                        调阅推演
                      </button>
                      {c.id !== 'studio-demo' && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => onDeleteCase(c.id)}
                          aria-label="删除案卷"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 传统命理典籍与算法推演依据说明 */}
      <section className="scroll-card">
        <div className="card-pad">
          <div className="section-head">
            <h3 className="section-title">
              <BookOpen size={20} color="#a63429" />
              算法典籍溯源与排盘原理说明
            </h3>
          </div>

          <div className="two-col">
            <div className="info-box">
              <h4>一、天文节气与真太阳时校正</h4>
              <p>
                系统内置 Jean Meeus《天文算法》太阳视黄经求解模块，精确计算 1900–2100 年间十二节令（立春、惊蛰、清明、立夏、芒种、小暑、立秋、白露、寒露、立冬、大雪、小寒）交节至分钟，严格遵守“以节定月、立春换年”的传统古法。
              </p>
              <p>
                同时依据出生地经度差与太阳均时差（Equation of Time）换算真太阳时，避免跨时辰误排；日柱采用标准儒略日（JDN）六十甲子锚定，确保零误差。
              </p>
            </div>

            <div className="info-box">
              <h4>二、《子平真诠》格局与《穷通宝鉴》调候</h4>
              <p>
                月令为人元提纲，系统按《渊海子平》人元司令分野权重结合地支本/中/余藏干、通根深浅与虚透系数，量化评估日主旺衰。
              </p>
              <p>
                在扶抑用神之外，完整引入《穷通宝鉴》十天干在四季十二月的调候法则与通关病药思维（例如秋金见双杀配伤官而缺木，首取木财通水火之关、疏厚土、生官杀），避免“一见身旺就机械乱取用神”的流弊。
              </p>
            </div>

            <div className="info-box">
              <h4>三、大运顺逆与「已发生事件」反推机制</h4>
              <p>
                严格按阳年（甲丙戊庚壬）男、阴年（乙丁己辛癸）女顺排，阴年男、阳年女逆排；以出生时刻距下一/上一节令精确天数折算起运年月（3天=1年、1天=4月、1时辰=10天）。
              </p>
              <p>
                事件校验引擎逐年扫描岁运并临、四库全冲、三刑六冲、驿马动禄、配偶星合身与用神大流通，并与用户输入的人生迁居轨迹自动对齐印证。
              </p>
            </div>

            <div className="info-box">
              <h4>四、《麻衣神相》《冰鉴》命相合参原理</h4>
              <p>
                八字论“先天时空气数”，面相与手相验“当下骨肉气色与后天心性演变”。系统在浏览器本地对照片执行三停比例、左右对称度、气色暖润度及 Sobel 掌纹边缘提取，并与八字喜忌、大运曲线进行四维交叉核验，以“相补命缺”或“交叉预警”提升现实参考价值。
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
