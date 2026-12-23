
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
        <Sidebar className="border-r bg-white w-72 shrink-0">
          <SidebarHeader className="p-8 pb-4">
            <Link href="/dashboard" className="flex items-center gap-3">
              <div className="bg-primary/5 p-2 rounded-lg">
                <Logo className="h-7 w-7 text-primary" />
              </div>
              <span className="text-xl font-black tracking-tight text-[#1a1f36]">LUBATOL PRO</span>
            </Link>
          </SidebarHeader>
          <SidebarContent className="px-4 pt-4">
            <SideNav role={role} />
          </SidebarContent>
          <SidebarFooter className="p-8 border-t bg-white">
            <span className="text-[11px] font-bold text-muted-foreground/60 uppercase tracking-widest">
              LUBATOL PRO V1.0
            </span>
          </SidebarFooter>
        </Sidebar>
        <main className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-10">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  )
}
