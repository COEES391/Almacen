
'use client';

import { Logo } from "@/components/icons"
import Link from 'next/link'
import Image from 'next/image'
import { SidebarProvider, Sidebar, SidebarContent, SidebarHeader, SidebarFooter, SidebarInset } from "@/components/ui/sidebar"
import { SideNav } from "@/components/nav/side-nav"
import { useRole } from "@/lib/role-context"
import { PlaceHolderImages } from "@/lib/placeholder-images"

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { role } = useRole();
  const oilJug = PlaceHolderImages.find(p => p.id === 'oil-jug-premium')?.imageUrl;

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="flex w-full min-h-screen bg-transparent overflow-hidden">
        {/* Background Image Layer - Premium Oil Visual */}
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

        <Sidebar className="border-r sidebar-container bg-white/95 backdrop-blur-md relative overflow-hidden">
          {/* Subtle Jug Image in Sidebar Column - RESTORED TO SUBTLE STATE */}
          <div className="absolute bottom-0 left-0 w-full h-48 opacity-10 pointer-events-none select-none z-0">
             {oilJug && (
               <Image 
                 src={oilJug} 
                 alt="Sidebar Accent" 
                 fill 
                 className="object-contain object-bottom scale-110"
                 data-ai-hint="oil jug silhouette"
               />
             )}
          </div>

          <SidebarHeader className="p-4 pt-6 pb-2 relative z-10">
            <Link href="/dashboard" className="flex items-center gap-2.5">
              <div className="bg-primary/10 p-1.5 rounded-lg">
                <Logo className="h-6 w-6 text-primary" />
              </div>
              <span className="text-xl font-black tracking-tighter text-[#1a1f36]">LUBATOL PRO</span>
            </Link>
          </SidebarHeader>
          
          <SidebarContent className="px-2 pt-4 relative z-10">
            <SideNav role={role} />
          </SidebarContent>

          <SidebarFooter className="p-4 border-t flex flex-row items-center gap-2 relative z-10 bg-white/50 backdrop-blur-sm">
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

        <SidebarInset className="flex-1 flex flex-col min-h-screen bg-transparent overflow-hidden">
            <div className="p-4 w-full h-full">
              {children}
            </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  )
}
