'use client';
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface AuthUser { username: string; orgName: string; logo?: string; }
interface AuthCtx { user: AuthUser | null; login: (u: AuthUser) => void; logout: () => void; }

const Ctx = createContext<AuthCtx>({ user: null, login: () => {}, logout: () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('smartcard_user');
    if (saved) setUser(JSON.parse(saved));
  }, []);

  const login = (u: AuthUser) => { setUser(u); localStorage.setItem('smartcard_user', JSON.stringify(u)); };
  const logout = () => { setUser(null); localStorage.removeItem('smartcard_user'); };

  return <Ctx.Provider value={{ user, login, logout }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
