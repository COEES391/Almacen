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
      <div className="min-h-screen flex w-full bg-[#f4f7fa]">
        <Sidebar className="border-r bg-white w-64 shrink-0">
          <SidebarHeader className="p-6 pt-8 pb-4">
            <Link href="/dashboard" className="flex items-center gap-3">
              <div className="bg-primary/5 p-1.5 rounded-lg">
                <Logo className="h-6 w-6 text-primary" />
              </div>
              <span className="text-lg font-bold tracking-tight text-[#1a1f36]">LUBATOL PRO</span>
            </Link>
          </SidebarHeader>
          <SidebarContent className="px-3 pt-6">
            <SideNav role={role} />
          </SidebarContent>
          <SidebarFooter className="p-6 border-t bg-white flex flex-row items-center gap-3">
             <div className="h-8 w-8 rounded-full bg-[#1a1f36] flex items-center justify-center">
                <span className="text-white text-[10px] font-bold">N</span>
             </div>
             <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest">
               LUBATOL PRO V1.0
             </span>
          </SidebarFooter>
        </Sidebar>
        <main className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-8">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  )
}