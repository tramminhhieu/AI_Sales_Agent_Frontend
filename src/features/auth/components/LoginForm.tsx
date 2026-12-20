import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/hooks/useAuth";
import { getApiErrorMessage } from "@/utils";

const AFTER_LOGIN_PATH = "/products";

export function LoginForm() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(emailValue: string, passwordValue: string) {
    setError(null);
    if (!emailValue.trim() || !passwordValue) {
      setError("Please enter your email and password.");
      return;
    }
    setSubmitting(true);
    try {
      await login({
        email: emailValue.trim().toLowerCase(),
        password: passwordValue,
      });
      navigate(AFTER_LOGIN_PATH, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err));
      setPassword(""); // sai thì xoá mật khẩu, giữ email
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void submit(email, password);
  }

  return (
    <>
      {error && (
        <div className="alert alert-danger" role="alert">
          <AlertCircle className="size-4 shrink-0" aria-hidden />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@shop.com"
          autoComplete="username"
          autoFocus
          disabled={submitting}
        />
        <Input
          label="Password"
          labelAction={<Link to="/forgot-password">Forgot password?</Link>}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          disabled={submitting}
        />
        <Button
          type="submit"
          variant="primary"
          className="w-full"
          loading={submitting}
        >
          {submitting ? "Logging in…" : "Log in"}
        </Button>
      </form>
    </>
  );
}
