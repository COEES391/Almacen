'use client';

import { Logo } from "@/components/icons"
import Link from 'next/link'
import Image from 'next/image'
import { SidebarProvider, Sidebar, SidebarContent, SidebarHeader, SidebarFooter, SidebarInset } from "@/components/ui/sidebar"
import { SideNav } from "@/components/nav/side-nav"
import { useRole } from "@/lib/role-context"

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { role } = useRole();

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="flex w-full min-h-screen bg-transparent">
        {/* Background Image Layer - Amber Fluid Wave */}
        <div className="fixed inset-0 z-[-1] pointer-events-none overflow-hidden bg-[#f5f5f5]">
          <div className="absolute bottom-0 right-0 w-full h-[60%] opacity-30 select-none">
            <Image 
              src="https://images.unsplash.com/photo-1615485290382-441e4d019cb5?q=80&w=2000" 
              alt="Lubatol Brand Background" 
              fill 
              className="object-cover object-bottom"
              priority
              data-ai-hint="golden oil wave white background"
            />
          </div>
        </div>

        <Sidebar className="border-r sidebar-container bg-white/95 backdrop-blur-md">
          <SidebarHeader className="p-4 pt-6 pb-2">
            <Link href="/dashboard" className="flex items-center gap-2.5">
              <div className="bg-primary/10 p-1.5 rounded-lg">
                <Logo className="h-6 w-6 text-primary" />
              </div>
              <span className="text-xl font-black tracking-tighter text-[#1a1f36]">LUBATOL PRO</span>
            </Link>
          </SidebarHeader>
          <SidebarContent className="px-2 pt-4">
            <SideNav role={role} />
          </SidebarContent>
          <SidebarFooter className="p-4 border-t flex flex-row items-center gap-2">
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
        <SidebarInset className="flex-1 flex flex-col min-h-screen bg-transparent">
            <div className="p-4 w-full">
              {children}
            </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  )
}
