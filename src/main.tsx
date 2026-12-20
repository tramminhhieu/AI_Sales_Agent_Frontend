import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

/**
 * Bật MSW TRƯỚC khi render, để request đầu tiên (vd /auth/me) đã bị mock bắt.
 * Import động → khi VITE_ENABLE_MOCK khác "true", code MSW không vào bundle chính.
 */
async function prepare() {
  if (import.meta.env.VITE_ENABLE_MOCK === "true") {
    const { enableMocking } = await import("./mocks/browser");
    await enableMocking();
  }
}

void prepare().then(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});