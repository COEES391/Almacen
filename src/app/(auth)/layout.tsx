
'use client';

import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { DropIcon } from '@/components/icons';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const bgImage = PlaceHolderImages.find(p => p.id === 'login-background');

  return (
    <div className="relative flex min-h-screen w-full overflow-hidden bg-[#002b2d]">
      {/* Capa de Imagen de Fondo */}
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
          {/* Overlay cinemático verde azulado */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#002b2d]/80 via-[#002b2d]/50 to-[#002b2d]/90" />
        </div>
      )}

      {/* Branding Superior Izquierdo - Estilo Moderno */}
      <div className="absolute top-12 left-12 md:top-20 md:left-24 z-20 flex flex-col gap-6 group">
        <div className="flex items-center gap-5">
          <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/20 transition-transform group-hover:scale-110 duration-300">
            <DropIcon className="h-10 w-10 text-white stroke-[2.5]" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-4xl md:text-6xl font-black tracking-tighter text-white uppercase italic leading-none">
              LUBATOL <span className="text-[#f05a30]">PRO</span>
            </h1>
            <p className="text-white/60 text-xs font-bold uppercase tracking-[0.4em] mt-1 ml-1">Performance Intelligence</p>
          </div>
        </div>
        {/* Línea de acento naranja vibrante */}
        <div className="h-2 w-32 bg-[#f05a30] rounded-full shadow-[0_0_15px_rgba(240,90,48,0.5)]" />
      </div>

      {/* Contenedor del Formulario a la Derecha */}
      <div className="relative z-10 flex w-full items-center justify-center lg:justify-end lg:pr-40 px-6 py-12">
        <div className="w-full max-w-[480px] bg-white rounded-[4rem] shadow-2xl flex flex-col items-center p-10 md:p-16 animate-in fade-in slide-in-from-right-10 duration-300">
            {children}
        </div>
      </div>

      {/* Decoración de pie de página opcional */}
      <div className="absolute bottom-10 left-12 z-20 hidden md:block">
        <p className="text-white/30 text-[10px] font-black uppercase tracking-widest italic">
          High Performance Inventory Systems v1.0
        </p>
      </div>
    </div>
  );
}
