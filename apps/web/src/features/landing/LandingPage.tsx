import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { About } from './sections/About.tsx';
import { DailyManagement } from './sections/DailyManagement.tsx';
import { Devices } from './sections/Devices.tsx';
import { FinalCTA } from './sections/FinalCTA.tsx';
import { GlucoseStory } from './sections/GlucoseStory.tsx';
import { Hero } from './sections/Hero.tsx';
import { Insights } from './sections/Insights.tsx';
import { ProductIntro } from './sections/ProductIntro.tsx';

/**
 * Public homepage: one continuous story, alternating backgrounds (page → white → page → white
 * → navy → page → white → page) instead of a stack of card grids.
 */
export function LandingPage() {
  const { hash } = useLocation();

  // Arriving from another page via /#section: scroll to it once the page has rendered.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <>
      <Hero />
      <ProductIntro />
      <GlucoseStory />
      <DailyManagement />
      <Insights />
      <Devices />
      <About />
      <FinalCTA />
    </>
  );
}
