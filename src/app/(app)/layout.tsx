
'use client';

import { Logo } from "@/components/icons"
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from "@/lib/utils"
import { useRole } from "@/lib/role-context"
import { useEffect } from 'react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ChevronDown, FileDown, Table as TableIcon } from "lucide-react"
import { Button } from "@/components/ui/button"

const navItems = [
  { href: '/dashboard', label: 'Tablero' },
  { href: '/products', label: 'Productos' },
  { href: '/stock-in', label: 'Entrada' },
  { href: '/stock-out', label: 'Salida' },
  { href: '/warehouses', label: 'Bodegas' },
  { href: '/alerts', label: 'Alertas' },
];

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
    <div className="min-h-screen flex flex-col bg-white">
      <header className="h-16 border-b bg-white flex items-center justify-between px-6 sticky top-0 z-50">
        <div className="flex items-center gap-8">
          <Link href="/dashboard" className="flex items-center gap-2">
            <Logo className="h-7 w-7 text-primary" />
            <span className="text-xl font-black tracking-tight text-[#1a1f36]">LUBATOL PRO</span>
          </Link>
          <div className="h-6 w-px bg-muted mx-2" />
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-2 text-sm font-bold text-[#1a1f36] outline-none">
              Módulos <ChevronDown className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              {navItems.map((item) => (
                <DropdownMenuItem key={item.href} asChild>
                  <Link href={item.href} className={cn(pathname === item.href && "bg-muted font-bold")}>
                    {item.label}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        
        <div className="flex items-center gap-3">
          <Button variant="default" className="bg-[#0052cc] hover:bg-[#004bb8] h-10 px-6 font-bold gap-2 rounded-md shadow-sm">
            <TableIcon className="h-4 w-4" />
            Exportar Excel
          </Button>
          <Button variant="outline" className="border-[#0052cc] text-[#0052cc] hover:bg-[#0052cc]/5 h-10 px-6 font-bold gap-2 rounded-md shadow-sm">
            <FileDown className="h-4 w-4" />
            Exportar PDF
          </Button>
        </div>
      </header>
      <main className="flex-1 flex flex-col overflow-hidden bg-[#f0f4f8]">
        {children}
      </main>
    </div>
  )
}
