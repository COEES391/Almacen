
'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { SidebarMenu, SidebarMenuItem, SidebarMenuButton } from '@/components/ui/sidebar'
import { Home, ArrowDownLeft, ArrowUpRight, Bell, Package, Users, Warehouse } from 'lucide-react'
import type { User } from '@/lib/definitions'
import { cn } from '@/lib/utils'

const allNavItems = [
  { href: '/dashboard', icon: Home, label: 'Tablero', roles: ['Admin', 'Empleado'] },
  { href: '/products', icon: Package, label: 'Productos', roles: ['Admin', 'Empleado'] },
  { href: '/stock-in', icon: ArrowDownLeft, label: 'Entrada de stock', roles: ['Admin', 'Empleado'] },
  { href: '/stock-out', icon: ArrowUpRight, label: 'Salida de stock', roles: ['Admin', 'Empleado'] },
  { href: '/warehouses', icon: Warehouse, label: 'Bodegas', roles: ['Admin', 'Empleado'] },
  { href: '/alerts', icon: Bell, label: 'Alertas', roles: ['Admin', 'Empleado'] },
  { href: '/users', icon: Users, label: 'Usuarios', roles: ['Admin'] },
];

type SideNavProps = {
  role: User['role'];
}

export function SideNav({ role }: SideNavProps) {
  const pathname = usePathname();
  
  const navItems = allNavItems.filter(item => item.roles.includes(role));

  return (
    <SidebarMenu className="space-y-1">
      {navItems.map((item) => {
        const isActive = pathname === item.href;
        return (
          <SidebarMenuItem key={item.href}>
            <Link href={item.href} className="block w-full">
              <SidebarMenuButton 
                isActive={isActive} 
                className={cn(
                  "flex items-center gap-4 px-4 py-6 rounded-lg transition-all border-l-4 border-transparent",
                  isActive 
                    ? "bg-[#fee2e2] text-[#e11d48] border-[#e11d48] font-bold" 
                    : "text-[#4b5563] hover:bg-muted"
                )}
              >
                <item.icon className={cn("h-5 w-5 shrink-0", isActive ? "text-[#e11d48]" : "text-[#9ca3af]")} />
                <span className="text-sm">{item.label}</span>
              </SidebarMenuButton>
            </Link>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}
