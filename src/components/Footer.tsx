interface FooterProps {
  onApplyClick: (defaultCourse?: string) => void;
}

export function Footer({ onApplyClick }: FooterProps) {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                marginBottom: 16,
              }}
            >
              <span className="brand-wordmark brand-wordmark--dark">
                <span className="brand-wordmark-code">Code</span>
                <span className="brand-wordmark-colon">:</span>
                <span className="brand-wordmark-hives">HiveS</span>
              </span>
            </div>
            <p
              style={{
                color: 'var(--text-on-dark-muted)',
                fontSize: '0.92rem',
                maxWidth: 320,
                lineHeight: 1.65,
              }}
            >
              Empowering students to turn classroom knowledge into verified
              certifications, real-world internships, and high-growth tech
              careers.
            </p>
          </div>

          <div>
            <h4 style={{ fontSize: '0.98rem', marginBottom: 14 }}>Programs</h4>
            <div className="footer-links">
              <a href="#courses">Full-Stack React</a>
              <a href="#courses">Applied AI &amp; Data</a>
              <a href="#courses">UI/UX &amp; Brand Strategy</a>
              <a href="#courses">Cloud &amp; DevOps</a>
            </div>
          </div>

          <div>
            <h4 style={{ fontSize: '0.98rem', marginBottom: 14 }}>Internships</h4>
            <div className="footer-links">
              <a href="#internships">2026 Cohort</a>
              <a href="#journey">Campus to Career</a>
              <a href="#mentorship">Mentorship Panels</a>
              <a href="#faq">Program FAQ</a>
            </div>
          </div>

          <div>
            <h4 style={{ fontSize: '0.98rem', marginBottom: 14 }}>Ready to Start?</h4>
            <p
              style={{
                color: 'var(--text-on-dark-muted)',
                fontSize: '0.88rem',
                marginBottom: 14,
              }}
            >
              Applications for the 2026 internship-backed cohorts are now open.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onApplyClick()}
            >
              Apply Now
            </button>
          </div>
        </div>

        <div className="footer-bottom">
          <span>&copy; 2026 Code:HiveS Academy. All rights reserved.</span>
          <span>Certified Courses &middot; Student Internships &middot; Career Launchpad</span>
        </div>
      </div>
    </footer>
  );
}
