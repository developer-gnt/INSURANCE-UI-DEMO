import React from 'react';

interface BrandLogoProps {
  workspaceLabel?: string;
  compact?: boolean;
  darkText?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  workspaceLabel,
  compact = false,
  darkText = false,
}) => {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <div
        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
          darkText ? 'bg-[#06363D] text-white' : 'bg-white/10 text-white border border-white/15'
        }`}
      >
        <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none" aria-hidden="true">
          <path
            d="M16 3L6 7.5V15.5C6 22.1 10.3 27.9 16 29.5C21.7 27.9 26 22.1 26 15.5V7.5L16 3Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M16 10V23M16 16C13.2 15.5 11.2 13.5 11 10.8C13.8 11 15.8 13 16 16ZM16 19C18.8 18.5 20.8 16.5 21 13.8C18.2 14 16.2 16 16 19Z"
            stroke="#34D399"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <div
            className={`font-display font-extrabold text-[13px] tracking-wide uppercase truncate ${
              darkText ? 'text-[#06363D]' : 'text-white'
            }`}
          >
            Insurance Advisor CRM
          </div>
          {workspaceLabel && (
            <div
              className={`text-[11px] font-medium truncate mt-0.5 ${
                darkText ? 'text-[#0D8A7E]' : 'text-[#89C7C1]'
              }`}
            >
              {workspaceLabel}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
