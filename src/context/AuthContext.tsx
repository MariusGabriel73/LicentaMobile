import React, { createContext, useContext, useEffect, useState } from 'react';
import { getAccount } from '../api/auth';
import { getCurrentPacientByUserId, getMedicByLogin } from '../api/entities';
import type { IPacient, IMedic } from '../types';

export type UserRole = 'ROLE_PACIENT' | 'ROLE_MEDIC' | 'ROLE_ADMIN' | 'ROLE_USER' | null;

interface AuthState {
  account: any | null;
  role: UserRole;
  isPacient: boolean;
  isMedic: boolean;
  isAdmin: boolean;
  pacient: IPacient | null;
  medic: IMedic | null;
  loading: boolean;
  reload: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  account: null, role: null,
  isPacient: false, isMedic: false, isAdmin: false,
  pacient: null, medic: null, loading: true,
  reload: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [account, setAccount] = useState<any>(null);
  const [pacient, setPacient] = useState<IPacient | null>(null);
  const [medic, setMedic] = useState<IMedic | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const acc = await getAccount();
      setAccount(acc);

      const authorities: string[] = acc?.authorities ?? [];

      if (authorities.includes('ROLE_PACIENT')) {
        try {
          const p = await getCurrentPacientByUserId(acc.id);
          setPacient(p);
        } catch { setPacient(null); }
      } else if (authorities.includes('ROLE_MEDIC')) {
        try {
          const m = await getMedicByLogin(acc.login);
          setMedic(m ?? null);
        } catch { setMedic(null); }
      }
    } catch {
      setAccount(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const authorities: string[] = account?.authorities ?? [];
  const isPacient = authorities.includes('ROLE_PACIENT');
  const isMedic = authorities.includes('ROLE_MEDIC');
  const isAdmin = authorities.includes('ROLE_ADMIN');

  let role: UserRole = null;
  if (isPacient) role = 'ROLE_PACIENT';
  else if (isMedic) role = 'ROLE_MEDIC';
  else if (isAdmin) role = 'ROLE_ADMIN';

  return (
    <AuthContext.Provider value={{ account, role, isPacient, isMedic, isAdmin, pacient, medic, loading, reload: load }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
