
import { SidebarProvider, Sidebar, SidebarInset, SidebarHeader, SidebarTrigger, SidebarContent, SidebarFooter } from "@/components/ui/sidebar"
import { SideNav } from "@/components/nav/side-nav"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { LogOut } from "lucide-react"
import { Logo } from "@/components/icons"
import Link from 'next/link'
import { CardTitle } from "@/components/ui/card"

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center gap-3 p-2">
            <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0 text-sidebar-primary" asChild>
              <Link href="/dashboard"><Logo/></Link>
            </Button>
            <CardTitle className="text-lg font-headline text-sidebar-foreground">StockTrack Pro</CardTitle>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SideNav />
        </SidebarContent>
        <SidebarFooter>
           <div className="flex items-center gap-3 p-2">
             <Avatar className="h-9 w-9">
               <AvatarImage src="https://picsum.photos/seed/user/40/40" data-ai-hint="person face" />
               <AvatarFallback>JD</AvatarFallback>
             </Avatar>
             <div className="flex flex-col text-sm">
               <span className="font-semibold text-sidebar-foreground">John Doe</span>
               <span className="text-xs text-muted-foreground">Admin</span>
             </div>
             <Button variant="ghost" size="icon" className="ml-auto text-sidebar-foreground hover:text-sidebar-accent-foreground" asChild>
                <Link href="/login"><LogOut /></Link>
             </Button>
           </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-16 items-center gap-4 border-b bg-card px-4 sm:px-6">
          <SidebarTrigger className="md:hidden" />
          <div className="flex-1">
            {/* Future home for breadcrumbs or global search */}
          </div>
        </header>
        <main className="flex-1 overflow-auto p-4 sm:p-6 bg-background">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
