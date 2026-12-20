import { Link } from "react-router";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas p-6">
      <div className="card w-full max-w-100">
        <div className="empty">
          <h2 className="mb-2 text-fg">Page not found</h2>
          <p className="mb-4">This page doesn't exist yet.</p>
          <Link to="/" className="btn hover:no-underline">
            Go back
          </Link>
        </div>
      </div>
    </main>
  );
}
