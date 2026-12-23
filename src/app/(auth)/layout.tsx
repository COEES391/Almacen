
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
          {/* Overlay institucional profundo */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#002b2d]/90 via-[#002b2d]/70 to-transparent" />
        </div>
      )}

      {/* Branding Superior Izquierdo (Réplica exacta de la imagen) */}
      <div className="absolute top-10 left-10 md:top-16 md:left-16 z-20 flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <div className="bg-white/10 p-2 rounded-full backdrop-blur-md">
            <DropIcon className="h-10 w-10 text-white" />
          </div>
          <h1 className="text-4xl md:text-6xl font-black tracking-tighter text-white uppercase italic leading-none">
            LUBATOL <span className="text-white/80">PRO</span>
          </h1>
        </div>
        {/* Línea naranja característica */}
        <div className="h-2.5 w-32 bg-[#f05a30] rounded-full shadow-[0_0_15px_rgba(240,90,48,0.5)]" />
      </div>

      {/* Contenedor del formulario a la derecha */}
      <div className="relative z-10 flex w-full items-center justify-end px-6 md:px-20 lg:px-40 py-10">
        <div className="animate-in fade-in slide-in-from-right-20 duration-500 w-full max-w-[480px]">
            {children}
        </div>
      </div>
    </div>
  );
}
