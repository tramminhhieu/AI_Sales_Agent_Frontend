import { createContext } from "react";
import type { CurrentUser, LoginRequest } from "@/features/auth/types/auth";
import type { RoleType } from "@/features/auth/types/enums";

export interface AuthContextValue {
  user: CurrentUser | null;
  role: RoleType | null;
  shopId: string | null;
  isInitializing: boolean;
  login: (body: LoginRequest) => Promise<CurrentUser>;
  logout: () => Promise<void>;
  updateCurrentUser: (user: CurrentUser) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
