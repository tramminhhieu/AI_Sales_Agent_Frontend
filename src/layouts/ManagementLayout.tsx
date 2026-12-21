import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, Link } from "react-router";
import {
  Bot,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  Plug,
  Receipt,
  Store,
  Users,
  UserCog,
  Tags,
  History,
  Warehouse,
  ArrowLeftRight,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/hooks/useAuth";
import { RoleType } from "@/features/auth/types/enums";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** true = chỉ OWNER thấy. */
  ownerOnly?: boolean;
  /** true = chưa làm, hiện mờ và không bấm được. */
  soon?: boolean;
  /**
   * true = chỉ sáng khi URL khớp CHÍNH XÁC (vd /inventory, không sáng ở /inventory/history).
   * Không đặt = sáng cả ở trang con (vd /products sáng ở /products/p3).
   */
  end?: boolean;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

/** Thêm trang mới: bỏ `soon` của mục đó và khai báo route trong AppRouter. */
const NAV: NavSection[] = [
  {
    title: "Sell",
    items: [
      {
        to: "/dashboard",
        label: "Overview",
        icon: LayoutDashboard,
        soon: true,
      },
      {
        to: "/conversations",
        label: "Conversations",
        icon: MessageSquare,
        soon: true,
      },
      { to: "/orders", label: "Orders", icon: Receipt, soon: true },
    ],
  },
  {
    title: "Catalog",
    items: [
      { to: "/products", label: "Products", icon: Package },
      { to: "/categories", label: "Categories", icon: Tags },
    ],
  },
  {
    title: "Inventory",
    items: [
      { to: "/inventory", label: "Stock levels", icon: Warehouse, end: true },
      {
        to: "/inventory/slip",
        label: "Stock in / out",
        icon: ArrowLeftRight,
        soon: true,
      },
      {
        to: "/inventory/history",
        label: "Stock history",
        icon: History,
        soon: true,
      },
    ],
  },
  {
    title: "Shop",
    items: [
      {
        to: "/members",
        label: "Members",
        icon: Users,
        ownerOnly: true,
      },
      {
        to: "/agent",
        label: "AI agent",
        icon: Bot,
        ownerOnly: true,
        soon: true,
      },
      {
        to: "/channels",
        label: "Channels",
        icon: Plug,
        ownerOnly: true,
        soon: true,
      },
      {
        to: "/shop-settings",
        label: "Shop settings",
        icon: Store,
        ownerOnly: true,
        soon: true,
      },
    ],
  },
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

/** Sidebar + Topbar + <Outlet/>. Menu lọc theo role. */
export default function ManagementLayout() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Bấm ra ngoài dropdown → đóng
  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [menuOpen]);

  if (!user) return null; // PrivateRoute đã chặn, dòng này chỉ để TypeScript yên tâm

  const isOwner = user.role === RoleType.OWNER;
  const sections = NAV.map((s) => ({
    ...s,
    items: s.items.filter((i) => !i.ownerOnly || isOwner),
  })).filter((s) => s.items.length > 0);

  return (
    <div className="flex min-h-screen">
      <aside className="sidebar">
        <div className="flex items-center gap-2 border-b border-line p-4">
          <div className="grid size-8 shrink-0 place-items-center rounded-md bg-primary text-sm font-bold text-fg-inverse">
            AI
          </div>
          <div className="min-w-0">
            <div className="truncate font-semibold">{user.shopName}</div>
            <div className="text-xs text-fg-muted">AI Sales Chat Agent</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-2">
          {sections.map((section) => (
            <div key={section.title}>
              <div className="nav-section">{section.title}</div>
              {section.items.map(({ to, label, icon: Icon, soon, end }) =>
                soon ? (
                  <span
                    key={to}
                    className="nav-link is-disabled"
                    title="Coming soon"
                  >
                    <Icon className="size-4" aria-hidden />
                    {label}
                    <span className="badge ml-auto">Soon</span>
                  </span>
                ) : (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `nav-link ${isActive ? "is-active" : ""}`
                    }
                  >
                    <Icon className="size-4" aria-hidden />
                    {label}
                  </NavLink>
                ),
              )}
            </div>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="topbar">
          <div className="ml-auto flex items-center gap-3">
            <Badge tone={isOwner ? "info" : "neutral"}>
              {isOwner ? "Owner" : "Staff"}
            </Badge>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                className="btn btn-ghost"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((o) => !o)}
              >
                <span className="avatar">{initials(user.name)}</span>
                {user.name}
                <ChevronDown className="size-4" aria-hidden />
              </button>

              {menuOpen && (
                <div className="menu" role="menu">
                  <div className="px-3 py-2">
                    <div className="font-semibold">{user.name}</div>
                    <div className="text-xs text-fg-muted">{user.email}</div>
                  </div>
                  <div className="menu-separator" />
                  <Link
                    to="/account"
                    role="menuitem"
                    className="menu-item flex items-center gap-2"
                    onClick={() => setMenuOpen(false)}
                  >
                    <UserCog className="size-4" aria-hidden />
                    Account settings
                  </Link>
                  <div className="menu-separator" />
                  <button
                    type="button"
                    role="menuitem"
                    className="menu-item flex items-center gap-2"
                    onClick={() => void logout()}
                  >
                    <LogOut className="size-4" aria-hidden />
                    Log out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="page">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
