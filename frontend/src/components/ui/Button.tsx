import React, { ButtonHTMLAttributes, forwardRef } from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "success"
  | "link";

export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = "primary",
      size = "md",
      isLoading = false,
      leftIcon,
      rightIcon,
      className = "",
      disabled,
      ...props
    },
    ref
  ) => {
    // Base styles
    const baseStyles =
      "inline-flex items-center justify-center font-bold transition-all duration-200 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-[0.98]";

    // Variant styles following design.md with WCAG AA contrast
    const variantStyles: Record<ButtonVariant, string> = {
      primary:
        "bg-[#047857] hover:bg-[#065F46] text-white shadow-sm hover:shadow-emerald-glow focus-visible:ring-[#047857]",
      secondary:
        "bg-slate-100 hover:bg-slate-200 text-slate-800 focus-visible:ring-slate-500",
      outline:
        "bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 focus-visible:ring-[#047857] shadow-sm",
      ghost:
        "bg-transparent hover:bg-slate-100 text-slate-700 focus-visible:ring-slate-500",
      danger:
        "bg-rose-600 hover:bg-rose-700 text-white shadow-sm focus-visible:ring-rose-600",
      success:
        "bg-[#047857] hover:bg-[#059669] text-white shadow-sm focus-visible:ring-[#047857]",
      link: "bg-transparent text-[#047857] hover:underline p-0 h-auto shadow-none focus-visible:ring-[#047857] active:scale-100",
    };

    // Size styles with rounded-xl for standard buttons and >= 44px mobile touch targets
    const sizeStyles: Record<ButtonSize, string> = {
      sm: `text-xs px-3 py-1.5 rounded-lg gap-1.5 ${
        variant === "link" ? "" : "min-h-[44px] md:min-h-0"
      }`,
      md: `text-xs sm:text-sm px-4 py-2.5 rounded-xl gap-2 ${
        variant === "link" ? "" : "min-h-[44px] md:min-h-0"
      }`,
      lg: `text-sm sm:text-base px-5 py-3.5 rounded-xl gap-2.5 ${
        variant === "link" ? "" : "min-h-[44px] md:min-h-0"
      }`,
      icon: "p-2 sm:p-2.5 rounded-xl min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
        ) : (
          leftIcon && <span className="shrink-0" aria-hidden="true">{leftIcon}</span>
        )}
        {children && <span>{children}</span>}
        {!isLoading && rightIcon && (
          <span className="shrink-0" aria-hidden="true">{rightIcon}</span>
        )}
      </button>
    );
  }
);

Button.displayName = "Button";
