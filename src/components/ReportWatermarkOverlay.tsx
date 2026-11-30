import React from 'react';

interface ReportWatermarkOverlayProps {
  enabled: boolean;
  text: string;
}

export const ReportWatermarkOverlay: React.FC<ReportWatermarkOverlayProps> = ({
  enabled,
  text,
}) => {
  const cleanText = text.trim();
  if (!enabled || !cleanText) return null;

  const isAscii = /^[\x20-\x7E]+$/.test(cleanText);
  const tileWidth = Math.max(280, cleanText.length * (isAscii ? 14 : 22) + 90);
  const tileHeight = 190;

  return (
    <div
      data-watermark-layer="true"
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 z-10 overflow-hidden rounded-2xl"
    >
      <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern
            id="stockinsight-report-watermark"
            width={tileWidth}
            height={tileHeight}
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-24)"
          >
            <text
              x="24"
              y="95"
              fill="currentColor"
              className={`text-slate-900/[0.045] dark:text-slate-100/[0.05] text-[15px] font-semibold ${
                isAscii ? 'font-mono tracking-wider' : 'font-sans tracking-normal'
              }`}
            >
              {cleanText}
            </text>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#stockinsight-report-watermark)" />
      </svg>
    </div>
  );
};
