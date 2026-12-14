import { useState, useEffect, useRef, type FormEvent } from 'react';
import { X, CheckCircle2, ArrowRight, ChevronDown, Check } from 'lucide-react';
import { COURSES } from '../data/programData';

interface ApplyModalProps {
  isOpen: boolean;
  defaultCourse: string;
  onClose: () => void;
}

interface SelectOption {
  value: string;
  label: string;
}

interface CustomSelectProps {
  id: string;
  value: string;
  placeholder?: string;
  options: SelectOption[];
  invalid?: boolean;
  describedBy?: string;
  openUp?: boolean;
  onChange: (value: string) => void;
  onBlur: () => void;
}

function CustomSelect({
  id,
  value,
  placeholder = 'Select an option',
  options,
  invalid,
  describedBy,
  openUp = false,
  onChange,
  onBlur,
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        onBlur();
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [open, onBlur]);

  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <div ref={containerRef} className="custom-select">
      <button
        id={id}
        type="button"
        className={`custom-select-trigger ${invalid ? 'input-invalid' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span
          className={`custom-select-value ${selectedOption ? '' : 'placeholder'}`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          size={17}
          style={{
            flexShrink: 0,
            color: 'var(--text-muted)',
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 180ms ease',
          }}
        />
      </button>

      {open && (
        <div
          className={`custom-select-menu ${openUp ? 'open-up' : ''}`}
          role="listbox"
          aria-labelledby={id}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`custom-select-option ${isSelected ? 'selected' : ''}`}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
              >
                <span>{opt.label}</span>
                {isSelected && <Check size={15} style={{ flexShrink: 0 }} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface FormValues {
  name: string;
  email: string;
  phone: string;
  graduationYear: string;
  course: string;
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

const NAME_REGEX = /^[A-Za-z.\s]+$/;
const EMAIL_REGEX =
  /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.(com|edu|org|net|in|co\.in|ac\.in|io|dev|gov)$/i;
const PHONE_REGEX = /^\d{10}$/;
const GRADUATION_YEARS = Array.from({ length: 41 }, (_, i) => String(2000 + i));
const APPLICATIONS_API_URL =
  import.meta.env.VITE_APPLICATIONS_API_URL ||
  (import.meta.env.PROD
    ? 'https://code-hives-api.onrender.com/api/applications'
    : '/api/applications');

function validateField(field: keyof FormValues, value: string): string | undefined {
  const trimmed = value.trim();

  switch (field) {
    case 'name':
      if (!trimmed) return 'Full name is required.';
      if (!NAME_REGEX.test(trimmed)) {
        return 'Full name must contain only letters, spaces, and periods (no numbers or symbols).';
      }
      if (trimmed.replace(/[\s.]+/g, '').length < 2) {
        return 'Enter at least 2 letters.';
      }
      return undefined;

    case 'email':
      if (!trimmed) return 'Email ID is required.';
      if (!EMAIL_REGEX.test(trimmed)) {
        return 'Enter a valid email ending with a proper domain (e.g. name@gmail.com).';
      }
      return undefined;

    case 'phone':
      if (!trimmed) return 'Phone number is required.';
      if (!PHONE_REGEX.test(trimmed)) {
        return 'Phone number must be exactly 10 digits (numbers only).';
      }
      return undefined;

    case 'graduationYear':
      if (!GRADUATION_YEARS.includes(value)) {
        return 'Please select your graduation year.';
      }
      return undefined;

    case 'course':
      if (!COURSES.some((c) => c.title === value)) {
        return 'Please select a valid certification track.';
      }
      return undefined;

    default:
      return undefined;
  }
}

function validateAll(values: FormValues): FormErrors {
  const errors: FormErrors = {};
  (Object.keys(values) as (keyof FormValues)[]).forEach((key) => {
    const err = validateField(key, values[key]);
    if (err) errors[key] = err;
  });
  return errors;
}

export function ApplyModal({
  isOpen,
  defaultCourse,
  onClose,
}: ApplyModalProps) {
  const [values, setValues] = useState<FormValues>({
    name: '',
    email: '',
    phone: '',
    graduationYear: '',
    course: defaultCourse || COURSES[0].title,
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Partial<Record<keyof FormValues, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setValues((prev) => ({
        ...prev,
        course: defaultCourse || COURSES[0].title,
      }));
    }
  }, [defaultCourse, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleChange = (field: keyof FormValues, rawValue: string) => {
    let nextValue = rawValue;
    if (field === 'phone') {
      nextValue = rawValue.replace(/\D/g, '').slice(0, 10);
    }

    setValues((prev) => ({ ...prev, [field]: nextValue }));
    if (
      touched[field] ||
      field === 'name' ||
      field === 'email' ||
      field === 'graduationYear' ||
      field === 'course'
    ) {
      setErrors((prev) => ({
        ...prev,
        [field]: validateField(field, nextValue),
      }));
    }
  };

  const handleBlur = (field: keyof FormValues) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors((prev) => ({
      ...prev,
      [field]: validateField(field, values[field]),
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const nextErrors = validateAll(values);
    setErrors(nextErrors);
    setTouched({
      name: true,
      email: true,
      phone: true,
      graduationYear: true,
      course: true,
    });

    const firstInvalidKey = (Object.keys(nextErrors) as (keyof FormValues)[])[0];
    if (firstInvalidKey) {
      const el = document.getElementById(`applicant-${firstInvalidKey}`);
      el?.focus();
      return;
    }

    const payload = {
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
      graduationYear: values.graduationYear.trim(),
      course: values.course.trim(),
    };

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 25000);

    try {
      setSubmitting(true);
      const response = await fetch(APPLICATIONS_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        application?: { id?: string };
      };

      if (!response.ok) {
        setSubmitError(data.error || 'Could not submit application. Please try again.');
        return;
      }

      setValues(payload);
      setApplicationId(data.application?.id ?? null);
      setSubmitted(true);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setSubmitError('Request timed out while waking the server. Please click Submit again.');
      } else {
        setSubmitError('Unable to reach the application service. Please try again in a moment.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setSubmitted(false);
    setSubmitting(false);
    setSubmitError(null);
    setApplicationId(null);
    setErrors({});
    setTouched({});
    setValues({
      name: '',
      email: '',
      phone: '',
      graduationYear: '',
      course: COURSES[0].title,
    });
    onClose();
  };

  const yearOptions: SelectOption[] = GRADUATION_YEARS.map((y) => ({
    value: y,
    label: y,
  }));

  const courseOptions: SelectOption[] = COURSES.map((c) => ({
    value: c.title,
    label: c.title,
  }));

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apply-modal-title"
      onClick={handleClose}
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          aria-label="Close modal"
          onClick={handleClose}
          style={{
            position: 'absolute',
            top: 18,
            right: 18,
            zIndex: 2,
            background: '#f1f5f9',
            border: 0,
            borderRadius: '999px',
            width: 36,
            height: 36,
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={18} />
        </button>

        <div className="modal-scroll-body">
          {submitted ? (
            <div style={{ textAlign: 'center', padding: '18px 0' }}>
              <CheckCircle2
                size={52}
                color="#e31317"
                style={{ margin: '0 auto 14px' }}
              />
              <h3 id="apply-modal-title" style={{ fontSize: '1.5rem', marginBottom: 10 }}>
                Application Received!
              </h3>
              {applicationId && (
                <div
                  style={{
                    display: 'inline-block',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    padding: '4px 12px',
                    borderRadius: 999,
                    background: 'var(--brand-crimson-soft)',
                    color: 'var(--brand-crimson)',
                    marginBottom: 12,
                  }}
                >
                  Reference ID: {applicationId}
                </div>
              )}
              <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>
                Thank you, <strong>{values.name}</strong> (Class of{' '}
                <strong>{values.graduationYear}</strong>). Your seat request for{' '}
                <strong>{values.course}</strong> (including the mentored internship track)
                has been logged. Our admissions counselor will reach out to{' '}
                <strong>{values.email}</strong> within 24 hours.
              </p>
              <button type="button" className="btn btn-primary" onClick={handleClose}>
                Back to Code:Hives
              </button>
            </div>
          ) : (
            <>
              <span className="eyebrow" style={{ marginBottom: 8 }}>
                2026 Admissions
              </span>
              <h3 id="apply-modal-title" style={{ fontSize: '1.4rem', marginBottom: 4 }}>
                Apply for Certification &amp; Internship
              </h3>

              <form className="form-grid" onSubmit={handleSubmit} noValidate>
                <div className="form-row-2col">
                  <div className="form-field">
                    <label htmlFor="applicant-name">Full Name</label>
                    <input
                      id="applicant-name"
                      type="text"
                      placeholder="e.g. Priya Sharma"
                      value={values.name}
                      className={errors.name ? 'input-invalid' : ''}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'error-name' : undefined}
                      onChange={(e) => handleChange('name', e.target.value)}
                      onBlur={() => handleBlur('name')}
                    />
                    {errors.name && (
                      <p id="error-name" className="form-error" role="alert">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="applicant-email">Student / Personal Email</label>
                    <input
                      id="applicant-email"
                      type="email"
                      placeholder="e.g. priya@gmail.com"
                      value={values.email}
                      className={errors.email ? 'input-invalid' : ''}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'error-email' : undefined}
                      onChange={(e) => handleChange('email', e.target.value)}
                      onBlur={() => handleBlur('email')}
                    />
                    {errors.email && (
                      <p id="error-email" className="form-error" role="alert">
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div className="form-row-2col">
                  <div className="form-field">
                    <label htmlFor="applicant-phone">Phone Number (10 Digits)</label>
                    <input
                      id="applicant-phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="e.g. 9876543210"
                      value={values.phone}
                      className={errors.phone ? 'input-invalid' : ''}
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={errors.phone ? 'error-phone' : undefined}
                      onChange={(e) => handleChange('phone', e.target.value)}
                      onBlur={() => handleBlur('phone')}
                    />
                    {errors.phone && (
                      <p id="error-phone" className="form-error" role="alert">
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="applicant-graduationYear">Graduation Year</label>
                    <CustomSelect
                      id="applicant-graduationYear"
                      value={values.graduationYear}
                      placeholder="Select graduation year"
                      options={yearOptions}
                      invalid={Boolean(errors.graduationYear)}
                      describedBy={
                        errors.graduationYear ? 'error-graduationYear' : undefined
                      }
                      onChange={(val) => handleChange('graduationYear', val)}
                      onBlur={() => handleBlur('graduationYear')}
                    />
                    {errors.graduationYear && (
                      <p id="error-graduationYear" className="form-error" role="alert">
                        {errors.graduationYear}
                      </p>
                    )}
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="applicant-course">Preferred Certification Track</label>
                  <CustomSelect
                    id="applicant-course"
                    value={values.course}
                    options={courseOptions}
                    openUp
                    invalid={Boolean(errors.course)}
                    describedBy={errors.course ? 'error-course' : undefined}
                    onChange={(val) => handleChange('course', val)}
                    onBlur={() => handleBlur('course')}
                  />
                  {errors.course && (
                    <p id="error-course" className="form-error" role="alert">
                      {errors.course}
                    </p>
                  )}
                </div>

                {submitError && (
                  <p className="form-error" role="alert" style={{ marginTop: 0 }}>
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                  style={{ width: '100%', marginTop: 4, opacity: submitting ? 0.7 : 1 }}
                >
                  {submitting ? 'Submitting...' : 'Submit Application'}{' '}
                  <ArrowRight size={16} />
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
