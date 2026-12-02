import React from 'react';

interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string;
}

export const FormInput: React.FC<FormInputProps> = ({
  id,
  label,
  error,
  className = '',
  ...props
}) => {
  const borderClasses = error
    ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]'
    : 'border-[#CBD5E1] focus:border-[#2563EB] focus:ring-[#2563EB]';

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-semibold text-[#334155] mb-1.5"
      >
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`w-full px-3.5 py-2.5 rounded-xl border bg-[#F8FAFC] text-[#0F172A] placeholder-[#64748B] text-sm focus:outline-none focus:ring-1 focus:bg-white transition-colors ${borderClasses} ${className}`.trim()}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-[#DC2626] font-medium">
          {error}
        </p>
      )}
    </div>
  );
};
