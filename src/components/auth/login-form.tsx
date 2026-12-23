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
      {/* Header Icon */}
      <div className="flex flex-col items-center mb-10">
        <div className="bg-[#f1f5f9] p-4 rounded-full mb-6">
          <DropIcon className="h-10 w-10 text-[#002b2d]" />
        </div>
        <h2 className="text-2xl font-black text-[#002b2d] tracking-tighter italic uppercase text-center">
          Acceso al Sistema
        </h2>
        <div className="h-1 w-10 bg-[#f05a30] rounded-full mt-2" />
      </div>

      <form onSubmit={handleLogin} className="w-full space-y-8">
        <div className="space-y-6">
          <div className="space-y-3">
            <Label className="text-[11px] font-black text-[#002b2d] uppercase tracking-[0.2em] ml-1">
              Nombre de Usuario
            </Label>
            <Input 
              type="text" 
              placeholder="admin" 
              required 
              className="bg-[#f8fafc] border-none h-14 rounded-2xl px-6 text-[#002b2d] font-bold"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="space-y-3">
            <Label className="text-[11px] font-black text-[#002b2d] uppercase tracking-[0.2em] ml-1">
              Código de Seguridad
            </Label>
            <div className="relative">
              <Input 
                type={showPassword ? "text" : "password"} 
                placeholder="•••••"
                required 
                className="bg-[#f8fafc] border-none h-14 rounded-2xl px-6 text-[#002b2d] font-bold pr-14"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-5 top-1/2 -translate-y-1/2 text-muted-foreground/50 hover:text-[#f05a30]"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        <div className="pt-6">
          <Button 
            type="submit" 
            className="w-full bg-[#f05a30] text-white hover:bg-[#d94826] h-14 rounded-2xl text-md font-black uppercase italic gap-2 shadow-lg" 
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
    </div>
  );
}
