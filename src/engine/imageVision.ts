import { Element, FaceMarkers, FaceVisionMetrics, PalmVisionMetrics } from './types';

// 浏览器端面相像素指标实测（对称度、气色暖润度、印堂明亮度）
export function analyzeFaceImage(
  img: HTMLImageElement,
  markers: FaceMarkers
): FaceVisionMetrics {
  const w = 240;
  const h = Math.max(180, Math.round((img.naturalHeight / Math.max(1, img.naturalWidth)) * w));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const upper = Math.max(0.05, markers.browY - markers.hairlineY);
  const middle = Math.max(0.05, markers.noseTipY - markers.browY);
  const lower = Math.max(0.05, markers.chinY - markers.noseTipY);
  const sum = upper + middle + lower;

  const upperRatio = Math.round((upper / sum) * 100);
  const middleRatio = Math.round((middle / sum) * 100);
  const lowerRatio = Math.max(1, 100 - upperRatio - middleRatio);

  if (!ctx) {
    return {
      upperRatio,
      middleRatio,
      lowerRatio,
      symmetryScore: 84,
      warmthIndex: 72,
      brightnessIndex: 75,
      hasImage: true,
    };
  }

  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;

  // 采样面部中心区域（30%..70% 宽，browY..chinY 高）计算左右对称度与气色
  const yStart = Math.max(0, Math.floor(markers.hairlineY * h));
  const yEnd = Math.min(h - 1, Math.floor(markers.chinY * h));
  const xCenter = Math.floor(w / 2);
  const halfSpan = Math.floor(w * 0.22);

  let diffAcc = 0;
  let sampleCount = 0;
  let warmAcc = 0;
  let brightAcc = 0;

  for (let y = yStart; y < yEnd; y += 2) {
    for (let dx = 4; dx < halfSpan; dx += 2) {
      const lx = xCenter - dx;
      const rx = xCenter + dx;
      const li = (y * w + lx) * 4;
      const ri = (y * w + rx) * 4;

      const lLum = 0.299 * data[li] + 0.587 * data[li + 1] + 0.114 * data[li + 2];
      const rLum = 0.299 * data[ri] + 0.587 * data[ri + 1] + 0.114 * data[ri + 2];
      diffAcc += Math.abs(lLum - rLum);

      // 红黄暖润度：R 与 G 略高于 B 为红黄润泽气色
      const avgR = (data[li] + data[ri]) / 2;
      const avgG = (data[li + 1] + data[ri + 1]) / 2;
      const avgB = (data[li + 2] + data[ri + 2]) / 2;
      warmAcc += Math.max(0, Math.min(100, 50 + (avgR - avgB) * 0.65 + (avgG - avgB) * 0.2));
      brightAcc += ((lLum + rLum) / 2 / 255) * 100;
      sampleCount++;
    }
  }

  const meanDiff = sampleCount > 0 ? diffAcc / sampleCount : 18;
  const symmetryScore = Math.max(60, Math.min(98, Math.round(100 - meanDiff * 0.72)));
  const warmthIndex = sampleCount > 0 ? Math.max(40, Math.min(96, Math.round(warmAcc / sampleCount))) : 72;
  const brightnessIndex = sampleCount > 0 ? Math.max(35, Math.min(95, Math.round(brightAcc / sampleCount))) : 74;

  return {
    upperRatio,
    middleRatio,
    lowerRatio,
    symmetryScore,
    warmthIndex,
    brightnessIndex,
    hasImage: true,
  };
}

// 浏览器端手相掌纹 Sobel 边缘提取 + 五行手型测算
export function analyzePalmImage(
  img: HTMLImageElement,
  targetCanvas: HTMLCanvasElement | null,
  showEdgeOverlay: boolean
): Omit<PalmVisionMetrics, 'hasLeftImage' | 'hasRightImage'> {
  const w = 320;
  const h = Math.max(240, Math.round((img.naturalHeight / Math.max(1, img.naturalWidth)) * w));
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d');

  if (!ctx) {
    return {
      aspectRatio: 1.08,
      detectedPalmElement: '金',
      detectedShapeName: '金形方掌',
      lineDensityScore: 70,
      edgeClarityScore: 76,
    };
  }

  ctx.drawImage(img, 0, 0, w, h);
  const src = ctx.getImageData(0, 0, w, h);
  const d = src.data;

  // 1. 灰度数组 & 肤色/前景包围盒粗测（估算手掌长宽比）
  const gray = new Float32Array(w * h);
  let minX = w, maxX = 0, minY = h, maxY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      gray[y * w + x] = 0.299 * r + 0.587 * g + 0.114 * b;
      // 简单肤色启发式（宽松兼容不同光照）
      const isSkin = r > 75 && g > 45 && b > 25 && r >= g * 0.92 && r > b * 1.05;
      if (isSkin) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const boxW = Math.max(40, maxX - minX);
  const boxH = Math.max(40, maxY - minY);
  const rawAspect = Math.max(0.75, Math.min(1.55, boxH / boxW));
  const aspectRatio = Math.round(rawAspect * 100) / 100;

  // 根据手掌纵横比映射到传统五行手型
  let detectedPalmElement: Element = '金';
  let detectedShapeName = '金形方掌';
  if (aspectRatio >= 1.24) {
    detectedPalmElement = '木';
    detectedShapeName = '木形长掌';
  } else if (aspectRatio >= 1.13) {
    detectedPalmElement = '火';
    detectedShapeName = '火形尖长掌';
  } else if (aspectRatio >= 1.02) {
    detectedPalmElement = '金';
    detectedShapeName = '金形方掌';
  } else if (aspectRatio >= 0.92) {
    detectedPalmElement = '土';
    detectedShapeName = '土形厚实掌';
  } else {
    detectedPalmElement = '水';
    detectedShapeName = '水形圆润掌';
  }

  // 2. 在掌心核心区域执行 Sobel 边缘算子提取掌纹纹理
  const cx0 = Math.floor(w * 0.2);
  const cx1 = Math.floor(w * 0.8);
  const cy0 = Math.floor(h * 0.22);
  const cy1 = Math.floor(h * 0.82);

  const edges = new Float32Array(w * h);
  let strongPixels = 0;
  let totalCorePixels = 0;
  let gradSum = 0;

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const gx =
        -gray[(y - 1) * w + (x - 1)] +
        gray[(y - 1) * w + (x + 1)] -
        2 * gray[y * w + (x - 1)] +
        2 * gray[y * w + (x + 1)] -
        gray[(y + 1) * w + (x - 1)] +
        gray[(y + 1) * w + (x + 1)];
      const gy =
        -gray[(y - 1) * w + (x - 1)] -
        2 * gray[(y - 1) * w + x] -
        gray[(y - 1) * w + (x + 1)] +
        gray[(y + 1) * w + (x - 1)] +
        2 * gray[(y + 1) * w + x] +
        gray[(y + 1) * w + (x + 1)];
      const mag = Math.sqrt(gx * gx + gy * gy);
      edges[y * w + x] = mag;

      if (x >= cx0 && x <= cx1 && y >= cy0 && y <= cy1) {
        totalCorePixels++;
        gradSum += mag;
        if (mag > 42) strongPixels++;
      }
    }
  }

  const densityRaw = totalCorePixels > 0 ? (strongPixels / totalCorePixels) * 100 : 12;
  const lineDensityScore = Math.max(30, Math.min(96, Math.round(densityRaw * 2.8 + 25)));
  const avgGrad = totalCorePixels > 0 ? gradSum / totalCorePixels : 22;
  const edgeClarityScore = Math.max(38, Math.min(95, Math.round(avgGrad * 1.9 + 28)));

  // 3. 如传入展示画布，绘制原图 + 鎏金色半透明掌纹增强层 + 九宫掌丘参考圈
  if (targetCanvas) {
    targetCanvas.width = w;
    targetCanvas.height = h;
    const tCtx = targetCanvas.getContext('2d');
    if (tCtx) {
      tCtx.drawImage(img, 0, 0, w, h);
      if (showEdgeOverlay) {
        const out = tCtx.getImageData(0, 0, w, h);
        const od = out.data;
        for (let y = cy0; y < cy1; y++) {
          for (let x = cx0; x < cx1; x++) {
            const mag = edges[y * w + x];
            if (mag > 38) {
              const i = (y * w + x) * 4;
              const alpha = Math.min(0.85, (mag - 35) / 85);
              // 鎏金色 (#E8C170) 高亮凸显掌纹
              od[i] = Math.round(od[i] * (1 - alpha) + 232 * alpha);
              od[i + 1] = Math.round(od[i + 1] * (1 - alpha) + 193 * alpha);
              od[i + 2] = Math.round(od[i + 2] * (1 - alpha) + 112 * alpha);
            }
          }
        }
        tCtx.putImageData(out, 0, 0);

        // 绘制传统掌丘九宫淡金参考框
        tCtx.strokeStyle = 'rgba(224, 190, 124, 0.55)';
        tCtx.lineWidth = 1;
        tCtx.setLineDash([4, 4]);
        tCtx.strokeRect(cx0, cy0, cx1 - cx0, cy1 - cy0);
        tCtx.setLineDash([]);
        tCtx.font = '11px serif';
        tCtx.fillStyle = 'rgba(245, 224, 173, 0.9)';
        tCtx.fillText('离宫·中指下', cx0 + (cx1 - cx0) * 0.36, cy0 + 14);
        tCtx.fillText('明堂·掌心', cx0 + (cx1 - cx0) * 0.38, cy0 + (cy1 - cy0) * 0.52);
        tCtx.fillText('坎宫·掌根', cx0 + (cx1 - cx0) * 0.38, cy1 - 8);
      }
    }
  }

  return {
    aspectRatio,
    detectedPalmElement,
    detectedShapeName,
    lineDensityScore,
    edgeClarityScore,
  };
}
