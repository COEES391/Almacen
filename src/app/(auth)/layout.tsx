
'use client';

import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { DropIcon } from '@/components/icons';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const bgImage = PlaceHolderImages.find(p => p.id === 'login-background');

  return (
    <div className="relative flex min-h-screen w-full overflow-hidden bg-[#002b2d]">
      {/* Background Image */}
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
          {/* Overlay exacto de la imagen */}
          <div className="absolute inset-0 bg-[#002b2d]/80" />
        </div>
      )}

      {/* Branding superior izquierdo */}
      <div className="absolute top-12 left-12 z-20 flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <DropIcon className="h-9 w-9 text-white" />
          <span className="text-4xl font-black tracking-tighter text-white uppercase italic">LUBATOL PRO</span>
        </div>
        {/* Línea naranja característica */}
        <div className="h-2 w-20 bg-[#f05a30] rounded-full" />
      </div>

      {/* Contenedor del formulario alineado a la derecha */}
      <div className="relative z-10 flex w-full items-center justify-end px-4 md:px-20 lg:px-32 py-10">
        <div className="animate-in fade-in slide-in-from-right-10 duration-300 w-full max-w-[450px]">
            {children}
        </div>
      </div>
    </div>
  );
}
