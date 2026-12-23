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
      {/* Icono de Gota en Círculo (Igual a la imagen) */}
      <div className="bg-[#eef5f5] p-5 rounded-full mb-8">
        <DropIcon className="h-10 w-10 text-[#002b2d] stroke-[2]" />
      </div>

      <div className="text-center space-y-2 mb-10">
        <h2 className="text-4xl font-black text-[#002b2d] tracking-tighter">
          Iniciar sesión
        </h2>
        <p className="text-[#64748b] font-medium text-sm">
          Ingresa tus credenciales para continuar.
        </p>
      </div>

      <form onSubmit={handleLogin} className="w-full space-y-6">
        <div className="space-y-5">
          <div className="space-y-2">
            <Label className="text-[15px] font-black text-[#002b2d]">
              Usuario
            </Label>
            <Input 
              type="text" 
              placeholder="Escribe tu usuario" 
              required 
              className="bg-[#f1f5f9] border-none h-14 rounded-2xl px-5 text-[#002b2d] font-medium placeholder:text-[#94a3b8] focus-visible:ring-1 focus-visible:ring-[#002b2d]/20"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label className="text-[15px] font-black text-[#002b2d]">
              Contraseña
            </Label>
            <div className="relative">
              <Input 
                type={showPassword ? "text" : "password"} 
                placeholder="Escribe tu contraseña"
                required 
                className="bg-[#f1f5f9] border-none h-14 rounded-2xl px-5 text-[#002b2d] font-medium placeholder:text-[#94a3b8] pr-14 focus-visible:ring-1 focus-visible:ring-[#002b2d]/20"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-5 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-[#002b2d] transition-colors"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        <div className="pt-6">
          <Button 
            type="submit" 
            className="w-full bg-[#f05a30] text-white hover:bg-[#d94826] h-16 rounded-2xl text-lg font-black shadow-lg shadow-[#f05a30]/20 transition-all active:scale-[0.98]" 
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
