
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
          title: "Inicio de sesión exitoso",
          description: `Bienvenido de nuevo, ${userData.name}`,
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
          description: "Usuario o contraseña incorrectos.",
        });
      }
    } catch (error) {
      console.error("Login error:", error);
      toast({
        variant: "destructive",
        title: "Error del sistema",
        description: "Hubo un problema al conectar con la base de datos.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-[420px] border-none shadow-2xl rounded-[2rem] py-10 px-6">
      <form onSubmit={handleLogin}>
        <CardHeader className="text-center pt-0 space-y-4">
            <div className="mx-auto bg-[#f8fafb] border border-primary/10 p-5 rounded-full w-fit">
                <DropIcon className="h-8 w-8 text-primary"/>
            </div>
          <CardTitle className="text-4xl font-black text-primary tracking-tight">Iniciar sesión</CardTitle>
          <CardDescription className="text-muted-foreground font-medium text-base">
            Ingresa tus credenciales para continuar.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 px-4 py-6 mt-2">
          <div className="grid gap-2.5">
            <Label htmlFor="username" className="text-sm font-black text-primary ml-1">Usuario</Label>
            <Input 
              id="username" 
              type="text" 
              placeholder="Escribe tu usuario" 
              required 
              className="bg-[#f3f4f6] border-none h-14 rounded-2xl px-6 text-primary placeholder:text-muted-foreground/60"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div className="grid gap-2.5">
            <Label htmlFor="password" className="text-sm font-black text-primary ml-1">Contraseña</Label>
            <div className="relative">
                <Input 
                  id="password" 
                  type={showPassword ? "text" : "password"} 
                  placeholder="Escribe tu contraseña"
                  required 
                  className="bg-[#f3f4f6] border-none h-14 rounded-2xl px-6 text-primary placeholder:text-muted-foreground/60 pr-12"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
            </div>
          </div>
        </CardContent>
        <CardFooter className="px-4 pb-0 mt-6">
          <Button 
            type="submit" 
            className="w-full bg-[#f05a30] text-white hover:bg-[#f05a30]/90 h-14 rounded-2xl text-lg font-black shadow-lg transition-transform active:scale-95" 
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Validando...
              </>
            ) : 'Iniciar sesión'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
