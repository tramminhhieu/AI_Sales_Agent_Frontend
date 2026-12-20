import { delay, http, HttpResponse } from "msw";
import { API } from "@/constants/apiEndpoints";
import type {
  ChangePasswordRequest,
  LoginRequest,
  UpdateProfileRequest,
} from "@/features/auth/types/auth";
import { UserStatus } from "@/features/auth/types/enums";
import { mockUsers, toCurrentUser } from "../data/users";

/**
 * Mock token có dạng "mock-access.<userId>" để handler /me đọc lại được user.
 * BE thật sẽ dùng JWT; FE không cần biết bên trong token chứa gì.
 */
const BASE = import.meta.env.VITE_API_BASE_URL ?? "/api";
const url = (path: string) => `${BASE}${path}`;

const accessTokenOf = (userId: string) => `mock-access.${userId}.${Date.now()}`;
const refreshTokenOf = (userId: string) => `mock-refresh.${userId}`;

/** Đọc user từ header Authorization. Handler của feature khác dùng để kiểm tra quyền như BE thật. */
export function userFromHeader(authorization: string | null) {
  const userId = authorization?.replace("Bearer ", "").split(".")[1];
  return mockUsers.find(
    (u) => u.id === userId && u.status === UserStatus.ACTIVE,
  );
}

export const authHandlers = [
  http.post(url(API.AUTH.LOGIN), async ({ request }) => {
    await delay(600); // giả lập độ trễ mạng để thấy trạng thái loading
    const body = (await request.json()) as LoginRequest;
    const email = body.email.trim().toLowerCase();
    const user = mockUsers.find((u) => u.email === email);

    // Không nói rõ sai email hay sai mật khẩu, và tài khoản bị tắt cũng báo chung
    // → kẻ xấu không dò được email nào có tồn tại.
    if (
      !user ||
      user.password !== body.password ||
      user.status !== UserStatus.ACTIVE
    ) {
      return HttpResponse.json(
        { message: "Email or password is incorrect." },
        { status: 401 },
      );
    }

    return HttpResponse.json({
      accessToken: accessTokenOf(user.id),
      refreshToken: refreshTokenOf(user.id),
      user: toCurrentUser(user),
    });
  }),

  http.get(url(API.AUTH.ME), async ({ request }) => {
    await delay(200);
    const user = userFromHeader(request.headers.get("Authorization"));
    if (!user)
      return HttpResponse.json(
        { message: "Session expired." },
        { status: 401 },
      );
    return HttpResponse.json(toCurrentUser(user));
  }),

  http.put(url(API.AUTH.ME), async ({ request }) => {
    await delay(500);
    const user = userFromHeader(request.headers.get("Authorization"));
    if (!user)
      return HttpResponse.json(
        { message: "Session expired." },
        { status: 401 },
      );

    const { name } = (await request.json()) as UpdateProfileRequest;
    const trimmed = (name ?? "").trim();
    if (!trimmed)
      return HttpResponse.json(
        { message: "Name is required." },
        { status: 400 },
      );
    if (trimmed.length > 100)
      return HttpResponse.json(
        { message: "Name must be 100 characters or less." },
        { status: 400 },
      );

    user.name = trimmed; // dữ liệu mock nằm trong bộ nhớ, F5 sẽ quay về như cũ
    return HttpResponse.json(toCurrentUser(user));
  }),

  http.put(url(API.AUTH.CHANGE_PASSWORD), async ({ request }) => {
    await delay(600);
    const user = userFromHeader(request.headers.get("Authorization"));
    if (!user)
      return HttpResponse.json(
        { message: "Session expired." },
        { status: 401 },
      );

    const body = (await request.json()) as ChangePasswordRequest;
    if (body.currentPassword !== user.password) {
      return HttpResponse.json(
        { message: "Current password is incorrect." },
        { status: 400 },
      );
    }
    if (!body.newPassword)
      return HttpResponse.json(
        { message: "New password is required." },
        { status: 400 },
      );
    // TODO: khi nhóm chốt ràng buộc mật khẩu (độ dài, chữ + số...), BE kiểm tra ở đây và trả 400

    user.password = body.newPassword;
    return new HttpResponse(null, { status: 204 });
  }),

  http.post(url(API.AUTH.REFRESH), async ({ request }) => {
    const { refreshToken } = (await request.json()) as { refreshToken: string };
    const userId = refreshToken.split(".")[1];
    const user = mockUsers.find(
      (u) => u.id === userId && u.status === UserStatus.ACTIVE,
    );
    if (!user)
      return HttpResponse.json(
        { message: "Session expired." },
        { status: 401 },
      );
    return HttpResponse.json({ accessToken: accessTokenOf(user.id) });
  }),

  http.post(
    url(API.AUTH.LOGOUT),
    () => new HttpResponse(null, { status: 204 }),
  ),
];
