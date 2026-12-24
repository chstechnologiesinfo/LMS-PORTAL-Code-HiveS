import { ArrowRight, Sparkles } from 'lucide-react';
import studentImpactImg from '../assets/images/student-impact.jpg';
import { useWebsiteConfig } from '../context/WebsiteConfigContext';

interface HeroSectionProps {
  onApplyClick: (defaultCourse?: string) => void;
}

export function HeroSection({ onApplyClick }: HeroSectionProps) {
  const cfg = useWebsiteConfig();
  const metrics = cfg.heroMetrics?.length
    ? cfg.heroMetrics
    : [
        { value: '100%', label: 'Internship Track Placement' },
        { value: '12,400+', label: 'Certified Student Alumni' },
        { value: '94%', label: 'Hiring Partner Satisfaction' },
      ];

  return (
    <section id="top" className="hero">
      <div className="container hero-grid">
        <div className="hero-copy">
          <div className="hero-intro">
            <span className="eyebrow">
              <Sparkles size={14} /> {cfg.heroBadge || '2026 Certification & Internship Cohort'}
            </span>
            <h1 className="hero-title">
              {cfg.heroTitleStart || 'Turn'}{' '}
              <span className="accent">{cfg.heroTitleHighlight || 'Ideas Into Impact'}</span>{' '}
              {cfg.heroTitleEnd || 'with Certified Skills & Real Internships.'}
            </h1>

            <div className="hero-cta-row">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onApplyClick()}
              >
                {cfg.heroBtnPrimary || 'Start Your Application'} <ArrowRight size={17} />
              </button>
              <a href="#courses" className="btn btn-secondary">
                {cfg.heroBtnSecondary || 'Browse Certified Courses'}
              </a>
            </div>
          </div>

          <div className="hero-metrics">
            {metrics.map((metric) => (
              <div key={metric.label}>
                <div className="metric-value">{metric.value}</div>
                <div className="metric-label">{metric.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-card">
            <img
              src={studentImpactImg}
              alt="Code:HiveS student holding laptop with Ideas Into Impact stickers"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
