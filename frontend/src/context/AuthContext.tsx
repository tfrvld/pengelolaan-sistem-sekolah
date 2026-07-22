import { createContext, useContext, useState, type ReactNode } from "react";
import type { UserAkun } from "../types";

interface AuthContextValue {
  curUser: UserAkun | null;
  login: (user: UserAkun) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [curUser, setCurUser] = useState<UserAkun | null>(null);

  function login(user: UserAkun) {
    setCurUser(user);
  }

  function logout() {
    setCurUser(null);
  }

  return (
    <AuthContext.Provider value={{ curUser, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus dipakai di dalam AuthProvider");
  return ctx;
}
