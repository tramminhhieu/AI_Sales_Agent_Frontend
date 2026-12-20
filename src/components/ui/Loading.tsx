import { Loader2 } from "lucide-react";

interface LoadingProps {
  label?: string;
  /** true = chiếm cả màn hình (dùng khi app đang khôi phục phiên). */
  fullScreen?: boolean;
}

export function Loading({ label = "Loading…", fullScreen = false }: LoadingProps) {
  return (
    <div
      role="status"
      className={`flex items-center justify-center gap-2 text-fg-muted ${fullScreen ? "min-h-screen" : "p-10"}`}
    >
      <Loader2 className="size-5 animate-spin" aria-hidden />
      <span>{label}</span>
    </div>
  );
}