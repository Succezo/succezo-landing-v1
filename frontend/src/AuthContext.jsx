/**
 * AuthContext - Authentication context for the BookMe platform
 */

import React, { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(() => {
    const s = localStorage.getItem('bookme_admin');
    return s ? JSON.parse(s) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('bookme_token'));

  const login = (data) => {
    setAdmin(data.admin);
    setToken(data.token);
    localStorage.setItem('bookme_admin', JSON.stringify(data.admin));
    localStorage.setItem('bookme_token', data.token);
  };

  const logout = () => {
    setAdmin(null);
    setToken(null);
    localStorage.removeItem('bookme_admin');
    localStorage.removeItem('bookme_token');
  };

  return (
    <AuthContext.Provider value={{ admin, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() { return useContext(AuthContext); }
