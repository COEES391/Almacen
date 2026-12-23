'use client';

import { Logo } from "@/components/icons"
import Link from 'next/link'
import { SidebarProvider, Sidebar, SidebarContent, SidebarHeader, SidebarFooter } from "@/components/ui/sidebar"
import { SideNav } from "@/components/nav/side-nav"
import { useRole } from "@/lib/role-context"

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { role } = useRole();

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="min-h-screen flex w-full bg-[#f4f7fa] overflow-hidden">
        <Sidebar className="border-r bg-white w-52 shrink-0">
          <SidebarHeader className="p-4 pt-6 pb-2">
            <Link href="/dashboard" className="flex items-center gap-2.5">
              <div className="bg-primary/5 p-1 rounded-lg">
                <Logo className="h-5 w-5 text-primary" />
              </div>
              <span className="text-base font-bold tracking-tight text-[#1a1f36]">LUBATOL PRO</span>
            </Link>
          </SidebarHeader>
          <SidebarContent className="px-2 pt-4">
            <SideNav role={role} />
          </SidebarContent>
          <SidebarFooter className="p-4 border-t bg-white flex flex-row items-center gap-2">
             <div className="h-6 w-6 rounded-full bg-[#1a1f36] flex items-center justify-center">
                <span className="text-white text-[8px] font-bold">N</span>
             </div>
             <span className="text-[8px] font-bold text-muted-foreground/60 uppercase tracking-widest">
               LUBATOL PRO V1.0
             </span>
          </SidebarFooter>
        </Sidebar>
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* Ocultamos la barra de desplazamiento visualmente con la clase no-scrollbar */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 no-scrollbar">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  )
}
