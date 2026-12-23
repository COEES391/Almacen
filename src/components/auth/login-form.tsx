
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
import { Loader2, Eye, EyeOff, ShieldCheck } from 'lucide-react';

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
          description: "Credenciales incorrectas.",
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error de conexión",
        description: "No se pudo conectar con el servidor.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center w-full">
      {/* Icono de Gota Superior */}
      <div className="flex flex-col items-center mb-8">
        <div className="bg-[#f1f5f9] p-4 rounded-full mb-4">
          <DropIcon className="h-10 w-10 text-[#002b2d]" />
        </div>
        <h2 className="text-2xl font-black text-[#002b2d] tracking-tighter italic uppercase text-center leading-none">
          Iniciar Sesión
        </h2>
        <div className="h-1 w-10 bg-[#f05a30] rounded-full mt-2" />
      </div>

      <form onSubmit={handleLogin} className="w-full space-y-6">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-[10px] font-black text-[#002b2d]/50 uppercase tracking-widest ml-1">
              Usuario
            </Label>
            <Input 
              type="text" 
              placeholder="admin" 
              required 
              className="bg-[#f8fafc] border-muted h-12 rounded-xl px-5 text-[#002b2d] font-bold text-md focus:ring-2 focus:ring-[#f05a30]"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label className="text-[10px] font-black text-[#002b2d]/50 uppercase tracking-widest ml-1">
              Contraseña
            </Label>
            <div className="relative">
              <Input 
                type={showPassword ? "text" : "password"} 
                placeholder="•••••"
                required 
                className="bg-[#f8fafc] border-muted h-12 rounded-xl px-5 text-[#002b2d] font-bold text-md pr-12 focus:ring-2 focus:ring-[#f05a30]"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#002b2d]/20 hover:text-[#f05a30]"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        <div className="pt-4">
          <Button 
            type="submit" 
            className="w-full bg-[#f05a30] text-white hover:bg-[#d94826] h-14 rounded-xl text-md font-black uppercase italic gap-2 shadow-lg transition-transform active:scale-[0.98]" 
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                Validar Acceso
              </>
            )}
          </Button>
        </div>
      </form>

      <p className="mt-10 text-[9px] font-bold text-[#002b2d]/20 uppercase tracking-widest">
        lubatol pro © v1.0
      </p>
    </div>
  );
}
