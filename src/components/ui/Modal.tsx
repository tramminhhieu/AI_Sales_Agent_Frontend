import { useEffect, useId, type ReactNode } from "react";
import { X } from "lucide-react";

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Các nút ở chân modal (Cancel, Save...). */
  footer?: ReactNode;
  /** Modal rộng 760px thay vì 520px. */
  wide?: boolean;
}

/**
 * Popup dùng chung. Muốn mở thì render, muốn đóng thì thôi render:
 *   {isOpen && <Modal title="..." onClose={() => setIsOpen(false)}>...</Modal>}
 * Nhờ vậy mỗi lần mở là state bên trong (ô nhập, lỗi) được làm mới.
 */
export function Modal({ title, onClose, children, footer, wide = false }: ModalProps) {
  const titleId = useId();

  // Nhấn Esc → đóng
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="overlay"
      // Chỉ đóng khi bấm đúng vào nền tối, không đóng khi bấm bên trong modal
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={`modal ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="modal-header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}