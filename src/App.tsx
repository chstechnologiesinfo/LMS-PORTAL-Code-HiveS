import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { SplashScreen } from './components/SplashScreen';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { TransformationSection } from './components/TransformationSection';
import { CoursesSection } from './components/CoursesSection';
import { InternshipSection } from './components/InternshipSection';
import { MentorshipSection } from './components/MentorshipSection';
import { CertificationSection } from './components/CertificationSection';
import { TestimonialsAndFaq } from './components/TestimonialsAndFaq';
import { Footer } from './components/Footer';
import { ApplyModal } from './components/ApplyModal';
import { CHSBot } from './components/CHSBot';
import { WebsiteConfigProvider } from './context/WebsiteConfigContext';

export function App() {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState('');
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    if (window.location.hash) {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
      );
    }
    window.scrollTo(0, 0);

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      lerp: 0.09,
      wheelMultiplier: 0.95,
      smoothWheel: true,
    });
    lenisRef.current = lenis;
    lenis.scrollTo(0, { immediate: true });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!lenisRef.current) return;
    if (modalOpen) {
      lenisRef.current.stop();
    } else {
      lenisRef.current.start();
    }
  }, [modalOpen]);

  const handleOpenApply = (defaultCourse?: string) => {
    setSelectedCourse(defaultCourse ?? '');
    setModalOpen(true);
  };

  return (
    <WebsiteConfigProvider>
      <SplashScreen />
      <Navbar onApplyClick={handleOpenApply} />
      <main>
        <HeroSection onApplyClick={handleOpenApply} />
        <TransformationSection />
        <CoursesSection onApplyClick={handleOpenApply} />
        <InternshipSection onApplyClick={handleOpenApply} />
        <MentorshipSection />
        <CertificationSection onApplyClick={handleOpenApply} />
        <TestimonialsAndFaq />
      </main>
      <Footer onApplyClick={handleOpenApply} />
      <ApplyModal
        isOpen={modalOpen}
        defaultCourse={selectedCourse}
        onClose={() => setModalOpen(false)}
      />
      <CHSBot onOpenApply={handleOpenApply} />
    </WebsiteConfigProvider>
  );
}

export default App;
