
'use client';

import { Logo } from "@/components/icons"
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from "@/lib/utils"
import { useRole } from "@/lib/role-context"
import { useEffect } from 'react'
import { SidebarProvider, Sidebar, SidebarContent, SidebarHeader, SidebarFooter } from "@/components/ui/sidebar"
import { SideNav } from "@/components/nav/side-nav"

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { role } = useRole();

  useEffect(() => {
    const restoreInteraction = () => {
      document.body.style.pointerEvents = 'auto';
    };
    const observer = new MutationObserver(restoreInteraction);
    observer.observe(document.body, { attributes: true, attributeFilter: ['style'] });
    return () => observer.disconnect();
  }, []);

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="min-h-screen flex w-full bg-[#f0f2f5]">
        <Sidebar className="border-r bg-white w-64 shrink-0">
          <SidebarHeader className="p-6">
            <Link href="/dashboard" className="flex items-center gap-3">
              <Logo className="h-8 w-8 text-[#e11d48]" />
              <span className="text-xl font-black tracking-tighter text-[#1a1f36]">LUBATOL PRO</span>
            </Link>
          </SidebarHeader>
          <SidebarContent className="px-2">
            <SideNav role={role} />
          </SidebarContent>
          <SidebarFooter className="p-6 mt-auto border-t">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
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
