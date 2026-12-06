import React, { useState, forwardRef } from 'react';
import { Eye, EyeSlash } from '@phosphor-icons/react';

interface PasswordInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  showLabel?: string;
  hideLabel?: string;
}

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  (
    {
      id,
      label,
      error,
      hint,
      showLabel = 'Mostrar contraseña',
      hideLabel = 'Ocultar contraseña',
      className = '',
      ...props
    },
    ref
  ) => {
    const [showPassword, setShowPassword] = useState(false);

    const borderClasses = error
      ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-1 focus:ring-[#DC2626]'
      : 'border-[#CBD5E1] focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB]';

    const describedBy = [error ? `${id}-error` : null, hint ? `${id}-hint` : null]
      .filter(Boolean)
      .join(' ') || undefined;

    return (
      <div>
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-[#334155] mb-1.5"
        >
          {label}
        </label>
        <div className="relative">
          <input
            ref={ref}
            id={id}
            type={showPassword ? 'text' : 'password'}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
            className={`w-full px-3.5 py-2.5 pr-11 rounded-xl border bg-[#F8FAFC] text-[#0F172A] placeholder-[#64748B] text-sm focus:outline-none focus:bg-white transition-[colors,box-shadow] duration-150 ${borderClasses} ${className}`.trim()}
            {...props}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? hideLabel : showLabel}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-[#64748B] hover:text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 rounded-r-xl cursor-pointer"
          >
            {showPassword ? <EyeSlash size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        </div>
        {hint && !error && (
          <p id={`${id}-hint`} className="mt-1.5 text-xs text-[#475569]">
            {hint}
          </p>
        )}
        {error && (
          <p id={`${id}-error`} className="mt-1.5 text-xs text-[#DC2626] font-medium">
            {error}
          </p>
        )}
      </div>
    );
  }
);

PasswordInput.displayName = 'PasswordInput';
