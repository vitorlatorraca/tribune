import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const styles: Record<Variant, string> = {
  primary:
    "bg-floodlight text-white hover:bg-floodlight-deep shadow-sm disabled:opacity-50",
  secondary:
    "bg-white text-ink border border-line hover:bg-rail disabled:opacity-50",
  ghost: "bg-transparent text-ink hover:bg-rail disabled:opacity-50",
  danger: "bg-attention text-white hover:opacity-90 disabled:opacity-50",
};

export function Button({
  className,
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-floodlight",
        styles[variant],
        className,
      )}
      {...props}
    />
  );
}
