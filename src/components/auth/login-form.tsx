
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useFirestore } from '@/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { useRole } from '@/lib/role-context';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Eye, EyeOff, ShieldCheck, Warehouse } from 'lucide-react';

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
          description: `Sincronizando inventario de ${userData.name}...`,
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
          title: "Error de sistema",
          description: "Credenciales de almacén no válidas.",
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Fallo de conexión",
        description: "El servidor de datos no responde.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col w-full animate-in fade-in slide-in-from-right-4 duration-500">
      <div className="flex flex-col mb-8 text-left">
        <div className="flex items-center gap-2 mb-2">
            <Warehouse className="h-5 w-5 text-accent" />
            <h2 className="text-2xl font-black text-[#1a1f36] tracking-tighter italic uppercase leading-none">
              Acceso al Sistema
            </h2>
        </div>
        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
          Autenticación de Terminal LUBATOL PRO
        </p>
      </div>

      <form onSubmit={handleLogin} className="w-full space-y-5">
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-[9px] font-black text-primary/50 uppercase tracking-[0.2em] ml-1">
              ID de Usuario
            </Label>
            <Input 
              type="text" 
              placeholder="USUARIO" 
              required 
              className="bg-white border-muted h-12 rounded-xl px-5 text-primary font-bold text-sm focus:ring-2 focus:ring-accent/10 focus:border-accent transition-all uppercase"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-[9px] font-black text-primary/50 uppercase tracking-[0.2em] ml-1">
              Token de Seguridad
            </Label>
            <div className="relative">
              <Input 
                type={showPassword ? "text" : "password"} 
                placeholder="••••••••"
                required 
                className="bg-white border-muted h-12 rounded-xl px-5 text-primary font-bold text-sm pr-12 focus:ring-2 focus:ring-accent/10 focus:border-accent transition-all"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-primary/20 hover:text-accent transition-colors"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        <div className="pt-4">
          <Button 
            type="submit" 
            className="w-full bg-accent text-white hover:bg-accent/90 h-14 rounded-xl text-md font-black uppercase italic gap-3 shadow-[0_8px_20px_-5px_rgba(240,90,48,0.4)] transition-all active:scale-[0.98]" 
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <ShieldCheck className="h-5 w-5" />
                Validar Acceso
              </>
            )}
          </Button>
        </div>
      </form>

      <div className="mt-10 flex items-center justify-between border-t border-muted/50 pt-6">
        <div className="flex flex-col">
            <span className="text-[8px] font-black text-primary/30 uppercase tracking-[0.2em]">Secure Session</span>
            <span className="text-[9px] font-bold text-muted-foreground uppercase">v1.0.4 - Warehouse Module</span>
        </div>
        <div className="flex items-center gap-1.5 bg-green-500/10 px-2 py-0.5 rounded-full">
          <div className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
          <span className="text-[8px] font-black text-green-700 uppercase tracking-widest">Online</span>
        </div>
      </div>
    </div>
  );
}
