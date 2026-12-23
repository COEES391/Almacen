'use client';

import { Logo } from "@/components/icons"
import Link from 'next/link'
import { SidebarProvider, Sidebar, SidebarContent, SidebarHeader, SidebarFooter } from "@/components/ui/sidebar"
import { SideNav } from "@/components/nav/side-nav"
import { useRole } from "@/lib/role-context"
import { ScrollArea } from "@/components/ui/scroll-area"

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { role } = useRole();

  return (
    <SidebarProvider defaultOpen={true} className="bg-transparent h-screen overflow-hidden">
      <div className="h-screen flex w-full bg-transparent overflow-hidden">
        <Sidebar className="border-r sidebar-container w-64 shrink-0 no-scrollbar bg-transparent h-full">
          <SidebarHeader className="p-4 pt-6 pb-2 bg-transparent">
            <Link href="/dashboard" className="flex items-center gap-2.5">
              <div className="bg-primary/10 p-1.5 rounded-lg">
                <Logo className="h-6 w-6 text-primary" />
              </div>
              <span className="text-xl font-black tracking-tighter text-[#1a1f36]">LUBATOL PRO</span>
            </Link>
          </SidebarHeader>
          <SidebarContent className="px-2 pt-4 no-scrollbar bg-transparent">
            <SideNav role={role} />
          </SidebarContent>
          <SidebarFooter className="p-4 border-t bg-transparent flex flex-row items-center gap-2">
             <div className="h-8 w-8 rounded-full bg-[#1a1f36] flex items-center justify-center">
                <span className="text-white text-[10px] font-black">L</span>
             </div>
             <div className="flex flex-col">
               <span className="text-[10px] font-black text-[#1a1f36] leading-none uppercase">Lubatol Pro</span>
               <span className="text-[8px] font-bold text-muted-foreground/60 uppercase tracking-widest mt-1">
                 Versión 1.0
               </span>
             </div>
          </SidebarFooter>
        </Sidebar>
        <main className="flex-1 flex flex-col h-full overflow-hidden bg-transparent">
          <ScrollArea className="flex-1 h-full bg-transparent">
            <div className="p-4 sm:p-6 lg:p-8 bg-transparent">
              {children}
            </div>
          </ScrollArea>
        </main>
      </div>
    </SidebarProvider>
  )
}
