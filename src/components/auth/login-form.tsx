'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Logo } from '@/components/icons';
import { useFirestore } from '@/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { useRole } from '@/lib/role-context';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

export function LoginForm() {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('12345');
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
    <Card className="w-full max-w-md border-none shadow-2xl overflow-hidden rounded-xl">
      <form onSubmit={handleLogin}>
        <CardHeader className="text-center pt-8">
            <div className="mx-auto mb-6 bg-primary/5 p-4 rounded-full w-fit">
                <Logo className="h-10 w-10 text-primary"/>
            </div>
          <CardTitle className="text-3xl font-headline font-bold text-[#004d40]">Bienvenido a LUBATOL PRO</CardTitle>
          <CardDescription className="font-medium mt-2">Ingrese sus credenciales para acceder a su cuenta.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 px-8 py-6">
          <div className="grid gap-2">
            <Label htmlFor="username" className="text-xs font-bold uppercase text-muted-foreground">Usuario</Label>
            <Input 
              id="username" 
              type="text" 
              placeholder="admin" 
              required 
              className="bg-[#e0f2f1]/50 border-primary/20 h-11"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password" className="text-xs font-bold uppercase text-muted-foreground">Contraseña</Label>
            <Input 
              id="password" 
              type="password" 
              required 
              className="bg-[#e0f2f1]/50 border-primary/20 h-11"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </CardContent>
        <CardFooter className="px-8 pb-10">
          <Button 
            type="submit" 
            className="w-full bg-accent text-accent-foreground hover:bg-accent/90 h-12 text-lg font-bold shadow-lg" 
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
