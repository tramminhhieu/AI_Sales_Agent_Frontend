import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/hooks/useAuth";
import { getApiErrorMessage } from "@/utils";
import { authApi } from "../api/authApi";

const MAX_NAME_LENGTH = 100;

/** Card "Profile": email chỉ xem, tên đổi được. */
export function ProfileForm() {
  const { user, updateCurrentUser } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Thông báo "Saved" tự ẩn sau 4 giây
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 4000);
    return () => clearTimeout(timer);
  }, [saved]);

  if (!user) return null;

  const trimmed = name.trim();
  const isChanged = trimmed !== user.name;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!trimmed) return setError("Name is required.");

    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const updated = await authApi.updateProfile({ name: trimmed });
      updateCurrentUser(updated); // topbar đổi tên ngay, không cần F5
      setName(updated.name);
      setSaved(true);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card">
      <div className="card-header">
        <h3>Profile</h3>
      </div>
      <form className="card-body" onSubmit={handleSubmit} noValidate>
        {saved && (
          <div className="alert alert-success" role="status">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden />
            <span>Profile saved.</span>
          </div>
        )}

        <Input
          label="Login email"
          value={user.email}
          readOnly
          hint="Login email can't be changed."
        />

        <Input
          label="Full name"
          required
          value={name}
          maxLength={MAX_NAME_LENGTH}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
          error={error ?? undefined}
          disabled={saving}
          autoComplete="name"
        />

        <Button
          type="submit"
          variant="primary"
          loading={saving}
          disabled={!isChanged || !trimmed}
        >
          Save changes
        </Button>
      </form>
    </section>
  );
}
