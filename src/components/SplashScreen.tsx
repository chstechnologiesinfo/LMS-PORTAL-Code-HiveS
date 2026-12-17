import { useEffect, useState } from 'react';

function PythonIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        fill="#3776AB"
        d="M11.9 2C7.8 2 8.1 3.8 8.1 3.8l.01 1.9h3.9v.6H6.6S4 6 4 9.8c0 3.8 2.3 3.7 2.3 3.7h1.4v-1.8s-.1-2.3 2.2-2.3h3.9s2.1 0 2.1-2V4.1S16.2 2 11.9 2zm-2.1 1.2c.4 0 .7.3.7.7s-.3.7-.7.7-.7-.3-.7-.7.3-.7.7-.7z"
      />
      <path
        fill="#FFD43B"
        d="M12.1 22c4.1 0 3.8-1.8 3.8-1.8l-.01-1.9h-3.9v-.6h5.4S20 18 20 14.2c0-3.8-2.3-3.7-2.3-3.7h-1.4v1.8s.1 2.3-2.2 2.3h-3.9s-2.1 0-2.1 2v3.3S7.8 22 12.1 22zm2.1-1.2c-.4 0-.7-.3-.7-.7s.3-.7.7-.7.7.3.7.7-.3.7-.7.7z"
      />
    </svg>
  );
}

function JavaIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        fill="#E76F00"
        d="M9.5 17.5s-.9.5.6.7c1.8.2 2.7.2 4.7-.2 0 0 .5.3 1.2.6-4.3 1.8-9.7-.1-6.5-1.1zm-.5-2.1s-1 .7.5.9c1.9.2 3.4.2 6-.3 0 0 .4.4.9.6-5.2 1.5-11 .1-7.4-1.2z"
      />
      <path
        fill="#5382A1"
        d="M13.2 11.2c1.1 1.3-.3 2.5-.3 2.5s2.8-1.4 1.5-3.2c-1.2-1.7-2.1-2.5 2.8-5.4 0 0-7.7 1.9-4 6.1z"
      />
      <path
        fill="#E76F00"
        d="M18.6 19.3s.7.6-.8 1c-2.8.8-11.6 1.1-14 0-.9-.4.8-.9 1.3-1 .5-.1.8-.1.8-.1-.9-.7-6 1.3-2.6 1.9 9.4 1.5 17.1-.7 15.3-1.8zM9.8 13.3s-4.1 1-1.5 1.4c1.1.1 3.4.1 5.5-.1 1.7-.1 3.4-.5 3.4-.5s-.6.3-1 .5c-4.2 1.1-12.3.6-10-.5 2-1 3.6-.8 3.6-.8zm7.4 3.4c4.3-2.2 2.3-4.4.9-4.1-.3.1-.5.2-.5.2s.1-.2.4-.3c2.6-.9 4.6 2.7-.9 4.2z"
      />
    </svg>
  );
}

function ReactIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="12" cy="12" r="2.1" fill="#087EA4" />
      <g fill="none" stroke="#087EA4" strokeWidth="1.2">
        <ellipse cx="12" cy="12" rx="9" ry="3.6" />
        <ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)" />
        <ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)" />
      </g>
    </svg>
  );
}

function CodeTagIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5" fill="#3178C6" />
      <text
        x="12"
        y="16"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="10"
        fontWeight="800"
        fontFamily="Arial, sans-serif"
      >
        TS
      </text>
    </svg>
  );
}

export function SplashScreen() {
  const [zoomingOut, setZoomingOut] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const zoomTimer = window.setTimeout(() => {
      setZoomingOut(true);
    }, 2200);

    const hideTimer = window.setTimeout(() => {
      setVisible(false);
    }, 3000);

    return () => {
      window.clearTimeout(zoomTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`splash-screen ${zoomingOut ? 'zoom-out' : ''}`}
      role="status"
      aria-label="Welcome to Code:HiveS"
    >
      <div className="splash-content">
        <span className="brand-wordmark splash-wordmark">
          <span className="brand-wordmark-code">Code</span>
          <span className="brand-wordmark-colon">:</span>
          <span className="brand-wordmark-hives">HiveS</span>
        </span>

        <div className="splash-tagline-wrap">
          <span className="splash-tech-badge splash-tech-1" title="Python">
            <PythonIcon />
          </span>
          <span className="splash-tech-badge splash-tech-2" title="Java">
            <JavaIcon />
          </span>
          <span className="splash-tech-badge splash-tech-3" title="React">
            <ReactIcon />
          </span>
          <span className="splash-tech-badge splash-tech-4" title="TypeScript">
            <CodeTagIcon />
          </span>

          <h1 className="splash-tagline">
            Welcome to Your Future &ndash; Learn Today, Lead Tomorrow!
          </h1>
        </div>
      </div>
    </div>
  );
}
