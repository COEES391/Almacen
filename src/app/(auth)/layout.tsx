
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
          {/* Overlay suave para legibilidad pero que permite ver el auto y el aceite */}
          <div className="absolute inset-0 bg-[#002b2d]/40" />
          {/* Degradado para branding lateral */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#002b2d]/60 to-transparent" />
        </div>
      )}

      {/* Top Left Branding - Exactamente como la imagen de referencia */}
      <div className="absolute top-12 left-12 md:top-20 md:left-24 z-20 flex flex-col gap-6">
        <div className="flex items-center gap-5">
          <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/20 shadow-xl">
            <DropIcon className="h-10 w-10 text-white" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-white uppercase italic leading-none drop-shadow-lg">
              LUBATOL <span className="text-[#f05a30]">PRO</span>
            </h1>
          </div>
        </div>
        {/* Accent Orange Line - Gruesa e institucional */}
        <div className="h-2 w-48 bg-[#f05a30] rounded-full shadow-[0_0_15px_rgba(240,90,48,0.5)]" />
      </div>

      {/* Right Side Form Container - Tarjeta blanca estilizada */}
      <div className="relative z-10 flex w-full items-center justify-end pr-0 lg:pr-32 px-6">
        <div className="w-full max-w-[460px] bg-white rounded-[4rem] shadow-2xl flex flex-col items-center p-12 md:p-16 min-h-[75vh] justify-center transition-all">
            {children}
        </div>
      </div>

      {/* Footer Minimalista */}
      <div className="absolute bottom-10 left-12 z-20 hidden md:flex items-center gap-2">
        <div className="h-1 w-6 bg-[#f05a30] rounded-full" />
        <p className="text-white/40 text-[9px] font-black uppercase tracking-[0.3em] italic">
          High Performance Systems
        </p>
      </div>
    </div>
  );
}
