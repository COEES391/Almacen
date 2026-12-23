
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
          {/* Cinematic dark teal overlay - Opacidad reducida para ver el auto */}
          <div className="absolute inset-0 bg-[#002b2d]/40" />
          {/* Gradient for branding readability */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#002b2d]/60 to-transparent" />
        </div>
      )}

      {/* Top Left Branding */}
      <div className="absolute top-12 left-12 md:top-20 md:left-24 z-20 flex flex-col gap-6">
        <div className="flex items-center gap-5">
          <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/20">
            <DropIcon className="h-10 w-10 text-white" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-white uppercase italic leading-none">
              LUBATOL <span className="text-[#f05a30]">PRO</span>
            </h1>
          </div>
        </div>
        {/* Accent Orange Line */}
        <div className="h-2 w-40 bg-[#f05a30] rounded-full" />
      </div>

      {/* Right Side Form Container */}
      <div className="relative z-10 flex w-full items-center justify-end pr-0 lg:pr-24 px-6">
        <div className="w-full max-w-[480px] bg-white rounded-[4rem] shadow-2xl flex flex-col items-center p-10 md:p-16 h-[85vh] justify-center">
            {children}
        </div>
      </div>

      {/* Footer Branding */}
      <div className="absolute bottom-10 left-12 z-20 hidden md:block">
        <p className="text-white/30 text-[9px] font-black uppercase tracking-widest italic">
          HIGH PERFORMANCE SYSTEMS
        </p>
      </div>
    </div>
  );
}
