import { delay, http, HttpResponse } from "msw";
import { API } from "@/constants/apiEndpoints";
import type { LoginRequest } from "@/features/auth/types/auth";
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

    // Sai email hoặc sai mật khẩu → vẫn báo chung
    if (!user || user.password !== body.password) {
      return HttpResponse.json(
        { message: "Email or password is incorrect." },
        { status: 401 },
      );
    }
    // Đúng mật khẩu nhưng tài khoản đã bị tắt → báo rõ
    if (user.status !== UserStatus.ACTIVE) {
      return HttpResponse.json(
        {
          message:
            "Your account has been turned off. Please contact the shop owner.",
        },
        { status: 403 },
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
