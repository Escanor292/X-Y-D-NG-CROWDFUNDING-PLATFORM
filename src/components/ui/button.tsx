import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "solid" | "gradient" | "primary" | "secondary" | "outline" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      default:
        "bg-[var(--app-btn-flat,var(--app-flat,#2563eb))] text-[var(--app-btn-flat-fg,var(--app-primary-foreground,#ffffff))] hover:bg-[var(--app-btn-flat-hover,var(--app-primary-hover,#1d4ed8))]",
      solid:
        "bg-[var(--app-btn-flat,var(--app-flat,#2563eb))] text-[var(--app-btn-flat-fg,var(--app-primary-foreground,#ffffff))] hover:bg-[var(--app-btn-flat-hover,var(--app-primary-hover,#1d4ed8))]",
      gradient:
        "gradient-green text-[var(--app-btn-gradient-active-fg,var(--app-btn-gradient-fg,#ffffff))] hover:brightness-110",
      primary:
        "bg-[var(--app-primary,#2563eb)] text-[var(--app-primary-foreground,#ffffff)] hover:bg-[var(--app-primary-hover,#1d4ed8)]",
      secondary:
        "bg-[var(--app-secondary,#6BCB77)] text-[var(--app-secondary-foreground,#0f172a)] hover:bg-[var(--app-secondary-hover,#57b563)]",
      outline:
        "border border-[var(--app-btn-outline-border,var(--border,#cbd5e1))] bg-[var(--app-btn-outline-bg,transparent)] text-[var(--app-btn-outline-text,var(--foreground,#091428))] hover:bg-[var(--app-btn-outline-hover-bg,rgba(15,23,42,0.04))]",
      ghost: "hover:bg-gray-100 dark:hover:bg-white/10",
      link: "text-[var(--app-primary,#2563eb)] underline-offset-4 hover:underline",
    };

    const sizes = {
      default: "h-10 px-4 py-2",
      sm: "h-8 px-3 text-xs",
      lg: "h-12 px-8 text-lg",
      icon: "h-10 w-10",
    };

    return (
      <button
        ref={ref}
        data-btn-type={variant === "gradient" ? "gradient" : undefined}
        className={cn(
          "inline-flex items-center justify-center rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-input-ring,var(--app-primary,#2563eb))] disabled:pointer-events-none disabled:opacity-50",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button };
