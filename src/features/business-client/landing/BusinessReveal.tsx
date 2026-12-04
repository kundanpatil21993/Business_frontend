import type { ReactNode } from "react";

interface BusinessRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  variant?: "up" | "left" | "scale";
}

export default function BusinessReveal({ children, className }: BusinessRevealProps) {
  return <div className={className}>{children}</div>;
}
