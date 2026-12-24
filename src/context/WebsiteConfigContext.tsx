import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

export interface WebsiteFaqItem {
  q: string;
  a: string;
}

export interface WebsiteTestimonialItem {
  name: string;
  role: string;
  track: string;
  quote: string;
}

export interface WebsiteConfig {
  navApplyText?: string;
  heroBadge?: string;
  heroTitleStart?: string;
  heroTitleHighlight?: string;
  heroTitleEnd?: string;
  heroBtnPrimary?: string;
  heroBtnSecondary?: string;
  heroMetrics?: Array<{ value: string; label: string }>;
  faqEyebrow?: string;
  faqHeading?: string;
  faqList?: WebsiteFaqItem[];
  testimonialsEyebrow?: string;
  testimonialsHeading?: string;
  testimonialsSubtitle?: string;
  testimonialsList?: WebsiteTestimonialItem[];
  chatbotGreeting?: string;
  footerDescription?: string;
  footerCtaText?: string;
  footerCtaBtn?: string;
  footerCopyright?: string;
  footerTagline?: string;
}

const PORTAL_CONFIG_URL =
  import.meta.env.VITE_PORTAL_CONFIG_URL ||
  (import.meta.env.PROD
    ? 'https://code-hives-portal-api.onrender.com/api/website-config'
    : 'http://localhost:5000/api/website-config');

const WebsiteConfigContext = createContext<WebsiteConfig>({});

export function WebsiteConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<WebsiteConfig>({});

  useEffect(() => {
    let active = true;
    fetch(PORTAL_CONFIG_URL)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.success && data.websiteConfig) {
          setConfig(data.websiteConfig as WebsiteConfig);
        }
      })
      .catch(() => {
        // Gracefully fall back to bundled website defaults
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <WebsiteConfigContext.Provider value={config}>
      {children}
    </WebsiteConfigContext.Provider>
  );
}

export function useWebsiteConfig(): WebsiteConfig {
  return useContext(WebsiteConfigContext);
}
