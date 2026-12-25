import React, { InputHTMLAttributes, forwardRef, useId } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  success?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  isRequired?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      helperText,
      error,
      success,
      leftIcon,
      rightIcon,
      isRequired = false,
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
    const inputId = id || generatedId;
    const messageId = `${inputId}-message`;
    const describedBy =
      [ariaDescribedByProp, error || helperText ? messageId : undefined]
        .filter(Boolean)
        .join(" ") || undefined;

    return (
      <div className="w-full space-y-1.5 text-left">
        {label && (
          <label
            htmlFor={inputId}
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
          {leftIcon && (
            <div
              className="absolute left-3.5 pointer-events-none text-slate-500 shrink-0"
              aria-hidden="true"
            >
              {leftIcon}
            </div>
          )}

          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            required={required}
            aria-invalid={Boolean(error)}
            aria-required={isRequired || required || undefined}
            aria-describedby={describedBy}
            className={`w-full min-h-[44px] md:min-h-0 text-xs sm:text-sm font-medium text-slate-900 bg-[#F8FAFC] border rounded-xl placeholder:text-slate-500 transition-all duration-150 focus-visible:outline-none
              ${leftIcon ? "pl-10" : "pl-3.5"}
              ${rightIcon || error || success ? "pr-10" : "pr-3.5"}
              py-2.5 sm:py-3
              ${
                error
                  ? "border-rose-300 bg-rose-50/30 focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20"
                  : success
                  ? "border-emerald-300 bg-emerald-50/30 focus:border-[#047857] focus:ring-2 focus:ring-emerald-600/20"
                  : "border-slate-200 focus:bg-white focus:border-[#047857] focus:ring-2 focus:ring-emerald-600/20"
              }
              disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed
              ${className}
            `}
            {...props}
          />

          <div
            className="absolute right-3.5 flex items-center gap-1.5 pointer-events-none shrink-0"
            aria-hidden="true"
          >
            {error ? (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            ) : success ? (
              <CheckCircle2 className="w-4 h-4 text-[#047857]" />
            ) : (
              rightIcon && <span className="text-slate-500">{rightIcon}</span>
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

Input.displayName = "Input";
