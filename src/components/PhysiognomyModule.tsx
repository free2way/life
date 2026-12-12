import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Hand,
  Layers,
  Lock,
  RefreshCw,
  ScanFace,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { analyzeFaceImage, analyzePalmImage } from '../engine/imageVision';
import {
  analyzeFacePhysiognomy,
  analyzePalmPhysiognomy,
  DEFAULT_FACE_TRAITS,
  DEFAULT_PALM_TRAITS,
  synthesizeBaziAndPhysiognomy,
} from '../engine/physiognomy';
import {
  BaziReport,
  FaceMarkers,
  FaceTraits,
  FaceVisionMetrics,
  PalmTraits,
  PalmVisionMetrics,
} from '../engine/types';

interface PhysiognomyModuleProps {
  baziReport: BaziReport;
}

// 生成本地演示用面相轮廓示意图 DataURL（供无照片时即时体验三停标尺与像素测算）
function generateDemoFaceDataUrl(): string {
  const c = document.createElement('canvas');
  c.width = 400;
  c.height = 460;
  const ctx = c.getContext('2d')!;
  const bg = ctx.createLinearGradient(0, 0, 0, 460);
  bg.addColorStop(0, '#2a241f');
  bg.addColorStop(1, '#1b1713');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 400, 460);

  // 温润肤色椭圆脸廓
  const faceGrad = ctx.createRadialGradient(195, 220, 20, 200, 235, 165);
  faceGrad.addColorStop(0, '#e8c4a6');
  faceGrad.addColorStop(0.7, '#d3a683');
  faceGrad.addColorStop(1, '#a97b5b');
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(200, 238, 108, 146, 0, 0, Math.PI * 2);
  ctx.fill();

  // 发际线
  ctx.fillStyle = '#241e1a';
  ctx.beginPath();
  ctx.ellipse(200, 108, 106, 46, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // 眉目鼻口（古典工笔示意）
  ctx.strokeStyle = '#382a20';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  // 双眉
  ctx.beginPath();
  ctx.moveTo(132, 198);
  ctx.quadraticCurveTo(160, 186, 184, 195);
  ctx.moveTo(216, 195);
  ctx.quadraticCurveTo(240, 186, 268, 198);
  ctx.stroke();

  // 双目
  ctx.fillStyle = '#251c16';
  ctx.beginPath();
  ctx.ellipse(158, 218, 14, 7, 0, 0, Math.PI * 2);
  ctx.ellipse(242, 218, 14, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // 鼻梁准头
  ctx.strokeStyle = '#7d553a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(200, 204);
  ctx.lineTo(197, 274);
  ctx.quadraticCurveTo(200, 286, 212, 278);
  ctx.moveTo(188, 278);
  ctx.quadraticCurveTo(194, 285, 200, 282);
  ctx.stroke();

  // 口唇
  ctx.strokeStyle = '#9c4e43';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(172, 326);
  ctx.quadraticCurveTo(200, 338, 228, 326);
  ctx.stroke();

  ctx.fillStyle = 'rgba(245, 232, 205, 0.72)';
  ctx.font = '12px serif';
  ctx.fillText('相学演示示意 · 可上传真实照片替换', 102, 438);
  return c.toDataURL('image/png');
}

// 生成本地演示用手掌掌纹图 DataURL（验证 Sobel 掌纹边缘提取与掌型长宽比）
function generateDemoPalmDataUrl(handLabel: string): string {
  const c = document.createElement('canvas');
  c.width = 400;
  c.height = 460;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1b1815';
  ctx.fillRect(0, 0, 400, 460);

  // 手掌主体
  const grad = ctx.createRadialGradient(200, 270, 20, 200, 270, 150);
  grad.addColorStop(0, '#e6bea0');
  grad.addColorStop(1, '#b88a68');
  ctx.fillStyle = grad;

  // 掌心圆角矩形
  ctx.beginPath();
  ctx.roundRect(110, 170, 180, 210, 46);
  ctx.fill();

  // 五指轮廓
  const fingers = [
    [118, 92, 28, 105],
    [154, 62, 30, 128],
    [192, 52, 30, 138],
    [230, 70, 28, 120],
    [264, 118, 24, 92],
  ];
  fingers.forEach(([x, y, w, h]) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fill();
  });

  // 三大主线 + 玉柱纹（高对比度方便 Sobel 边缘算子清晰捕捉）
  ctx.strokeStyle = '#6f472e';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  // 天纹（感情线）
  ctx.beginPath();
  ctx.moveTo(282, 224);
  ctx.quadraticCurveTo(215, 226, 148, 200);
  ctx.stroke();
  // 人纹（智慧线）
  ctx.beginPath();
  ctx.moveTo(124, 244);
  ctx.quadraticCurveTo(198, 258, 266, 282);
  ctx.stroke();
  // 地纹（生命线）
  ctx.beginPath();
  ctx.moveTo(128, 248);
  ctx.quadraticCurveTo(186, 294, 166, 368);
  ctx.stroke();
  // 玉柱纹（事业线：中段起发）
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(202, 344);
  ctx.quadraticCurveTo(205, 278, 206, 188);
  ctx.stroke();

  ctx.fillStyle = 'rgba(245, 232, 205, 0.72)';
  ctx.font = '12px serif';
  ctx.fillText(`${handLabel}演示示意 · 支持上传真实掌纹照片`, 96, 438);
  return c.toDataURL('image/png');
}

export const PhysiognomyModule: React.FC<PhysiognomyModuleProps> = ({ baziReport }) => {
  // 面相状态
  const [faceUrl, setFaceUrl] = useState<string | null>(null);
  const faceImgRef = useRef<HTMLImageElement | null>(null);
  const [markers, setMarkers] = useState<FaceMarkers>({
    hairlineY: 0.21,
    browY: 0.43,
    noseTipY: 0.63,
    chinY: 0.84,
  });
  const [faceTraits, setFaceTraits] = useState<FaceTraits>(DEFAULT_FACE_TRAITS);
  const [faceMetrics, setFaceMetrics] = useState<FaceVisionMetrics>({
    upperRatio: 33,
    middleRatio: 33,
    lowerRatio: 34,
    symmetryScore: 86,
    warmthIndex: 74,
    brightnessIndex: 76,
    hasImage: false,
  });

  // 手相状态
  const [leftPalmUrl, setLeftPalmUrl] = useState<string | null>(null);
  const [rightPalmUrl, setRightPalmUrl] = useState<string | null>(null);
  const [activePalmSide, setActivePalmSide] = useState<'left' | 'right'>('right');
  const [showEdgeOverlay, setShowEdgeOverlay] = useState<boolean>(true);
  const palmCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [palmTraits, setPalmTraits] = useState<PalmTraits>(DEFAULT_PALM_TRAITS);
  const [palmMetrics, setPalmMetrics] = useState<PalmVisionMetrics>({
    aspectRatio: 1.09,
    detectedPalmElement: '金',
    detectedShapeName: '金形方掌',
    lineDensityScore: 71,
    edgeClarityScore: 78,
    hasLeftImage: false,
    hasRightImage: false,
  });

  // 标尺变化或面相图像加载时自动重算像素指标
  useEffect(() => {
    const upper = Math.max(0.05, markers.browY - markers.hairlineY);
    const middle = Math.max(0.05, markers.noseTipY - markers.browY);
    const lower = Math.max(0.05, markers.chinY - markers.noseTipY);
    const sum = upper + middle + lower;
    const upperRatio = Math.round((upper / sum) * 100);
    const middleRatio = Math.round((middle / sum) * 100);
    const lowerRatio = Math.max(1, 100 - upperRatio - middleRatio);

    if (faceImgRef.current && faceImgRef.current.complete && faceUrl) {
      setFaceMetrics(analyzeFaceImage(faceImgRef.current, markers));
    } else {
      setFaceMetrics((prev) => ({
        ...prev,
        upperRatio,
        middleRatio,
        lowerRatio,
      }));
    }
  }, [markers, faceUrl]);

  // 手相图像或滤镜切换时重绘 Canvas + 重算 Sobel 掌纹指标
  const activePalmUrl = activePalmSide === 'left' ? leftPalmUrl : rightPalmUrl;
  useEffect(() => {
    if (!activePalmUrl) return;
    const img = new Image();
    img.onload = () => {
      const m = analyzePalmImage(img, palmCanvasRef.current, showEdgeOverlay);
      setPalmMetrics({
        ...m,
        hasLeftImage: Boolean(leftPalmUrl),
        hasRightImage: Boolean(rightPalmUrl),
      });
    };
    img.src = activePalmUrl;
  }, [activePalmUrl, showEdgeOverlay, leftPalmUrl, rightPalmUrl]);

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setter(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const loadDemoImages = () => {
    setFaceUrl(generateDemoFaceDataUrl());
    setLeftPalmUrl(generateDemoPalmDataUrl('左手·先天'));
    setRightPalmUrl(generateDemoPalmDataUrl('右手·后天'));
  };

  const faceResult = useMemo(
    () => analyzeFacePhysiognomy(faceTraits, faceMetrics),
    [faceTraits, faceMetrics]
  );
  const palmResult = useMemo(
    () => analyzePalmPhysiognomy(palmTraits, palmMetrics),
    [palmTraits, palmMetrics]
  );
  const synthesis = useMemo(
    () => synthesizeBaziAndPhysiognomy(baziReport, faceResult, palmResult),
    [baziReport, faceResult, palmResult]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* 隐私声明与演示入口 */}
      <div
        className="scroll-card"
        style={{ background: 'linear-gradient(135deg, #241f1a 0%, #322921 100%)', color: '#f5eee2' }}
      >
        <div
          className="card-pad"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#e0be7c', fontSize: 13 }}>
              <Lock size={14} /> 浏览器本地视觉运算 · 照片绝不上传云端服务器
            </div>
            <h2 className="serif" style={{ margin: '6px 0 4px', fontSize: 22, color: '#fcf7ee' }}>
              面相三停十二宫 × 手相掌纹提取 × 四柱命相合参
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: 'rgba(245,238,226,0.78)' }}>
              依《麻衣神相》《冰鉴》《神相全编》法度，将面部三停五岳与手掌掌纹特征同「{baziReport.chart.input.name}」的八字命盘交叉校核，显著提升推演准确度。
            </p>
          </div>
          <button type="button" className="btn btn-gold" onClick={loadDemoImages}>
            <Sparkles size={15} /> 载入相学演示图体验标尺与掌纹提取
          </button>
        </div>
      </div>

      {/* 1. 面相看相模块 */}
      <section className="scroll-card">
        <div className="card-pad">
          <div className="section-head">
            <h3 className="section-title">
              <ScanFace size={20} color="#a63429" />
              面相参详 · 三停标尺与十二宫精析
            </h3>
            <span className="badge badge-gold">
              面相主导五行：{faceResult.dominantElement}形 · 对称度 {faceMetrics.symmetryScore}%
            </span>
          </div>

          <div className="two-col">
            {/* 左侧：面相上传与三停标尺交互画布 */}
            <div>
              {faceUrl ? (
                <div>
                  <div className="vision-stage" style={{ aspectRatio: '4 / 4.4' }}>
                    <img
                      ref={faceImgRef}
                      src={faceUrl}
                      alt="面相分析预览"
                      onLoad={() => {
                        if (faceImgRef.current) {
                          setFaceMetrics(analyzeFaceImage(faceImgRef.current, markers));
                        }
                      }}
                    />
                    {/* 鎏金三停标尺叠加层 */}
                    {(
                      [
                        ['hairlineY', '发际线（上停起）', markers.hairlineY],
                        ['browY', '印堂眉线（中停起）', markers.browY],
                        ['noseTipY', '鼻准线（下停起）', markers.noseTipY],
                        ['chinY', '地阁下巴线', markers.chinY],
                      ] as const
                    ).map(([k, label, y]) => (
                      <div
                        key={k}
                        style={{
                          position: 'absolute',
                          left: 0,
                          right: 0,
                          top: `${y * 100}%`,
                          borderTop: '1.5px dashed rgba(232, 193, 112, 0.92)',
                          pointerEvents: 'none',
                        }}
                      >
                        <span
                          style={{
                            position: 'absolute',
                            right: 8,
                            top: -18,
                            fontSize: 11,
                            background: 'rgba(26, 22, 18, 0.78)',
                            color: '#f3d99d',
                            padding: '1px 6px',
                            borderRadius: 4,
                          }}
                        >
                          {label}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* 三停微调滑块 */}
                  <div
                    style={{
                      marginTop: 12,
                      background: '#f8f3e9',
                      border: '1px solid var(--border-hairline)',
                      borderRadius: 10,
                      padding: '12px 14px',
                      fontSize: 12,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                      <strong>校准三停参考线（贴合本人照片五官位置）</strong>
                      <label style={{ color: 'var(--accent-cinnabar)', cursor: 'pointer', fontWeight: 600 }}>
                        更换照片
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) => handleFileUpload(e, setFaceUrl)}
                        />
                      </label>
                    </div>
                    {(
                      [
                        ['hairlineY', '发际线', 0.08, 0.34],
                        ['browY', '印堂眉线', 0.28, 0.54],
                        ['noseTipY', '鼻准线', 0.48, 0.74],
                        ['chinY', '地阁线', 0.7, 0.95],
                      ] as const
                    ).map(([key, label, min, max]) => (
                      <div
                        key={key}
                        style={{ display: 'grid', gridTemplateColumns: '64px 1fr 42px', alignItems: 'center', gap: 8, marginBottom: 4 }}
                      >
                        <span>{label}</span>
                        <input
                          type="range"
                          min={min}
                          max={max}
                          step={0.01}
                          value={markers[key]}
                          onChange={(e) =>
                            setMarkers((prev) => ({ ...prev, [key]: parseFloat(e.target.value) }))
                          }
                        />
                        <span style={{ textAlign: 'right' }}>{Math.round(markers[key] * 100)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <label className="upload-zone" style={{ display: 'block' }}>
                  <Upload size={28} color="#a63429" style={{ marginBottom: 8 }} />
                  <div className="serif" style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>
                    上传正面免冠清晰面相照片
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                    自然光正脸最佳，系统将在本地自动测算三停比例、对称度与气色暖润度
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => handleFileUpload(e, setFaceUrl)}
                  />
                </label>
              )}

              {/* 三停量化条 */}
              <div className="info-box" style={{ marginTop: 14 }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                  三停比例实测（上停初年 · 中停中年 · 下停晚年）
                </div>
                <div style={{ display: 'flex', height: 14, borderRadius: 999, overflow: 'hidden', gap: 2 }}>
                  <div style={{ width: `${faceMetrics.upperRatio}%`, background: '#245273' }} />
                  <div style={{ width: `${faceMetrics.middleRatio}%`, background: '#ad8337' }} />
                  <div style={{ width: `${faceMetrics.lowerRatio}%`, background: '#2b5c50' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginTop: 6, color: 'var(--ink-secondary)' }}>
                  <span>上停 {faceMetrics.upperRatio}%</span>
                  <span>中停 {faceMetrics.middleRatio}%</span>
                  <span>下停 {faceMetrics.lowerRatio}%</span>
                </div>
                <p style={{ marginTop: 8, fontSize: 13 }}>{faceResult.sanTingVerdict}</p>
              </div>
            </div>

            {/* 右侧：面相七项相理校准与十二宫批注 */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="info-box">
                <h4>相理特征精细核准（配合照片肉眼微调更准）</h4>
                <div className="form-grid" style={{ gap: 10 }}>
                  {(
                    [
                      ['forehead', '天庭额相', ['饱满高广', '平正适中', '略窄偏低']],
                      ['yintang', '命宫印堂', ['开阔明亮', '平顺适中', '略窄带纹']],
                      ['eyes', '眼神神气', ['清澈有神', '沉稳内敛', '略显疲惫']],
                      ['nose', '财帛鼻准', ['挺直准头圆厚', '端正匀称', '略露骨或偏细']],
                      ['cheekbones', '双颧气势', ['饱满有势', '平和包肉', '偏高外露']],
                      ['jawChin', '地阁下颌', ['方圆饱满', '线条适中', '偏尖偏收']],
                      ['complexion', '当前气色', ['明润红黄', '匀净平和', '偏暗或泛燥']],
                    ] as const
                  ).map(([field, label, opts]) => (
                    <div key={field} className="col-6">
                      <label className="field-label" style={{ fontSize: 12 }}>{label}</label>
                      <select
                        className="select"
                        style={{ padding: '7px 10px', fontSize: 13 }}
                        value={faceTraits[field]}
                        onChange={(e) =>
                          setFaceTraits((prev) => ({ ...prev, [field]: e.target.value }))
                        }
                      >
                        {opts.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div className="info-box">
                <h4>十二宫核心六宫批断</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {faceResult.palaces.map((p) => (
                    <div
                      key={p.palace}
                      style={{
                        paddingBottom: 8,
                        borderBottom: '1px dashed var(--border-hairline)',
                        fontSize: 13,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                        <strong style={{ color: 'var(--ink-primary)' }}>{p.palace}</strong>
                        <span style={{ fontSize: 12, color: 'var(--accent-cinnabar)' }}>{p.feature}</span>
                      </div>
                      <div style={{ color: 'var(--ink-secondary)' }}>{p.verdict}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 手相看相模块 */}
      <section className="scroll-card">
        <div className="card-pad">
          <div className="section-head">
            <h3 className="section-title">
              <Hand size={20} color="#a63429" />
              手相观纹 · Sobel 掌纹提取与五行手型判读
            </h3>
            <span className="badge badge-jade">
              {palmResult.shapeName}（五行属{palmResult.palmElement}）
            </span>
          </div>

          <div className="two-col">
            {/* 左侧：左右手掌上传与掌纹边缘增强画布 */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8, flexWrap: 'wrap' }}>
                <div className="segmented" style={{ width: 'auto', minWidth: 210 }}>
                  <button
                    type="button"
                    className={activePalmSide === 'left' ? 'active' : ''}
                    onClick={() => setActivePalmSide('left')}
                  >
                    左手 · 先天根基 {leftPalmUrl ? '✓' : ''}
                  </button>
                  <button
                    type="button"
                    className={activePalmSide === 'right' ? 'active' : ''}
                    onClick={() => setActivePalmSide('right')}
                  >
                    右手 · 后天成就 {rightPalmUrl ? '✓' : ''}
                  </button>
                </div>

                <button
                  type="button"
                  className={`btn btn-sm ${showEdgeOverlay ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setShowEdgeOverlay((v) => !v)}
                >
                  <Layers size={14} /> {showEdgeOverlay ? '鎏金掌纹增强：开' : '鎏金掌纹增强：关'}
                </button>
              </div>

              {activePalmUrl ? (
                <div>
                  <div className="vision-stage" style={{ aspectRatio: '4 / 4.2' }}>
                    <canvas ref={palmCanvasRef} />
                  </div>
                  <div
                    style={{
                      marginTop: 10,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: 12,
                      color: 'var(--ink-muted)',
                    }}
                  >
                    <span>
                      实测掌长宽比 {palmMetrics.aspectRatio} · 纹路丰富度 {palmMetrics.lineDensityScore}% · 清晰度 {palmMetrics.edgeClarityScore}%
                    </span>
                    <label style={{ color: 'var(--accent-cinnabar)', cursor: 'pointer', fontWeight: 600 }}>
                      重新上传{activePalmSide === 'left' ? '左手' : '右手'}
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) =>
                          handleFileUpload(e, activePalmSide === 'left' ? setLeftPalmUrl : setRightPalmUrl)
                        }
                      />
                    </label>
                  </div>
                </div>
              ) : (
                <label className="upload-zone" style={{ display: 'block' }}>
                  <Upload size={28} color="#ad8337" style={{ marginBottom: 8 }} />
                  <div className="serif" style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>
                    上传{activePalmSide === 'left' ? '左手（先天）' : '右手（后天）'}掌心展开照片
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                    五指自然微张、侧光照清掌纹，系统自动执行 Sobel 掌纹高亮与五行手型判定
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) =>
                      handleFileUpload(e, activePalmSide === 'left' ? setLeftPalmUrl : setRightPalmUrl)
                    }
                  />
                </label>
              )}

              <div className="info-box" style={{ marginTop: 14 }}>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
                  <Eye size={14} style={{ verticalAlign: -2, marginRight: 6 }} />
                  左右双掌对照原则
                </div>
                <p style={{ fontSize: 13 }}>{palmResult.leftRightNote}</p>
              </div>
            </div>

            {/* 右侧：手相特征微调与纹线批断 */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="info-box">
                <h4>主线与掌丘特征校准</h4>
                <div className="form-grid" style={{ gap: 10 }}>
                  {(
                    [
                      ['palmShape', '五行手型', ['自动测算', '金形方掌', '木形长掌', '水形圆润掌', '火形尖长掌', '土形厚实掌']],
                      ['lifeLine', '生命线（地纹）', ['深长环绕有力', '平顺清晰', '中段偏浅或有岛纹']],
                      ['headLine', '智慧线（人纹）', ['深长平直务实', '微弯向下富创意', '短促敏锐果断']],
                      ['heartLine', '感情线（天纹）', ['清晰上扬重情', '平直克制重理', '支线多偏细腻']],
                      ['fateLine', '事业线（玉柱纹）', ['自下直上清晰', '中段起发大器晚成', '较浅主自由多变']],
                      ['mounts', '掌丘与气色', ['饱满红润有弹性', '紧实适中', '偏平偏薄']],
                    ] as const
                  ).map(([field, label, opts]) => (
                    <div key={field} className="col-6">
                      <label className="field-label" style={{ fontSize: 12 }}>{label}</label>
                      <select
                        className="select"
                        style={{ padding: '7px 10px', fontSize: 13 }}
                        value={palmTraits[field]}
                        onChange={(e) =>
                          setPalmTraits((prev) => ({ ...prev, [field]: e.target.value }))
                        }
                      >
                        {opts.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div className="info-box">
                <h4>掌纹结构与气脉批断</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {palmResult.lines.map((l) => (
                    <div
                      key={l.name}
                      style={{
                        paddingBottom: 8,
                        borderBottom: '1px dashed var(--border-hairline)',
                        fontSize: 13,
                      }}
                    >
                      <strong style={{ color: 'var(--ink-primary)' }}>{l.name}</strong>
                      <div style={{ color: 'var(--ink-secondary)', marginTop: 2 }}>{l.meaning}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 核心亮点：八字 × 面相 × 手相 命相合参交叉校验 */}
      <section className="scroll-card" style={{ borderColor: 'rgba(166,52,41,0.4)' }}>
        <div className="card-pad">
          <div className="section-head">
            <h3 className="section-title">
              <ShieldCheck size={22} color="#a63429" />
              命相合参 · 八字 × 面相 × 手相交叉校核报告
            </h3>
            <span className="badge badge-cinnabar" style={{ fontSize: 13, padding: '5px 12px' }}>
              <CheckCircle2 size={14} /> 综合共振置信度 {synthesis.consistencyScore}%
            </span>
          </div>

          <div className="classic-quote" style={{ marginTop: 0 }}>
            《冰鉴》云：“骨肉相称，气色相生；命以定局，相以验气。” 单论八字可知先天大势，参合面相与手相则能校准现实承接力与后天修为。
          </div>

          <p style={{ fontWeight: 600, fontSize: 15, color: 'var(--ink-primary)' }}>
            {synthesis.headline}
          </p>

          <div className="two-col" style={{ marginTop: 14 }}>
            {synthesis.crossChecks.map((item) => (
              <div
                key={item.dimension}
                className={`summary-box ${
                  item.verdict === '高度印证' || item.verdict === '相补命缺' ? 'opportunity' : 'risk'
                }`}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong className="serif" style={{ fontSize: 15 }}>
                    {item.dimension}
                  </strong>
                  <span
                    className={`badge ${
                      item.verdict === '交叉预警' ? 'badge-cinnabar' : 'badge-jade'
                    }`}
                  >
                    {item.verdict}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 8 }}>
                  <div>• 八字信号：{item.baziSignal}</div>
                  <div>• 相理信号：{item.physiognomySignal}</div>
                </div>
                <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--ink-secondary)' }}>
                  {item.detail}
                </p>
              </div>
            ))}
          </div>

          <div className="info-box" style={{ marginTop: 16 }}>
            <h4>
              <RefreshCw size={15} color="#2b5c50" /> 命相合参修正后的综合行动建议
            </h4>
            <ul className="clean-list">
              {synthesis.refinedAdvice.map((a, idx) => (
                <li key={idx}>{a}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};
