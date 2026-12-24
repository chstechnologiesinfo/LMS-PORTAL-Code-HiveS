import { useState } from 'react';
import { Menu, X, ArrowRight } from 'lucide-react';
import { useWebsiteConfig } from '../context/WebsiteConfigContext';

interface NavbarProps {
  onApplyClick: (defaultCourse?: string) => void;
}

export function Navbar({ onApplyClick }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const cfg = useWebsiteConfig();

  const navItems = [
    { label: 'Journey', href: '#journey' },
    { label: 'Certifications', href: '#courses' },
    { label: 'Internships', href: '#internships' },
    { label: 'Mentorship', href: '#mentorship' },
    { label: 'FAQ', href: '#faq' },
  ];

  const handleNavClick = () => setMobileOpen(false);

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <a
          href="#top"
          className="brand-link"
          aria-label="CodeHiveS Home"
          onClick={(e) => {
            e.preventDefault();
            setMobileOpen(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <span className="brand-wordmark">
            <span className="brand-wordmark-code">Code</span>
            <span className="brand-wordmark-colon">:</span>
            <span className="brand-wordmark-hives">HiveS</span>
          </span>
        </a>

        <nav className="nav-links" aria-label="Primary navigation">
          {navItems.map((item) => (
            <a key={item.href} href={item.href} className="nav-link">
              {item.label}
            </a>
          ))}
        </nav>

        <div className="nav-actions">
          <a href="#courses" className="btn btn-secondary">
            Explore Courses
          </a>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onApplyClick()}
          >
            {cfg.navApplyText || 'Apply 2026 Cohort'} <ArrowRight size={16} />
          </button>
        </div>

        <button
          type="button"
          className="mobile-menu-btn"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <div className={`mobile-drawer ${mobileOpen ? 'open' : ''}`}>
        {navItems.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="nav-link"
            onClick={handleNavClick}
          >
            {item.label}
          </a>
        ))}
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setMobileOpen(false);
            onApplyClick();
          }}
        >
          Apply 2026 Cohort <ArrowRight size={16} />
        </button>
      </div>
    </header>
  );
}
