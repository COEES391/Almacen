
'use client';

import { useState, useEffect } from 'react';
import { Logo } from "@/components/icons"
import Link from 'next/link'
import Image from 'next/image'
import { 
  SidebarProvider, 
  Sidebar, 
  SidebarContent, 
  SidebarHeader, 
  SidebarFooter, 
  SidebarInset,
  SidebarTrigger
} from "@/components/ui/sidebar"
import { SideNav } from "@/components/nav/side-nav"
import { useRole } from "@/lib/role-context"
import { PlaceHolderImages } from "@/lib/placeholder-images"

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { role } = useRole();
  const [isMounted, setIsMounted] = useState(false);
  const oilJug = PlaceHolderImages.find(p => p.id === 'oil-jug-premium')?.imageUrl;

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Evitar errores de hidratación renderizando un marcador de posición simple durante SSR
  if (!isMounted) {
    return <div className="min-h-screen bg-[#f5f5f5]" />;
  }

  return (
    <SidebarProvider defaultOpen={true}>
      {/* Capa de fondo institucional - Fija al fondo */}
      <div className="fixed inset-0 z-[-1] pointer-events-none overflow-hidden bg-[#f5f5f5]">
        <div className="absolute bottom-[-10%] right-[-5%] w-full h-[70%] opacity-20 select-none">
          {oilJug && (
            <Image 
              src={oilJug} 
              alt="Lubatol Brand Background" 
              fill 
              className="object-contain object-right-bottom"
              priority
              data-ai-hint="motor oil jug"
            />
          )}
        </div>
      </div>

      {/* Columna Lateral Izquierda Restaurada */}
      <Sidebar className="border-r bg-white/95 backdrop-blur-md">
        <SidebarHeader className="p-4 pt-6 pb-2">
          <Link href="/dashboard" className="flex items-center gap-2.5 group">
            <div className="bg-primary/10 p-1.5 rounded-lg group-hover:bg-primary/20 transition-colors">
              <Logo className="h-6 w-6 text-primary" />
            </div>
            <span className="text-xl font-black tracking-tighter text-[#1a1f36] uppercase italic">
              LUBATOL <span className="text-accent">PRO</span>
            </span>
          </Link>
        </SidebarHeader>
        
        <SidebarContent className="px-2 pt-4">
          <SideNav role={role} />
        </SidebarContent>

        <SidebarFooter className="p-4 border-t bg-white/50 backdrop-blur-sm">
           <div className="flex items-center gap-2">
             <div className="h-8 w-8 rounded-full bg-[#1a1f36] flex items-center justify-center shrink-0">
                <span className="text-white text-[10px] font-black">L</span>
             </div>
             <div className="flex flex-col min-w-0">
               <span className="text-[10px] font-black text-[#1a1f36] leading-none uppercase truncate">Lubatol Pro</span>
               <span className="text-[8px] font-bold text-muted-foreground/60 uppercase tracking-widest mt-1">
                 SISTEMA ACTIVO
               </span>
             </div>
           </div>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className="flex-1 flex flex-col min-h-screen bg-transparent overflow-hidden">
          {/* Cabecera Móvil y Gatillo de Sidebar */}
          <header className="flex md:hidden items-center h-14 px-4 border-b bg-white/80 backdrop-blur-md sticky top-0 z-50">
            <SidebarTrigger className="text-primary" />
            <span className="ml-4 text-sm font-black tracking-tighter text-primary italic uppercase">LUBATOL PRO</span>
          </header>

          <main className="flex-1 h-full w-full overflow-hidden">
            {children}
          </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
