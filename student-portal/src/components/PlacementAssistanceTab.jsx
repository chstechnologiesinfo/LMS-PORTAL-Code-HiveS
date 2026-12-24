import React, { useState } from 'react';
import { 
  Sparkles, 
  FileText, 
  Linkedin, 
  Globe, 
  Download, 
  Copy, 
  Check, 
  ExternalLink, 
  Wand2, 
  Code2, 
  Briefcase, 
  GraduationCap, 
  Layers,
  Printer,
  Lock,
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  Clock,
  AlertCircle
} from 'lucide-react';
import { generateAIResume, generateAILinkedIn, generateAIPortfolio, requestPlacementUnlock } from '../utils/api';

export default function PlacementAssistanceTab({ student, onRefreshStudent }) {
  const [activeSubTab, setActiveSubTab] = useState('resume');
  const [copied, setCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [requestSent, setRequestSent] = useState(Boolean(student?.placementUnlockRequested));
  const [requesting, setRequesting] = useState(false);
  const [requestToast, setRequestToast] = useState(null);

  const isUnlocked = Boolean(student?.placementUnlocked);

  const handleRequestUnlock = async () => {
    if (!student?.id) return;
    setRequesting(true);
    try {
      const res = await requestPlacementUnlock(student.id, 'Student requested placement assistance unlock from portal');
      if (res?.success) {
        setRequestSent(true);
        setRequestToast('🎉 Unlock request sent to College Admin & Super Admin! You will be notified once reviewed.');
        if (onRefreshStudent) onRefreshStudent();
        setTimeout(() => setRequestToast(null), 5000);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to send unlock request. Please check server connection.');
    } finally {
      setRequesting(false);
    }
  };

  // If placement assistance is locked, show the authorization locked view
  if (!isUnlocked) {
    return (
      <div className="space-y-6 pb-12">
        {/* Request Toast Notification */}
        {requestToast && (
          <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 transition-all duration-300">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <span className="text-xs font-bold">{requestToast}</span>
          </div>
        )}

        {/* Main Lock Card */}
        <div className="relative overflow-hidden bg-gradient-to-b from-white to-slate-50 rounded-3xl border border-slate-200 p-8 sm:p-12 shadow-sm text-center">
          {/* Background Decorative Rings */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-amber-500/5 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 max-w-xl mx-auto space-y-6">
            {/* Lock Icon Emblem */}
            <div className="inline-flex relative">
              <div className="w-20 h-20 rounded-3xl bg-amber-50 border-2 border-amber-200 flex items-center justify-center text-amber-600 shadow-lg shadow-amber-500/10 mx-auto">
                <Lock className="w-10 h-10" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-slate-900 border-2 border-white flex items-center justify-center text-amber-400">
                <KeyRound className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* Badge & Title */}
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200 mb-3">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
                Administrative Lock Active
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                Placement Assistance is Locked
              </h1>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Access to the CHS Technologies AI Placement Suite (AI Resume Builder, LinkedIn Optimizer, and Developer Portfolio) is restricted and can only be unlocked by your <strong className="text-slate-900 font-semibold">College Admin</strong> or <strong className="text-slate-900 font-semibold">Super Admin</strong>.
              </p>
            </div>

            {/* Student Info Verification Strip */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 text-left shadow-xs space-y-2">
              <div className="flex items-center justify-between text-xs border-b border-slate-100 pb-2">
                <span className="text-slate-500">Student Name:</span>
                <span className="font-bold text-slate-800">{student?.name || 'Rohan Kumar Verma'}</span>
              </div>
              <div className="flex items-center justify-between text-xs border-b border-slate-100 pb-2">
                <span className="text-slate-500">Roll Number:</span>
                <span className="font-mono font-bold text-slate-700">{student?.rollNo || 'KITS2023CS042'}</span>
              </div>
              <div className="flex items-center justify-between text-xs border-b border-slate-100 pb-2">
                <span className="text-slate-500">Affiliated College:</span>
                <span className="font-semibold text-slate-700">{student?.collegeName || 'K.I.T.S Institute of Technology'}</span>
              </div>
              <div className="flex items-center justify-between text-xs pt-0.5">
                <span className="text-slate-500">Access Status:</span>
                <span className={`inline-flex items-center gap-1 font-bold ${requestSent ? 'text-amber-600' : 'text-rose-600'}`}>
                  {requestSent ? (
                    <>
                      <Clock className="w-3.5 h-3.5" />
                      Unlock Request Pending Review
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      Locked by Administration
                    </>
                  )}
                </span>
              </div>
            </div>

            {/* Interactive Request Action */}
            <div className="pt-2">
              {requestSent ? (
                <div className="space-y-2">
                  <div className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 font-bold text-xs sm:text-sm w-full sm:w-auto shadow-xs">
                    <Clock className="w-4 h-4 text-amber-600 animate-pulse" />
                    Unlock Request Submitted — Awaiting Admin Review
                  </div>
                  <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                    Your request has been routed to your college administrator and super admin portal for review.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={requesting}
                    onClick={handleRequestUnlock}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs sm:text-sm shadow-md shadow-blue-500/20 transition-all cursor-pointer w-full sm:w-auto disabled:opacity-50"
                  >
                    <KeyRound className="w-4 h-4" />
                    {requesting ? 'Submitting Request...' : 'Request Placement Assistance Unlock'}
                  </button>
                  <p className="text-[11px] text-slate-500">
                    Click to submit an authorization request to your College Admin and Super Admin.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Feature Preview (Locked State Showcase) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Tools Included in Placement Assistance (Locked Preview)
            </h2>
            <span className="text-xs text-slate-400">3 AI Acceleration Modules</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Preview Card 1 */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 relative overflow-hidden group shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center border border-purple-100">
                  <FileText className="w-5 h-5" />
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                  <Lock className="w-3 h-3 text-slate-400" />
                  Locked
                </span>
              </div>
              <h3 className="font-bold text-slate-800 text-sm">AI Resume Builder</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Generate tailored, ATS-compliant technical resumes aligned with top tech recruiters and job descriptions.
              </p>
              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-1.5">
                <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-50 text-slate-600">ATS Optimization</span>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-50 text-slate-600">PDF Export</span>
              </div>
            </div>

            {/* Preview Card 2 */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 relative overflow-hidden group shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center border border-blue-100">
                  <Linkedin className="w-5 h-5" />
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                  <Lock className="w-3 h-3 text-slate-400" />
                  Locked
                </span>
              </div>
              <h3 className="font-bold text-slate-800 text-sm">LinkedIn Profile Optimizer</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Craft compelling headlines, rich career bios, and high-impact skills tags that maximize inbound profile visits.
              </p>
              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-1.5">
                <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-50 text-slate-600">Recruiter SEO</span>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-50 text-slate-600">Profile Score</span>
              </div>
            </div>

            {/* Preview Card 3 */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 relative overflow-hidden group shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-100">
                  <Globe className="w-5 h-5" />
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                  <Lock className="w-3 h-3 text-slate-400" />
                  Locked
                </span>
              </div>
              <h3 className="font-bold text-slate-800 text-sm">Live Developer Portfolio</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Instantly deploy a personalized, hosted developer portfolio site with verified badges and live project showcases.
              </p>
              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-1.5">
                <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-50 text-slate-600">Personal URL</span>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-50 text-slate-600">Live Themes</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Resume State
  const [resumeData, setResumeData] = useState({
    fullName: student?.name || 'Rohan Kumar Verma',
    email: student?.email || 'rohan.verma@student.kits.edu',
    phone: student?.phone || '+91 91234 56789',
    location: 'Bangalore, India',
    targetRole: 'Full Stack Engineer',
    summary: 'Motivated Computer Science undergraduate with hands-on experience building production React microservices, Dockerized APIs, and AWS deployments. Completed CHS Technologies verified internship with excellence.',
    skills: ['React.js', 'Node.js', 'TypeScript', 'Tailwind CSS', 'PostgreSQL', 'Docker', 'AWS (EC2, S3)', 'Git'],
    experience: [
      {
        role: 'Full-Stack Web Development & Cloud Intern',
        company: 'CHS Technologies Industry Program',
        duration: 'Aug 2026 - Oct 2026',
        bullets: [
          'Architected end-to-end full stack web portals using React 19, Node.js, and REST APIs.',
          'Configured CI/CD automated testing pipelines and deployed containerized services on AWS EC2.',
          'Achieved 100% course milestone completion and received verified industry credential.'
        ]
      }
    ],
    education: {
      degree: `B.Tech in ${student?.department || 'Computer Science'}`,
      college: student?.collegeName || 'K.I.T.S Institute of Technology',
      year: '2023 - 2027',
      cgpa: student?.cgpa ? `CGPA: ${student.cgpa}` : 'CGPA: 8.92'
    }
  });

  // LinkedIn State
  const [linkedinData, setLinkedinData] = useState({
    targetRole: 'Full Stack Software Engineer',
    headline: `Full Stack Engineer | React • Node.js • Cloud Architecture | ${student?.department || 'CSE'} @ ${student?.collegeName?.split(' ')[0] || 'KITS'} | Building Scalable Systems`,
    about: `👋 Hi! I'm ${student?.name || 'Rohan'}, an engineering student with a deep passion for scalable web systems and cloud technologies.\n\n🚀 Technical Highlights:\n• Proficient in modern JavaScript/TypeScript, React 19, Node.js and SQL/NoSQL databases.\n• Hands-on industry internship experience building production microservices and deploying on AWS.\n• Problem solver with strong foundations in Data Structures and Clean Architecture.\n\n📫 Feel free to reach out for software engineering roles or technical collaborations!`,
    skillsTags: ['Full-Stack Development', 'React.js', 'Node.js', 'Docker', 'Cloud Computing', 'TypeScript'],
    profileScore: 92
  });

  // Portfolio State
  const [portfolioTheme, setPortfolioTheme] = useState('slate-indigo');
  const [portfolioBio, setPortfolioBio] = useState('Passionate software builder crafting high-performance, beautiful web products with modern technologies.');
  const [portfolioUrl, setPortfolioUrl] = useState(`https://portfolio.chstech.me/${(student?.name || 'student').toLowerCase().replace(/\s+/g, '-')}`);

  // AI Resume Enhancement Handler
  const handleEnhanceResume = async () => {
    setIsGenerating(true);
    try {
      const res = await generateAIResume({
        roleTarget: resumeData.targetRole,
        skills: resumeData.skills,
        experience: resumeData.experience,
        education: resumeData.education
      });
      if (res?.success) {
        setResumeData(prev => ({
          ...prev,
          summary: res.data.generatedSummary,
          experience: prev.experience.map(exp => ({
            ...exp,
            bullets: res.data.suggestedPoints
          }))
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  // AI LinkedIn Optimizer Handler
  const handleOptimizeLinkedIn = async () => {
    setIsGenerating(true);
    try {
      const res = await generateAILinkedIn({
        name: student?.name,
        department: student?.department,
        targetRole: linkedinData.targetRole,
        topSkills: resumeData.skills
      });
      if (res?.success) {
        setLinkedinData(prev => ({
          ...prev,
          headline: res.data.headline,
          about: res.data.about,
          profileScore: res.data.profileScore
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  // Copy helper
  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Unlocked Entitlement Banner */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-emerald-800">
        <span className="flex items-center gap-2 font-bold">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          Access Authorized by {student?.placementUnlockedBy || 'Administration'} • Placement Assistance & AI Suite Unlocked
        </span>
        <span className="font-mono text-[10px] bg-emerald-100 text-emerald-900 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider self-start sm:self-auto">
          Active Entitlement
        </span>
      </div>

      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-purple-100 text-purple-800 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-purple-600" />
              AI Career Acceleration Suite
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Placement Assistance</h1>
          <p className="text-xs text-slate-500 mt-1">
            Supercharge your campus & industry placements with AI-powered Resume, LinkedIn, and Portfolio generators.
          </p>
        </div>

        {/* 3 AI Tool Switchers */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
          <button
            onClick={() => setActiveSubTab('resume')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
              activeSubTab === 'resume'
                ? 'bg-white text-purple-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4 text-purple-600" />
            Resume Building (AI)
          </button>
          <button
            onClick={() => setActiveSubTab('linkedin')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
              activeSubTab === 'linkedin'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Linkedin className="w-4 h-4 text-blue-600" />
            LinkedIn Profile (AI)
          </button>
          <button
            onClick={() => setActiveSubTab('portfolio')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
              activeSubTab === 'portfolio'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Globe className="w-4 h-4 text-emerald-600" />
            Portfolio Design (AI)
          </button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* SUB-TAB 1: AI RESUME BUILDING */}
      {/* ======================================================== */}
      {activeSubTab === 'resume' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Interactive Resume Configurator (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Wand2 className="w-4 h-4 text-purple-600" />
                  AI Resume Configurator
                </h3>
                <button
                  disabled={isGenerating}
                  onClick={handleEnhanceResume}
                  className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {isGenerating ? 'AI Thinking...' : 'AI Enhance Content'}
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Target Job Title</label>
                  <input
                    type="text"
                    value={resumeData.targetRole}
                    onChange={(e) => setResumeData({ ...resumeData, targetRole: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="e.g. Full Stack Software Engineer"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Professional Summary</label>
                  <textarea
                    rows={4}
                    value={resumeData.summary}
                    onChange={(e) => setResumeData({ ...resumeData, summary: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Key Skills (Comma separated)</label>
                  <input
                    type="text"
                    value={resumeData.skills.join(', ')}
                    onChange={(e) => setResumeData({ ...resumeData, skills: e.target.value.split(',').map(s => s.trim()) })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 bg-purple-50 border border-purple-200 rounded-xl text-xs text-purple-900 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-purple-600" />
                CHS Technologies AI Verified Badge
              </p>
              <p className="text-[11px] text-purple-700">
                Your completed courses and verified internship credentials from CHS Technologies will automatically appear with verified QR codes on your resume!
              </p>
            </div>
          </div>

          {/* Right: Live Resume PDF Preview (7 cols) */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Live Resume Preview</span>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm transition-all"
              >
                <Printer className="w-3.5 h-3.5" />
                Print / Save PDF
              </button>
            </div>

            {/* Resume Sheet */}
            <div className="bg-white rounded-xl border border-slate-300 p-8 shadow-md text-slate-800 space-y-5 font-sans">
              {/* Header */}
              <div className="border-b-2 border-slate-800 pb-4 text-center">
                <h2 className="text-2xl font-black uppercase tracking-tight text-slate-900">{resumeData.fullName}</h2>
                <p className="text-xs font-bold text-purple-700 tracking-wide mt-0.5">{resumeData.targetRole}</p>
                <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-600 mt-2 font-mono">
                  <span>{resumeData.email}</span>
                  <span>•</span>
                  <span>{resumeData.phone}</span>
                  <span>•</span>
                  <span>{resumeData.location}</span>
                </div>
              </div>

              {/* Summary */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1 mb-2">
                  Professional Summary
                </h4>
                <p className="text-xs text-slate-700 leading-relaxed">{resumeData.summary}</p>
              </div>

              {/* Technical Skills */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1 mb-2">
                  Technical Expertise
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {resumeData.skills.map((sk, idx) => (
                    <span key={idx} className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-[11px] font-mono border border-slate-200">
                      {sk}
                    </span>
                  ))}
                </div>
              </div>

              {/* Experience */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1 mb-2">
                  Internships & Practical Experience
                </h4>
                {resumeData.experience.map((exp, i) => (
                  <div key={i} className="mb-3">
                    <div className="flex justify-between items-baseline text-xs font-bold text-slate-900">
                      <span>{exp.role} — <span className="text-purple-700 font-semibold">{exp.company}</span></span>
                      <span className="font-mono text-slate-500 font-normal">{exp.duration}</span>
                    </div>
                    <ul className="list-disc list-inside text-xs text-slate-700 mt-1 space-y-1">
                      {exp.bullets.map((b, bi) => (
                        <li key={bi}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {/* Education */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1 mb-2">
                  Education
                </h4>
                <div className="flex justify-between items-baseline text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{resumeData.education.degree}</p>
                    <p className="text-slate-600">{resumeData.education.college}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-slate-500">{resumeData.education.year}</p>
                    <p className="font-bold text-emerald-700">{resumeData.education.cgpa}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SUB-TAB 2: AI LINKEDIN PROFILE MAKING */}
      {/* ======================================================== */}
      {activeSubTab === 'linkedin' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <Linkedin className="w-5 h-5 text-blue-600" />
                AI LinkedIn Profile Optimizer & Generator
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Generate high-engagement headlines, storytelling summaries, and key skill endorsements.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 flex items-center gap-2">
                <span className="text-xs text-blue-800 font-bold">Profile Strength:</span>
                <span className="text-xs font-black text-blue-700 font-mono">{linkedinData.profileScore}/100</span>
              </div>
              <button
                disabled={isGenerating}
                onClick={handleOptimizeLinkedIn}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {isGenerating ? 'Optimizing...' : 'Regenerate with AI'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Headline Section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Optimized LinkedIn Headline
                </label>
                <button
                  onClick={() => handleCopy(linkedinData.headline)}
                  className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied!' : 'Copy Headline'}
                </button>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 leading-relaxed">
                {linkedinData.headline}
              </div>
              <p className="text-[11px] text-slate-400">
                Crafted with industry keywords to increase recruiter search appearances by up to 3.8x.
              </p>
            </div>

            {/* Core Competencies */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Recommended Skills & Badges for LinkedIn
              </label>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap gap-2">
                {linkedinData.skillsTags.map((tag, i) => (
                  <span key={i} className="px-3 py-1 rounded-lg bg-blue-100/70 text-blue-800 text-xs font-semibold border border-blue-200">
                    + {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* About Section */}
            <div className="lg:col-span-2 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  AI Storytelling "About" Section
                </label>
                <button
                  onClick={() => handleCopy(linkedinData.about)}
                  className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied!' : 'Copy About Text'}
                </button>
              </div>
              <textarea
                rows={8}
                value={linkedinData.about}
                onChange={(e) => setLinkedinData({ ...linkedinData, about: e.target.value })}
                className="w-full p-4 rounded-xl border border-slate-200 text-xs font-mono text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50/50"
              />
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SUB-TAB 3: AI PORTFOLIO DESIGN */}
      {/* ======================================================== */}
      {activeSubTab === 'portfolio' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <Globe className="w-5 h-5 text-emerald-600" />
                AI Personal Developer Portfolio Designer
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Generate an interactive portfolio website showcasing your verified skills, live projects, and certifications.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <a
                href={portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Live Portfolio Link
              </a>
            </div>
          </div>

          {/* Theme Selector & Settings */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div 
              onClick={() => setPortfolioTheme('slate-indigo')}
              className={`p-4 rounded-xl border cursor-pointer transition-all ${
                portfolioTheme === 'slate-indigo' 
                  ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-500' 
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <p className="text-xs font-bold text-slate-900">Modern Tech (Dark Slate)</p>
              <p className="text-[11px] text-slate-500 mt-1">High-contrast, sleek gradients, tailored for full stack developers.</p>
            </div>

            <div 
              onClick={() => setPortfolioTheme('minimal-light')}
              className={`p-4 rounded-xl border cursor-pointer transition-all ${
                portfolioTheme === 'minimal-light' 
                  ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-500' 
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <p className="text-xs font-bold text-slate-900">Clean Minimalist (Light)</p>
              <p className="text-[11px] text-slate-500 mt-1">Clean typography and spacious layouts suited for product engineers.</p>
            </div>

            <div 
              onClick={() => setPortfolioTheme('cyberpunk')}
              className={`p-4 rounded-xl border cursor-pointer transition-all ${
                portfolioTheme === 'cyberpunk' 
                  ? 'border-emerald-600 bg-emerald-50/50 ring-2 ring-emerald-500' 
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <p className="text-xs font-bold text-slate-900">Terminal Hacker (Cyberpunk)</p>
              <p className="text-[11px] text-slate-500 mt-1">Monospace terminal layout for security and systems engineering.</p>
            </div>
          </div>

          {/* Interactive Live Portfolio Mockup Frame */}
          <div className="bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden shadow-2xl">
            {/* Browser top chrome */}
            <div className="bg-slate-900 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              </div>
              <div className="bg-slate-800 text-slate-400 font-mono text-[11px] px-4 py-1 rounded-md max-w-sm truncate border border-slate-700">
                {portfolioUrl}
              </div>
              <div className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Live
              </div>
            </div>

            {/* Embedded Portfolio Page Content */}
            <div className={`p-8 min-h-[380px] ${portfolioTheme === 'cyberpunk' ? 'bg-black text-emerald-400 font-mono' : portfolioTheme === 'minimal-light' ? 'bg-white text-slate-900' : 'bg-slate-900 text-white'}`}>
              <div className="max-w-2xl mx-auto space-y-6">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-blue-400">Software Engineer & Builder</span>
                  <h1 className="text-3xl font-black mt-1">{student?.name || 'Rohan Kumar Verma'}</h1>
                  <p className="text-sm opacity-80 mt-2">{portfolioBio}</p>
                </div>

                {/* Tech Stack badges */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider opacity-60">Verified Tech Stack</h3>
                  <div className="flex flex-wrap gap-2">
                    {['React 19', 'Node.js', 'PostgreSQL', 'Docker', 'AWS Cloud', 'Tailwind'].map((tech, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-lg bg-white/10 text-xs font-semibold backdrop-blur-sm border border-white/10">
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Verified CHS Technologies Internship Credentials */}
                <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-amber-300 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      Verified Industry Credential
                    </span>
                    <span className="text-[10px] opacity-60 font-mono">Issued via CHS Technologies</span>
                  </div>
                  <p className="text-sm font-bold">Full-Stack Web Development & Cloud Architecture</p>
                  <p className="text-xs opacity-75">Completed 6 intensive engineering modules, microservice design & AWS capstone deployment.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
