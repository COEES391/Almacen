
'use client';

import { SidebarProvider, Sidebar, SidebarInset, SidebarHeader, SidebarTrigger, SidebarContent, SidebarFooter } from "@/components/ui/sidebar"
import { SideNav } from "@/components/nav/side-nav"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { LogOut, ShieldCheck, User as UserIcon, RefreshCcw } from "lucide-react"
import { Logo } from "@/components/icons"
import Link from 'next/link'
import { CardTitle } from "@/components/ui/card"
import { useRole } from "@/lib/role-context"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useState, useEffect, useMemo } from 'react'
import { PlaceHolderImages } from '@/lib/placeholder-images'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, role, setRole } = useRole();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Memorizar la imagen del avatar para evitar recalculos innecesarios y asegurar consistencia
  const avatarImage = useMemo(() => {
    const adminImg = PlaceHolderImages.find(img => img.id === 'avatar-admin');
    const employeeImg = PlaceHolderImages.find(img => img.id === 'avatar-empleado');
    return role === 'Admin' ? adminImg : employeeImg;
  }, [role]);

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center gap-3 p-2">
            <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0 text-sidebar-primary" asChild>
              <Link href="/dashboard"><Logo/></Link>
            </Button>
            <CardTitle className="text-lg font-headline text-sidebar-foreground">StokTrack Pro</CardTitle>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SideNav role={role} />
        </SidebarContent>
        <SidebarFooter>
           <div className="flex items-center gap-3 p-2">
             {mounted ? (
               <DropdownMenu>
                 <DropdownMenuTrigger asChild>
                   <Button variant="ghost" className="h-auto p-0 flex items-center gap-3 hover:bg-transparent focus-visible:ring-0">
                      <Avatar className="h-9 w-9 border border-sidebar-border shrink-0">
                        {avatarImage && (
                          <AvatarImage 
                            src={avatarImage.imageUrl} 
                            alt={`Avatar ${role}`} 
                            className="object-cover"
                            data-ai-hint={avatarImage.imageHint} 
                          />
                        )}
                        <AvatarFallback className="bg-primary/20 text-primary-foreground">
                          {user.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col text-sm text-left overflow-hidden">
                        <span className="font-semibold text-sidebar-foreground truncate w-full">{user.name}</span>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          {role === 'Admin' ? <ShieldCheck className="h-3 w-3" /> : <UserIcon className="h-3 w-3" />}
                          {role}
                        </span>
                      </div>
                   </Button>
                 </DropdownMenuTrigger>
                 <DropdownMenuContent align="end" className="w-56" side="right" sideOffset={10}>
                   <DropdownMenuLabel>Mi Cuenta</DropdownMenuLabel>
                   <DropdownMenuSeparator />
                   
                   {user.role === 'Admin' && (
                     <>
                        <DropdownMenuLabel className="text-xs text-muted-foreground">Cambiar Vista (Demo)</DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => setRole('Admin')} className="gap-2">
                          <ShieldCheck className="h-4 w-4" />
                          Modo Administrador
                          {role === 'Admin' && <span className="ml-auto text-[10px] bg-primary/20 px-1 rounded">ACTIVO</span>}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setRole('Empleado')} className="gap-2">
                          <UserIcon className="h-4 w-4" />
                          Modo Empleado
                          {role === 'Empleado' && <span className="ml-auto text-[10px] bg-primary/20 px-1 rounded">ACTIVO</span>}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                     </>
                   )}
                   
                   <DropdownMenuItem asChild>
                      <Link href="/login" className="flex items-center gap-2 text-destructive">
                        <LogOut className="h-4 w-4" />
                        Cerrar Sesión
                      </Link>
                   </DropdownMenuItem>
                 </DropdownMenuContent>
               </DropdownMenu>
             ) : (
               <div className="h-12 w-full animate-pulse bg-sidebar-accent/20 rounded-md" />
             )}
           </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-16 items-center gap-4 border-b bg-card px-4 sm:px-6">
          <SidebarTrigger className="md:hidden" />
          <div className="flex-1">
             <div className="flex items-center gap-2 px-3 py-1 bg-primary/10 border border-primary/20 rounded-full w-fit text-xs font-bold text-primary">
                <RefreshCcw className="h-3 w-3" />
                VISTA: {role.toUpperCase()}
             </div>
          </div>
        </header>
        <main className="flex-1 overflow-auto p-4 sm:p-6 bg-background">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
