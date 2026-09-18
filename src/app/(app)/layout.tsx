'use client';

import { SidebarProvider, Sidebar, SidebarInset, SidebarHeader, SidebarContent, SidebarFooter } from "@/components/ui/sidebar"
import { SideNav } from "@/components/nav/side-nav"
import { Button } from "@/components/ui/button"
import { Logo } from "@/components/icons"
import Link from 'next/link'
import { CardTitle } from "@/components/ui/card"
import { useRole } from "@/lib/role-context"
import { useState, useEffect } from 'react'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { role } = useRole();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center gap-3 p-2">
            <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0 text-sidebar-primary" asChild>
              <Link href="/dashboard"><Logo/></Link>
            </Button>
            <CardTitle className="text-lg font-headline text-sidebar-foreground">LUBATOL PRO</CardTitle>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SideNav role={role} />
        </SidebarContent>
        <SidebarFooter>
           <div className="p-4 text-center border-t border-sidebar-border/30">
             <p className="text-[10px] text-sidebar-foreground/40 uppercase font-black tracking-widest">LUBATOL PRO v1.0</p>
           </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-16 items-center gap-4 border-b bg-card px-4 sm:px-6">
          <div className="flex-1">
             {/* Header limpio sin SidebarTrigger según solicitud visual */}
          </div>
        </header>
        <main className="flex-1 overflow-auto p-4 sm:p-6 bg-background">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
