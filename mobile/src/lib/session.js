import { createContext, useContext, useEffect, useState } from 'react';
import { api, setToken, setUnauthorizedHandler } from './api';
import { storage } from './storage';

const SessionContext = createContext(null);
export const useSession = () => useContext(SessionContext);

export function SessionProvider({ children }) {
  const [state, setState] = useState({ loading: true, user: null });

  const signOut = async () => {
    setToken(null);
    await storage.remove('token');
    setState({ loading: false, user: null });
  };

  useEffect(() => {
    setUnauthorizedHandler(signOut);
    (async () => {
      const saved = await storage.get('token');
      if (!saved) return setState({ loading: false, user: null });
      setToken(saved);
      try {
        const { user } = await api('/auth/me');
        setState({ loading: false, user });
      } catch (err) {
        // keep the token if the server is only unreachable
        if (err.status === 401) await storage.remove('token');
        setToken(null);
        setState({ loading: false, user: null });
      }
    })();
  }, []);

  const signIn = async (username, password) => {
    const { token, user } = await api('/auth/login', {
      method: 'POST',
      body: { username, password },
    });
    setToken(token);
    await storage.set('token', token);
    setState({ loading: false, user });
  };

  return (
    <SessionContext.Provider value={{ ...state, signIn, signOut }}>
      {children}
    </SessionContext.Provider>
  );
}
