import { useEffect, useRef, useState, type FormEvent } from 'react';
import { COURSES, type CourseItem } from '../data/programData';
import './CHSBot.css';

interface CHSBotProps {
  onOpenApply?: (defaultCourse?: string) => void;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  suggestedCourse?: string;
  showApplyButton?: boolean;
  showInternshipCourses?: boolean;
  showComingSoon?: boolean;
}

const CHAT_API_URL =
  import.meta.env.VITE_CHS_BOT_API_URL ||
  (import.meta.env.PROD
    ? 'https://code-hives-api.onrender.com/api/chs-bot/chat'
    : '/api/chs-bot/chat');

const AVATAR_URL = `${import.meta.env.BASE_URL}images/chs-bot-avatar.png`;

const QUICK_PROMPTS = [
  { label: 'Internship Courses', icon: '💼', prompt: 'How many internship courses are offered on the website?' },
  { label: 'Registration Help', icon: '📝', prompt: 'Guide me through student registration.' },
  { label: 'Certificate Help', icon: '🏅', prompt: 'Explain the requirements for receiving a Code:HiveS certificate.' },
  { label: 'Contact Support', icon: '🎧', prompt: 'How can I contact the Code:HiveS support team?' },
  { label: 'Explore Courses', icon: '🎓', prompt: 'Help me explore the available certification courses at Code:HiveS.' },
];

const INITIAL_MESSAGE: ChatMessage = {
  role: 'assistant',
  content:
    "Hello! 👋 Welcome to Code:HiveS. I'm CHS BOT. How can I help you today?",
};

const APPLY_INTENT_REGEX = /\b(apply|enroll|register|registration|join|form|admission|internship)\b/i;
const EMAIL_REGEX = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;

function renderMessageWithEmails(text: string) {
  const parts = text.split(EMAIL_REGEX);
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <a
        key={`${idx}-${part}`}
        href={`mailto:${part}`}
        className="chsbot-email-link"
      >
        {part}
      </a>
    ) : (
      part
    )
  );
}

function detectCourseMention(text: string): string | undefined {
  const lower = text.toLowerCase();
  const match = COURSES.find((c) => {
    const words = c.title.toLowerCase().split(/[\s,&-]+/).filter((w) => w.length > 3);
    return words.some((w) => lower.includes(w));
  });
  return match?.title;
}

export function CHSBot({ onOpenApply }: CHSBotProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [showMenu, setShowMenu] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, loading, open, showMenu]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  async function sendMessage(text = draft) {
    const message = text.trim();
    if (!message || loading) return;

    const history = messages.slice(-10).map(({ role, content }) => ({
      role,
      content,
    }));
    setMessages((current) => [...current, { role: 'user', content: message }]);
    setShowMenu(false);
    setDraft('');
    setError('');
    setLoading(true);

    try {
      const response = await fetch(CHAT_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, history }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        success?: boolean;
        reply?: string;
        matchedId?: string | null;
        message?: string;
      };
      if (!response.ok || !data.success || !data.reply) {
        throw new Error(
          data.message || `Chat request failed (${response.status})`
        );
      }
      const showInternshipCourses = data.matchedId === 'internship';
      const showComingSoon = data.matchedId === 'courses';
      const isGreeting = data.matchedId === 'greeting';
      const suggestedCourse =
        showInternshipCourses || showComingSoon || isGreeting
          ? undefined
          : detectCourseMention(message);
      const showApplyButton =
        Boolean(onOpenApply) &&
        !isGreeting &&
        !showComingSoon &&
        (showInternshipCourses ||
          APPLY_INTENT_REGEX.test(message) ||
          APPLY_INTENT_REGEX.test(data.reply) ||
          Boolean(suggestedCourse));

      setMessages((current) => [
        ...current,
        {
          role: 'assistant',
          content: data.reply!,
          suggestedCourse,
          showApplyButton,
          showInternshipCourses,
          showComingSoon,
        },
      ]);
    } catch (err) {
      const errMessage =
        err instanceof Error ? err.message : 'Unable to connect to CHS BOT.';
      setError(errMessage);
      setMessages((current) => [
        ...current,
        {
          role: 'assistant',
          content:
            "I'm having trouble connecting right now. Please try again in a moment, or reach out to chstechnologiesinfo@gmail.com.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void sendMessage();
  }

  function handleSelectCourse(course: CourseItem) {
    if (loading) return;
    const details = [
      `${course.title}`,
      `• Category: ${course.category}`,
      `• Duration: ${course.duration} (${course.internshipLength})`,
      `• Level: ${course.level} | ${course.stipend}`,
      `• Skills: ${course.skills.join(', ')}`,
    ].join('\n');

    setShowMenu(false);
    setMessages((current) => [
      ...current,
      { role: 'user', content: course.title },
      {
        role: 'assistant',
        content: details,
        suggestedCourse: course.title,
        showApplyButton: Boolean(onOpenApply),
      },
    ]);
  }

  return (
    <div className="chsbot-root">
      {!open && (
        <button
          type="button"
          className="chsbot-launcher-wrap"
          onClick={() => setOpen(true)}
          aria-label="Open CHS BOT student assistant"
        >
          <span className="chsbot-launcher">
            <img src={AVATAR_URL} alt="" />
            <span className="chsbot-online-dot" />
          </span>
          <span className="chsbot-greeting">
            Hi! I&apos;m CHS BOT.
            <br />
            Need help?
          </span>
        </button>
      )}

      {open && (
        <section
          className="chsbot-panel"
          aria-label="CHS BOT chat assistant"
          data-lenis-prevent
          onWheel={(event) => event.stopPropagation()}
        >
          <header className="chsbot-header">
            <img
              className="chsbot-header-avatar"
              src={AVATAR_URL}
              alt="CHS BOT character"
            />
            <div className="chsbot-heading">
              <div className="chsbot-title-row">
                <strong>CHS BOT</strong>
                <span className="chsbot-status">
                  <i /> Online
                </span>
              </div>
              <span>Your Student Guidance Assistant</span>
            </div>
            <button
              type="button"
              className="chsbot-header-action"
              onClick={() => setOpen(false)}
              aria-label="Minimize chat"
            >
              &minus;
            </button>
            <button
              type="button"
              className="chsbot-header-action close"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
            >
              &times;
            </button>
          </header>

          <div
            className="chsbot-body"
            ref={scrollRef}
            data-lenis-prevent
          >
            {messages.map((item, index) => (
              <div
                className={`chsbot-message-row ${item.role}`}
                key={`${index}-${item.role}`}
              >
                {item.role === 'assistant' && (
                  <img
                    className="chsbot-message-avatar"
                    src={AVATAR_URL}
                    alt=""
                  />
                )}
                <div className={`chsbot-bubble ${item.role}`}>
                  {item.showComingSoon ? (
                    <button
                      type="button"
                      className="chsbot-coming-soon"
                      disabled
                    >
                      Coming Soon
                    </button>
                  ) : item.showInternshipCourses ? (
                    <>
                      <div>
                        There are {COURSES.length} internship courses on the website:
                      </div>
                      <ol className="chsbot-course-list">
                        {COURSES.map((course, idx) => (
                          <li key={course.id}>
                            <span className="chsbot-course-num">{idx + 1}.</span>
                            <button
                              type="button"
                              className="chsbot-course-highlight"
                              onClick={() => handleSelectCourse(course)}
                            >
                              {course.title}
                            </button>
                          </li>
                        ))}
                      </ol>
                    </>
                  ) : (
                    renderMessageWithEmails(item.content)
                  )}
                  {item.role === 'assistant' && item.showApplyButton && onOpenApply && (
                    <button
                      type="button"
                      className="chsbot-apply-cta"
                      onClick={() => {
                        setOpen(false);
                        onOpenApply(item.suggestedCourse);
                      }}
                    >
                      {item.suggestedCourse
                        ? `Apply for ${item.suggestedCourse} →`
                        : 'Apply Now'}
                    </button>
                  )}
                </div>
              </div>
            ))}

            {!showMenu && messages.length > 1 && !loading && (
              <div className="chsbot-menu-return-wrap">
                <button
                  type="button"
                  className="chsbot-back-menu"
                  onClick={() => setShowMenu(true)}
                >
                  ← Menu
                </button>
              </div>
            )}

            {showMenu && (
              <div className="chsbot-quick-area">
                <div className="chsbot-quick-title">⚡ Quick Help</div>
                <div className="chsbot-quick-grid">
                  {QUICK_PROMPTS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => void sendMessage(item.prompt)}
                      disabled={loading}
                    >
                      <span>{item.icon}</span>
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {loading && (
              <div className="chsbot-typing">
                <span />
                <span />
                <span /> CHS BOT is thinking
              </div>
            )}
          </div>

          {error && (
            <div className="chsbot-error" role="status">
              {error}
            </div>
          )}

          <form className="chsbot-composer" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask CHS BOT anything..."
              aria-label="Message CHS BOT"
              maxLength={2000}
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !draft.trim()}
              aria-label="Send message"
            >
              ➤
            </button>
          </form>
          <footer className="chsbot-footer">
            CHS BOT &bull; Student Guidance Assistant
          </footer>
        </section>
      )}
    </div>
  );
}
