import React, { useState, useEffect } from 'react';
import {
  Globe,
  Save,
  ExternalLink,
  Sparkles,
  Layout,
  Compass,
  BookOpen,
  Briefcase,
  Award,
  HelpCircle,
  Plus,
  Trash2
} from 'lucide-react';
import { getWebsiteConfig, updateWebsiteConfig } from '../utils/api';

const SECTIONS = [
  { id: 'hero', label: 'Hero & Navbar', icon: Layout },
  { id: 'journey', label: 'Journey', icon: Compass },
  { id: 'courses', label: 'Courses', icon: BookOpen },
  { id: 'internships', label: 'Internships & Mentors', icon: Briefcase },
  { id: 'outcomes', label: 'Certificate & Outcomes', icon: Award },
  { id: 'faq', label: 'FAQ, Bot & Footer', icon: HelpCircle }
];

export default function WebsiteControlTab() {
  const [config, setConfig] = useState(null);
  const [activeSection, setActiveSection] = useState('hero');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await getWebsiteConfig();
        if (active && res?.success && res.websiteConfig) {
          setConfig(res.websiteConfig);
        }
      } catch (err) {
        console.error('Failed to load website config:', err);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!config) return;
    setIsSaving(true);
    try {
      const res = await updateWebsiteConfig(config);
      if (res?.success && res.websiteConfig) {
        setConfig(res.websiteConfig);
        setToastMessage('Website details saved! Live API updated.');
        setTimeout(() => setToastMessage(null), 3500);
      } else {
        alert(res?.message || 'Failed to save website changes');
      }
    } catch (err) {
      console.error(err);
      alert('Error saving website changes');
    } finally {
      setIsSaving(false);
    }
  };

  const updateArrayItem = (key, idx, field, value) => {
    setConfig((prev) => ({
      ...prev,
      [key]: (prev[key] || []).map((item, i) => (i === idx ? { ...item, [field]: value } : item))
    }));
  };

  const addArrayItem = (key, template) => {
    setConfig((prev) => ({
      ...prev,
      [key]: [...(prev[key] || []), template]
    }));
  };

  const removeArrayItem = (key, idx) => {
    setConfig((prev) => ({
      ...prev,
      [key]: (prev[key] || []).filter((_, i) => i !== idx)
    }));
  };

  if (isLoading || !config) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center text-xs text-slate-500 dark:text-slate-400">
        Loading website configuration...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700">
          <Sparkles className="w-5 h-5 text-emerald-400" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200 dark:border-purple-800 flex items-center gap-1">
              <Globe className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              code-hives-web.onrender.com
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Website Control
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Edit every section of the Code:HiveS website and publish updates to the live config API.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href={
              import.meta.env.VITE_WEBSITE_URL ||
              (import.meta.env.PROD
                ? 'https://code-hives-web.onrender.com/'
                : 'http://localhost:5173/')
            }
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-purple-400 text-xs font-bold transition-all"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Website</span>
          </a>

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/20 transition-all cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving...' : 'Save Website Changes'}</span>
          </button>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2">
        {SECTIONS.map((sec) => {
          const Icon = sec.icon;
          const isActive = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => setActiveSection(sec.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isActive
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-purple-400'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{sec.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. HERO, SPLASH & NAVBAR */}
      {activeSection === 'hero' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-5">
          <h2 className="text-sm font-black text-slate-900 dark:text-white">Splash, Navbar &amp; Hero Section</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Brand Name</label>
              <input
                type="text"
                value={config.brandName || ''}
                onChange={(e) => setConfig({ ...config, brandName: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Splash Overlay Heading</label>
              <input
                type="text"
                value={config.splashHeading || ''}
                onChange={(e) => setConfig({ ...config, splashHeading: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Navbar Link Text</label>
              <input
                type="text"
                value={config.navCtaLinkText || ''}
                onChange={(e) => setConfig({ ...config, navCtaLinkText: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Navbar CTA Button</label>
              <input
                type="text"
                value={config.navCtaButtonText || ''}
                onChange={(e) => setConfig({ ...config, navCtaButtonText: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Hero Badge</label>
              <input
                type="text"
                value={config.heroBadge || ''}
                onChange={(e) => setConfig({ ...config, heroBadge: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Hero Title</label>
              <input
                type="text"
                value={config.heroTitle || ''}
                onChange={(e) => setConfig({ ...config, heroTitle: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Hero Primary Button</label>
                <input
                  type="text"
                  value={config.heroPrimaryBtn || ''}
                  onChange={(e) => setConfig({ ...config, heroPrimaryBtn: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Hero Secondary Link</label>
                <input
                  type="text"
                  value={config.heroSecondaryBtn || ''}
                  onChange={(e) => setConfig({ ...config, heroSecondaryBtn: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">Hero Stats (3)</label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(config.heroStats || []).map((stat, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                    <input
                      type="text"
                      value={stat.value}
                      onChange={(e) => updateArrayItem('heroStats', idx, 'value', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400"
                    />
                    <input
                      type="text"
                      value={stat.label}
                      onChange={(e) => updateArrayItem('heroStats', idx, 'label', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. JOURNEY SECTION */}
      {activeSection === 'journey' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-5">
          <h2 className="text-sm font-black text-slate-900 dark:text-white">Campus to Career Journey (#journey)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Eyebrow Badge</label>
              <input
                type="text"
                value={config.journeyEyebrow || ''}
                onChange={(e) => setConfig({ ...config, journeyEyebrow: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Section Heading</label>
              <input
                type="text"
                value={config.journeyHeading || ''}
                onChange={(e) => setConfig({ ...config, journeyHeading: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-4">
            {(config.journeySteps || []).map((st, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={st.step}
                    onChange={(e) => updateArrayItem('journeySteps', idx, 'step', e.target.value)}
                    className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400"
                  />
                  <input
                    type="text"
                    value={st.title}
                    onChange={(e) => updateArrayItem('journeySteps', idx, 'title', e.target.value)}
                    className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
                <textarea
                  rows={2}
                  value={st.description}
                  onChange={(e) => updateArrayItem('journeySteps', idx, 'description', e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={st.highlights}
                  onChange={(e) => updateArrayItem('journeySteps', idx, 'highlights', e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. COURSES SECTION */}
      {activeSection === 'courses' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-slate-900 dark:text-white">Certification Courses (#courses)</h2>
            <button
              type="button"
              onClick={() =>
                addArrayItem('coursesList', {
                  title: 'New Course Track',
                  skills: 'Skill 1, Skill 2',
                  duration: '10 Weeks · 8-Week Live Internship',
                  buttonText: 'Enroll & Claim Internship'
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Course</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Eyebrow</label>
              <input
                type="text"
                value={config.coursesEyebrow || ''}
                onChange={(e) => setConfig({ ...config, coursesEyebrow: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Section Heading</label>
              <input
                type="text"
                value={config.coursesHeading || ''}
                onChange={(e) => setConfig({ ...config, coursesHeading: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Subtitle</label>
            <textarea
              rows={2}
              value={config.coursesSubtitle || ''}
              onChange={(e) => setConfig({ ...config, coursesSubtitle: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(config.coursesList || []).map((course, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-purple-600 dark:text-purple-400">Course #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeArrayItem('coursesList', idx)}
                    className="text-rose-500 hover:text-rose-600 cursor-pointer"
                    title="Remove Course"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  value={course.title}
                  onChange={(e) => updateArrayItem('coursesList', idx, 'title', e.target.value)}
                  className="w-full px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={course.skills}
                  onChange={(e) => updateArrayItem('coursesList', idx, 'skills', e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={course.duration}
                    onChange={(e) => updateArrayItem('coursesList', idx, 'duration', e.target.value)}
                    className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                  />
                  <input
                    type="text"
                    value={course.buttonText}
                    onChange={(e) => updateArrayItem('coursesList', idx, 'buttonText', e.target.value)}
                    className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Aside Card */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <span className="text-xs font-black text-slate-900 dark:text-white block">Verified Advantage Aside Card</span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                type="text"
                value={config.coursesAsideTitle || ''}
                onChange={(e) => setConfig({ ...config, coursesAsideTitle: e.target.value })}
                className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={config.coursesAsideBtn || ''}
                onChange={(e) => setConfig({ ...config, coursesAsideBtn: e.target.value })}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>
            <input
              type="text"
              value={config.coursesAsideDesc || ''}
              onChange={(e) => setConfig({ ...config, coursesAsideDesc: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={config.coursesAsideBullets || ''}
              onChange={(e) => setConfig({ ...config, coursesAsideBullets: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
            />
          </div>
        </div>
      )}

      {/* 4. INTERNSHIPS & MENTORSHIP */}
      {activeSection === 'internships' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-black text-slate-900 dark:text-white">Student Internship Ecosystem (#internships)</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input
                type="text"
                value={config.internshipsEyebrow || ''}
                onChange={(e) => setConfig({ ...config, internshipsEyebrow: e.target.value })}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={config.internshipsHeading || ''}
                onChange={(e) => setConfig({ ...config, internshipsHeading: e.target.value })}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={config.internshipsBtn || ''}
                onChange={(e) => setConfig({ ...config, internshipsBtn: e.target.value })}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(config.internshipCards || []).map((card, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                  <input
                    type="text"
                    value={card.tag}
                    onChange={(e) => updateArrayItem('internshipCards', idx, 'tag', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400"
                  />
                  <input
                    type="text"
                    value={card.title}
                    onChange={(e) => updateArrayItem('internshipCards', idx, 'title', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                  <textarea
                    rows={2}
                    value={card.description}
                    onChange={(e) => updateArrayItem('internshipCards', idx, 'description', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                  />
                  <input
                    type="text"
                    value={card.bullets}
                    onChange={(e) => updateArrayItem('internshipCards', idx, 'bullets', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-black text-slate-900 dark:text-white">Live Industry Mentorship (#mentorship)</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                value={config.mentorshipEyebrow || ''}
                onChange={(e) => setConfig({ ...config, mentorshipEyebrow: e.target.value })}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={config.mentorshipHeading || ''}
                onChange={(e) => setConfig({ ...config, mentorshipHeading: e.target.value })}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(config.mentorshipPillars || []).map((pillar, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                  <input
                    type="text"
                    value={pillar.title}
                    onChange={(e) => updateArrayItem('mentorshipPillars', idx, 'title', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                  <textarea
                    rows={3}
                    value={pillar.description}
                    onChange={(e) => updateArrayItem('mentorshipPillars', idx, 'description', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 5. CERTIFICATE & TESTIMONIALS */}
      {activeSection === 'outcomes' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-black text-slate-900 dark:text-white">Employer-Verified Credentials &amp; Sample Certificate</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                value={config.certEyebrow || ''}
                onChange={(e) => setConfig({ ...config, certEyebrow: e.target.value })}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={config.certHeading || ''}
                onChange={(e) => setConfig({ ...config, certHeading: e.target.value })}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <textarea
              rows={2}
              value={config.certDesc || ''}
              onChange={(e) => setConfig({ ...config, certDesc: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={config.certSampleId || ''}
                onChange={(e) => setConfig({ ...config, certSampleId: e.target.value })}
                className="px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={config.certSampleTitle || ''}
                onChange={(e) => setConfig({ ...config, certSampleTitle: e.target.value })}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={config.certSampleTrack || ''}
                onChange={(e) => setConfig({ ...config, certSampleTrack: e.target.value })}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-black text-slate-900 dark:text-white">Student Outcomes &amp; Testimonials</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                value={config.testimonialsEyebrow || ''}
                onChange={(e) => setConfig({ ...config, testimonialsEyebrow: e.target.value })}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={config.testimonialsHeading || ''}
                onChange={(e) => setConfig({ ...config, testimonialsHeading: e.target.value })}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <input
              type="text"
              value={config.testimonialsSubtitle || ''}
              onChange={(e) => setConfig({ ...config, testimonialsSubtitle: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(config.testimonialsList || []).map((t, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                  <input
                    type="text"
                    value={t.name}
                    onChange={(e) => updateArrayItem('testimonialsList', idx, 'name', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    value={t.role}
                    onChange={(e) => updateArrayItem('testimonialsList', idx, 'role', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400"
                  />
                  <input
                    type="text"
                    value={t.track}
                    onChange={(e) => updateArrayItem('testimonialsList', idx, 'track', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                  />
                  <textarea
                    rows={3}
                    value={t.quote}
                    onChange={(e) => updateArrayItem('testimonialsList', idx, 'quote', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. FAQ, CHATBOT & FOOTER */}
      {activeSection === 'faq' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900 dark:text-white">Frequently Asked Questions (#faq)</h2>
              <button
                type="button"
                onClick={() => addArrayItem('faqList', { q: 'New Question', a: 'Answer text' })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add FAQ</span>
              </button>
            </div>
            <div className="space-y-3">
              {(config.faqList || []).map((item, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={item.q}
                      onChange={(e) => updateArrayItem('faqList', idx, 'q', e.target.value)}
                      className="flex-1 px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => removeArrayItem('faqList', idx)}
                      className="text-rose-500 hover:text-rose-600 cursor-pointer p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={item.a}
                    onChange={(e) => updateArrayItem('faqList', idx, 'a', e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-black text-slate-900 dark:text-white">CHS BOT &amp; Footer</h2>
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">CHS BOT Greeting</label>
              <input
                type="text"
                value={config.chatbotGreeting || ''}
                onChange={(e) => setConfig({ ...config, chatbotGreeting: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Footer Brand Description</label>
              <textarea
                rows={2}
                value={config.footerDescription || ''}
                onChange={(e) => setConfig({ ...config, footerDescription: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Footer CTA Text</label>
                <input
                  type="text"
                  value={config.footerCtaText || ''}
                  onChange={(e) => setConfig({ ...config, footerCtaText: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Footer CTA Button</label>
                <input
                  type="text"
                  value={config.footerCtaBtn || ''}
                  onChange={(e) => setConfig({ ...config, footerCtaBtn: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Copyright Text</label>
                <input
                  type="text"
                  value={config.footerCopyright || ''}
                  onChange={(e) => setConfig({ ...config, footerCopyright: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Bottom Tagline</label>
                <input
                  type="text"
                  value={config.footerTagline || ''}
                  onChange={(e) => setConfig({ ...config, footerTagline: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
