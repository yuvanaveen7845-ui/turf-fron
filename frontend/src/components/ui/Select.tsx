import React, { SelectHTMLAttributes, forwardRef, useId } from "react";
import { ChevronDown, AlertCircle } from "lucide-react";

export interface SelectOption {
  value: string | number;
  label: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  error?: string;
  isRequired?: boolean;
  options?: SelectOption[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      helperText,
      error,
      isRequired = false,
      options,
      children,
      disabled,
      className = "",
      id,
      "aria-describedby": ariaDescribedByProp,
      required,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const selectId = id || generatedId;
    const messageId = `${selectId}-message`;
    const describedBy =
      [ariaDescribedByProp, error || helperText ? messageId : undefined]
        .filter(Boolean)
        .join(" ") || undefined;

    return (
      <div className="w-full space-y-1.5 text-left">
        {label && (
          <label
            htmlFor={selectId}
            className="block text-xs font-bold text-slate-700 tracking-tight"
          >
            {label}
            {(isRequired || required) && (
              <span className="text-rose-600 ml-0.5" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}

        <div className="relative flex items-center">
          <select
            ref={ref}
            id={selectId}
            disabled={disabled}
            required={required}
            aria-invalid={Boolean(error)}
            aria-required={isRequired || required || undefined}
            aria-describedby={describedBy}
            className={`w-full min-h-[44px] md:min-h-0 appearance-none text-xs sm:text-sm font-medium text-slate-900 bg-[#F8FAFC] border rounded-xl pl-3.5 pr-10 py-2.5 sm:py-3 transition-all duration-150 focus-visible:outline-none cursor-pointer
              ${
                error
                  ? "border-rose-300 bg-rose-50/30 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20"
                  : "border-slate-200 focus:bg-white focus:border-[#047857] focus:ring-2 focus:ring-emerald-600/20"
              }
              disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed
              ${className}
            `}
            {...props}
          >
            {options
              ? options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))
              : children}
          </select>

          <div
            className="absolute right-3.5 pointer-events-none text-slate-500"
            aria-hidden="true"
          >
            {error ? (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-500" />
            )}
          </div>
        </div>

        {error ? (
          <p
            id={messageId}
            className="text-[11px] font-semibold text-rose-700 flex items-center gap-1"
          >
            <span>{error}</span>
          </p>
        ) : helperText ? (
          <p id={messageId} className="text-[11px] text-slate-600">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);

Select.displayName = "Select";
