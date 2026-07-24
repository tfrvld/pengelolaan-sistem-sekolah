import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  login as loginService,
  logout as logoutService,
  ambilProfilUser,
  pantauStatusLogin,
} from "../services/authService";
import type { UserAkun } from "../types";

interface AuthContextValue {
  curUser: UserAkun | null;
  initializing: boolean;
  login: (nama: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  tandaiPasswordSudahDiganti: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [curUser, setCurUser] = useState<UserAkun | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    const unsub = pantauStatusLogin(async (firebaseUser) => {
      if (firebaseUser) {
        const profil = await ambilProfilUser(firebaseUser.uid);
        setCurUser(profil);
      } else {
        setCurUser(null);
      }
      setInitializing(false);
    });
    return unsub;
  }, []);

  async function login(nama: string, password: string) {
    const profil = await loginService(nama, password);
    setCurUser(profil);
  }

  async function logout() {
    await logoutService();
  }

  function tandaiPasswordSudahDiganti() {
    setCurUser((u) => (u ? { ...u, wajibGantiPassword: false } : u));
  }

  return (
    <AuthContext.Provider value={{ curUser, initializing, login, logout, tandaiPasswordSudahDiganti }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus dipakai di dalam AuthProvider");
  return ctx;
}
