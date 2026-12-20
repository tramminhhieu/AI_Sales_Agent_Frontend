import { Navigate } from "react-router";
import { useAuth } from "@/hooks/useAuth";
import { LoginForm } from "../components/LoginForm";

export default function Login() {
  const { user } = useAuth();

  // Đã đăng nhập mà vào /login → đưa thẳng vào trong
  if (user) return <Navigate to="/products" replace />;

  return (
    <>
      <h1 className="mb-1 text-center">Log in</h1>
      <p className="mb-5 text-center text-fg-muted">to your shop dashboard</p>
      <LoginForm />
      <p className="mt-5 text-center text-sm text-fg-muted">
        No sign-up here. Your shop owner invites you by email.
      </p>
    </>
  );
}
