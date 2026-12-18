import { ArrowRight, Sparkles } from 'lucide-react';
import studentImpactImg from '../assets/images/student-impact.jpg';

interface HeroSectionProps {
  onApplyClick: (defaultCourse?: string) => void;
}

export function HeroSection({ onApplyClick }: HeroSectionProps) {
  return (
    <section id="top" className="hero">
      <div className="container hero-grid">
        <div className="hero-copy">
          <div className="hero-intro">
            <span className="eyebrow">
              <Sparkles size={14} /> 2026 Certification & Internship Cohort
            </span>
            <h1 className="hero-title">
              Turn <span className="accent">Ideas Into Impact</span> with Certified
              Skills &amp; Real Internships.
            </h1>

            <div className="hero-cta-row">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onApplyClick()}
              >
                Start Your Application <ArrowRight size={17} />
              </button>
              <a href="#courses" className="btn btn-secondary">
                Browse Certified Courses
              </a>
            </div>
          </div>

          <div className="hero-metrics">
            <div>
              <div className="metric-value">100%</div>
              <div className="metric-label">Internship Track Placement</div>
            </div>
            <div>
              <div className="metric-value">12,400+</div>
              <div className="metric-label">Certified Student Alumni</div>
            </div>
            <div>
              <div className="metric-value">94%</div>
              <div className="metric-label">Hiring Partner Satisfaction</div>
            </div>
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
