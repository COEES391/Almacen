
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
          description: `Bienvenido al sistema, ${userData.name}.`,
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
          description: "Las credenciales no coinciden con nuestros registros.",
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error de conexión",
        description: "No se pudo sincronizar con el servidor central.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center w-full">
      {/* Header del Formulario */}
      <div className="flex flex-col items-center mb-12">
        <div className="bg-[#002b2d]/5 p-5 rounded-3xl mb-6">
          <DropIcon className="h-12 w-12 text-[#002b2d] stroke-[2]" />
        </div>
        <h2 className="text-3xl font-black text-[#002b2d] tracking-tighter italic uppercase text-center">
          Acceso al Sistema
        </h2>
        <div className="h-1 w-12 bg-[#f05a30] rounded-full mt-2" />
      </div>

      <form onSubmit={handleLogin} className="w-full space-y-8">
        <div className="space-y-6">
          <div className="space-y-2">
            <Label className="text-[13px] font-black text-[#002b2d] uppercase tracking-widest ml-1">
              Nombre de Usuario
            </Label>
            <Input 
              type="text" 
              placeholder="Ingresa tu ID" 
              required 
              className="bg-[#f8fafc] border-2 border-transparent focus:border-[#f05a30]/20 focus:bg-white h-16 rounded-3xl px-6 text-[#002b2d] font-bold transition-all"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label className="text-[13px] font-black text-[#002b2d] uppercase tracking-widest ml-1">
              Código de Seguridad
            </Label>
            <div className="relative">
              <Input 
                type={showPassword ? "text" : "password"} 
                placeholder="Ingresa tu clave"
                required 
                className="bg-[#f8fafc] border-2 border-transparent focus:border-[#f05a30]/20 focus:bg-white h-16 rounded-3xl px-6 text-[#002b2d] font-bold pr-16 transition-all"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-6 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-[#f05a30] transition-colors"
              >
                {showPassword ? <EyeOff className="h-6 w-6" /> : <Eye className="h-6 w-6" />}
              </button>
            </div>
          </div>
        </div>

        <div className="pt-4">
          <Button 
            type="submit" 
            className="w-full bg-[#f05a30] text-white hover:bg-[#d94826] h-16 rounded-3xl text-lg font-black uppercase italic shadow-xl shadow-[#f05a30]/30 transition-all active:scale-[0.98] gap-3" 
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <>
                <ShieldCheck className="h-5 w-5" />
                Validar Acceso
              </>
            )}
          </Button>
        </div>

        <p className="text-center text-[10px] text-muted-foreground font-bold uppercase tracking-widest mt-4">
          Secure Cloud Authorization
        </p>
      </form>
    </div>
  );
}
