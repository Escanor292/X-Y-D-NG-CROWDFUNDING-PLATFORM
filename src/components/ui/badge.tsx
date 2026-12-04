import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--app-input-ring,var(--app-primary,#2563eb))] focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground hover:opacity-90",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:opacity-90",
        info:
          "border-transparent badge-info",
        accent:
          "border-transparent badge-accent",
        brand:
          "border-transparent badge-brand",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground hover:opacity-90",
        outline:
          "border-[var(--app-btn-outline-border,var(--border,#e7e2d4))] text-[var(--app-btn-outline-text,var(--foreground,#091428))]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
