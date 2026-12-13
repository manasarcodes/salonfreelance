import React, { createContext, useContext, useEffect, useState } from "react";
import type { User } from "@salon/shared";
import { getMobileToken, mobileApi, setMobileToken } from "../lib/api";

type LoginPayload = { email?: string; phone?: string; password: string };

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (emailOrPayload: string | LoginPayload, password?: string) => Promise<User>;
  register: (payload: {
    name: string;
    phone: string;
    password: string;
    email?: string;
    marketing_consent: boolean;
  }) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const token = await getMobileToken();
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const me = await mobileApi.me();
        setUser(me);
      } catch {
        await setMobileToken(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = async (emailOrPayload: string | LoginPayload, password?: string) => {
    const body: LoginPayload =
      typeof emailOrPayload === "string"
        ? { email: emailOrPayload, password: password || "" }
        : emailOrPayload;
    const res = await mobileApi.login(body);
    await setMobileToken(res.access_token);
    setUser(res.user);
    return res.user;
  };

  const register = async (payload: {
    name: string;
    phone: string;
    password: string;
    email?: string;
    marketing_consent: boolean;
  }) => {
    const res = await mobileApi.register(payload);
    await setMobileToken(res.access_token);
    setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    await setMobileToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
