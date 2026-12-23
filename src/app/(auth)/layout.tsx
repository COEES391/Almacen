
'use client';

import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { DropIcon } from '@/components/icons';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const bgImage = PlaceHolderImages.find(p => p.id === 'login-background');

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center bg-[#001a1c] p-4 sm:p-6 md:p-10">
      {/* Cinematic Background Layer */}
      {bgImage && (
        <div className="absolute inset-0 z-0 overflow-hidden">
          <Image
            src={bgImage.imageUrl}
            alt={bgImage.description}
            fill
            className="object-cover scale-105 blur-[2px]"
            priority
            data-ai-hint="engine oil"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[#002b2d]/90 via-[#002b2d]/70 to-[#001a1c]/90" />
        </div>
      )}

      {/* Main Portal Container */}
      <div className="relative z-10 flex w-full max-w-[1100px] flex-col lg:flex-row bg-white rounded-[2.5rem] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.5)] overflow-hidden min-h-[650px]">
        
        {/* Left Section: Branding & Visuals */}
        <div className="relative hidden lg:flex w-full lg:w-[55%] flex-col p-12 justify-between overflow-hidden bg-[#002b2d]">
          {/* Subtle Background Pattern for Left side */}
          <div className="absolute inset-0 opacity-20 pointer-events-none">
             <Image 
               src="https://images.unsplash.com/photo-1517524006039-e8d449339052?q=80&w=1000&auto=format&fit=crop" 
               alt="Engine detail" 
               fill 
               className="object-cover"
             />
          </div>

          <div className="relative z-20 flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/20 shadow-xl">
                <DropIcon className="h-10 w-10 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-black tracking-tighter text-white uppercase italic leading-none">
                  LUBATOL <span className="text-[#f05a30]">PRO</span>
                </h1>
                <p className="text-white/60 text-[11px] font-bold uppercase tracking-[0.2em] italic mt-1">
                  Lubatol Sistema de Control
                </p>
              </div>
            </div>
            <div className="h-1.5 w-32 bg-[#f05a30] rounded-full shadow-[0_0_15px_rgba(240,90,48,0.6)]" />
          </div>

          <div className="relative z-20 space-y-6">
            <h2 className="text-5xl font-black text-white leading-tight uppercase italic tracking-tighter opacity-90">
              Precisión <br />
              en cada <span className="text-[#f05a30]">Gota.</span>
            </h2>
            <p className="text-white/40 text-xs font-medium uppercase tracking-[0.2em]">
              Gestión Avanzada de Inventarios Automotrices
            </p>
          </div>
        </div>

        {/* Right Section: Auth Form */}
        <div className="flex-1 flex flex-col items-center justify-center p-8 sm:p-12 md:p-16 bg-white">
          {/* Branding for Mobile view */}
          <div className="flex lg:hidden flex-col items-center mb-10 gap-2">
            <div className="bg-primary/5 p-3 rounded-2xl border border-primary/10 mb-2">
              <DropIcon className="h-10 w-10 text-primary" />
            </div>
            <h1 className="text-2xl font-black tracking-tighter text-primary uppercase italic">
              LUBATOL <span className="text-accent">PRO</span>
            </h1>
            <p className="text-muted-foreground text-[9px] font-bold uppercase tracking-widest italic">
              Lubatol Sistema de Control
            </p>
          </div>

          <div className="w-full max-w-[400px]">
            {children}
          </div>
        </div>
      </div>

      {/* Floating Decorative Elements */}
      <div className="absolute top-10 right-10 hidden xl:block opacity-20 pointer-events-none">
        <p className="text-white text-[10px] font-black uppercase tracking-[0.5em] [writing-mode:vertical-rl]">
          RELIABILITY • QUALITY • PERFORMANCE
        </p>
      </div>
    </div>
  );
}
