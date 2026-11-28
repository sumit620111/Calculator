import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import api from '../services/api';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

interface AuthResponse {
  token: string;
  user: AuthUser;
}

const TOKEN_KEY = 'splitsmart_token';
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const expireSession = () => {
      sessionStorage.removeItem(TOKEN_KEY);
      if (active) {
        setUser(null);
        setLoading(false);
      }
    };
    window.addEventListener('splitsmart:auth-expired', expireSession);
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (!token) {
      setLoading(false);
    } else {
      api.get<AuthUser>('/auth/me')
        .then(({ data }) => { if (active) setUser(data); })
        .catch(expireSession)
        .finally(() => { if (active) setLoading(false); });
    }
    return () => {
      active = false;
      window.removeEventListener('splitsmart:auth-expired', expireSession);
    };
  }, []);

  async function saveAuthResponse(request: Promise<{ data: AuthResponse }>) {
    const { data } = await request;
    sessionStorage.setItem(TOKEN_KEY, data.token);
    setUser(data.user);
  }

  async function login(email: string, password: string) {
    await saveAuthResponse(api.post<AuthResponse>('/auth/login', { email, password }));
  }

  async function signup(name: string, email: string, password: string) {
    await saveAuthResponse(api.post<AuthResponse>('/auth/signup', { name, email, password }));
  }

  function logout() {
    sessionStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }

  const value = useMemo(() => ({ user, loading, login, signup, logout }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}

export { TOKEN_KEY };
