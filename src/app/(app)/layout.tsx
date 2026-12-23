
'use client';

import { Logo } from "@/components/icons"
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from "@/lib/utils"
import { useRole } from "@/lib/role-context"
import { useEffect } from 'react'

const navItems = [
  { href: '/dashboard', label: 'Tablero' },
  { href: '/products', label: 'Productos' },
  { href: '/stock-in', label: 'Entrada de stock' },
  { href: '/stock-out', label: 'Salida de stock' },
  { href: '/warehouses', label: 'Bodegas' },
  { href: '/alerts', label: 'Alertas' },
  { href: '/users', label: 'Usuarios' },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { role } = useRole();

  useEffect(() => {
    // Restoration system for interactivity
    const restoreInteraction = () => {
      document.body.style.pointerEvents = 'auto';
    };
    const observer = new MutationObserver(restoreInteraction);
    observer.observe(document.body, { attributes: true, attributeFilter: ['style'] });
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f9fc]">
      <header className="h-16 border-b bg-white flex items-center justify-between px-6 sticky top-0 z-50">
        <div className="flex items-center gap-8">
          <Link href="/dashboard" className="flex items-center gap-2">
            <Logo className="h-7 w-7 text-primary" />
            <span className="text-xl font-black tracking-tight text-[#1a1f36]">LUBATOL PRO</span>
          </Link>
          <nav className="hidden lg:flex items-center gap-6">
            {navItems.map((item) => (
              <Link 
                key={item.href} 
                href={item.href}
                className={cn(
                  "text-sm font-medium transition-all relative py-5",
                  pathname === item.href 
                    ? "text-primary after:absolute after:bottom-0 after:left-0 after:right-0 after:h-1 after:bg-primary after:rounded-t-full" 
                    : "text-muted-foreground hover:text-primary"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden md:flex flex-col items-end">
            <span className="text-xs font-bold text-[#1a1f36]">{role}</span>
          </div>
        </div>
      </header>
      <main className="flex-1 p-6 lg:px-12 max-w-[1600px] mx-auto w-full">
        {children}
      </main>
    </div>
  )
}
