import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { getApiErrorMessage } from "@/utils";
import { authApi } from "../api/authApi";

/**
 * Ràng buộc mật khẩu mới — GOM VỀ MỘT CHỖ.
 * Hiện nhóm chưa có yêu cầu nên chỉ kiểm tra không rỗng.
 * Khi có quy tắc (vd ≥ 8 ký tự, có chữ và số), thêm vào đây, ví dụ:
 *   if (pw.length < 8) return "Use at least 8 characters.";
 *   if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Use both letters and numbers.";
 * Nhớ: BE cũng phải kiểm tra y hệt (mocks/handlers/auth.ts có chỗ TODO tương ứng).
 */
function validateNewPassword(pw: string): string | null {
  if (!pw) return "New password is required.";
  return null;
}

type Field = "current" | "next" | "confirm";
type Errors = Partial<Record<Field, string>>;

/** Card "Change password". */
export function ChangePasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 4000);
    return () => clearTimeout(timer);
  }, [saved]);

  function validate(): Errors {
    const e: Errors = {};
    if (!current) e.current = "Current password is required.";
    const nextError = validateNewPassword(next);
    if (nextError) e.next = nextError;
    else if (next === current)
      e.next = "New password must be different from your current password.";
    if (!confirm) e.confirm = "Please confirm your new password.";
    else if (confirm !== next) e.confirm = "Passwords do not match.";
    return e;
  }

  async function handleSubmit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    setSaved(false);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await authApi.changePassword({
        currentPassword: current,
        newPassword: next,
      });
      setCurrent("");
      setNext("");
      setConfirm("");
      setSaved(true);
    } catch (err) {
      // Lỗi thường gặp nhất: sai mật khẩu hiện tại → gắn vào ô đó
      setErrors({ current: getApiErrorMessage(err) });
      setCurrent("");
    } finally {
      setSaving(false);
    }
  }

  /** Gõ lại vào ô nào thì xoá lỗi của ô đó. */
  const clearError = (field: Field) =>
    setErrors((e) => ({ ...e, [field]: undefined }));

  const hasInput = Boolean(current || next || confirm);

  return (
    <section className="card">
      <div className="card-header">
        <h3>Change password</h3>
      </div>
      <form className="card-body" onSubmit={handleSubmit} noValidate>
        {saved && (
          <div className="alert alert-success" role="status">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden />
            <span>
              Password updated. Use your new password next time you log in.
            </span>
          </div>
        )}

        <Input
          label="Current password"
          type="password"
          required
          value={current}
          onChange={(e) => {
            setCurrent(e.target.value);
            clearError("current");
          }}
          error={errors.current}
          autoComplete="current-password"
          disabled={saving}
        />
        <Input
          label="New password"
          type="password"
          required
          value={next}
          onChange={(e) => {
            setNext(e.target.value);
            clearError("next");
          }}
          error={errors.next}
          autoComplete="new-password"
          disabled={saving}
        />
        <Input
          label="Confirm new password"
          type="password"
          required
          value={confirm}
          onChange={(e) => {
            setConfirm(e.target.value);
            clearError("confirm");
          }}
          error={errors.confirm}
          autoComplete="new-password"
          disabled={saving}
        />

        <Button
          type="submit"
          variant="primary"
          loading={saving}
          disabled={!hasInput}
        >
          Update password
        </Button>
        <p className="pt-2 text-xs text-fg-muted">
          You stay logged in here. All other devices will be logged out.
        </p>
      </form>
    </section>
  );
}
