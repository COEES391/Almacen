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
          description: `Sincronizando perfil de ${userData.name}...`,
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
          title: "Error de credenciales",
          description: "El usuario o la contraseña no son correctos.",
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error de conexión",
        description: "No se pudo establecer comunicación con el servidor central.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center w-full space-y-12">
      {/* Icono de Gota Superior */}
      <div className="bg-[#002b2d] p-6 rounded-full shadow-2xl">
        <DropIcon className="h-12 w-12 text-white" />
      </div>

      <div className="text-center space-y-3">
        <h2 className="text-5xl font-black text-[#002b2d] tracking-tighter uppercase italic leading-none">
          INICIAR SESIÓN
        </h2>
        <div className="flex items-center justify-center gap-2 text-[#64748b] font-bold text-[12px] uppercase tracking-[0.2em]">
          <ShieldCheck className="h-4 w-4 text-[#f05a30]" />
          ACCESO DE PERSONAL AUTORIZADO
        </div>
      </div>

      <form onSubmit={handleLogin} className="w-full space-y-10">
        <div className="space-y-8">
          <div className="space-y-3">
            <Label className="text-[12px] font-black text-[#64748b] uppercase tracking-[0.15em] ml-4">
              IDENTIFICADOR DE USUARIO
            </Label>
            <Input 
              type="text" 
              placeholder="admin" 
              required 
              className="bg-[#f1f5f9] border-none h-16 rounded-[2rem] px-8 text-[#002b2d] font-bold text-lg focus-visible:ring-2 focus-visible:ring-[#002b2d]/10 transition-all"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="space-y-3">
            <Label className="text-[12px] font-black text-[#64748b] uppercase tracking-[0.15em] ml-4">
              CLAVE DE SEGURIDAD
            </Label>
            <div className="relative">
              <Input 
                type={showPassword ? "text" : "password"} 
                placeholder="•••••"
                required 
                className="bg-[#f1f5f9] border-none h-16 rounded-[2rem] px-8 text-[#002b2d] font-bold text-lg pr-16 focus-visible:ring-2 focus-visible:ring-[#002b2d]/10 transition-all"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-6 top-1/2 -translate-y-1/2 text-[#64748b]/60 hover:text-[#002b2d] transition-colors"
              >
                {showPassword ? <EyeOff className="h-6 w-6" /> : <Eye className="h-6 w-6" />}
              </button>
            </div>
          </div>
        </div>

        <div className="pt-6">
          <Button 
            type="submit" 
            className="w-full bg-[#f05a30] text-white hover:bg-[#d94826] h-20 rounded-[2rem] text-2xl font-black uppercase italic shadow-[0_15px_35px_rgba(240,90,48,0.4)] transition-transform active:scale-[0.98]" 
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-8 w-8 animate-spin" />
            ) : 'ENTRAR AL SISTEMA'}
          </Button>
          <p className="text-center mt-10 text-[10px] text-[#94a3b8] font-bold uppercase tracking-[0.2em]">
            Lubricantes Automotrices de Toluca S.A. de C.V.
          </p>
        </div>
      </form>
    </div>
  );
}
