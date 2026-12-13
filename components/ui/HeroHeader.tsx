'use client';

import React from 'react';

interface HeroHeaderProps {
  userName: string | null;
}

// On phones this is just a greeting, so the next birthday is what you see
// first; larger screens get the full welcome card.
const HeroHeader: React.FC<HeroHeaderProps> = ({ userName }) => {
  return (
    <section className="relative px-1 sm:overflow-hidden sm:rounded-3xl sm:border sm:border-line sm:bg-surface sm:px-10 sm:py-9 sm:text-center sm:shadow-sm">
      <div aria-hidden="true" className="absolute left-5 top-5 hidden text-3xl sm:block">🎈</div>
      <div aria-hidden="true" className="absolute right-5 top-5 hidden text-3xl sm:block">🎉</div>

      <h1 className="mx-auto max-w-xl break-words text-2xl font-extrabold tracking-tight text-fg sm:px-10 sm:text-4xl">
        Hi{userName ? `, ${userName}` : ''} 👋
      </h1>

      <p className="mx-auto mt-3 hidden max-w-xl text-base leading-7 text-body sm:block">
        Your little birthday corner for the people you love. Save the dates,
        keep them close, and make every birthday feel remembered.
      </p>
    </section>
  );
};

export default HeroHeader;
