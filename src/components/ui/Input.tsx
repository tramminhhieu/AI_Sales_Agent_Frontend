import { useId, type ComponentProps, type ReactNode } from "react";

interface InputProps extends ComponentProps<"input"> {
  label?: string;
  /** Nội dung bên phải nhãn, ví dụ link "Forgot password?". */
  labelAction?: ReactNode;
  hint?: string;
  error?: string;
}

/** Ô nhập dùng chung: nhãn + input + gợi ý/lỗi, bọc trong .field. */
export function Input({
  label,
  labelAction,
  hint,
  error,
  required,
  id,
  className = "",
  ...rest
}: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-msg`;
  const message = error ?? hint;

  return (
    <div className="field">
      {(label || labelAction) && (
        <div className="mb-1 flex items-center gap-2">
          {label && (
            <label htmlFor={inputId} className={`label mb-0 ${required ? "label-required" : ""}`}>
              {label}
            </label>
          )}
          {labelAction && <span className="ml-auto text-sm">{labelAction}</span>}
        </div>
      )}
      <input
        id={inputId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={message ? messageId : undefined}
        className={`input ${error ? "input-error" : ""} ${className}`}
        {...rest}
      />
      {message && (
        <p id={messageId} className={error ? "field-error" : "hint"}>
          {message}
        </p>
      )}
    </div>
  );
}