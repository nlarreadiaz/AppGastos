import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex h-6 items-center rounded-md border px-2 text-xs font-medium",
  {
    defaultVariants: {
      variant: "default",
    },
    variants: {
      variant: {
        approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
        default: "border-slate-200 bg-slate-50 text-slate-700",
        pending: "border-amber-200 bg-amber-50 text-amber-700",
        rejected: "border-rose-200 bg-rose-50 text-rose-700",
        sky: "border-sky-200 bg-sky-50 text-sky-700",
      },
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ className, variant }))} {...props} />
  );
}
