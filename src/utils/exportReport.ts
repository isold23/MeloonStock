import React from 'react';
import { createRoot, Root } from 'react-dom/client';
import { toCanvas } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  AppLanguage,
  CompanyInfo,
  ExecutiveSynthesis,
  ReportChapterState,
} from '../types/research';
import { ANALYSIS_STEPS } from '../constants/analysisSteps';
import { PdfExportDocument, PdfExportPayload } from '../components/PdfExportDocument';

export const WATERMARK_TEXT = 'stock.meloon.top';
const MAX_SAFE_CANVAS_PX = 14500;

/**
 * Scan upwards from `targetY` inside `canvas` to find a blank horizontal band
 * between text lines/paragraphs (ignoring left/right card borders) so text is never cut in half.
 */
function findSafeCutRow(canvas: HTMLCanvasElement, targetY: number): number {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return targetY;

  const width = canvas.width;
  const maxScanUp = Math.min(220, Math.floor(targetY * 0.25));
  const scanStartY = Math.max(0, targetY - maxScanUp);
  const scanHeight = targetY - scanStartY;
  if (scanHeight <= 10) return targetY;

  const marginX = Math.max(20, Math.floor(width * 0.04));
  const sampleWidth = width - marginX * 2;
  if (sampleWidth <= 0) return targetY;

  const imgData = ctx.getImageData(marginX, scanStartY, sampleWidth, scanHeight).data;

  const isRowBlank = (localY: number): boolean => {
    const rowOffset = localY * sampleWidth * 4;
    // Sample every 2nd pixel across the row for speed
    for (let x = 0; x < sampleWidth; x += 2) {
      const idx = rowOffset + x * 4;
      const r = imgData[idx];
      const g = imgData[idx + 1];
      const b = imgData[idx + 2];
      // Treat card background (white #ffffff or subtle slate-50 #f8fafc) as blank,
      // while rejecting any dark text/borders/charts
      if (r < 242 || g < 242 || b < 244) {
        return false;
      }
    }
    return true;
  };

  // Find a contiguous band of at least 4 blank rows closest to targetY
  let consecutiveBlank = 0;
  for (let localY = scanHeight - 1; localY >= 0; localY--) {
    if (isRowBlank(localY)) {
      consecutiveBlank++;
      if (consecutiveBlank >= 4) {
        return scanStartY + localY + 2;
      }
    } else {
      consecutiveBlank = 0;
    }
  }

  return targetY;
}

function buildUnicodeDiagonalWatermarkPng(text: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.065)';
  ctx.font = '700 44px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const cols = [265, 675, 1085];
  const rows = [320, 760, 1200, 1600];
  const rad = (-26 * Math.PI) / 180;

  for (const y of rows) {
    for (const x of cols) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rad);
      ctx.fillText(text, 0, 0);
      ctx.restore();
    }
  }

  return canvas.toDataURL('image/png');
}

function buildUnicodeFooterPng(text: string): { dataUrl: string; widthMm: number; heightMm: number } {
  const canvas = document.createElement('canvas');
  canvas.width = 760;
  canvas.height = 44;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { dataUrl: '', widthMm: 0, heightMm: 0 };

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(100, 116, 139, 0.72)';
  ctx.font = '500 22px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width - 4, canvas.height / 2);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    widthMm: 95,
    heightMm: 5.5,
  };
}

function applyPdfWatermark(
  pdf: jsPDF,
  pageWidth: number,
  pageHeight: number,
  margin: number,
  watermarkEnabled: boolean,
  watermarkText: string
) {
  const cleanText = watermarkText.trim();
  const totalPages = pdf.getNumberOfPages();
  const GStateCtor = (pdf as any).GState;
  const isAscii = /^[\x20-\x7E]+$/.test(cleanText);
  const unicodeDiagonalPng =
    watermarkEnabled && cleanText && !isAscii ? buildUnicodeDiagonalWatermarkPng(cleanText) : '';

  for (let page = 1; page <= totalPages; page++) {
    pdf.setPage(page);

    if (watermarkEnabled && cleanText) {
      if (isAscii) {
        if (GStateCtor) {
          pdf.setGState(new GStateCtor({ opacity: 0.06 }));
        }
        pdf.setFont('courier', 'bold');
        pdf.setFontSize(22);
        pdf.setTextColor(15, 23, 42);

        const cols = [45, 115, 185];
        const rows = [55, 130, 205, 270];
        for (const y of rows) {
          for (const x of cols) {
            pdf.text(cleanText, x, y, { angle: 26, align: 'center' });
          }
        }

        if (GStateCtor) {
          pdf.setGState(new GStateCtor({ opacity: 0.65 }));
        }
        pdf.setFont('courier', 'normal');
        pdf.setFontSize(8.5);
        pdf.setTextColor(100, 116, 139);
        pdf.text(`${cleanText}  ·  ${page} / ${totalPages}`, pageWidth - margin, pageHeight - 5.5, {
          align: 'right',
        });
      } else {
        if (unicodeDiagonalPng) {
          pdf.addImage(unicodeDiagonalPng, 'PNG', 0, 0, pageWidth, pageHeight, undefined, 'FAST');
        }
        const footer = buildUnicodeFooterPng(`${cleanText}  ·  ${page} / ${totalPages}`);
        if (footer.dataUrl) {
          pdf.addImage(
            footer.dataUrl,
            'PNG',
            pageWidth - margin - footer.widthMm,
            pageHeight - 8.5,
            footer.widthMm,
            footer.heightMm,
            undefined,
            'FAST'
          );
        }
      }
    } else if (totalPages > 1) {
      if (GStateCtor) {
        pdf.setGState(new GStateCtor({ opacity: 0.6 }));
      }
      pdf.setFont('courier', 'normal');
      pdf.setFontSize(8.5);
      pdf.setTextColor(100, 116, 139);
      pdf.text(`${page} / ${totalPages}`, pageWidth - margin, pageHeight - 5.5, {
        align: 'right',
      });
    }
  }
}

async function copyLocalStylesToIframe(iframeDoc: Document): Promise<void> {
  const headNodes = Array.from(
    document.head.querySelectorAll('style, link[rel="stylesheet"]')
  );
  const linkPromises: Promise<void>[] = [];

  for (const node of headNodes) {
    if (node.tagName === 'STYLE') {
      const clonedStyle = iframeDoc.createElement('style');
      clonedStyle.textContent = node.textContent;
      iframeDoc.head.appendChild(clonedStyle);
    } else if (node.tagName === 'LINK') {
      const origLink = node as HTMLLinkElement;
      // Skip external webfont CSS so PDF export relies deterministically on system CJK/Latin fonts
      if (!origLink.href || origLink.href.includes('fonts.googleapis.com')) {
        continue;
      }
      const clonedLink = iframeDoc.createElement('link');
      clonedLink.rel = 'stylesheet';
      clonedLink.href = origLink.href;
      const loaded = new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, 2000);
        clonedLink.onload = () => {
          clearTimeout(timer);
          resolve();
        };
        clonedLink.onerror = () => {
          clearTimeout(timer);
          resolve();
        };
      });
      linkPromises.push(loaded);
      iframeDoc.head.appendChild(clonedLink);
    }
  }

  if (linkPromises.length > 0) {
    await Promise.all(linkPromises);
  }
}

export async function exportReportToPDF(
  payload: PdfExportPayload
): Promise<void> {
  const { company, lang, watermarkEnabled, watermarkText } = payload;

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.tabIndex = -1;
  iframe.style.position = 'fixed';
  iframe.style.left = '-100000px';
  iframe.style.top = '0';
  iframe.style.width = '940px';
  iframe.style.height = '1200px';
  iframe.style.border = '0';
  iframe.style.pointerEvents = 'none';
  document.body.appendChild(iframe);

  let reactRoot: Root | null = null;

  try {
    const iframeDoc = iframe.contentDocument;
    if (!iframeDoc) {
      throw new Error(lang === 'en' ? 'Unable to initialize PDF renderer' : '无法初始化离线 PDF 渲染环境');
    }

    iframeDoc.open();
    iframeDoc.write(
      `<!doctype html><html lang="${lang === 'en' ? 'en' : 'zh-CN'}"><head></head><body style="margin:0;padding:0;background:#ffffff;color:#0f172a;"></body></html>`
    );
    iframeDoc.close();

    await copyLocalStylesToIframe(iframeDoc);

    const mountNode = iframeDoc.createElement('div');
    mountNode.style.width = '896px';
    mountNode.style.backgroundColor = '#ffffff';
    mountNode.style.margin = '0';
    mountNode.style.padding = '0';
    iframeDoc.body.appendChild(mountNode);

    reactRoot = createRoot(mountNode);
    reactRoot.render(
      React.createElement(PdfExportDocument, {
        ...payload,
        watermarkText,
      })
    );

    // Wait for React commit and browser layout inside the off-screen iframe
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setTimeout(resolve, 120);
        });
      });
    });

    const blockNodes = Array.from(
      mountNode.querySelectorAll<HTMLElement>('[data-pdf-block="true"]')
    );
    const targets = blockNodes.length > 0 ? blockNodes : [mountNode];

    const pdf = new jsPDF({
      orientation: 'p',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 12;
    const contentWidth = pageWidth - margin * 2; // 186mm
    const contentHeight = pageHeight - margin * 2; // 273mm
    const blockGapMm = 4.5;

    let cursorY = margin;

    for (const block of targets) {
      const elWidth = Math.max(320, block.offsetWidth);
      const elHeight = Math.max(1, block.offsetHeight);

      // Target >= 2400px bitmap width (~328 DPI on A4 186mm) while staying below 14,500px max canvas limit
      const desiredRatio = Math.min(4, Math.max(3, Math.ceil(2400 / elWidth)));
      const safeMaxRatio = Math.min(
        MAX_SAFE_CANVAS_PX / elWidth,
        MAX_SAFE_CANVAS_PX / elHeight
      );
      const pixelRatio = Math.max(1.5, Math.min(desiredRatio, safeMaxRatio));

      const blockCanvas = await toCanvas(block, {
        backgroundColor: '#ffffff',
        pixelRatio,
        skipFonts: true,
        skipAutoScale: true,
        filter: (node) => {
          const el = node as HTMLElement;
          if (el && el.nodeType === 1) {
            if (el.classList?.contains('no-export')) return false;
            if (el.dataset?.watermarkLayer === 'true') return false;
          }
          return true;
        },
      });

      const pxToMm = contentWidth / blockCanvas.width;
      const blockHeightMm = blockCanvas.height * pxToMm;
      const remainingMm = pageHeight - margin - cursorY;

      // Short or single-page card: keep whole card intact without splitting
      if (blockHeightMm <= contentHeight) {
        if (blockHeightMm > remainingMm && cursorY > margin) {
          pdf.addPage();
          cursorY = margin;
        }

        const pngData = blockCanvas.toDataURL('image/png');
        pdf.addImage(pngData, 'PNG', margin, cursorY, contentWidth, blockHeightMm, undefined, 'FAST');
        cursorY += blockHeightMm + blockGapMm;
        continue;
      }

      // Tall chapter exceeding 1 A4 page: start fresh if remaining space is small, then slice along white gaps
      if (remainingMm < 55 && cursorY > margin) {
        pdf.addPage();
        cursorY = margin;
      }

      let currentPxY = 0;
      while (currentPxY < blockCanvas.height) {
        const availMm = pageHeight - margin - cursorY;
        const maxSlicePx = Math.floor(availMm / pxToMm);
        const remainingPx = blockCanvas.height - currentPxY;

        let slicePx = Math.min(maxSlicePx, remainingPx);
        if (slicePx <= 0) {
          pdf.addPage();
          cursorY = margin;
          continue;
        }

        // If this isn't the final slice of the chapter, snap cut position to a blank whitespace row
        if (currentPxY + slicePx < blockCanvas.height) {
          const idealEnd = currentPxY + slicePx;
          const safeEnd = findSafeCutRow(blockCanvas, idealEnd);
          const adjustedSlice = safeEnd - currentPxY;
          if (adjustedSlice > Math.floor(slicePx * 0.4)) {
            slicePx = adjustedSlice;
          }
        }

        const sliceCanvas = document.createElement('canvas');
        sliceCanvas.width = blockCanvas.width;
        sliceCanvas.height = slicePx;
        const sCtx = sliceCanvas.getContext('2d');
        if (sCtx) {
          sCtx.imageSmoothingEnabled = false;
          sCtx.fillStyle = '#ffffff';
          sCtx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
          sCtx.drawImage(
            blockCanvas,
            0,
            currentPxY,
            blockCanvas.width,
            slicePx,
            0,
            0,
            blockCanvas.width,
            slicePx
          );
        }

        const sliceHeightMm = slicePx * pxToMm;
        const slicePng = sliceCanvas.toDataURL('image/png');
        pdf.addImage(slicePng, 'PNG', margin, cursorY, contentWidth, sliceHeightMm, undefined, 'FAST');

        currentPxY += slicePx;
        if (currentPxY < blockCanvas.height) {
          pdf.addPage();
          cursorY = margin;
        } else {
          cursorY += sliceHeightMm + blockGapMm;
        }
      }
    }

    applyPdfWatermark(pdf, pageWidth, pageHeight, margin, watermarkEnabled, watermarkText);

    const safeName = (company.name || 'Company').replace(/[/\\?%*:|"<>]/g, '_');
    const safeTicker = (company.ticker || 'Ticker').replace(/[/\\?%*:|"<>]/g, '_');
    const suffix = lang === 'en' ? 'Equity_Research_Report' : '投资研究报告';
    pdf.save(`${safeName}_${safeTicker}_${suffix}.pdf`);
  } finally {
    try {
      reactRoot?.unmount();
    } catch {
      // Ignore unmount errors during cleanup
    }
    iframe.remove();
  }
}

export function buildMarkdownDocument(
  company: CompanyInfo,
  chapters: ReportChapterState[],
  synthesis: ExecutiveSynthesis | null,
  notes: string,
  lang: AppLanguage,
  watermarkEnabled: boolean,
  watermarkText: string = WATERMARK_TEXT
): string {
  const isEn = lang === 'en';
  const dateStr = new Date().toLocaleDateString(isEn ? 'en-US' : 'zh-CN');
  const lines: string[] = [
    `# ${company.name} (${company.ticker}) — ${isEn ? 'StockInsight AI Equity Research Report' : 'StockInsight AI 深度投资研究报告'}`,
    ``,
    `- **${isEn ? 'Industry' : '所属行业'}**: ${company.industry || (isEn ? 'Diversified' : '综合')}`,
    `- **${isEn ? 'Date' : '生成日期'}**: ${dateStr}`,
  ];

  const cleanWatermark = watermarkText.trim();
  if (watermarkEnabled && cleanWatermark) {
    lines.push(`- **${isEn ? 'Source' : '报告水印来源'}**: ${cleanWatermark}`);
  }
  lines.push(``);

  if (synthesis) {
    lines.push(`## ${isEn ? 'Executive Summary' : '核心执行摘要'}`);
    lines.push(`> **${isEn ? 'Thesis' : '核心投资逻辑'}**: ${synthesis.oneLineThesis}`);
    lines.push(`- **${isEn ? 'Moat' : '护城河类型'}**: ${synthesis.moatType}`);
    lines.push(``);
    lines.push(`### ${isEn ? '5-Axis Fundamental Profile' : '五维基本面画像'}`);
    lines.push(`| ${isEn ? 'Axis' : '维度'} | ${isEn ? 'Score' : '评分'} | ${isEn ? 'Rationale' : '核心依据'} |`);
    lines.push(`| :--- | :---: | :--- |`);
    synthesis.dimensions.forEach((d) => {
      lines.push(`| ${d.label} | ${d.score}/10 | ${d.reason} |`);
    });
    lines.push(``);
    lines.push(`### ${isEn ? 'Bull Catalysts' : '看多催化因素'}`);
    synthesis.bullCatalysts.forEach((b) => lines.push(`- ${b}`));
    lines.push(``);
    lines.push(`### ${isEn ? 'Bear Risks' : '核心风险提示'}`);
    synthesis.bearRisks.forEach((r) => lines.push(`- ${r}`));
    lines.push(``);
    lines.push(`### ${isEn ? 'KPIs to Monitor' : '重点跟踪指标'}`);
    synthesis.trackingMetrics.forEach((m) => lines.push(`- ${m}`));
    lines.push(``);
  }

  if (notes && notes.trim()) {
    lines.push(`## ${isEn ? 'Personal Investment Notes' : '个人投研备忘录'}`);
    lines.push(notes.trim());
    lines.push(``);
  }

  chapters.forEach((ch) => {
    if (ch.status === 'completed' && ch.content) {
      const def = ANALYSIS_STEPS.find((s) => s.id === ch.id);
      lines.push(`---`);
      lines.push(`## ${def?.title[lang] || `Chapter ${ch.id}`}`);
      lines.push(``);
      lines.push(ch.content);
      lines.push(``);
    }
  });

  return lines.join('\n');
}

export function downloadMarkdownFile(
  company: CompanyInfo,
  chapters: ReportChapterState[],
  synthesis: ExecutiveSynthesis | null,
  notes: string,
  lang: AppLanguage,
  watermarkEnabled: boolean,
  watermarkText: string = WATERMARK_TEXT
): void {
  const md = buildMarkdownDocument(
    company,
    chapters,
    synthesis,
    notes,
    lang,
    watermarkEnabled,
    watermarkText
  );
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = (company.name || 'Company').replace(/[/\\?%*:|"<>]/g, '_');
  const safeTicker = (company.ticker || 'Ticker').replace(/[/\\?%*:|"<>]/g, '_');
  const suffix = lang === 'en' ? 'Equity_Research_Report' : '投资研究报告';
  a.href = url;
  a.download = `${safeName}_${safeTicker}_${suffix}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
