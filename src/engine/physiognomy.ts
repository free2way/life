import { CONTROLS, GENERATED_BY, GENERATES } from './constants';
import {
  BaziReport,
  CombinedSynthesis,
  Element,
  FaceAnalysisResult,
  FaceTraits,
  FaceVisionMetrics,
  PalmAnalysisResult,
  PalmTraits,
  PalmVisionMetrics,
} from './types';

export const DEFAULT_FACE_TRAITS: FaceTraits = {
  forehead: '平正适中',
  yintang: '开阔明亮',
  eyes: '清澈有神',
  nose: '挺直准头圆厚',
  cheekbones: '饱满有势',
  jawChin: '方圆饱满',
  complexion: '匀净平和',
};

export const DEFAULT_PALM_TRAITS: PalmTraits = {
  palmShape: '自动测算',
  lifeLine: '深长环绕有力',
  headLine: '深长平直务实',
  heartLine: '平直克制重理',
  fateLine: '中段起发大器晚成',
  mounts: '紧实适中',
};

// 1. 面相推演（《麻衣神相》《冰鉴》三停五岳十二宫）
export function analyzeFacePhysiognomy(
  traits: FaceTraits,
  metrics: FaceVisionMetrics
): FaceAnalysisResult {
  const { upperRatio, middleRatio, lowerRatio, symmetryScore, warmthIndex } = metrics;

  // 判定面相主导五行
  let dominantElement: Element = '金';
  if (traits.jawChin === '方圆饱满' && traits.cheekbones === '饱满有势') {
    dominantElement = traits.nose === '挺直准头圆厚' ? '土' : '金';
  } else if (traits.forehead === '饱满高广' && traits.eyes === '清澈有神') {
    dominantElement = '木';
  } else if (traits.jawChin === '偏尖偏收' && traits.cheekbones === '偏高外露') {
    dominantElement = '火';
  } else if (traits.complexion === '明润红黄' && traits.cheekbones === '平和包肉') {
    dominantElement = '水';
  }

  // 三停均衡度判断
  const maxR = Math.max(upperRatio, middleRatio, lowerRatio);
  const minR = Math.min(upperRatio, middleRatio, lowerRatio);
  let sanTingVerdict = '';
  if (maxR - minR <= 8) {
    sanTingVerdict = `三停比例（上停 ${upperRatio}% · 中停 ${middleRatio}% · 下停 ${lowerRatio}%）极为匀称，合《麻衣神相》“三停平等，富贵荣显、一生少大起大落”之旨。`;
  } else if (lowerRatio >= upperRatio && lowerRatio >= 34) {
    sanTingVerdict = `下停占比突出（上 ${upperRatio}% · 中 ${middleRatio}% · 下 ${lowerRatio}%），地阁承托有力，属典型的“后劲深厚、晚年福禄渐丰、越老越稳”之相。`;
  } else if (middleRatio >= upperRatio && middleRatio >= lowerRatio) {
    sanTingVerdict = `中停（31–50岁）舒展有力（上 ${upperRatio}% · 中 ${middleRatio}% · 下 ${lowerRatio}%），主中年事业攻坚能力、执行魄力与个人主见极强。`;
  } else {
    sanTingVerdict = `上停（早年）偏长开阔（上 ${upperRatio}% · 中 ${middleRatio}% · 下 ${lowerRatio}%），主早年悟性高、重思考规划，中晚年须更注重实务落地与健康蓄养。`;
  }

  const palaces: FaceAnalysisResult['palaces'] = [
    {
      palace: '命宫（印堂）',
      feature: `${traits.yintang} · 图像对称度 ${symmetryScore}%`,
      verdict:
        traits.yintang === '开阔明亮'
          ? '印堂宽舒如镜，主胸怀格局较大、遇事能想得开，贵人缘佳，遇波折易得转圜。'
          : traits.yintang === '平顺适中'
          ? '印堂平正安稳，心态偏理性克制，重大抉择时倾向谋定而后动。'
          : '印堂偏窄或易生悬针/川字纹，主思虑较深、责任心过重，遇压力容易眉头紧锁自我内耗。',
    },
    {
      palace: '官禄宫（天庭额相）',
      feature: traits.forehead,
      verdict:
        traits.forehead === '饱满高广'
          ? '天庭饱满，早年思维敏捷、分析力强，利专业深造、管理职位与长远战略眼光。'
          : traits.forehead === '平正适中'
          ? '额相端稳，靠扎实积累与实务能力进阶，不浮躁、重根基。'
          : '额相略收，早年多靠实战磨砺自力更生，不宜过早依赖纯体制顺风，中晚年反凭经验取胜。',
    },
    {
      palace: '财帛宫（鼻梁准头）',
      feature: traits.nose,
      verdict:
        traits.nose === '挺直准头圆厚'
          ? '鼻直准圆，守财聚财能力佳，正财稳固，中年以后资产沉淀力显著。'
          : traits.nose === '端正匀称'
          ? '鼻相端直，求财讲原则重信用，靠专业口碑持续积累，忌投机冒进。'
          : '鼻梁略露骨或偏细，主性格耿直挑剔，财来财去偏快，须强化风控与储蓄习惯。',
    },
    {
      palace: '权力与人际（双颧）',
      feature: traits.cheekbones,
      verdict:
        traits.cheekbones === '饱满有势'
          ? '颧柄有力且包肉，主掌权扛事、带团队有威信，能经受大风浪。'
          : traits.cheekbones === '平和包肉'
          ? '颧相温和内敛，处事留有余地，重长久合作与人情口碑。'
          : '颧骨外露偏高，竞争意识与掌控欲较强，职场宜防锋芒过露引发同侪嫉妒。',
    },
    {
      palace: '精神气格（眉眼与气色）',
      feature: `${traits.eyes} · ${traits.complexion}（暖润度 ${warmthIndex}）`,
      verdict:
        traits.eyes === '清澈有神'
          ? '《冰鉴》云“一身精神，具乎两目”。眼神清正定静，主决断力强、洞察人心透彻，运势向上。'
          : traits.eyes === '沉稳内敛'
          ? '眼神深沉不浮，善于隐藏底牌与长线布局，城府与定力兼具。'
          : '眼下或眼神略显倦意，提示近期思虑操劳过度、睡眠不足，宜先调养气血再谋大事。',
    },
    {
      palace: '地阁奴仆宫（下颌下巴）',
      feature: traits.jawChin,
      verdict:
        traits.jawChin === '方圆饱满'
          ? '地阁方圆承托有力，主晚年根基厚实、不动产与家底稳健，下属与晚辈助力佳。'
          : traits.jawChin === '线条适中'
          ? '下颌线条匀净，晚年生活安稳自立，重品质与精神自在。'
          : '下颌偏尖收，精力敏锐灵活但晚年蓄势略薄，须在中年盛期提前做好稳健养老与资产配置。',
    },
  ];

  const summary = `综合《麻衣神相》与《冰鉴》观之，面相形格偏【${dominantElement}形】气质，左右对称度 ${symmetryScore}%，气色暖润指数 ${warmthIndex}。${sanTingVerdict}`;

  return {
    dominantElement,
    sanTingVerdict,
    palaces,
    summary,
    metrics,
  };
}

// 2. 手相推演（五行手型 + 三大主线 + 玉柱纹）
export function analyzePalmPhysiognomy(
  traits: PalmTraits,
  metrics: PalmVisionMetrics
): PalmAnalysisResult {
  const shapeToElement: Record<string, Element> = {
    金形方掌: '金',
    木形长掌: '木',
    水形圆润掌: '水',
    火形尖长掌: '火',
    土形厚实掌: '土',
  };

  const shapeName =
    traits.palmShape === '自动测算' ? metrics.detectedShapeName : traits.palmShape;
  const palmElement: Element = shapeToElement[shapeName] || metrics.detectedPalmElement;

  const shapeDesc: Record<Element, string> = {
    金: '金形方掌：掌方指正、棱角利落，主逻辑严密、原则性强、执行干脆果决，讲义气而重实际。',
    木: '木形长掌：掌修指长、骨节清秀，主思维深邃、重理想与专业钻研，极利策划、科研、文化与管理。',
    水: '水形圆润掌：掌润肉柔、灵活通变，主情商敏锐、善整合人脉与商业流通，适应力极强。',
    火: '火形尖长掌：掌长灵动、精力充沛，主行动力猛、富有感染力与创新魄力，然须防急躁。',
    土: '土形厚实掌：掌厚敦实、耐力出众，主务实可靠、抗压承重、大器稳成。',
  };

  const lines = [
    {
      name: `五行手型（${shapeName}）`,
      meaning: `${shapeDesc[palmElement]}（实测掌长宽比 ${metrics.aspectRatio}，掌纹清晰度 ${metrics.edgeClarityScore}%）`,
    },
    {
      name: `生命线 / 地纹（${traits.lifeLine}）`,
      meaning:
        traits.lifeLine === '深长环绕有力'
          ? '地纹弧度宽阔深秀，主先天元气足、抗压耐力强，即便历经高压阶段亦能迅速恢复。'
          : traits.lifeLine === '平顺清晰'
          ? '地纹平稳顺畅，生活节律规整，注重日常养生即可保长久精力充沛。'
          : '地纹中段偏浅或见杂纹干扰，提示中年阶段曾有高强度透支或健康预警，须严守体检与作息规律。',
    },
    {
      name: `智慧线 / 人纹（${traits.headLine}）`,
      meaning:
        traits.headLine === '深长平直务实'
          ? '人纹平直修长，理性逻辑与现实把控力极强，适合商业操盘、工程架构、风控管理等硬核领域。'
          : traits.headLine === '微弯向下富创意'
          ? '人纹微垂向月丘，兼具理性与想象力，善洞察人心、策划创意与跨界整合。'
          : '人纹干脆利落，反应迅捷、拍板果断，忌在复杂长周期项目上过于急躁。',
    },
    {
      name: `感情线 / 天纹（${traits.heartLine}）`,
      meaning:
        traits.heartLine === '清晰上扬重情'
          ? '天纹清朗上扬，重承诺重情感投入，对家庭与亲密关系有高度责任感。'
          : traits.heartLine === '平直克制重理'
          ? '天纹平直，感情上偏克制务实，不善甜言蜜语而重实际担当，宜主动增加温情沟通。'
          : '天纹支线偏多，内心其实细腻敏感，易因家庭琐事或伴侣情绪产生心理波澜。',
    },
    {
      name: `事业线 / 玉柱纹（${traits.fateLine}）`,
      meaning:
        traits.fateLine === '自下直上清晰'
          ? '玉柱纹通贯中宫直指土星丘，主一生事业主线明确、自力更生、凭专业持续晋升。'
          : traits.fateLine === '中段起发大器晚成'
          ? '玉柱纹由掌心明堂起势向上渐深，正是标准“早年摸索蓄势、中晚年破局成器”的典型手相印证！'
          : '玉柱纹偏轻灵活，主职业路径自由多变、不受单一框架束缚，适合顾问、跨界或多元变现。',
    },
  ];

  const leftRightNote =
    metrics.hasLeftImage && metrics.hasRightImage
      ? '已同时采集左右双掌：传统相法“以左观先天根基与早中年格局，以右观后天修为与中晚年成就”，双掌参合可显著提升趋势判定准确度。'
      : metrics.hasLeftImage || metrics.hasRightImage
      ? '当前已采集单掌影像（建议补齐左右双掌对照，以精准核验先天定数与后天改运幅度）。'
      : '当前基于传统相理特征评估；上传清晰自然光掌纹照片后，系统将自动提取 Sobel 掌纹线条与精确长宽比。';

  const summary = `手相定为【${shapeName}（五行属${palmElement}）】，掌丘【${traits.mounts}】，掌纹丰富度 ${metrics.lineDensityScore}%。${
    traits.fateLine === '中段起发大器晚成'
      ? '整体掌势呈现先沉后扬、后发制人的成器格局。'
      : '整体纹路结构清晰，行动力与理性自控力兼具。'
  }`;

  return {
    palmElement,
    shapeName,
    lines,
    leftRightNote,
    summary,
    metrics,
  };
}

// 3. 八字 × 面相 × 手相 命相合参交叉校验引擎
export function synthesizeBaziAndPhysiognomy(
  bazi: BaziReport,
  face: FaceAnalysisResult,
  palm: PalmAnalysisResult
): CombinedSynthesis {
  const crossChecks: CombinedSynthesis['crossChecks'] = [];
  let score = 74;

  const favPrimary = bazi.favorableElements.primary;
  const favSecondary = bazi.favorableElements.secondary;
  const dmEl = bazi.chart.dayMasterElement;
  const currentYear = bazi.chart.input.currentYear;
  const hasStrongLateLuck = bazi.chart.dayunList.some(
    (d) => d.startYear >= currentYear && (d.verdict === '上佳运' || d.verdict === '偏吉运')
  );

  // 交叉点 1：大运曲线 × 三停与玉柱纹
  const latePhysGood =
    face.metrics.lowerRatio >= 32 ||
    face.palaces.find((p) => p.palace.includes('地阁'))?.feature === '方圆饱满' ||
    palm.lines.some((l) => l.name.includes('大器晚成') || l.name.includes('自下直上清晰'));

  if (hasStrongLateLuck && latePhysGood) {
    score += 12;
    crossChecks.push({
      dimension: '人生运势曲线 × 三停/玉柱纹',
      baziSignal: '八字后运切入核心用神，呈现明显的中晚年发力与大器晚成趋势',
      physiognomySignal: `面相下停占比 ${face.metrics.lowerRatio}%、地阁承托佳，且手相事业纹后劲充足`,
      verdict: '高度印证',
      detail: '命理大运与相理三停高度同频共振！说明中晚年的事业跃升与资产积累不仅有“天时大运”推动，更有自身心性格局与承载力托底，成事置信度显著提高。',
    });
  } else if (hasStrongLateLuck && !latePhysGood) {
    score += 4;
    crossChecks.push({
      dimension: '人生运势曲线 × 三停/玉柱纹',
      baziSignal: '八字中晚年行用神佳运，具备较强上升机会',
      physiognomySignal: `面相下停占比偏收（${face.metrics.lowerRatio}%）或事业主纹偏轻`,
      verdict: '交叉预警',
      detail: '“命好更须相配”：运势虽有好窗口，但相理提示后期蓄势与守成耐力偏薄，务必趁盛运期做好稳健资产锁利与体能保养，忌盲目扩张。',
    });
  } else {
    score += 7;
    crossChecks.push({
      dimension: '人生运势曲线 × 三停/玉柱纹',
      baziSignal: `八字走势以中壮年积累与稳健守成为主（当前行${bazi.currentYearAnalysis.dayunGanZhi}运）`,
      physiognomySignal: `三停比例 ${face.metrics.upperRatio}% / ${face.metrics.middleRatio}% / ${face.metrics.lowerRatio}%`,
      verdict: '高度印证',
      detail: '命盘节奏与三停分布契合，宜顺势而为、深耕长期专业壁垒，不贪短线暴利。',
    });
  }

  // 交叉点 2：八字喜用五行 × 面手五行形格
  const physElements = [face.dominantElement, palm.palmElement];
  const supplementsFav = physElements.includes(favPrimary) || physElements.includes(favSecondary);
  if (supplementsFav) {
    score += 10;
    crossChecks.push({
      dimension: '八字喜用神 × 面手五行形格',
      baziSignal: `八字最喜【${favPrimary}、${favSecondary}】调候流通`,
      physiognomySignal: `面相偏【${face.dominantElement}形】、手型属【${palm.shapeName}（${palm.palmElement}）】`,
      verdict: '相补命缺',
      detail: `相理自带八字最缺或最喜的【${physElements.filter((e) => e === favPrimary || e === favSecondary).join('、')}】气场，传统称“形补命缺”，在现实中往往能大幅缓冲忌神运的压抑，遇到难关更易逢凶化吉。`,
    });
  } else if (physElements.includes(dmEl)) {
    score += 5;
    crossChecks.push({
      dimension: '八字喜用神 × 面手五行形格',
      baziSignal: `日主【${dmEl}】本气${bazi.strengthLevel}，喜【${favPrimary}、${favSecondary}】疏通锻炼`,
      physiognomySignal: `面手形格同见【${dmEl}】气（${palm.shapeName}），刚毅本色更显`,
      verdict: '交叉预警',
      detail: '命与相“同气相叠”，让您做事魄力、专业原则与独立性倍增，但也更容易在沟通中棱角偏硬；主动修心柔和、多用团队协作，即是极佳的后天改运法门。',
    });
  } else {
    score += 6;
    crossChecks.push({
      dimension: '八字喜用神 × 面手五行形格',
      baziSignal: `八字以【${favPrimary}】为第一药神，忌【${bazi.favorableElements.unfavorable.join('、')}】`,
      physiognomySignal: `面相【${face.dominantElement}】与手相【${palm.palmElement}】形成平稳过渡`,
      verdict: '高度印证',
      detail: '形格与命局相生相承，无剧烈冲突，整体发展稳扎稳打。',
    });
  }

  // 交叉点 3：财运与事业 × 财帛宫/官禄宫
  const noseStrong = face.palaces.find((p) => p.palace.includes('财帛宫'))?.feature === '挺直准头圆厚';
  crossChecks.push({
    dimension: '财富聚散 × 财帛宫与掌丘',
    baziSignal: bazi.dimensions.wealth.keywords.join(' · '),
    physiognomySignal: `${face.palaces.find((p) => p.palace.includes('财帛宫'))?.feature || ''} · ${palm.lines[2]?.name || ''}`,
    verdict: noseStrong ? '高度印证' : '交叉预警',
    detail: noseStrong
      ? '鼻准圆厚守财力佳，能有效对冲八字中比劫开销或财来财去的波动，实务攒家底能力优于纯八字静态预估！'
      : '面相财帛宫与八字财星提示一致：求财靠真才实学，守财靠严格制度与资产隔离，忌盲目合伙与冲动消费。',
  });

  // 交叉点 4：健康气血与心性 × 气色与地纹
  const vitalityGood = face.metrics.warmthIndex >= 65 && palm.lines[1]?.name.includes('深长');
  crossChecks.push({
    dimension: '精力气血 × 气色暖润与生命线',
    baziSignal: `原局须重点护养【${bazi.dimensions.health.keywords.join('、')}】`,
    physiognomySignal: `气色暖润指数 ${face.metrics.warmthIndex} · ${palm.lines[1]?.name}`,
    verdict: vitalityGood ? '高度印证' : '交叉预警',
    detail: vitalityGood
      ? '先天体能底子与当前气血明润度俱佳，只要避开冲战年份的熬夜过劳与外伤，整体健康韧性很强。'
      : '气色或生命线提示近期体能消耗偏大、思虑偏重，建议立即把“规律睡眠、定期体检、适度运动”设为最高优先级。',
  });

  // 补充五行相生关系微调分
  if (GENERATES[face.dominantElement] === favPrimary || GENERATED_BY[favPrimary] === palm.palmElement) {
    score += 3;
  }
  const consistencyScore = Math.max(65, Math.min(96, score));

  const headline =
    consistencyScore >= 85
      ? `命相高度共振（综合置信度 ${consistencyScore}%）：四柱命理轨迹与面相手相形格高度互证`
      : `命相参合互补（综合置信度 ${consistencyScore}%）：相理揭示了若干八字静态之外的现实修正维度`;

  const refinedAdvice = [
    `【形神合一】以八字第一用神「${favPrimary}」为行动主轴，结合您「${palm.shapeName}」的实务特质，把精力聚焦在最具复利价值的 1–2 个核心赛道。`,
    `【相由心转】《冰鉴》强调“气色随心境与运势而变”，在换运前后（${bazi.currentYearAnalysis.year}年前后）保持作息规律、眉宇舒展、少动无名肝火，即是极佳的“养相助运”。`,
    `【交叉风控】对于命相同时提醒的风险项（合作股权边界、沟通柔和度、${CONTROLS[dmEl]}财库稳健管理与脏腑保养），宜提前立规矩、留安全边际。`,
  ];

  return {
    consistencyScore,
    headline,
    crossChecks,
    refinedAdvice,
  };
}
