
'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import type { User } from './definitions';

interface RoleContextType {
  role: User['role']; // El rol que se está visualizando/simulando
  setRole: (role: User['role']) => void;
  user: User; // El usuario real que inició sesión
  setUser: (user: User) => void;
}

const RoleContext = createContext<RoleContextType | undefined>(undefined);

export function RoleProvider({ children }: { children: ReactNode }) {
  const [viewRole, setViewRole] = useState<User['role']>('Admin');
  const [authenticatedUser, setAuthenticatedUser] = useState<User>({
    id: '1',
    name: 'Administrador',
    username: 'admin',
    role: 'Admin',
  });

  // Al establecer el usuario inicial (login), también establecemos su rol de vista
  const setUser = (user: User) => {
    setAuthenticatedUser(user);
    setViewRole(user.role);
  };

  const setRole = (role: User['role']) => {
    setViewRole(role);
  };

  return (
    <RoleContext.Provider value={{ 
        role: viewRole, 
        setRole, 
        user: authenticatedUser, 
        setUser 
    }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  const context = useContext(RoleContext);
  if (context === undefined) {
    throw new Error('useRole must be used within a RoleProvider');
  }
  return context;
}
