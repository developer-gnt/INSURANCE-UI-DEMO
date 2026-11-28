import React, { useState, useEffect } from 'react';
import { formatNumberIN, parseNumberIN, formatIndianDenomination } from '../../utils/formatters';

interface FormattedNumberInputProps {
  value: number | string | undefined | null;
  onChange: (value: number) => void;
  label?: string;
  prefix?: string;
  suffix?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  showDenomination?: boolean;
  min?: number;
  max?: number;
  className?: string;
  helperText?: string;
  id?: string;
}

export const FormattedNumberInput: React.FC<FormattedNumberInputProps> = ({
  value,
  onChange,
  label,
  prefix = '₹',
  suffix,
  placeholder = '0',
  required = false,
  disabled = false,
  showDenomination = true,
  className = '',
  helperText,
  id,
}) => {
  const isFilled = value !== undefined && value !== null && value !== '' && Number(value) > 0;
  const numValue = isFilled ? (typeof value === 'number' ? value : parseNumberIN(String(value))) : 0;
  const [displayValue, setDisplayValue] = useState<string>(
    isFilled ? formatNumberIN(numValue) : ''
  );

  useEffect(() => {
    if (!isFilled) {
      setDisplayValue('');
    } else {
      const currentNum = parseNumberIN(displayValue);
      if (currentNum !== numValue) {
        setDisplayValue(formatNumberIN(numValue));
      }
    }
  }, [value, isFilled, numValue]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const cleaned = raw.replace(/[^0-9]/g, '');
    const num = cleaned ? parseInt(cleaned, 10) : 0;
    setDisplayValue(cleaned ? formatNumberIN(num) : '');
    onChange(num);
  };

  const denomination = showDenomination && isFilled && numValue >= 1000 ? formatIndianDenomination(numValue) : '';

  return (
    <div className={className}>
      {label && (
        <div className="flex items-center justify-between mb-1">
          <label htmlFor={id} className="block text-xs font-semibold text-slate-700">
            {label} {required && <span className="text-red-500">*</span>}
          </label>
          {denomination && (
            <span className="text-[11px] font-medium text-[#0D8A7E] bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">
              {denomination}
            </span>
          )}
        </div>
      )}

      <div className="relative flex items-center">
        {prefix && (
          <span className="absolute left-3 text-sm font-semibold text-slate-400 select-none">
            {prefix}
          </span>
        )}
        <input
          id={id}
          type="text"
          inputMode="numeric"
          required={required}
          disabled={disabled}
          placeholder={placeholder}
          value={displayValue}
          onChange={handleChange}
          className={`w-full h-10 text-sm tabular-nums rounded-xl border border-slate-200 bg-white outline-none transition-colors focus:border-[#0D8A7E] ${
            prefix ? 'pl-8' : 'pl-3'
          } ${suffix ? 'pr-8' : 'pr-3'} ${
            disabled ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : 'text-slate-800'
          }`}
        />
        {suffix && (
          <span className="absolute right-3 text-xs font-semibold text-slate-400 select-none">
            {suffix}
          </span>
        )}
      </div>

      {helperText && <p className="text-[11px] text-slate-500 mt-1 leading-snug">{helperText}</p>}
    </div>
  );
};
