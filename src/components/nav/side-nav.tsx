
'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { SidebarMenu, SidebarMenuItem, SidebarMenuButton } from '@/components/ui/sidebar'
import { Home, ArrowDownLeft, ArrowUpRight, Bell, Package, Users, Warehouse } from 'lucide-react'
import type { User } from '@/lib/definitions'

const allNavItems = [
  { href: '/dashboard', icon: Home, label: 'Tablero', roles: ['Admin', 'Empleado'] },
  { href: '/products', icon: Package, label: 'Productos', roles: ['Admin'] },
  { href: '/stock-in', icon: ArrowDownLeft, label: 'Entrada de stock', roles: ['Admin'] },
  { href: '/stock-out', icon: ArrowUpRight, label: 'Salida de stock', roles: ['Admin', 'Empleado'] },
  { href: '/warehouses', icon: Warehouse, label: 'Bodegas', roles: ['Admin', 'Empleado'] },
  { href: '/alerts', icon: Bell, label: 'Alertas', roles: ['Admin'] },
  { href: '/users', icon: Users, label: 'Usuarios', roles: ['Admin'] },
];

type SideNavProps = {
  role: User['role'];
}

export function SideNav({ role }: SideNavProps) {
  const pathname = usePathname();
  
  const navItems = allNavItems.filter(item => item.roles.includes(role));

  return (
    <SidebarMenu>
      {navItems.map((item) => (
        <SidebarMenuItem key={item.href}>
          <Link href={item.href} className="block">
            <SidebarMenuButton 
              isActive={pathname.startsWith(item.href)} 
              tooltip={item.label}
              className="justify-start"
            >
              <item.icon className="shrink-0" />
              <span>{item.label}</span>
            </SidebarMenuButton>
          </Link>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}
