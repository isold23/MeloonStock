import React from 'react';
import {
  AppLanguage,
  CompanyInfo,
  ConvictionLevel,
  ExecutiveSynthesis,
  ReportChapterState,
} from '../types/research';
import { ANALYSIS_STEPS, CONVICTION_LABELS } from '../constants/analysisSteps';
import { UI_COPY } from '../constants/i18n';
import { MarkdownRenderer } from './MarkdownRenderer';
import { RadarProfileChart } from './RadarProfileChart';
import { BrandLogo } from './BrandLogo';

export interface PdfExportPayload {
  company: CompanyInfo;
  chapters: ReportChapterState[];
  synthesis: ExecutiveSynthesis | null;
  notes: string;
  conviction: ConvictionLevel;
  createdAt: number;
  lang: AppLanguage;
  watermarkEnabled: boolean;
  watermarkText: string;
}

export const PdfExportDocument: React.FC<PdfExportPayload> = ({
  company,
  chapters,
  synthesis,
  notes,
  conviction,
  createdAt,
  lang,
  watermarkEnabled,
  watermarkText,
}) => {
  const t = UI_COPY[lang];
  const completedCount = chapters.filter((c) => c.status === 'completed').length;
  const exportChapters = chapters.filter((c) => c.status === 'completed' || c.status === 'error');

  return (
    <div id="pdf-export-sheet" className="pdf-exporting bg-white text-slate-900 space-y-6">
      {/* Report Masthead */}
      <div
        data-pdf-block="true"
        className="bg-white border border-slate-200 rounded-2xl p-8 flex items-end justify-between gap-4"
      >
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-blue-700">
            <BrandLogo size="sm" showText={false} />
            <span>{t.reportBrandTag}</span>
          </div>
          <h1 className="text-3xl font-extrabold leading-tight tracking-normal text-slate-900">
            {company.name}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
            <span>{company.ticker}</span>
            <span aria-hidden="true">·</span>
            <span className="font-sans">{company.industry || t.generalIndustry}</span>
            <span aria-hidden="true">·</span>
            <span>{new Date(createdAt).toLocaleDateString(lang === 'en' ? 'en-US' : 'zh-CN')}</span>
            {watermarkEnabled && watermarkText.trim() && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-sans">{watermarkText.trim()}</span>
              </>
            )}
          </div>
        </div>
        <div className="text-right text-xs text-slate-500 space-y-1 shrink-0">
          <div>
            {t.ratingPrefix}
            <span className="font-semibold text-slate-900">
              {CONVICTION_LABELS[conviction][lang]}
            </span>
          </div>
          <div className="font-mono tabular-nums">
            {t.completionLabel}：{completedCount} / 10
          </div>
        </div>
      </div>

      {/* Executive Synthesis & 5-Axis Radar Card */}
      {synthesis && (
        <section
          data-pdf-block="true"
          className="bg-white border border-slate-200 rounded-2xl p-8"
        >
          <div className="mb-5">
            <h2 className="text-lg font-bold tracking-normal text-slate-900">{t.synthesisTitle}</h2>
            {synthesis.moatType && (
              <p className="text-xs text-slate-500 mt-0.5">
                {t.moatPrefix}
                {synthesis.moatType}
              </p>
            )}
          </div>

          <div className="grid grid-cols-12 gap-8 items-start">
            <div className="col-span-7 space-y-5">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                <div className="text-xs font-semibold text-slate-500 mb-1">
                  {t.oneLineThesisLabel}
                </div>
                <p className="text-sm font-medium leading-relaxed text-slate-900">
                  {synthesis.oneLineThesis}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-emerald-700">
                    {t.bullCatalystsLabel}
                  </div>
                  <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700 list-disc pl-4">
                    {synthesis.bullCatalysts.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-rose-700">{t.bearRisksLabel}</div>
                  <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700 list-disc pl-4">
                    {synthesis.bearRisks.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200">
                <div className="text-xs font-semibold text-slate-700 mb-2">
                  {t.trackingMetricsLabel}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                  {synthesis.trackingMetrics.map((m, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <span className="font-mono text-blue-700">{idx + 1}.</span>
                      <span>{m}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="col-span-5">
              <RadarProfileChart dimensions={synthesis.dimensions} lang={lang} />
            </div>
          </div>
        </section>
      )}

      {/* Personal Investment Thesis Memo */}
      {notes.trim() && (
        <section
          data-pdf-block="true"
          className="bg-white border border-slate-200 rounded-2xl p-6"
        >
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-bold tracking-normal text-slate-900">{t.memoTitle}</h2>
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              {notes.length} {t.charsUnit}
            </span>
          </div>
          <div className="px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl leading-relaxed whitespace-pre-wrap text-slate-800">
            {notes}
          </div>
        </section>
      )}

      {/* 10-Dimension Chapters */}
      <div className="space-y-6">
        {exportChapters.map((ch) => {
          const def = ANALYSIS_STEPS.find((s) => s.id === ch.id);
          if (!def) return null;
          return (
            <section
              key={ch.id}
              data-pdf-block="true"
              className="bg-white border border-slate-200 rounded-2xl p-8"
            >
              <div className="pb-4 mb-5 border-b border-slate-200">
                <div className="text-xs leading-normal text-slate-500 mb-1">
                  {def.category[lang]} · {def.subtitle[lang]}
                </div>
                <h2 className="text-xl font-bold leading-snug tracking-normal text-slate-900 break-words">
                  {def.title[lang]}
                </h2>
              </div>

              {ch.status === 'error' ? (
                <div className="p-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-sm">
                  {ch.content}
                </div>
              ) : (
                <MarkdownRenderer content={ch.content} />
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};
