import { setupWorker } from "msw/browser";
import { authHandlers } from "./handlers/auth";
import { catalogHandlers } from "./handlers/catalog";

/** Gom handler của mọi feature. Thêm feature mới: import và rải vào đây. */
export const worker = setupWorker(...authHandlers, ...catalogHandlers);

/** Chỉ bật MSW khi VITE_ENABLE_MOCK=true. Được gọi từ main.tsx trước khi render. */
export async function enableMocking(): Promise<void> {
  if (import.meta.env.VITE_ENABLE_MOCK !== "true") return;
  await worker.start({ onUnhandledFrame: "bypass" });
}
