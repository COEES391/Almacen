'use client';

import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { DropIcon } from '@/components/icons';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const bgImage = PlaceHolderImages.find(p => p.id === 'login-background');

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center bg-[#001a1c] p-4 sm:p-6 md:p-10">
      {/* Background Layer - Automotive Warehouse & Car */}
      {bgImage && (
        <div className="absolute inset-0 z-0 overflow-hidden">
          <Image
            src={bgImage.imageUrl}
            alt={bgImage.description}
            fill
            className="object-cover scale-105"
            priority
            data-ai-hint="automotive oil warehouse"
          />
          {/* Professional Overlay for visibility - Reduced opacity to see the background clearly */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#002b2d]/60 via-[#002b2d]/30 to-[#001a1c]/70" />
        </div>
      )}

      {/* Main Container - The Portal */}
      <div className="relative z-10 flex w-full max-w-[1000px] flex-col lg:flex-row bg-white/70 backdrop-blur-md rounded-[3rem] shadow-[0_25px_80px_-15px_rgba(0,0,0,0.6)] overflow-hidden min-h-[600px] border border-white/20">
        
        {/* Left Section: Visual Branding & Atmosphere */}
        <div className="relative hidden lg:flex w-[50%] flex-col p-12 justify-between bg-[#002b2d]/85 border-r border-white/5">
          {/* Subtle industrial pattern */}
          <div className="absolute inset-0 opacity-10 pointer-events-none mix-blend-overlay">
             <Image 
               src="https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?q=80&w=1000&auto=format&fit=crop" 
               alt="Industrial texture" 
               fill 
               className="object-cover"
             />
          </div>

          <div className="relative z-20">
            <div className="flex items-center gap-4 mb-2">
              <div className="bg-accent p-2 rounded-xl shadow-[0_0_20px_rgba(210,31,60,0.5)]">
                <DropIcon className="h-8 w-8 text-[#6a1b31]" />
              </div>
              <h1 className="text-4xl font-black tracking-tighter text-[#6a1b31] uppercase italic">
                LUBATOL <span className="text-accent">PRO</span>
              </h1>
            </div>
            <p className="text-[#6a1b31]/70 text-[11px] font-black uppercase tracking-[0.2em] italic ml-14">
              LUBATOL SISTEMA DE CONTROL
            </p>
            <div className="h-1.5 w-24 bg-accent rounded-full mt-4 ml-14 opacity-100" />
          </div>

          <div className="relative z-20 space-y-4">
            <h2 className="text-5xl font-black text-[#6a1b31] leading-[1.1] uppercase italic tracking-tighter">
              LOGÍSTICA <br />
              <span className="text-accent">DE ALTO</span> <br />
              RENDIMIENTO
            </h2>
            <div className="flex items-center gap-2 text-[#6a1b31]/30 text-[9px] font-black uppercase tracking-[0.4em]">
              <span>INVENTORY</span>
              <span className="w-8 h-[1px] bg-white/20" />
              <span>CONTROL</span>
              <span className="w-8 h-[1px] bg-white/20" />
              <span>SPEED</span>
            </div>
          </div>
        </div>

        {/* Right Section: Transparent Area for Auth Form */}
        <div className="flex-1 flex flex-col items-center justify-center p-8 sm:p-12 md:p-16 bg-white/60">
          {/* Mobile Branding */}
          <div className="flex lg:hidden flex-col items-center mb-10 text-center">
            <div className="bg-primary/5 p-3 rounded-2xl border border-primary/10 mb-2">
              <DropIcon className="h-10 w-10 text-primary" />
            </div>
            <h1 className="text-2xl font-black tracking-tighter text-primary uppercase italic">
              LUBATOL <span className="text-accent">PRO</span>
            </h1>
            <p className="text-muted-foreground text-[9px] font-bold uppercase tracking-widest italic">
              LUBATOL SISTEMA DE CONTROL
            </p>
          </div>

          <div className="w-full max-w-[360px]">
            {children}
          </div>
        </div>
      </div>

      {/* Industrial Tag */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 hidden xl:flex items-center gap-3 opacity-20 pointer-events-none">
        <div className="h-[1px] w-20 bg-white" />
        <p className="text-[#6a1b31] text-[8px] font-black uppercase tracking-[0.6em]">
          ENGINEERED FOR WAREHOUSE PRECISION
        </p>
        <div className="h-[1px] w-20 bg-white" />
      </div>
    </div>
  );
}
