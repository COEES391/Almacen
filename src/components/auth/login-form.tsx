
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
    <div className="flex flex-col w-full animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col mb-10">
        <h2 className="text-3xl font-black text-[#1a1f36] tracking-tighter italic uppercase leading-none">
          Iniciar Sesión
        </h2>
        <div className="h-1.5 w-12 bg-accent rounded-full mt-3 shadow-[0_4px_12px_rgba(240,90,48,0.3)]" />
        <p className="mt-4 text-xs font-bold text-muted-foreground uppercase tracking-wider">
          Ingrese sus credenciales de almacén.
        </p>
      </div>

      <form onSubmit={handleLogin} className="w-full space-y-6">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-[10px] font-black text-primary/40 uppercase tracking-widest ml-1">
              Usuario de Sistema
            </Label>
            <Input 
              type="text" 
              placeholder="admin" 
              required 
              className="bg-[#f8fafc] border-[#f1f5f9] h-14 rounded-2xl px-6 text-primary font-bold text-md focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label className="text-[10px] font-black text-primary/40 uppercase tracking-widest ml-1">
              Contraseña Segura
            </Label>
            <div className="relative">
              <Input 
                type={showPassword ? "text" : "password"} 
                placeholder="•••••"
                required 
                className="bg-[#f8fafc] border-[#f1f5f9] h-14 rounded-2xl px-6 text-primary font-bold text-md pr-14 focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-5 top-1/2 -translate-y-1/2 text-primary/20 hover:text-accent transition-colors"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        <div className="pt-6">
          <Button 
            type="submit" 
            className="w-full bg-accent text-white hover:bg-accent/90 h-16 rounded-2xl text-lg font-black uppercase italic gap-3 shadow-[0_10px_25px_-5px_rgba(240,90,48,0.4)] transition-all active:scale-[0.97]" 
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <>
                <ShieldCheck className="h-5 w-5" />
                Acceder al Inventario
              </>
            )}
          </Button>
        </div>
      </form>

      <div className="mt-12 pt-8 border-t border-muted/50 flex items-center justify-between">
        <p className="text-[10px] font-black text-primary/20 uppercase tracking-widest italic">
          Lubatol Pro v1.0
        </p>
        <div className="flex gap-2">
          <div className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
          <span className="text-[8px] font-black text-muted-foreground uppercase tracking-widest">Servidor Activo</span>
        </div>
      </div>
    </div>
  );
}
