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
          {/* Overlay institucional para dar el tono verde oscuro de la imagen */}
          <div className="absolute inset-0 bg-[#002b2d]/60" />
        </div>
      )}

      {/* Branding Superior Izquierdo */}
      <div className="absolute top-12 left-12 md:top-16 md:left-16 z-20 flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <DropIcon className="h-10 w-10 text-white" />
          <h1 className="text-4xl md:text-5xl font-black tracking-tight text-white uppercase">
            LUBATOL PRO
          </h1>
        </div>
        {/* Línea naranja característica */}
        <div className="h-1.5 w-16 bg-[#f05a30] rounded-full shadow-[0_0_15px_rgba(240,90,48,0.5)]" />
      </div>

      {/* Contenedor del formulario a la derecha (Tarjeta Blanca) */}
      <div className="relative z-10 flex w-full items-center justify-center lg:justify-end lg:pr-24 px-4">
        <div className="w-full max-w-[480px] bg-white rounded-[2.5rem] shadow-2xl flex flex-col items-center p-8 md:p-12 animate-in fade-in slide-in-from-right-10 duration-500">
            {children}
        </div>
      </div>
    </div>
  );
}
