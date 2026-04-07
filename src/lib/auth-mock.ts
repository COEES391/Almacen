
import type { User } from './definitions';

// Cambia 'Admin' por 'Empleado' para probar las restricciones
export const MOCK_USER: User = { 
    id: '1', 
    name: 'Admin', 
    username: 'admin', 
    role: 'Admin' 
};

// Descomenta la línea de abajo y comenta la de arriba para probar como empleado
// export const MOCK_USER: User = { id: '2', name: 'Juan Pérez', username: 'jperez', role: 'Empleado' };
