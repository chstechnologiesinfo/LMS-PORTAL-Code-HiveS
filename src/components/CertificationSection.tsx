import { ShieldCheck, ExternalLink } from 'lucide-react';

interface CertificationSectionProps {
  onApplyClick: (defaultCourse?: string) => void;
}

export function CertificationSection({
  onApplyClick,
}: CertificationSectionProps) {
  return (
    <section className="section" style={{ paddingTop: 20 }}>
      <div className="container">
        <div className="cert-banner">
          <div>
            <span className="eyebrow">
              <ShieldCheck size={14} /> Employer-Verified Credentials
            </span>
            <h2 className="section-title">
              A Certificate Backed by Real Internship Proof
            </h2>
            <p className="section-subtitle" style={{ marginBottom: 24 }}>
              Every Code:HiveS credential includes a unique verification URL,
              capstone repository links, and an official internship experience
              letter signed by your project mentor.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onApplyClick()}
              >
                Earn Your Certification
              </button>
              <a href="#courses" className="btn btn-secondary">
                Compare Tracks <ExternalLink size={15} />
              </a>
            </div>
          </div>

          <div className="cert-mockup">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: '1px solid var(--border-light)',
                paddingBottom: 14,
                marginBottom: 18,
              }}
            >
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <span className="brand-wordmark" style={{ fontSize: '1.2rem' }}>
                  <span className="brand-wordmark-code">Code</span>
                  <span className="brand-wordmark-colon">:</span>
                  <span className="brand-wordmark-hives">HiveS</span>
                </span>
              </div>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  padding: '4px 10px',
                  borderRadius: 999,
                  background: '#0f172a',
                  color: '#ffffff',
                }}
              >
                ID: CHS-2026-8841
              </span>
            </div>

            <div
              style={{
                fontSize: '0.76rem',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: 'var(--text-muted)',
                fontWeight: 700,
              }}
            >
              Certificate of Mastery &amp; Internship
            </div>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.4rem',
                fontWeight: 800,
                margin: '6px 0 10px',
              }}
            >
              Full-Stack React &amp; TypeScript
            </div>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              Awarded upon completing 12 weeks of technical training and an
              8-week mentored production internship with verified capstone
              deployment.
            </p>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginTop: 20,
                paddingTop: 14,
                borderTop: '1px dashed var(--border-light)',
                fontSize: '0.8rem',
                color: 'var(--text-muted)',
              }}
            >
              <span>Status: Verified</span>
              <span>Cohort: 2026</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
