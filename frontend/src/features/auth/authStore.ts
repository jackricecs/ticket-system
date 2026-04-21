import { create } from "zustand";
import type { LoginResponse, User } from "@/lib/types";
import { api, configureApi } from "@/lib/api";

interface AuthState {
  accessToken: string | null;
  user: User | null;
  // `undefined` = unknown (initial), after bootstrap either becomes `null` (logged out) or a user.
  bootstrapped: boolean;

  setToken: (token: string | null) => void;
  setUser: (user: User | null) => void;
  login: (res: LoginResponse) => void;
  logout: () => Promise<void>;
  bootstrap: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  user: null,
  bootstrapped: false,

  setToken: (token) => set({ accessToken: token }),
  setUser: (user) => set({ user }),

  login: (res) => set({ accessToken: res.accessToken, user: res.user }),

  logout: async () => {
    try {
      await api.post<null>("/auth/logout");
    } catch {
      // ignore; we clear local state regardless
    }
    set({ accessToken: null, user: null });
  },

  bootstrap: async () => {
    if (get().bootstrapped) return;
    try {
      const ok = await api.refresh();
      if (ok) {
        const me = await api.get<User>("/auth/me");
        set({ user: me });
      }
    } catch {
      // not logged in — fine
    } finally {
      set({ bootstrapped: true });
    }
  },
}));

// Wire the API client to the auth store so bearer tokens are automatic
// and 401-after-refresh clears the session.
configureApi({
  getAccessToken: () => useAuthStore.getState().accessToken,
  setAccessToken: (token) => useAuthStore.setState({ accessToken: token }),
  onUnauthorized: () => useAuthStore.setState({ accessToken: null, user: null }),
});

export function useCurrentUser(): User | null {
  return useAuthStore((s) => s.user);
}

export function useIsAuthed(): boolean {
  return !!useAuthStore((s) => s.user);
}

export function useHasRole(...roles: Array<"REQUESTER" | "IT_STAFF" | "ADMIN">): boolean {
  const role = useAuthStore((s) => s.user?.role);
  if (!role) return false;
  return roles.includes(role);
}
