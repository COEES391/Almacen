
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
            className="object-cover opacity-30"
            priority
            data-ai-hint={bgImage.imageHint}
          />
          {/* Overlay to match the dark teal theme */}
          <div className="absolute inset-0 bg-[#002b2d]/60" />
        </div>
      )}

      {/* Top Left Branding */}
      <div className="absolute top-10 left-10 z-20 flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <DropIcon className="h-8 w-8 text-white" />
          <span className="text-3xl font-black tracking-tighter text-white uppercase italic">LUBATOL PRO</span>
        </div>
        {/* Underline beneath brand name */}
        <div className="h-1.5 w-16 bg-[#f05a30] rounded-full shadow-[0_0_10px_rgba(240,90,48,0.5)]" />
      </div>

      {/* Form Container aligned to the right side exactly as image */}
      <div className="relative z-10 flex w-full items-center justify-end px-10 md:px-20 lg:px-32">
        <div className="animate-in fade-in slide-in-from-right-10 duration-200">
            {children}
        </div>
      </div>
    </div>
  );
}
