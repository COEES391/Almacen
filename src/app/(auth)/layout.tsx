'use client';

import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { DropIcon } from '@/components/icons';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const bgImage = PlaceHolderImages.find(p => p.id === 'login-background');

  return (
    <div className="relative flex min-h-screen w-full overflow-hidden bg-[#002b2d]">
      {/* Background Image Layer */}
      {bgImage && (
        <div className="absolute inset-0 z-0">
          <Image
            src={bgImage.imageUrl}
            alt={bgImage.description}
            fill
            className="object-cover"
            priority
            data-ai-hint={bgImage.imageHint}
          />
          {/* Overlay suave para permitir ver el auto y el aceite */}
          <div className="absolute inset-0 bg-[#002b2d]/40" />
          {/* Degradado lateral sutil */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#002b2d]/40 to-transparent" />
        </div>
      )}

      {/* Top Left Branding */}
      <div className="absolute top-12 left-12 md:top-16 md:left-16 z-20 flex flex-col gap-3">
        <div className="flex items-center gap-4">
          <div className="bg-white/10 backdrop-blur-md p-2.5 rounded-xl border border-white/20 shadow-lg">
            <DropIcon className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl md:text-4xl font-black tracking-tighter text-white uppercase italic leading-none drop-shadow-md">
            LUBATOL <span className="text-[#f05a30]">PRO</span>
          </h1>
        </div>
        
        {/* Texto solicitado debajo de LUBATOL PRO - Sin la palabra 'Automotriz' */}
        <p className="text-white/70 text-[10px] md:text-[11px] font-bold uppercase tracking-[0.2em] italic ml-1">
          Lubatol Sistema de Control
        </p>

        {/* Accent Orange Line */}
        <div className="h-1.5 w-36 bg-[#f05a30] rounded-full shadow-[0_0_10px_rgba(240,90,48,0.5)] mt-1" />
      </div>

      {/* Right Side Form Container */}
      <div className="relative z-10 flex w-full items-center justify-end px-6 md:pr-24 lg:pr-32">
        <div className="w-full max-w-[440px] bg-white rounded-[3.5rem] shadow-2xl flex flex-col items-center p-10 md:p-14 min-h-[70vh] justify-center">
            {children}
        </div>
      </div>

      {/* Footer Minimalista */}
      <div className="absolute bottom-8 left-12 z-20 hidden md:flex items-center gap-2">
        <p className="text-white/20 text-[8px] font-black uppercase tracking-[0.3em] italic">
          Gestión de Inventario v1.0
        </p>
      </div>
    </div>
  );
}
