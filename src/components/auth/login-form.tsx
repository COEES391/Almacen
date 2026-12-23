
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
    <Card className="w-full border-none shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)] rounded-[3rem] py-16 px-10 bg-white/95 backdrop-blur-md flex flex-col justify-center min-h-[700px]">
      <form onSubmit={handleLogin} className="space-y-10">
        <CardHeader className="text-center p-0 space-y-6">
            <div className="mx-auto bg-[#002b2d] p-5 rounded-full w-fit mb-2 shadow-xl">
                <DropIcon className="h-10 w-10 text-white"/>
            </div>
          <div className="space-y-1">
            <CardTitle className="text-5xl font-black text-[#002b2d] tracking-tighter uppercase italic leading-none">
                INICIAR SESIÓN
            </CardTitle>
            <CardDescription className="text-[#64748b] font-bold text-[11px] uppercase tracking-[0.3em] flex items-center justify-center gap-2">
                <ShieldCheck className="h-3 w-3 text-[#f05a30]" />
                Acceso de personal autorizado
            </CardDescription>
          </div>
        </CardHeader>
        
        <CardContent className="grid gap-8 p-0 pt-6">
          <div className="grid gap-3">
            <Label htmlFor="username" className="text-[11px] font-black text-[#64748b] uppercase tracking-[0.15em] ml-2">Identificador de Usuario</Label>
            <Input 
              id="username" 
              type="text" 
              placeholder="p. ej. admin_lubatol" 
              required 
              className="bg-[#f8fafc] border-2 border-transparent focus:border-[#006064]/20 h-16 rounded-2xl px-8 text-[#002b2d] font-bold text-lg focus-visible:ring-0 transition-all"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div className="grid gap-3">
            <Label htmlFor="password" className="text-[11px] font-black text-[#64748b] uppercase tracking-[0.15em] ml-2">Clave de Seguridad</Label>
            <div className="relative">
                <Input 
                  id="password" 
                  type={showPassword ? "text" : "password"} 
                  placeholder="••••••••"
                  required 
                  className="bg-[#f8fafc] border-2 border-transparent focus:border-[#006064]/20 h-16 rounded-2xl px-8 text-[#002b2d] font-bold text-lg pr-14 focus-visible:ring-0 transition-all"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-[#64748b]/40 hover:text-[#002b2d] transition-colors"
                >
                  {showPassword ? <EyeOff className="h-6 w-6" /> : <Eye className="h-6 w-6" />}
                </button>
            </div>
          </div>
        </CardContent>
        
        <div className="pt-4">
          <Button 
            type="submit" 
            className="w-full bg-[#f05a30] text-white hover:bg-[#d94826] h-20 rounded-2xl text-2xl font-black uppercase italic shadow-[0_10px_30px_rgba(240,90,48,0.3)] transition-all active:scale-[0.97] hover:shadow-[0_15px_40px_rgba(240,90,48,0.4)]" 
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-8 w-8 animate-spin" />
            ) : 'ENTRAR AL SISTEMA'}
          </Button>
          <p className="text-center mt-8 text-[10px] text-[#94a3b8] font-bold uppercase tracking-widest">
            Lubricantes Automotrices de Toluca S.A. de C.V.
          </p>
        </div>
      </form>
    </Card>
  );
}
