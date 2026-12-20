import type { ReactNode } from "react";

type Tone = "neutral" | "success" | "warning" | "danger" | "info";

const TONE_CLASS: Record<Tone, string> = {
  neutral: "",
  success: "badge-success",
  warning: "badge-warning",
  danger: "badge-danger",
  info: "badge-info",
};

interface BadgeProps {
  tone?: Tone;
  /** Chấm tròn nhỏ phía trước (dùng cho trạng thái Active...). */
  dot?: boolean;
  children: ReactNode;
}

/** Badge gốc. Các XxxStatusBadge trong feature bọc lại component này. */
export function Badge({ tone = "neutral", dot = false, children }: BadgeProps) {
  return (
    <span className={`badge ${TONE_CLASS[tone]}`}>
      {dot && <span className="badge-dot" />}
      {children}
    </span>
  );
}