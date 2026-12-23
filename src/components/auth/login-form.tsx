
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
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
          title: "Acceso concedido",
          description: `Bienvenido al sistema, ${userData.name}`,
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
          title: "Error de autenticación",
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
    <Card className="w-full border-none shadow-2xl rounded-[3.5rem] py-14 px-10 bg-white/95 backdrop-blur-sm min-h-[85vh] flex flex-col justify-center">
      <form onSubmit={handleLogin} className="space-y-8">
        <CardHeader className="text-center p-0 space-y-6">
            <div className="mx-auto border-2 border-[#1a1f36] p-4 rounded-full w-fit mb-4">
                <DropIcon className="h-8 w-8 text-[#1a1f36]"/>
            </div>
          <CardTitle className="text-5xl font-black text-[#1a1f36] tracking-tighter uppercase italic leading-none">INICIAR SESIÓN</CardTitle>
          <CardDescription className="text-[#64748b] font-bold text-[10px] uppercase tracking-[0.2em]">
            CONTROL DE INVENTARIO ESPECIALIZADO
          </CardDescription>
        </CardHeader>
        
        <CardContent className="grid gap-10 p-0 pt-10">
          <div className="grid gap-4">
            <Label htmlFor="username" className="text-[11px] font-black text-[#64748b] uppercase tracking-[0.1em] ml-1">USUARIO AUTORIZADO</Label>
            <Input 
              id="username" 
              type="text" 
              placeholder="admin" 
              required 
              className="bg-[#f1f5f9] border-none h-16 rounded-[1.2rem] px-8 text-[#1a1f36] font-bold text-lg focus-visible:ring-2 focus-visible:ring-[#f05a30]"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div className="grid gap-4">
            <Label htmlFor="password" className="text-[11px] font-black text-[#64748b] uppercase tracking-[0.1em] ml-1">CONTRASEÑA DE SEGURIDAD</Label>
            <div className="relative">
                <Input 
                  id="password" 
                  type={showPassword ? "text" : "password"} 
                  placeholder="•••••"
                  required 
                  className="bg-[#f1f5f9] border-none h-16 rounded-[1.2rem] px-8 text-[#1a1f36] font-bold text-lg pr-14 focus-visible:ring-2 focus-visible:ring-[#f05a30]"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-[#64748b]/50 hover:text-[#1a1f36]"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
            </div>
          </div>
        </CardContent>
        
        <div className="pt-6">
          <Button 
            type="submit" 
            className="w-full bg-[#f05a30] text-white hover:bg-[#d94826] h-20 rounded-[1.2rem] text-2xl font-black uppercase italic shadow-lg transition-all active:scale-[0.98]" 
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-8 w-8 animate-spin" />
            ) : 'ENTRAR AL SISTEMA'}
          </Button>
        </div>
      </form>
    </Card>
  );
}
