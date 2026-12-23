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
          {/* Sutil overlay para integrar con el color institucional */}
          <div className="absolute inset-0 bg-[#002b2d]/40" />
        </div>
      )}

      {/* Branding Superior Izquierdo (Igual a la imagen) */}
      <div className="absolute top-10 left-10 md:top-16 md:left-20 z-20 flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <DropIcon className="h-10 w-10 text-white stroke-[2]" />
          <h1 className="text-4xl md:text-5xl font-black tracking-tight text-white uppercase font-headline">
            LUBATOL PRO
          </h1>
        </div>
        {/* Línea naranja característica de la imagen */}
        <div className="h-1.5 w-20 bg-[#f05a30] rounded-full" />
      </div>

      {/* Contenedor del formulario a la derecha (Tarjeta Blanca igual a la imagen) */}
      <div className="relative z-10 flex w-full items-center justify-center lg:justify-end lg:pr-32 px-4 py-10">
        <div className="w-full max-w-[500px] bg-white rounded-[3rem] shadow-2xl flex flex-col items-center p-8 md:p-14 animate-in fade-in slide-in-from-right-10 duration-500">
            {children}
        </div>
      </div>
    </div>
  );
}
