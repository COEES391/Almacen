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
          {/* Cinematic dark teal overlay as seen in the image */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#002b2d]/90 via-[#002b2d]/85 to-[#002b2d]/95" />
        </div>
      )}

      {/* Top Left Branding - Exact match to reference */}
      <div className="absolute top-12 left-12 md:top-20 md:left-24 z-20 flex flex-col gap-6">
        <div className="flex items-center gap-5">
          <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/20">
            <DropIcon className="h-10 w-10 text-white" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-white uppercase italic leading-none">
              LUBATOL <span className="text-[#f05a30]">PRO</span>
            </h1>
            <p className="text-white/60 text-[10px] font-bold uppercase tracking-[0.4em] mt-1 ml-1">Performance Intelligence</p>
          </div>
        </div>
        {/* Accent Orange Line */}
        <div className="h-2 w-32 bg-[#f05a30] rounded-full" />
      </div>

      {/* Right Side Form Container - Pill shape vertical container */}
      <div className="relative z-10 flex w-full items-center justify-end pr-0 lg:pr-24 px-6">
        <div className="w-full max-w-[480px] bg-white rounded-[4rem] shadow-2xl flex flex-col items-center p-10 md:p-16 h-[85vh] justify-center">
            {children}
        </div>
      </div>

      {/* Footer Branding */}
      <div className="absolute bottom-10 left-12 z-20 hidden md:block">
        <p className="text-white/20 text-[9px] font-black uppercase tracking-widest italic">
          High Performance Systems
        </p>
      </div>
    </div>
  );
}
