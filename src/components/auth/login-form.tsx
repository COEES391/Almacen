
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
        // Fallback para admin inicial si la DB está vacía
        if (username === 'admin' && password === '12345') {
            setRole('Admin');
            router.push('/dashboard');
            return;
        }

        toast({
          variant: "destructive",
          title: "Error de autenticación",
          description: "Credenciales incorrectas o usuario no encontrado.",
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error de conexión",
        description: "No se pudo conectar con el servidor de LUBATOL.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-[440px] border-none shadow-2xl rounded-[3rem] py-16 px-10 bg-white/95 backdrop-blur-md">
      <form onSubmit={handleLogin}>
        <CardHeader className="text-center pt-0 space-y-4">
            <div className="mx-auto bg-[#f1f5f9] p-6 rounded-full w-fit shadow-inner mb-2 border border-primary/5">
                <DropIcon className="h-10 w-10 text-primary"/>
            </div>
          <CardTitle className="text-4xl font-black text-primary tracking-tighter uppercase italic">Iniciar Sesión</CardTitle>
          <CardDescription className="text-muted-foreground font-black text-[11px] uppercase tracking-widest">
            Control de Inventario Especializado
          </CardDescription>
        </CardHeader>
        
        <CardContent className="grid gap-8 px-2 py-10">
          <div className="grid gap-3">
            <Label htmlFor="username" className="text-[10px] font-black text-[#64748b] uppercase tracking-[0.2em] ml-1">Usuario Autorizado</Label>
            <Input 
              id="username" 
              type="text" 
              placeholder="admin" 
              required 
              className="bg-[#f8fafc] border-primary/5 h-16 rounded-[1.5rem] px-8 text-primary font-bold placeholder:text-muted-foreground/30 focus:border-primary/20 transition-all duration-75 text-lg"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div className="grid gap-3">
            <Label htmlFor="password" className="text-[10px] font-black text-[#64748b] uppercase tracking-[0.2em] ml-1">Contraseña de Seguridad</Label>
            <div className="relative">
                <Input 
                  id="password" 
                  type={showPassword ? "text" : "password"} 
                  placeholder="•••••"
                  required 
                  className="bg-[#f8fafc] border-primary/5 h-16 rounded-[1.5rem] px-8 text-primary font-bold placeholder:text-muted-foreground/30 pr-14 focus:border-primary/20 transition-all duration-75 text-lg"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-muted-foreground/40 hover:text-primary transition-colors duration-75"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
            </div>
          </div>
        </CardContent>
        
        <CardFooter className="px-2 pb-0 pt-2">
          <Button 
            type="submit" 
            className="w-full bg-[#f05a30] text-white hover:bg-[#d94826] h-18 rounded-[1.5rem] text-xl font-black uppercase italic shadow-[0_12px_24px_rgba(240,90,48,0.35)] transition-all active:scale-[0.98] duration-75 py-8" 
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-7 w-7 animate-spin" />
            ) : 'Entrar al Sistema'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
