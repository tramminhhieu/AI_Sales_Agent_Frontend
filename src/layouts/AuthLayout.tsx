import { Outlet } from "react-router";

/** Khung trang đăng nhập: căn giữa, không menu. */
export default function AuthLayout() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas p-6">
      <div className="card w-full max-w-100">
        <div className="card-body p-7">
          <div className="mb-5 flex items-center justify-center gap-2">
            <div className="grid size-8 place-items-center rounded-md bg-primary text-sm font-bold text-fg-inverse">
              AI
            </div>
            <span className="text-lg font-semibold">AI Sales Chat Agent</span>
          </div>
          <Outlet />
        </div>
      </div>
    </main>
  );
}
