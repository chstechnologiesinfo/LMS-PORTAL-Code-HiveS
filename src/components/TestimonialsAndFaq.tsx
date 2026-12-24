import { useState } from 'react';
import { ChevronDown, Quote } from 'lucide-react';
import { TESTIMONIALS, FAQS } from '../data/programData';
import { useWebsiteConfig } from '../context/WebsiteConfigContext';

export function TestimonialsAndFaq() {
  const cfg = useWebsiteConfig();
  const [openFaqId, setOpenFaqId] = useState<string>(FAQS[0].id);

  const testimonials = cfg.testimonialsList?.length
    ? cfg.testimonialsList.map((item, idx) => ({
        id: `cfg-t-${idx}`,
        name: item.name,
        role: item.role,
        company: '',
        course: item.track,
        quote: item.quote,
      }))
    : TESTIMONIALS;

  const faqs = cfg.faqList?.length
    ? cfg.faqList.map((item, idx) => ({
        id: `cfg-faq-${idx}`,
        question: item.q,
        answer: item.a,
      }))
    : FAQS;

  return (
    <>
      <section className="section" style={{ background: '#ffffff' }}>
        <div className="container">
          <div className="section-header centered">
            <span className="eyebrow">
              {cfg.testimonialsEyebrow || 'Student Outcomes'}
            </span>
            <h2 className="section-title">
              {cfg.testimonialsHeading || 'From First Commit to Full-Time Offer'}
            </h2>
            <p className="section-subtitle">
              {cfg.testimonialsSubtitle ||
                'Hear from students who turned their Code:HiveS certification and internship into careers at fast-growing tech teams.'}
            </p>
          </div>

          <div className="testimonials-grid">
            {testimonials.map((item) => (
              <article key={item.id} className="testimonial-card">
                <div>
                  <Quote size={24} color="#e31317" style={{ marginBottom: 14 }} />
                  <p
                    style={{
                      fontSize: '0.96rem',
                      color: 'var(--text-primary)',
                      lineHeight: 1.7,
                    }}
                  >
                    &ldquo;{item.quote}&rdquo;
                  </p>
                </div>

                <div
                  style={{
                    paddingTop: 16,
                    borderTop: '1px solid var(--border-light)',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>
                    {item.name}
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    {item.company ? `${item.role} · ${item.company}` : item.role}
                  </div>
                  <div
                    style={{
                      fontSize: '0.78rem',
                      color: 'var(--brand-crimson)',
                      fontWeight: 600,
                      marginTop: 4,
                    }}
                  >
                    {item.course}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="section">
        <div className="container">
          <div className="section-header centered">
            <span className="eyebrow">{cfg.faqEyebrow || 'Got Questions?'}</span>
            <h2 className="section-title">
              {cfg.faqHeading || 'Frequently Asked Questions'}
            </h2>
          </div>

          <div className="faq-list">
            {faqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id} className="faq-item">
                  <button
                    type="button"
                    className="faq-trigger"
                    aria-expanded={isOpen}
                    onClick={() =>
                      setOpenFaqId(isOpen ? '' : faq.id)
                    }
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      size={19}
                      style={{
                        flexShrink: 0,
                        transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 200ms ease',
                      }}
                    />
                  </button>
                  {isOpen && <div className="faq-answer">{faq.answer}</div>}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
