import React, { forwardRef } from 'react';
import { MagnifyingGlass, XCircle } from '@phosphor-icons/react';

interface SearchInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  value: string;
  onClear: () => void;
  clearLabel?: string;
  shortcutHint?: string;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      value,
      onClear,
      clearLabel = 'Limpiar búsqueda',
      shortcutHint,
      className = '',
      onKeyDown,
      ...props
    },
    ref
  ) => {
    return (
      <div className="relative">
        <MagnifyingGlass
          size={18}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]"
          aria-hidden="true"
        />
        <input
          ref={ref}
          type="text"
          value={value}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && value) {
              e.preventDefault();
              onClear();
            }
            onKeyDown?.(e);
          }}
          className={`w-full pl-10 pr-14 py-3 rounded-xl border border-[#CBD5E1] bg-white text-[#0F172A] placeholder-[#64748B] text-sm focus:outline-none focus:ring-1 focus:ring-[#2563EB] focus:border-[#2563EB] transition-[colors,box-shadow] duration-150 ${className}`.trim()}
          {...props}
        />
        {value ? (
          <button
            type="button"
            onClick={onClear}
            aria-label={clearLabel}
            className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[#64748B] hover:text-[#0F172A] rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 cursor-pointer"
          >
            <XCircle size={18} weight="fill" aria-hidden="true" />
          </button>
        ) : (
          shortcutHint && (
            <kbd
              aria-hidden="true"
              className="hidden sm:inline-flex items-center justify-center absolute right-3.5 top-1/2 -translate-y-1/2 px-2 py-0.5 text-[11px] font-mono font-medium text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] rounded-md pointer-events-none"
            >
              {shortcutHint}
            </kbd>
          )
        )}
      </div>
    );
  }
);

SearchInput.displayName = 'SearchInput';
