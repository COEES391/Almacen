
'use client';

import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { DropIcon } from '@/components/icons';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const bgImage = PlaceHolderImages.find(p => p.id === 'login-background');

  return (
    <div className="relative flex min-h-screen w-full overflow-hidden bg-[#001f21]">
      {/* Background Image */}
      {bgImage && (
        <div className="absolute inset-0 z-0">
          <Image
            src={bgImage.imageUrl}
            alt={bgImage.description}
            fill
            className="object-cover opacity-90 transition-opacity duration-150"
            priority
            data-ai-hint={bgImage.imageHint}
          />
          {/* Layer to balance image visibility and form legibility */}
          <div className="absolute inset-0 bg-[#002b2d]/40" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#002b2d]/70 via-[#002b2d]/20 to-transparent" />
        </div>
      )}

      {/* Top Left Branding - Styled like the reference image */}
      <div className="absolute top-8 left-10 z-20 flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <DropIcon className="h-8 w-8 text-white" />
          <span className="text-3xl font-black tracking-tighter text-white uppercase italic">LUBATOL PRO</span>
        </div>
        <div className="h-1.5 w-16 bg-[#f05a30] rounded-full shadow-[0_0_10px_rgba(240,90,48,0.5)]" />
      </div>

      {/* Form Container aligned to the right */}
      <div className="relative z-10 flex w-full items-center justify-end px-10 md:px-20 lg:px-32">
        <div className="animate-in fade-in slide-in-from-right-4 duration-150">
            {children}
        </div>
      </div>
    </div>
  );
}
