
'use client';

import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const bgImage = PlaceHolderImages.find(p => p.id === 'login-background');

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#002b2d]">
      {bgImage && (
        <div className="absolute inset-0 z-0">
          <Image
            src={bgImage.imageUrl}
            alt={bgImage.description}
            fill
            className="object-cover opacity-80"
            priority
            data-ai-hint={bgImage.imageHint}
          />
          {/* Capa de color Teal institucional sutil para legibilidad */}
          <div className="absolute inset-0 bg-[#002b2d]/50" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#002b2d] via-transparent to-[#002b2d]/30" />
        </div>
      )}
      <div className="relative z-10 flex w-full items-center justify-center p-4">
        {children}
      </div>
    </div>
  );
}
