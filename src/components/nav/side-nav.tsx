
'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { SidebarMenu, SidebarMenuItem, SidebarMenuButton } from '@/components/ui/sidebar'
import { Home, ArrowDownLeft, ArrowUpRight, Bell, Package, Users } from 'lucide-react'

const navItems = [
  { href: '/dashboard', icon: Home, label: 'Tablero' },
  { href: '/products', icon: Package, label: 'Productos' },
  { href: '/stock-in', icon: ArrowDownLeft, label: 'Entrada de stock' },
  { href: '/stock-out', icon: ArrowUpRight, label: 'Salida de stock' },
  { href: '/alerts', icon: Bell, label: 'Alertas' },
  { href: '/users', icon: Users, label: 'Usuarios' },
];

export function SideNav() {
  const pathname = usePathname();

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
