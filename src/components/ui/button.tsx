import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[12px] font-semibold tracking-[-0.02em] transition-colors duration-[var(--dur-fast)] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-primary text-on-primary hover:bg-[var(--brand-lime,#CDFF8C)] hover:text-[var(--brand-ink,#082A1C)]",
        secondary: "border border-border bg-surface text-text hover:bg-[var(--brand-lime,#CDFF8C)] hover:text-[var(--brand-ink,#082A1C)] hover:border-transparent",
        ghost: "text-text hover:bg-surface-2",
        destructive: "bg-danger text-bg hover:opacity-90",
        link: "text-accent underline-offset-4 hover:underline",
      },
      size: { sm: "h-9 px-3.5 text-[13px]", md: "h-11 px-5 text-[15px]", lg: "h-12 px-6 text-base" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants>;

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
