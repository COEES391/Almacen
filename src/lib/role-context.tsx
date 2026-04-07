
'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import type { User } from './definitions';

interface RoleContextType {
  role: User['role'];
  setRole: (role: User['role']) => void;
  user: User;
}

const RoleContext = createContext<RoleContextType | undefined>(undefined);

export function RoleProvider({ children }: { children: ReactNode }) {
  const [currentRole, setCurrentRole] = useState<User['role']>('Admin');

  const user: User = {
    id: '1',
    name: currentRole === 'Admin' ? 'Administrador' : 'Empleado de Ventas',
    username: currentRole === 'Admin' ? 'admin' : 'empleado',
    role: currentRole,
  };

  return (
    <RoleContext.Provider value={{ role: currentRole, setRole: setCurrentRole, user }}>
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
