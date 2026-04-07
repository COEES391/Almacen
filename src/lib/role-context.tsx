
'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import type { User } from './definitions';

interface RoleContextType {
  role: User['role'];
  setRole: (role: User['role']) => void;
  user: User;
  setUser: (user: User) => void;
}

const RoleContext = createContext<RoleContextType | undefined>(undefined);

export function RoleProvider({ children }: { children: ReactNode }) {
  const [currentRole, setCurrentRole] = useState<User['role']>('Admin');
  const [currentUser, setCurrentUser] = useState<User>({
    id: '1',
    name: 'Administrador',
    username: 'admin',
    role: 'Admin',
  });

  // Cuando el rol cambia manualmente vía demo, actualizamos el objeto de usuario base
  const setRole = (role: User['role']) => {
      setCurrentRole(role);
      setCurrentUser(prev => ({
          ...prev,
          name: role === 'Admin' ? 'Administrador' : 'Empleado de Ventas',
          username: role === 'Admin' ? 'admin' : 'empleado',
          role: role
      }));
  };

  return (
    <RoleContext.Provider value={{ 
        role: currentRole, 
        setRole, 
        user: currentUser, 
        setUser: setCurrentUser 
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
