'use client';

import { useState, useEffect } from 'react';
import { Logo } from "@/components/icons"
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { LogOut, User, Shield } from "lucide-react";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { role, user } = useRole();
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);
  const oilJug = PlaceHolderImages.find(p => p.id === 'oil-jug-premium')?.imageUrl;

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleLogout = () => {
    router.push('/login');
  };

  if (!isMounted) {
    return <div className="min-h-screen bg-[#f5f5f5]" />;
  }

  return (
    <SidebarProvider defaultOpen={true}>
      {/* Background Image Layer - Fixed to back */}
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

      {/* Sidebar - Fondo Blanco Original */}
      <Sidebar className="border-r border-black/5 bg-white/80 backdrop-blur-xl text-primary">
        <SidebarHeader className="p-4 pt-6 pb-2">
          <Link href="/dashboard" className="flex items-center gap-2.5 group">
            <div className="bg-primary/5 p-1.5 rounded-lg group-hover:bg-primary/10 transition-colors">
              <Logo className="h-6 w-6 text-primary" />
            </div>
            <span className="text-xl font-black tracking-tighter text-primary uppercase italic">
              LUBATOL <span className="text-accent">PRO</span>
            </span>
          </Link>
        </SidebarHeader>
        
        <SidebarContent className="px-2 pt-4">
          <SideNav role={role} />
        </SidebarContent>

        <SidebarFooter className="p-4 border-t border-black/5">
           <DropdownMenu>
             <DropdownMenuTrigger asChild>
               <button className="flex items-center gap-2 w-full text-left hover:bg-black/5 p-2 rounded-xl transition-all outline-none group border border-transparent hover:border-black/5">
                 <div className="h-9 w-9 rounded-full bg-accent flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform">
                    <span className="text-white text-[11px] font-black uppercase">
                      {user?.name?.charAt(0) || 'L'}
                    </span>
                 </div>
                 <div className="flex flex-col min-w-0 flex-1">
                   <span className="text-[10px] font-black text-primary leading-none uppercase truncate">
                     {user?.name || 'Administrador'}
                   </span>
                   <span className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest mt-1.5">
                     SISTEMA ACTIVO
                   </span>
                 </div>
               </button>
             </DropdownMenuTrigger>
             <DropdownMenuContent align="end" side="right" className="w-56 mb-4 p-0 rounded-2xl shadow-2xl border-primary/10 bg-white overflow-hidden animate-in slide-in-from-bottom-2 duration-200">
               <DropdownMenuLabel className="flex flex-col gap-1.5 p-4 bg-primary/5">
                  <span className="text-[12px] font-black text-primary uppercase tracking-tight">{user?.name || 'Administrador'}</span>
                  <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                    <Shield className="h-3 w-3 text-accent" />
                    ACCESO: {role}
                  </span>
               </DropdownMenuLabel>
               <div className="p-1">
                 <DropdownMenuItem onClick={handleLogout} className="text-[10px] font-black uppercase gap-3 p-3.5 cursor-pointer rounded-xl hover:bg-primary/5 focus:bg-primary/5 transition-colors">
                   <User className="h-4 w-4 text-primary/40" />
                   Cambiar de Usuario
                 </DropdownMenuItem>
                 <DropdownMenuItem onClick={handleLogout} className="text-[10px] font-black uppercase gap-3 p-3.5 text-destructive focus:text-destructive cursor-pointer rounded-xl hover:bg-destructive/5 transition-colors">
                   <LogOut className="h-4 w-4" />
                   Cerrar Sesión
                 </DropdownMenuItem>
               </div>
             </DropdownMenuContent>
           </DropdownMenu>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className="flex-1 flex flex-col min-h-screen bg-transparent overflow-hidden">
          <header className="flex md:hidden items-center h-14 px-4 border-b bg-white/80 backdrop-blur-md sticky top-0 z-50">
            <SidebarTrigger className="text-primary" />
            <span className="ml-4 text-sm font-black tracking-tighter text-[#6a1b31] italic uppercase">LUBATOL PRO</span>
          </header>

          <main className="flex-1 h-full w-full overflow-hidden p-4">
            {children}
          </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
