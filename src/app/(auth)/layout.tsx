import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const bgImage = PlaceHolderImages.find(p => p.id === 'login-background');
  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center bg-transparent">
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
      <div className="absolute inset-0 bg-white/40 z-0" />
      <div className="relative z-10 flex w-full items-center justify-center p-4">
        {children}
      </div>
    </div>
  );
}