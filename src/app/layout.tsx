import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { RoleProvider } from '@/lib/role-context';
import { FirebaseClientProvider } from '@/firebase/client-provider';

export const metadata: Metadata = {
  title: 'LUBATOL PRO',
  description: 'Sistema de gestión de inventario',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className="font-body antialiased">
        <FirebaseClientProvider>
          <RoleProvider>
            {children}
            <Toaster />
          </RoleProvider>
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
