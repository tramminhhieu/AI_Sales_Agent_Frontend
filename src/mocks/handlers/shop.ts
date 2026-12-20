import { delay, http, HttpResponse } from "msw";
import { API } from "@/constants/apiEndpoints";
import { RoleType } from "@/features/auth/types/enums";
import { InviteStatus, StaffStatus } from "@/features/shop/types/enums";
import type { CreateInviteRequest, Invite } from "@/features/shop/types/invite";
import type {
  StaffMember,
  UpdateStaffPermissionsRequest,
  UpdateStaffStatusRequest,
} from "@/features/shop/types/staff";
import {
  INVITE_VALID_DAYS,
  mockInvites,
  OTHER_SHOP_EMAILS,
} from "../data/invites";
import { mockUsers, type MockUser } from "../data/users";
import { userFromHeader } from "./auth";

const BASE = import.meta.env.VITE_API_BASE_URL ?? "/api";
const url = (path: string) => `${BASE}${path}`;

function toStaffMember(u: MockUser): StaffMember {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    status: u.status,
    // Owner luôn có mọi quyền, bất kể dữ liệu lưu gì
    permissions:
      u.role === RoleType.OWNER
        ? { editProducts: true, approveOrders: true }
        : u.permissions,
    joinedAt: u.joinedAt,
  };
}

/** Giống BE: chỉ OWNER được quản lý thành viên. Trả về [owner, null] hoặc [null, response lỗi]. */
function requireOwner(request: Request): [MockUser, null] | [null, Response] {
  const user = userFromHeader(request.headers.get("Authorization"));
  if (!user)
    return [
      null,
      HttpResponse.json({ message: "Session expired." }, { status: 401 }),
    ];
  if (user.role !== RoleType.OWNER) {
    return [
      null,
      HttpResponse.json(
        { message: "Only shop owners can manage members." },
        { status: 403 },
      ),
    ];
  }
  return [user, null];
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** PENDING mà quá hạn → EXPIRED (BE tính lúc trả về). */
function withComputedStatus(inv: Invite): Invite {
  const expired =
    inv.status === InviteStatus.PENDING &&
    Date.parse(inv.expiresAt) < Date.now();
  return expired ? { ...inv, status: InviteStatus.EXPIRED } : inv;
}

export const shopHandlers = [
  http.get(url(API.SHOP.STAFF), async ({ request }) => {
    await delay(400);
    const [, denied] = requireOwner(request);
    if (denied) return denied;

    // Owner lên trước, rồi theo tên
    const list = mockUsers
      .filter((u) => u.shopId === "shop_1")
      .sort((a, b) =>
        a.role === b.role
          ? a.name.localeCompare(b.name)
          : a.role === RoleType.OWNER
            ? -1
            : 1,
      )
      .map(toStaffMember);
    return HttpResponse.json(list);
  }),

  http.put(url(API.SHOP.STAFF_STATUS(":id")), async ({ request, params }) => {
    await delay(500);
    const [actor, denied] = requireOwner(request);
    if (denied) return denied;

    const target = mockUsers.find((u) => u.id === params.id);
    if (!target)
      return HttpResponse.json(
        { message: "Member not found." },
        { status: 404 },
      );

    const { status } = (await request.json()) as UpdateStaffStatusRequest;
    if (status !== StaffStatus.ACTIVE && status !== StaffStatus.INACTIVE) {
      return HttpResponse.json({ message: "Invalid status." }, { status: 400 });
    }
    // Quy tắc: không ai tự tắt tài khoản của chính mình
    // (→ shop luôn còn ít nhất 1 owner đang hoạt động: chính người đang thao tác)
    if (target.id === actor.id && status === StaffStatus.INACTIVE) {
      return HttpResponse.json(
        { message: "You can't turn off your own account." },
        { status: 400 },
      );
    }

    target.status = status;
    // Tắt tài khoản → request tiếp theo của người đó bị 401 (userFromHeader chỉ nhận ACTIVE)
    // → refresh cũng thất bại → họ bị đưa về trang login.
    return HttpResponse.json(toStaffMember(target));
  }),

  http.put(
    url(API.SHOP.STAFF_PERMISSIONS(":id")),
    async ({ request, params }) => {
      await delay(500);
      const [, denied] = requireOwner(request);
      if (denied) return denied;

      const target = mockUsers.find((u) => u.id === params.id);
      if (!target)
        return HttpResponse.json(
          { message: "Member not found." },
          { status: 404 },
        );
      if (target.role === RoleType.OWNER) {
        return HttpResponse.json(
          { message: "Owners always have every permission." },
          { status: 400 },
        );
      }

      const body = (await request.json()) as UpdateStaffPermissionsRequest;
      target.permissions = {
        editProducts: Boolean(body.editProducts),
        approveOrders: Boolean(body.approveOrders),
      };
      return HttpResponse.json(toStaffMember(target));
    },
  ),

  // ---------------- Invites ----------------

  http.get(url(API.SHOP.INVITES), async ({ request }) => {
    await delay(300);
    const [, denied] = requireOwner(request);
    if (denied) return denied;

    const list = mockInvites
      .map(withComputedStatus)
      .filter(
        (inv) =>
          inv.status === InviteStatus.PENDING ||
          inv.status === InviteStatus.EXPIRED,
      )
      .sort((a, b) => b.sentAt.localeCompare(a.sentAt));
    return HttpResponse.json(list);
  }),

  http.post(url(API.SHOP.INVITES), async ({ request }) => {
    await delay(600);
    const [, denied] = requireOwner(request);
    if (denied) return denied;

    const body = (await request.json()) as CreateInviteRequest;
    const email = (body.email ?? "").trim().toLowerCase();

    if (!EMAIL_PATTERN.test(email))
      return HttpResponse.json(
        { message: "Please enter a valid email." },
        { status: 400 },
      );
    if (body.role !== RoleType.OWNER && body.role !== RoleType.STAFF) {
      return HttpResponse.json({ message: "Invalid role." }, { status: 400 });
    }
    if (OTHER_SHOP_EMAILS.includes(email)) {
      return HttpResponse.json(
        {
          message:
            "This email already belongs to another shop and can't be invited.",
        },
        { status: 409 },
      );
    }
    if (mockUsers.some((u) => u.email === email)) {
      return HttpResponse.json(
        { message: "This person is already a member of your shop." },
        { status: 409 },
      );
    }
    const pending = mockInvites
      .map(withComputedStatus)
      .find(
        (inv) => inv.email === email && inv.status === InviteStatus.PENDING,
      );
    if (pending) {
      return HttpResponse.json(
        { message: "An invite is already pending for this email." },
        { status: 409 },
      );
    }

    // Lời mời cũ đã hết hạn của cùng email → coi như bị thay bằng lời mời mới
    mockInvites.forEach(
      (inv) => inv.email === email && (inv.status = InviteStatus.CANCELLED),
    );

    const now = Date.now();
    const invite: Invite = {
      id: `i${now}`,
      email,
      role: body.role,
      permissions:
        body.role === RoleType.OWNER
          ? { editProducts: true, approveOrders: true }
          : body.permissions,
      status: InviteStatus.PENDING,
      sentAt: new Date(now).toISOString(),
      expiresAt: new Date(now + INVITE_VALID_DAYS * 86_400_000).toISOString(),
    };
    mockInvites.push(invite);
    // BE thật: tạo token + gửi mail chứa link /invite?token=... (vd qua Amazon SES). Mock bỏ qua bước này.
    return HttpResponse.json(invite, { status: 201 });
  }),
];
