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
          {/* Overlay institucional profundo para que coincida con la imagen */}
          <div className="absolute inset-0 bg-[#002b2d]/85" />
        </div>
      )}

      {/* Branding Superior Izquierdo (Réplica exacta de la imagen) */}
      <div className="absolute top-12 left-12 md:top-20 md:left-24 z-20 flex flex-col gap-6">
        <div className="flex items-center gap-5">
          <div className="bg-transparent border-4 border-white/20 p-2 rounded-full">
            <DropIcon className="h-10 w-10 text-white" />
          </div>
          <h1 className="text-5xl md:text-7xl font-black tracking-tighter text-white uppercase italic leading-none">
            LUBATOL <span className="text-white">PRO</span>
          </h1>
        </div>
        {/* Línea naranja característica */}
        <div className="h-3 w-40 bg-[#f05a30] rounded-full shadow-[0_0_20px_rgba(240,90,48,0.6)]" />
      </div>

      {/* Contenedor del formulario a la derecha (Réplica exacta de la curva blanca) */}
      <div className="relative z-10 flex w-full items-center justify-end">
        <div className="h-[92vh] w-full max-w-[550px] bg-white rounded-l-[5rem] shadow-[-20px_0_60px_rgba(0,0,0,0.4)] flex flex-col items-center justify-center p-12 mr-0 translate-x-1">
            <div className="w-full max-w-[400px]">
                {children}
            </div>
        </div>
      </div>
    </div>
  );
}
