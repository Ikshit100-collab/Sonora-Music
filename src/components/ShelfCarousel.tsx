import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface ShelfCarouselProps {
  title: string;
  showAllTo?: string;
  children: React.ReactNode;
}

export function ShelfCarousel({ title, showAllTo, children }: ShelfCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(true);

  const updateArrows = () => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  const scrollByAmount = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(360, el.clientWidth * 0.78), behavior: 'smooth' });
  };

  return (
    <section className="group/shelf relative mb-8" aria-label={title}>
      <div className="mb-3 flex items-baseline justify-between px-4 sm:px-6">
        {showAllTo ? (
          <Link to={showAllTo} className="font-display text-xl font-bold tracking-tight text-white hover:underline sm:text-2xl">
            {title}
          </Link>
        ) : (
          <h2 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
            {title}
          </h2>
        )}
        {showAllTo && (
          <Link
            to={showAllTo}
            className="text-xs font-bold uppercase tracking-wider text-[#b3b3b3] hover:text-white hover:underline"
          >
            Show all
          </Link>
        )}
      </div>

      <div className="relative">
        {canLeft && (
          <button
            type="button"
            onClick={() => scrollByAmount(-1)}
            aria-label={`Scroll ${title} left`}
            className="absolute left-2 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/80 text-white opacity-0 shadow-lg transition hover:scale-105 hover:bg-black group-hover/shelf:opacity-100 sm:flex"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
        <div
          ref={scrollerRef}
          onScroll={updateArrows}
          className="shelf-scroll flex gap-1 px-2 sm:px-4"
        >
          {children}
        </div>
        {canRight && (
          <button
            type="button"
            onClick={() => scrollByAmount(1)}
            aria-label={`Scroll ${title} right`}
            className="absolute right-2 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/80 text-white opacity-0 shadow-lg transition hover:scale-105 hover:bg-black group-hover/shelf:opacity-100 sm:flex"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>
    </section>
  );
}
