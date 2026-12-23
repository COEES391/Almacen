'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DropIcon } from '@/components/icons';
import { useFirestore } from '@/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { useRole } from '@/lib/role-context';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Eye, EyeOff } from 'lucide-react';

export function LoginForm() {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('12345');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const db = useFirestore();
  const { setRole, setUser } = useRole();
  const { toast } = useToast();
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) return;

    setIsLoading(true);

    try {
      const usersRef = collection(db, 'user_profiles');
      const q = query(
        usersRef, 
        where('username', '==', username), 
        where('password', '==', password)
      );
      
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        const userData = querySnapshot.docs[0].data();
        
        setRole(userData.role as any);
        setUser({
            id: userData.id,
            name: userData.name,
            username: userData.username,
            role: userData.role as any
        });

        toast({
          title: "Acceso autorizado",
          description: `Bienvenido, ${userData.name}.`,
        });

        router.push('/dashboard');
      } else {
        // Fallback para admin por defecto si no hay base de datos poblada
        if (username === 'admin' && password === '12345') {
            setRole('Admin');
            router.push('/dashboard');
            return;
        }

        toast({
          variant: "destructive",
          title: "Error de acceso",
          description: "Credenciales no válidas.",
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error de sistema",
        description: "No se pudo conectar con el servidor.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center w-full">
      {/* Icono de Gota Superior en Círculo */}
      <div className="bg-[#eef2f3] p-4 rounded-full mb-6">
        <DropIcon className="h-10 w-10 text-[#002b2d]" />
      </div>

      <div className="text-center space-y-2 mb-10">
        <h2 className="text-3xl font-black text-[#002b2d] tracking-tight">
          Iniciar sesión
        </h2>
        <p className="text-muted-foreground font-medium text-sm">
          Ingresa tus credenciales para continuar.
        </p>
      </div>

      <form onSubmit={handleLogin} className="w-full space-y-6">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-sm font-black text-[#002b2d] uppercase tracking-tight">
              Usuario
            </Label>
            <Input 
              type="text" 
              placeholder="Escribe tu usuario" 
              required 
              className="bg-[#f8fafb] border-muted h-12 rounded-xl px-4 text-[#002b2d] font-medium"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-black text-[#002b2d] uppercase tracking-tight">
              Contraseña
            </Label>
            <div className="relative">
              <Input 
                type={showPassword ? "text" : "password"} 
                placeholder="Escribe tu contraseña"
                required 
                className="bg-[#f8fafb] border-muted h-12 rounded-xl px-4 text-[#002b2d] font-medium pr-12"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-[#002b2d]"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        <div className="pt-4">
          <Button 
            type="submit" 
            className="w-full bg-[#f05a30] text-white hover:bg-[#d94826] h-14 rounded-xl text-lg font-bold shadow-lg" 
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : 'Iniciar sesión'}
          </Button>
        </div>
      </form>
    </div>
  );
}
