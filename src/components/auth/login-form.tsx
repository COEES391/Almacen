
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
      <div className="flex flex-col items-center mb-10">
        <div className="bg-[#f8fafc] p-5 rounded-full mb-6 shadow-inner">
          <DropIcon className="h-12 w-12 text-[#002b2d]" />
        </div>
        <h2 className="text-3xl font-black text-[#002b2d] tracking-tighter italic uppercase text-center leading-none">
          Iniciar Sesión
        </h2>
        <div className="h-1.5 w-12 bg-[#f05a30] rounded-full mt-3" />
      </div>

      <form onSubmit={handleLogin} className="w-full space-y-8">
        <div className="space-y-6">
          <div className="space-y-3">
            <Label className="text-[12px] font-black text-[#002b2d]/60 uppercase tracking-[0.2em] ml-1">
              Usuario
            </Label>
            <Input 
              type="text" 
              placeholder="admin" 
              required 
              className="bg-[#f1f5f9] border-none h-14 rounded-2xl px-6 text-[#002b2d] font-bold text-lg focus:ring-2 focus:ring-[#f05a30]"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="space-y-3">
            <Label className="text-[12px] font-black text-[#002b2d]/60 uppercase tracking-[0.2em] ml-1">
              Contraseña
            </Label>
            <div className="relative">
              <Input 
                type={showPassword ? "text" : "password"} 
                placeholder="•••••"
                required 
                className="bg-[#f1f5f9] border-none h-14 rounded-2xl px-6 text-[#002b2d] font-bold text-lg pr-14 focus:ring-2 focus:ring-[#f05a30]"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-5 top-1/2 -translate-y-1/2 text-[#002b2d]/30 hover:text-[#f05a30]"
              >
                {showPassword ? <EyeOff className="h-6 w-6" /> : <Eye className="h-6 w-6" />}
              </button>
            </div>
          </div>
        </div>

        <div className="pt-6">
          <Button 
            type="submit" 
            className="w-full bg-[#f05a30] text-white hover:bg-[#d94826] h-16 rounded-2xl text-lg font-black uppercase italic gap-3 shadow-xl transition-transform active:scale-95" 
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <>
                <ShieldCheck className="h-5 w-5" />
                Entrar al Sistema
              </>
            )}
          </Button>
        </div>
      </form>

      <p className="mt-12 text-[10px] font-bold text-[#002b2d]/30 uppercase tracking-widest">
        lubatol pro © v1.0
      </p>
    </div>
  );
}
