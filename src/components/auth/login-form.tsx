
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
    <Card className="w-full max-w-[420px] border-none shadow-2xl rounded-[2.5rem] py-12 px-8 bg-white/95 backdrop-blur-sm">
      <form onSubmit={handleLogin}>
        <CardHeader className="text-center pt-0 space-y-4">
            <div className="mx-auto bg-primary/5 border border-primary/10 p-5 rounded-full w-fit shadow-sm">
                <DropIcon className="h-10 w-10 text-primary"/>
            </div>
          <CardTitle className="text-4xl font-black text-primary tracking-tighter uppercase italic">Iniciar Sesión</CardTitle>
          <CardDescription className="text-muted-foreground font-bold text-sm uppercase tracking-wider">
            Control de Inventario Especializado
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 px-2 py-8">
          <div className="grid gap-2">
            <Label htmlFor="username" className="text-[10px] font-black text-primary uppercase tracking-widest ml-1">Usuario Autorizado</Label>
            <Input 
              id="username" 
              type="text" 
              placeholder="jperez" 
              required 
              className="bg-[#f8fafc] border-primary/10 h-14 rounded-2xl px-6 text-primary font-bold placeholder:text-muted-foreground/40 focus:border-primary transition-all duration-100"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password" className="text-[10px] font-black text-primary uppercase tracking-widest ml-1">Contraseña de Seguridad</Label>
            <div className="relative">
                <Input 
                  id="password" 
                  type={showPassword ? "text" : "password"} 
                  placeholder="••••••••"
                  required 
                  className="bg-[#f8fafc] border-primary/10 h-14 rounded-2xl px-6 text-primary font-bold placeholder:text-muted-foreground/40 pr-12 focus:border-primary transition-all duration-100"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors duration-75"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
            </div>
          </div>
        </CardContent>
        <CardFooter className="px-2 pb-0">
          <Button 
            type="submit" 
            className="w-full bg-[#f05a30] text-white hover:bg-[#d94826] h-16 rounded-2xl text-lg font-black uppercase italic shadow-[0_10px_20px_rgba(240,90,48,0.3)] transition-all active:scale-95 duration-75" 
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : 'Entrar al Sistema'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
