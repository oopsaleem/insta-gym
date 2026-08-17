import { useEffect, useState } from 'react';
import { exerciseImageUrl } from '@/api/client';
import { cn } from '@/lib/utils';

interface ExerciseFadeCarouselProps {
  images: string[];
  alt: string;
  intervalMs?: number;
  className?: string;
}

/**
 * Endless cross-fade slideshow of an exercise's demo frames — no user
 * interaction, loops forever. Renders all frames stacked, fading the
 * active one in while the rest sit at opacity-0.
 */
export function ExerciseFadeCarousel({ images, alt, intervalMs = 1600, className }: ExerciseFadeCarouselProps) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (images.length < 2) return;
    const id = window.setInterval(() => {
      setActive((i) => (i + 1) % images.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [images.length, intervalMs]);

  if (images.length === 0) {
    return (
      <div className={cn('flex aspect-square items-center justify-center rounded-xl bg-muted text-sm text-muted-foreground', className)}>
        —
      </div>
    );
  }

  return (
    <div className={cn('relative aspect-square overflow-hidden rounded-xl bg-muted', className)}>
      {images.map((filename, i) => (
        <img
          key={filename}
          src={exerciseImageUrl(filename)}
          alt={i === active ? alt : ''}
          aria-hidden={i === active ? undefined : true}
          className={cn(
            'absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-in-out',
            i === active ? 'opacity-100' : 'opacity-0'
          )}
          loading={i === 0 ? 'eager' : 'lazy'}
        />
      ))}
    </div>
  );
}
