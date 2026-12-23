
import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const bgImage = PlaceHolderImages.find(p => p.id === 'login-background');
  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center bg-transparent overflow-hidden">
      {bgImage && (
        <Image
          src={bgImage.imageUrl}
          alt={bgImage.description}
          fill
          className="absolute inset-0 h-full w-full object-cover z-0"
          data-ai-hint={bgImage.imageHint}
          priority
        />
      )}
      {/* Overlay con tinte oscuro para resaltar el formulario, similar a la captura */}
      <div className="absolute inset-0 bg-[#1a1f36]/60 z-0 backdrop-blur-[2px]" />
      <div className="relative z-10 flex w-full items-center justify-center p-4">
        {children}
      </div>
    </div>
  );
}
