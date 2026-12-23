'use client';

import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const bgImage = PlaceHolderImages.find(p => p.id === 'login-background');

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#002529]">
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
          {/* Tinte azulino/verdoso para dar profundidad y contraste al formulario */}
          <div className="absolute inset-0 bg-[#004d40]/40 mix-blend-multiply" />
        </div>
      )}
      <div className="relative z-10 flex w-full items-center justify-center p-4">
        {children}
      </div>
    </div>
  );
}
