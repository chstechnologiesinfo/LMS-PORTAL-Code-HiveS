import { useEffect, useRef, useState } from 'react';
import { DoorOpen, CheckCircle2, ShieldAlert } from 'lucide-react';
import studentToProImg from '../assets/images/student-to-pro.jpg';
import certificateCredentialImg from '../assets/images/certificate-credential.jpg';
import doorGatewayImg from '../assets/images/door-gateway.jpg';

const JOURNEY_STEPS = [
  {
    num: '01',
    shortLabel: 'Start Internship',
    title: 'Step Through the Door Into a Live Internship',
    desc: 'Join agile engineering or design squads, ship production features for partner teams, and graduate with verifiable work experience.',
    image: doorGatewayImg,
    alt: 'Minimalist doorway representing career gateway into industry',
    highlights: [
      'Guaranteed 6–8 week mentored internship',
      'Official internship completion letter',
      'Direct referrals to 60+ hiring partners',
    ],
  },
  {
    num: '02',
    shortLabel: 'Get Certified',
    title: 'Earn Your Verified Code:HiveS Credential',
    desc: 'Pass real-world code reviews and capstone evaluations to unlock your tamper-evident certification backed by measurable project proof.',
    image: certificateCredentialImg,
    alt: 'Code:HiveS Certificate of Completion with verified seal',
    contain: true,
    highlights: [
      'Unique employer-verifiable credential ID',
      'Mentor-signed skill & project evaluation',
      'LinkedIn-ready digital badge & transcript',
    ],
  },
  {
    num: '03',
    shortLabel: 'Learn & Build',
    title: 'Master Industry-First Curriculum',
    desc: 'Learn React, AI, Cloud, or Product Design through live mentor-led sprints—not passive recorded lectures. Build production habits from day one.',
    image: studentToProImg,
    alt: 'Student walking through a door and emerging as a confident tech professional',
    highlights: [
      'Live weekly coding & design sprints',
      'Real Git workflows and peer code reviews',
      'Portfolio-grade capstone projects',
    ],
  },
];

export function TransformationSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isCaptureBlocked, setIsCaptureBlocked] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleBlur = () => setIsCaptureBlocked(true);
    const handleFocus = () => setIsCaptureBlocked(false);
    const handleVisibility = () => {
      if (document.hidden) setIsCaptureBlocked(true);
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen') {
        setIsCaptureBlocked(true);
        navigator.clipboard?.writeText('').catch(() => {});
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'PrintScreen' ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'S' || e.key === 's')) ||
        ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 'P' || e.key === 's' || e.key === 'S'))
      ) {
        setIsCaptureBlocked(true);
      }
    };

    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const track = trackRef.current;
      if (!track) return;

      const rect = track.getBoundingClientRect();
      const scrollableDistance = track.offsetHeight - window.innerHeight;
      if (scrollableDistance <= 0) return;

      const scrolled = Math.min(Math.max(-rect.top, 0), scrollableDistance);
      const progress = scrolled / scrollableDistance;

      if (progress < 0.34) {
        setActiveIndex(0);
      } else if (progress < 0.68) {
        setActiveIndex(1);
      } else {
        setActiveIndex(2);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <section id="journey" className="section">
      <div className="container">
        <div ref={trackRef} className="scroll-story-track">
          <div className="scroll-story-sticky">
            <div className="journey-pinned-header">
              <h2
                className="section-title"
                style={{ marginBottom: 0, flex: '1 1 300px' }}
              >
                Walk in as a Student. Step Out as an Industry-Ready Pro.
              </h2>
              <span className="eyebrow" style={{ marginBottom: 0, flexShrink: 0 }}>
                <DoorOpen size={14} /> Campus to Career Gateway
              </span>
            </div>

            <div className="scroll-story-stage">
              <div
                className="scroll-story-visual"
                aria-live="polite"
                onContextMenu={(e) => {
                  if (JOURNEY_STEPS[activeIndex]?.contain) e.preventDefault();
                }}
              >
                {JOURNEY_STEPS.map((step, index) => (
                  <img
                    key={step.num}
                    src={step.image}
                    alt={step.alt}
                    draggable={!step.contain}
                    onDragStart={(e) => {
                      if (step.contain) e.preventDefault();
                    }}
                    style={
                      step.contain && isCaptureBlocked && index === activeIndex
                        ? { filter: 'blur(24px)', opacity: 0 }
                        : undefined
                    }
                    className={`scroll-story-img ${step.contain ? 'scroll-story-img--contain cert-protected-target' : ''} ${index === activeIndex ? 'active' : ''}`}
                  />
                ))}

                {JOURNEY_STEPS[activeIndex]?.contain && (
                  <>
                    <div className="cert-watermark-overlay" aria-hidden="true">
                      <div className="cert-watermark-grid">
                        <span>CODE:HIVES SAMPLE</span>
                        <span>VERIFIED PREVIEW</span>
                        <span>DO NOT CAPTURE</span>
                        <span>CODE:HIVES SAMPLE</span>
                        <span>VERIFIED PREVIEW</span>
                        <span>DO NOT CAPTURE</span>
                      </div>
                    </div>

                    {isCaptureBlocked && (
                      <div
                        className="cert-shield-overlay"
                        onClick={() => setIsCaptureBlocked(false)}
                      >
                        <ShieldAlert size={36} color="#e31317" />
                        <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                          Protected Credential Preview
                        </div>
                        <p style={{ fontSize: '0.86rem', color: '#cbd5e1', maxWidth: 280 }}>
                          Screen capture, printing, and copying are disabled on sample certificates. Click here or return focus to view.
                        </p>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="scroll-story-text-panel" style={{ justifyContent: 'center' }}>
                {JOURNEY_STEPS.map((step, index) => (
                  <article
                    key={step.num}
                    className={`scroll-story-slide-copy ${index === activeIndex ? 'active' : ''}`}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div className="step-num">{step.num}</div>
                      <span
                        style={{
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.08em',
                          color: 'var(--brand-crimson)',
                        }}
                      >
                        {step.shortLabel}
                      </span>
                    </div>

                    <h3 className="scroll-story-step-title">{step.title}</h3>

                    <p className="scroll-story-step-desc">{step.desc}</p>

                    <ul className="scroll-story-highlights">
                      {step.highlights.map((item) => (
                        <li key={item} className="scroll-story-highlight-item">
                          <CheckCircle2
                            size={17}
                            color="#e31317"
                            style={{ flexShrink: 0 }}
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
