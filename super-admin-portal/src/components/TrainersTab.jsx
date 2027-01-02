import React, { useState } from 'react';
import { motion } from 'framer-motion';

const TRAINER_PORTAL_URL =
  import.meta.env.VITE_TRAINER_PORTAL_URL ||
  (import.meta.env.PROD
    ? 'https://code-hives-trainer-portal.onrender.com/'
    : 'http://localhost:9997/');
import { 
  GraduationCap, 
  Search, 
  Plus, 
  Eye, 
  EyeOff,
  Key,
  Lock,
  Edit2, 
  Trash2, 
  X, 
  Sparkles, 
  Mail, 
  Phone, 
  Award, 
  Users, 
  BookOpen, 
  CheckCircle2, 
  AlertCircle,
  LayoutGrid,
  List,
  ShieldCheck,
  ShieldAlert,
  DollarSign,
  Calendar,
  MapPin,
  ExternalLink,
  Briefcase,
  MessageSquare,
  Send,
  Upload,
  Camera,
  Image as ImageIcon,
  Video,
  Play,
  Clock
} from 'lucide-react';
import { createTrainer, updateTrainer, deleteTrainer, getTrainerMessages, replyTrainerMessage, getSuperAdminTrainerVideos, deleteTrainerVideo } from '../utils/api';

const DEFAULT_DOMAINS = [
  'Full Stack & Cloud Architecture',
  'AI, Machine Learning & LLMs',
  'Cybersecurity & Threat Intel',
  'Cloud & DevOps Automation',
  'Mobile App Development & Flutter',
  'Data Engineering & Big Data'
];

const onlyDigits = (val, maxLen = 10) => String(val || '').replace(/\D/g, '').slice(0, maxLen);

const validateTrainerForm = (data, hasCourses = true) => {
  if (!data.name?.trim() || data.name.trim().length < 2) {
    return 'Trainer full name must be at least 2 characters.';
  }
  const email = (data.email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Please enter a valid official email address.';
  }
  const phoneDigits = onlyDigits(data.phone, 10);
  if (phoneDigits && !/^\d{10}$/.test(phoneDigits)) {
    return 'Phone number must be exactly 10 numeric digits.';
  }
  if (hasCourses && !data.courseId) {
    return 'Please select an Initial Track Enrollment.';
  }
  return '';
};

export default function TrainersTab({ trainers = [], courses = [], onRefresh }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [toastMessage, setToastMessage] = useState(null);
  const [formError, setFormError] = useState('');

  const domainOptions = Array.from(
    new Set([
      ...(courses || []).map((c) => c.category || c.title).filter(Boolean),
      ...DEFAULT_DOMAINS
    ])
  );

  // Modal States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [activeTrainer, setActiveTrainer] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Password Visibility States
  const [showPassword, setShowPassword] = useState(false);
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [showViewPassword, setShowViewPassword] = useState(false);

  // Trainer Inquiries to Super Admin
  const [isMessagesModalOpen, setIsMessagesModalOpen] = useState(false);
  const [trainerMessages, setTrainerMessages] = useState([]);
  const [selectedMsgForReply, setSelectedMsgForReply] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState('Resolved');
  const [submittingReply, setSubmittingReply] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Trainer Uploaded Recorded Videos
  const [isVideosModalOpen, setIsVideosModalOpen] = useState(false);
  const [trainerVideos, setTrainerVideos] = useState([]);
  const [loadingVideos, setLoadingVideos] = useState(false);
  const [previewVideo, setPreviewVideo] = useState(null);

  const fetchTrainerVideos = async () => {
    setLoadingVideos(true);
    try {
      const data = await getSuperAdminTrainerVideos();
      if (Array.isArray(data)) {
        setTrainerVideos(data);
      }
    } catch (err) {
      console.error('Error fetching trainer videos:', err);
    } finally {
      setLoadingVideos(false);
    }
  };

  const handleOpenVideos = async () => {
    setIsVideosModalOpen(true);
    await fetchTrainerVideos();
  };

  const handleDeleteTrainerVideo = async (videoId) => {
    try {
      const res = await deleteTrainerVideo(videoId);
      if (res?.success) {
        setTrainerVideos(prev => prev.filter(v => v.id !== videoId));
        setToastMessage('Recorded video removed.');
        setTimeout(() => setToastMessage(null), 3000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchTrainerMessages = async () => {
    setLoadingMessages(true);
    try {
      const data = await getTrainerMessages();
      if (Array.isArray(data)) {
        setTrainerMessages(data);
      }
    } catch (err) {
      console.error('Error fetching trainer messages:', err);
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleOpenMessages = async () => {
    setIsMessagesModalOpen(true);
    await fetchTrainerMessages();
  };

  const handleOpenReply = (msg) => {
    setSelectedMsgForReply(msg);
    setReplyText(msg.reply || '');
    setReplyStatus(msg.status === 'Resolved' ? 'Resolved' : 'Resolved');
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!selectedMsgForReply || !replyText.trim()) return;

    setSubmittingReply(true);
    try {
      const res = await replyTrainerMessage(selectedMsgForReply.id, replyText.trim(), replyStatus);
      if (res?.success) {
        setToastMessage(`Reply sent to ${selectedMsgForReply.trainerName}!`);
        setSelectedMsgForReply(null);
        setReplyText('');
        await fetchTrainerMessages();
        setTimeout(() => setToastMessage(null), 3500);
      } else {
        alert(res?.message || 'Failed to submit reply');
      }
    } catch (err) {
      console.error(err);
      alert('Error submitting reply');
    } finally {
      setSubmittingReply(false);
    }
  };

  // Form State
  const initialForm = {
    name: '',
    email: '',
    image: '',
    password: 'Trainer@2026',
    phone: '',
    domain: domainOptions[0] || DEFAULT_DOMAINS[0],
    courseId: '',
    courseTitle: '',
    role: 'Lead Technical Trainer',
    dob: '15 August 1990',
    address: 'Plot 42, Tech City Heights, Hyderabad, Telangana - 500081',
    experience: '5+ Years Industry Experience',
    activeBatches: 2,
    studentsCount: 100,
    baseSalary: 75000,
    perBatchRate: 20000,
    classesCompleted: 0,
    daysLeft: 30,
    timings: '09:30 AM - 11:30 AM IST',
    status: 'Active'
  };
  const [formData, setFormData] = useState(initialForm);

  // Image Upload / Insert Image Handler
  const handleImageFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 8 * 1024 * 1024) {
        alert('File size exceeds 8MB. Please choose a smaller image.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        setFormData(prev => ({ ...prev, image: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  // Filter Trainers
  const filteredTrainers = trainers.filter(t => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = 
      t.name?.toLowerCase().includes(q) ||
      t.domain?.toLowerCase().includes(q) ||
      t.email?.toLowerCase().includes(q) ||
      t.experience?.toLowerCase().includes(q);

    const matchesStatus = statusFilter === 'All' || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalBatches = trainers.reduce((acc, t) => acc + (Number(t.activeBatches) || 0), 0);
  const totalStudents = trainers.reduce((acc, t) => acc + (Number(t.studentsCount) || 0), 0);
  const totalMonthlyPayroll = trainers.reduce((acc, t) => acc + (Number(t.baseSalary) || 0), 0);

  // CRUD Handlers
  const handleOpenCreate = () => {
    setFormError('');
    const firstCourse = (courses || [])[0];
    setFormData({
      ...initialForm,
      domain: firstCourse?.title || '',
      courseId: firstCourse?.id || '',
      courseTitle: firstCourse?.title || '',
      image: '',
      password: `Trainer@${Math.floor(1000 + Math.random() * 9000)}`
    });
    setShowPassword(false);
    setIsCreateModalOpen(true);
  };

  const handleOpenEdit = (trainer) => {
    setFormError('');
    setActiveTrainer(trainer);
    setFormData({
      name: trainer.name || '',
      email: trainer.email || '',
      image: trainer.image || trainer.avatar || '',
      password: trainer.password || '',
      phone: onlyDigits(trainer.phone || '', 10),
      domain: trainer.domain || domainOptions[0] || DEFAULT_DOMAINS[0],
      courseId: trainer.courseId || '',
      courseTitle: trainer.courseTitle || '',
      role: trainer.role || `${trainer.domain || 'Domain'} Lead Trainer`,
      dob: trainer.dob || '15 August 1990',
      address: trainer.address || 'Plot 42, Tech City Heights, Hyderabad, Telangana - 500081',
      experience: trainer.experience || '',
      activeBatches: trainer.activeBatches || 1,
      studentsCount: trainer.studentsCount || 0,
      baseSalary: trainer.baseSalary || 60000,
      perBatchRate: trainer.perBatchRate || 15000,
      classesCompleted: trainer.classesCompleted ?? 0,
      daysLeft: trainer.daysLeft ?? 30,
      timings: trainer.timings || '09:30 AM - 11:30 AM IST',
      status: trainer.status || 'Active'
    });
    setShowEditPassword(false);
    setIsEditModalOpen(true);
  };

  const handleOpenView = (trainer) => {
    setActiveTrainer(trainer);
    setShowViewPassword(false);
    setIsViewModalOpen(true);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    const validationError = validateTrainerForm(formData, (courses || []).length > 0);
    if (validationError) {
      setFormError(validationError);
      return;
    }
    const normalizedEmail = formData.email.trim().toLowerCase();
    if (trainers.some((t) => String(t.email || '').trim().toLowerCase() === normalizedEmail)) {
      setFormError('Email ID is taken. Please use a different email address.');
      return;
    }
    setFormError('');
    setIsSubmitting(true);
    try {
      const payload = {
        ...formData,
        email: formData.email.trim(),
        phone: onlyDigits(formData.phone, 10)
      };
      const res = await createTrainer(payload);
      if (res?.success) {
        setIsCreateModalOpen(false);
        setToastMessage(`Trainer ${formData.name} added successfully!`);
        if (onRefresh) onRefresh();
        setTimeout(() => setToastMessage(null), 4000);
      } else {
        setFormError(res?.message || 'Failed to create trainer');
      }
    } catch (err) {
      console.error(err);
      setFormError('Error creating trainer');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!activeTrainer) return;
    const validationError = validateTrainerForm(formData, (courses || []).length > 0);
    if (validationError) {
      setFormError(validationError);
      return;
    }
    const normalizedEmail = formData.email.trim().toLowerCase();
    if (trainers.some((t) => t.id !== activeTrainer.id && String(t.email || '').trim().toLowerCase() === normalizedEmail)) {
      setFormError('Email ID is taken. Please use a different email address.');
      return;
    }
    setFormError('');
    setIsSubmitting(true);
    try {
      const payload = {
        ...formData,
        email: formData.email.trim(),
        phone: onlyDigits(formData.phone, 10)
      };
      const res = await updateTrainer(activeTrainer.id, payload);
      if (res?.success) {
        setIsEditModalOpen(false);
        setToastMessage(`Trainer ${formData.name} updated successfully!`);
        if (onRefresh) onRefresh();
        setTimeout(() => setToastMessage(null), 4000);
      } else {
        setFormError(res?.message || 'Failed to update trainer');
      }
    } catch (err) {
      console.error(err);
      setFormError('Error updating trainer');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (trainer) => {
    if (!window.confirm(`Are you sure you want to remove trainer "${trainer.name}"? This action cannot be undone.`)) {
      return;
    }
    try {
      const res = await deleteTrainer(trainer.id);
      if (res?.success) {
        setToastMessage(`Trainer ${trainer.name} removed successfully.`);
        if (onRefresh) onRefresh();
        setTimeout(() => setToastMessage(null), 4000);
      } else {
        alert(res?.message || 'Failed to delete trainer');
      }
    } catch (err) {
      console.error(err);
      alert('Error deleting trainer');
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 animate-slide-up">
          <Sparkles className="w-5 h-5 text-purple-400" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            {/* <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200 dark:border-purple-800 flex items-center gap-1">
              <GraduationCap className="w-3.5 h-3.5 text-purple-700 dark:text-purple-400" />
              Faculty &amp; Industry Mentor Governance
            </span> */}
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Trainers Profiles &amp; Info</h1>
          
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={TRAINER_PORTAL_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold transition-all cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 text-purple-400" />
            <span>Open Trainer Portal</span>
          </a>

          <button
            type="button"
            onClick={handleOpenVideos}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-bold transition-all cursor-pointer"
          >
            <Video className="w-3.5 h-3.5" />
            <span>Recorded Videos</span>
          </button>

          <button
            type="button"
            onClick={handleOpenMessages}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/60 dark:hover:bg-purple-900/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60 text-xs font-bold transition-all cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Trainer Inquiries &amp; Desk</span>
          </button>

          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/20 transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Onboard New Trainer</span>
          </button>
        </div>
      </div>

      {/* KPI Overview Chips */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1 shadow-xs">
          <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider">Total Mentors</span>
          <p className="text-2xl font-black text-slate-900 dark:text-white">{trainers.length}</p>
          <p className="text-xs text-purple-600 dark:text-purple-400 font-semibold">Senior Industry Experts</p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1 shadow-xs">
          <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider">Active Cohort Batches</span>
          <p className="text-2xl font-black text-teal-600 dark:text-teal-400">{totalBatches}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Concurrent Live Tracks</p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1 shadow-xs">
          <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider">Students Under Mentorship</span>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{totalStudents}+</p>
          <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">Live Project Trainees</p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1 shadow-xs">
          <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider">Base Monthly Payroll</span>
          <p className="text-2xl font-black text-slate-900 dark:text-white font-mono">₹{totalMonthlyPayroll.toLocaleString()}</p>
          <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold">Excludes Batch Bonuses</p>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, domain, email, experience..."
            className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 transition-all"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto">
          {['All', 'Active', 'On Leave', 'Inactive'].map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {st === 'All' ? 'All Status' : st}
            </button>
          ))}
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 ml-2 hidden sm:inline">
            {filteredTrainers.length} Trainers Found
          </span>
        </div>
      </div>

      {/* ZERO RESULTS STATE */}
      {filteredTrainers.length === 0 && (
        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-3">
          <GraduationCap className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto" />
          <h3 className="font-bold text-slate-800 dark:text-slate-200">No trainers found</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            No mentors match your search criteria. Try modifying your filters or click "Onboard New Trainer".
          </p>
          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 text-white font-bold text-xs shadow-md shadow-purple-600/20 hover:bg-purple-700 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Onboard New Trainer
          </button>
        </div>
      )}

      {/* TRAINERS TABLE METHOD ONLY */}
      {filteredTrainers.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 font-bold uppercase border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3.5">Trainer Profile</th>
                  <th className="px-4 py-3.5">Domain / Specialization</th>
                  <th className="px-4 py-3.5">Experience</th>
                  <th className="px-4 py-3.5 text-center">Active Batches</th>
                  <th className="px-4 py-3.5 text-center">Students Mentored</th>
                  <th className="px-4 py-3.5 font-mono">Base Salary</th>
                  <th className="px-4 py-3.5 text-center">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
                {filteredTrainers.map(trn => (
                  <tr 
                    key={trn.id} 
                    onClick={() => handleOpenView(trn)}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl overflow-hidden border border-purple-200 dark:border-purple-800 bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 flex items-center justify-center shrink-0 font-bold shadow-2xs">
                          {trn.image ? (
                            <img 
                              src={trn.image} 
                              alt={trn.name} 
                              className="w-full h-full object-cover object-top" 
                              onError={(e) => {
                                e.target.style.display = 'none';
                                if (e.target.nextSibling) e.target.nextSibling.style.display = 'block';
                              }}
                            />
                          ) : null}
                          <GraduationCap 
                            style={{ display: trn.image ? 'none' : 'block' }}
                            className="w-5 h-5" 
                          />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">{trn.name}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate max-w-[180px]">{trn.email}</p>
                          
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-purple-600 dark:text-purple-400">{trn.domain}</td>
                    <td className="px-4 py-3.5 text-slate-600 dark:text-slate-400 text-[11px]">{trn.experience}</td>
                    <td className="px-4 py-3.5 text-center font-bold text-slate-900 dark:text-white">
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">
                        {trn.activeBatches}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold text-slate-900 dark:text-white">
                      {trn.studentsCount}+
                    </td>
                    <td className="px-4 py-3.5 font-mono font-bold text-slate-900 dark:text-white">
                      ₹{Number(trn.baseSalary || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        trn.status === 'Active'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      }`}>
                        {trn.status || 'Active'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleOpenView(trn)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
                          title="View Full Profile"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(trn)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/40 transition-colors cursor-pointer"
                          title="Edit Trainer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(trn)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                          title="Remove Trainer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* 3. COMPLETE INFO MODAL (TRIGGERED WHEN CLICKING CARD OR VIEW BUTTON - PURE STRUCTURED INFO) */}
      {isViewModalOpen && activeTrainer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-purple-600" />
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                  Trainer Complete Master Record
                </h3>
              </div>
              <button 
                onClick={() => setIsViewModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Profile Hero Section (Clean Icon & Identity) */}
            <div className="flex items-center gap-4 p-5 rounded-2xl bg-purple-50/70 dark:bg-purple-950/40 border border-purple-100 dark:border-purple-900/40">
              <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-purple-300 dark:border-purple-600 bg-gradient-to-tr from-purple-600 to-fuchsia-600 text-white flex items-center justify-center font-black text-xl shadow-md shrink-0">
                {activeTrainer.image ? (
                  <img 
                    src={activeTrainer.image} 
                    alt={activeTrainer.name} 
                    className="w-full h-full object-cover object-top" 
                    onError={(e) => {
                      e.target.style.display = 'none';
                      if (e.target.nextSibling) e.target.nextSibling.style.display = 'block';
                    }}
                  />
                ) : null}
                <GraduationCap 
                  style={{ display: activeTrainer.image ? 'none' : 'block' }}
                  className="w-8 h-8" 
                />
              </div>

              <div className="flex-1 space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                    {activeTrainer.name}
                  </h4>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    activeTrainer.status === 'Active'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                  }`}>
                    {activeTrainer.status || 'Active'}
                  </span>
                </div>

                <p className="text-xs font-bold text-purple-600 dark:text-purple-400">
                  {activeTrainer.domain}
                </p>

                <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400 font-medium">
                  <span className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                    <a href={`mailto:${activeTrainer.email}`} className="hover:underline font-mono text-[11px]">
                      {activeTrainer.email}
                    </a>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="font-mono text-[11px]">{activeTrainer.phone || '+91 98765 00000'}</span>
                  </span>
                </div>

                <div className="pt-0.5 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>CHS Technologies Innovation &amp; Academic Directorate Hub</span>
                </div>
              </div>
            </div>

            {/* Key Operational & Compensation Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block">Active Batches</span>
                <span className="text-lg font-black text-slate-900 dark:text-white font-mono">{activeTrainer.activeBatches}</span>
                <span className="text-[10px] text-slate-500 block">Concurrent Cohorts</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block">Students Mentored</span>
                <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">{activeTrainer.studentsCount}+</span>
                <span className="text-[10px] text-slate-500 block">Live Trainees</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block">Base Pay / Mo</span>
                <span className="text-lg font-black text-slate-900 dark:text-white font-mono">₹{activeTrainer.baseSalary?.toLocaleString()}</span>
                <span className="text-[10px] text-slate-500 block">Fixed Payroll</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block">Per Batch Rate</span>
                <span className="text-lg font-black text-purple-600 dark:text-purple-400 font-mono">₹{activeTrainer.perBatchRate?.toLocaleString()}</span>
                <span className="text-[10px] text-slate-500 block">Bonus Multiplier</span>
              </div>
            </div>

            {/* Financial Clearance Card */}
            <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Financial Clearance &amp; Account Status
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 text-[10px] font-bold">
                  Good Standing
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4 text-xs pt-1">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Lifetime Disbursed Compensation:</span>
                  <strong className="text-sm font-mono text-slate-900 dark:text-white">
                    ₹{(activeTrainer.totalPaid || 0).toLocaleString()}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Pending Next Billing Clearance:</span>
                  <strong className="text-sm font-mono text-purple-600 dark:text-purple-400">
                    ₹{(activeTrainer.pendingSalary || 0).toLocaleString()}
                  </strong>
                </div>
              </div>
            </div>

            {/* Professional Background & Credentials */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-2">
              <span className="text-[11px] uppercase font-bold text-slate-400 dark:text-slate-500 block">
                Professional Background &amp; Industry Credentials
              </span>
              <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                {activeTrainer.experience || 'Senior engineering lead with hands-on enterprise application development, curriculum oversight, and high-impact industrial mentoring.'}
              </p>
            </div>

            {/* Live Interactive Classroom URL */}
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs">
              <div className="flex items-center gap-2">
                <ExternalLink className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span className="font-semibold text-slate-700 dark:text-slate-300">Live Virtual Classroom:</span>
                <code className="text-[11px] font-mono text-purple-600 dark:text-purple-400">
                  https://meet.chstech.org/class/{activeTrainer.id}
                </code>
              </div>
              <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase">Synchronized</span>
            </div>

            {/* Super Admin Managed Access Credentials Card */}
            <div className="p-4 rounded-2xl bg-purple-50/70 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/80 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-purple-900 dark:text-purple-300 flex items-center gap-1.5">
                  <Key className="w-4 h-4 text-purple-600" />
                  Trainer Portal Login Credentials
                </span>
                <span className="px-2 py-0.5 rounded-md bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-200 text-[10px] font-bold uppercase tracking-wider">
                  Super Admin Exclusive
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                These credentials grant direct access to the Trainer Portal at <code className="text-purple-600 dark:text-purple-400 font-mono">{TRAINER_PORTAL_URL}</code>. Credentials can only be altered by Super Admin.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1 border-t border-purple-200/60 dark:border-purple-800/60">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Authorized Login ID / Email:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{activeTrainer.email} ({activeTrainer.id})</span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Portal Access Password:</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono font-bold text-purple-600 dark:text-purple-400 bg-white dark:bg-slate-900 px-2.5 py-1 rounded-lg border border-purple-200 dark:border-purple-800/70">
                      {showViewPassword ? (activeTrainer.password || 'trainer123') : '••••••••••••'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowViewPassword(!showViewPassword)}
                      className="p-1 rounded-lg hover:bg-purple-100 dark:hover:bg-purple-900/50 text-slate-500 dark:text-slate-400 hover:text-purple-600 cursor-pointer transition-colors"
                      title={showViewPassword ? "Hide password" : "Show password"}
                    >
                      {showViewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setIsViewModalOpen(false);
                  handleOpenEdit(activeTrainer);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/50 flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Edit2 className="w-3.5 h-3.5" />
                Edit Trainer Record
              </button>

              <button
                type="button"
                onClick={() => setIsViewModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. ONBOARD NEW TRAINER MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-purple-600" />
                <h3 className="font-bold text-base text-slate-900 dark:text-white">Onboard New Industry Trainer</h3>
              </div>
              <button 
                onClick={() => setIsCreateModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                  {formError}
                </div>
              )}
              {/* Insert Image Section */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-purple-600" />
                    Trainer Profile Photo
                  </label>
                  {formData.image && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, image: '' })}
                      className="text-[10px] text-rose-500 hover:text-rose-600 font-semibold cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-4">
                  {/* Photo Preview Frame */}
                  <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-purple-300 dark:border-purple-600/60 bg-purple-100 dark:bg-purple-950/60 shrink-0 shadow-xs flex items-center justify-center">
                    {formData.image ? (
                      <img 
                        src={formData.image} 
                        alt="Trainer Preview" 
                        className="w-full h-full object-cover object-top" 
                      />
                    ) : (
                      <GraduationCap className="w-8 h-8 text-purple-400" />
                    )}
                  </div>

                  {/* Upload / Insert Image Button */}
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="file"
                        id="onboard-trainer-image"
                        accept="image/*"
                        onChange={handleImageFileChange}
                        className="hidden"
                      />
                      <label
                        htmlFor="onboard-trainer-image"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs shadow-purple-600/20"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Insert Image</span>
                      </label>

                      
                    </div>

                    {/* Presets */}
                    
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Trainer Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Arjun Verma"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Official Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="arjun.verma@chstech.org"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Phone Number (10 Digits)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="9876543210"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: onlyDigits(e.target.value, 10) })}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Initial Track Enrollment *</label>
                  <select
                    required={(courses || []).length > 0}
                    value={formData.courseId}
                    onChange={(e) => {
                      const selected = (courses || []).find(c => c.id === e.target.value);
                      setFormData({
                        ...formData,
                        courseId: e.target.value,
                        courseTitle: selected?.title || '',
                        domain: selected?.title || ''
                      });
                    }}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">-- Select Initial Track --</option>
                    {(courses || []).map(c => (
                      <option key={c.id} value={c.id}>
                        {c.title} ({c.code}) — {c.isInternship ? 'Internship' : 'Certification'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-purple-600" />
                    Password *
                  </label>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, password: `Trainer@${Math.floor(1000 + Math.random() * 9000)}` })}
                    className="text-[10px] text-purple-600 dark:text-purple-400 hover:underline cursor-pointer font-bold"
                  >
                    Generate Password
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Enter password"
                    className="w-full pl-9 pr-10 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  <Key className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Personal Details for ID Card & Welcome Banner */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Date of Birth</label>
                  <input
                    type="text"
                    placeholder="e.g. 14 August 1988"
                    value={formData.dob}
                    onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Registered Address (for ID Card)</label>
                  <input
                    type="text"
                    placeholder="e.g. Plot 42, Tech City Heights, Hyderabad"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Industry Experience &amp; Credentials</label>
                <input
                  type="text"
                  placeholder="e.g. 10+ Years (PhD, IISc, Ex-Amazon)"
                  value={formData.experience}
                  onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Active Batches</label>
                  <input
                    type="number"
                    min="1"
                    max="15"
                    value={formData.activeBatches}
                    onChange={(e) => setFormData({ ...formData, activeBatches: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Base Monthly Pay (₹)</label>
                  <input
                    type="number"
                    min="10000"
                    step="5000"
                    value={formData.baseSalary}
                    onChange={(e) => setFormData({ ...formData, baseSalary: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Classes Completed</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.classesCompleted}
                    onChange={(e) => setFormData({ ...formData, classesCompleted: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Days Left</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.daysLeft}
                    onChange={(e) => setFormData({ ...formData, daysLeft: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Class Timings</label>
                  <input
                    type="text"
                    value={formData.timings}
                    onChange={(e) => setFormData({ ...formData, timings: e.target.value })}
                    placeholder="e.g. 09:30 AM - 11:30 AM IST"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Per Batch Rate (₹)</label>
                  <input
                    type="number"
                    min="5000"
                    step="2000"
                    value={formData.perBatchRate}
                    onChange={(e) => setFormData({ ...formData, perBatchRate: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs cursor-pointer shadow-md shadow-purple-600/20"
                >
                  {isSubmitting ? 'Onboarding...' : 'Onboard Trainer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. EDIT TRAINER MODAL */}
      {isEditModalOpen && activeTrainer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-purple-600" />
                <h3 className="font-bold text-base text-slate-900 dark:text-white">Edit Trainer Profile</h3>
              </div>
              <button 
                onClick={() => setIsEditModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                  {formError}
                </div>
              )}
              {/* Insert / Update Image Section */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-purple-600" />
                    Trainer Profile Photo
                  </label>
                  {formData.image && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, image: '' })}
                      className="text-[10px] text-rose-500 hover:text-rose-600 font-semibold cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-4">
                  {/* Photo Preview Frame */}
                  <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-purple-300 dark:border-purple-600/60 bg-purple-100 dark:bg-purple-950/60 shrink-0 shadow-xs flex items-center justify-center">
                    {formData.image ? (
                      <img 
                        src={formData.image} 
                        alt="Trainer Preview" 
                        className="w-full h-full object-cover object-top" 
                      />
                    ) : (
                      <GraduationCap className="w-8 h-8 text-purple-400" />
                    )}
                  </div>

                  {/* Upload / Insert Image Button */}
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="file"
                        id="edit-trainer-image"
                        accept="image/*"
                        onChange={handleImageFileChange}
                        className="hidden"
                      />
                      <label
                        htmlFor="edit-trainer-image"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs shadow-purple-600/20"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Insert / Change Image</span>
                      </label>

                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        PNG, JPG, or WEBP
                      </span>
                    </div>

                    {/* Presets */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                      <span>Or quick select:</span>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, image: '/trainers/arjun-verma.jpg' })}
                        className="px-2 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 hover:bg-purple-100 dark:hover:bg-purple-900/40 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
                      >
                        Arjun
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, image: '/trainers/priya-deshmukh.jpg' })}
                        className="px-2 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 hover:bg-purple-100 dark:hover:bg-purple-900/40 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
                      >
                        Priya
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, image: '/trainers/karthik-nambiar.jpg' })}
                        className="px-2 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 hover:bg-purple-100 dark:hover:bg-purple-900/40 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
                      >
                        Karthik
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, image: '/trainers/sneha-kapur.jpg' })}
                        className="px-2 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 hover:bg-purple-100 dark:hover:bg-purple-900/40 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
                      >
                        Sneha
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Trainer Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Official Email *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Phone Number (10 Digits)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: onlyDigits(e.target.value, 10) })}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Initial Track Enrollment *</label>
                  <select
                    required={(courses || []).length > 0}
                    value={formData.courseId}
                    onChange={(e) => {
                      const selected = (courses || []).find(c => c.id === e.target.value);
                      setFormData({
                        ...formData,
                        courseId: e.target.value,
                        courseTitle: selected?.title || '',
                        domain: selected?.title || ''
                      });
                    }}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">-- Select Initial Track --</option>
                    {(courses || []).map(c => (
                      <option key={c.id} value={c.id}>
                        {c.title} ({c.code}) — {c.isInternship ? 'Internship' : 'Certification'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-purple-600" />
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, password: `Trainer@${Math.floor(1000 + Math.random() * 9000)}` })}
                    className="text-[10px] text-purple-600 dark:text-purple-400 hover:underline cursor-pointer font-bold"
                  >
                    Generate Password
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showEditPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Enter password"
                    className="w-full pl-9 pr-10 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  <Key className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <button
                    type="button"
                    onClick={() => setShowEditPassword(!showEditPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showEditPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Personal Details for ID Card & Welcome Banner */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Date of Birth</label>
                  <input
                    type="text"
                    value={formData.dob}
                    onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Registered Address (for ID Card)</label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Experience / Credentials</label>
                <input
                  type="text"
                  value={formData.experience}
                  onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Active Batches</label>
                  <input
                    type="number"
                    min="0"
                    max="15"
                    value={formData.activeBatches}
                    onChange={(e) => setFormData({ ...formData, activeBatches: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Base Salary (₹)</label>
                  <input
                    type="number"
                    min="10000"
                    step="5000"
                    value={formData.baseSalary}
                    onChange={(e) => setFormData({ ...formData, baseSalary: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Classes Completed</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.classesCompleted}
                    onChange={(e) => setFormData({ ...formData, classesCompleted: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Days Left</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.daysLeft}
                    onChange={(e) => setFormData({ ...formData, daysLeft: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Class Timings</label>
                  <input
                    type="text"
                    value={formData.timings}
                    onChange={(e) => setFormData({ ...formData, timings: e.target.value })}
                    placeholder="e.g. 09:30 AM - 11:30 AM IST"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="Active">Active</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs cursor-pointer shadow-md shadow-purple-600/20"
                >
                  {isSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* 4. TRAINER INQUIRIES & COMMUNICATIONS MODAL */}
      {isMessagesModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-slate-900 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-800 space-y-5">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-950/80 text-purple-300 border border-purple-800/60 flex items-center justify-center">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white">Trainer Communications &amp; Helpdesk</h3>
                  <p className="text-xs text-slate-400">Review official requests, batch inquiries, and lab quota tickets submitted by trainers</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsMessagesModalOpen(false);
                  setSelectedMsgForReply(null);
                }}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {loadingMessages ? (
              <div className="py-12 text-center text-xs text-slate-400">Loading inquiries...</div>
            ) : trainerMessages.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">No trainer inquiries found.</div>
            ) : (
              <div className="space-y-3">
                {trainerMessages.map((msg) => {
                  const isReplying = selectedMsgForReply?.id === msg.id;
                  return (
                    <div
                      key={msg.id}
                      className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-xs">{msg.trainerName}</span>
                          <span className="text-[11px] font-mono text-slate-400">({msg.trainerEmail})</span>
                          <span className="text-[10px] font-bold text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded border border-purple-800/60 font-mono">
                            {msg.category}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono text-slate-500">
                            {new Date(msg.createdAt).toLocaleDateString()}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            msg.status === 'Resolved'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                          }`}>
                            {msg.status}
                          </span>
                        </div>
                      </div>

                      <div>
                        <h4 className="text-xs font-bold text-slate-200">{msg.subject}</h4>
                        <p className="text-xs text-slate-300 mt-1 leading-relaxed bg-slate-900/60 p-3 rounded-lg border border-slate-800/80">
                          {msg.message}
                        </p>
                      </div>

                      {msg.reply && !isReplying && (
                        <div className="p-3 rounded-lg bg-purple-950/30 border border-purple-800/40 text-xs space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-purple-300 text-[11px]">Super Admin Response:</span>
                            {msg.repliedAt && (
                              <span className="text-[10px] text-slate-400 font-mono">
                                {new Date(msg.repliedAt).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                          <p className="text-white leading-relaxed">{msg.reply}</p>
                        </div>
                      )}

                      <div className="flex items-center justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => handleOpenReply(msg)}
                          className="px-3 py-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 text-xs font-bold transition-all cursor-pointer"
                        >
                          {msg.reply ? 'Update Official Reply' : 'Send Official Reply'}
                        </button>
                      </div>

                      {isReplying && (
                        <form onSubmit={handleSendReply} className="pt-2 border-t border-slate-800/80 space-y-3">
                          <div>
                            <label className="text-xs font-bold text-slate-300 block mb-1">
                              Super Admin Reply to {msg.trainerName}
                            </label>
                            <textarea
                              rows={3}
                              required
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder="Type official directorate response or decision..."
                              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-800 bg-slate-900 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 leading-relaxed"
                            />
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-slate-400 font-bold">Status:</span>
                              <select
                                value={replyStatus}
                                onChange={(e) => setReplyStatus(e.target.value)}
                                className="px-2 py-1 text-xs bg-slate-900 border border-slate-800 rounded-lg text-white"
                              >
                                <option value="Resolved">Resolved</option>
                                <option value="In Review">In Review</option>
                                <option value="Pending">Pending</option>
                              </select>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setSelectedMsgForReply(null)}
                                className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-400 hover:bg-slate-800"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={submittingReply}
                                className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md shadow-purple-600/20"
                              >
                                {submittingReply ? 'Sending...' : 'Post Reply'}
                              </button>
                            </div>
                          </div>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Trainer Uploaded Recorded Videos Modal */}
      {isVideosModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-4xl w-full shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-900 dark:text-white">Trainer Uploaded Recorded Videos</h2>
                  <p className="text-xs text-slate-500">All live session recordings submitted from the Trainer Portal</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsVideosModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingVideos ? (
              <div className="py-12 text-center text-xs font-bold text-slate-500">Loading uploaded videos...</div>
            ) : trainerVideos.length === 0 ? (
              <div className="py-12 text-center bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700">
                <Video className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-200">No recorded videos uploaded yet</p>
                <p className="text-xs text-slate-500 mt-1">Videos uploaded by trainers in the Trainer Portal will appear here.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {Object.entries(
                  trainerVideos.reduce((acc, vid) => {
                    const courseKey = vid.courseTitle || 'General Courses';
                    const moduleKey = vid.moduleTitle || (vid.moduleId ? `Module ${vid.moduleId}` : 'General / Unassigned Module');
                    if (!acc[courseKey]) acc[courseKey] = {};
                    if (!acc[courseKey][moduleKey]) acc[courseKey][moduleKey] = [];
                    acc[courseKey][moduleKey].push(vid);
                    return acc;
                  }, {})
                ).map(([courseName, modulesMap]) => (
                  <div
                    key={courseName}
                    className="rounded-2xl border border-purple-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shadow-xs"
                  >
                    <div className="px-4 py-3 bg-purple-50/70 dark:bg-slate-800 border-b border-purple-100 dark:border-slate-700 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-purple-600" />
                        <h3 className="text-sm font-black text-slate-900 dark:text-white">{courseName}</h3>
                      </div>
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800">
                        {Object.values(modulesMap).reduce((sum, list) => sum + list.length, 0)} Videos
                      </span>
                    </div>

                    <div className="p-4 space-y-5">
                      {Object.entries(modulesMap).map(([moduleName, vids]) => (
                        <div key={moduleName} className="space-y-2.5">
                          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
                            <span className="text-xs font-bold text-purple-700 dark:text-purple-400 uppercase tracking-wider">
                              {moduleName}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-500">
                              {vids.length} {vids.length === 1 ? 'Video' : 'Videos'}
                            </span>
                          </div>

                          <div className="space-y-2.5">
                            {vids.map((vid) => {
                              const isDirect =
                                typeof vid.videoUrl === 'string' &&
                                (vid.videoUrl.startsWith('data:video/') ||
                                  /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(vid.videoUrl) ||
                                  vid.videoUrl.includes('/uploads/videos/'));
                              return (
                                <div
                                  key={vid.id}
                                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                >
                                  <div className="space-y-1 min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                                        {vid.trainerName || 'Trainer'}
                                      </span>
                                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                                        <Calendar className="w-3 h-3" /> {vid.date}
                                      </span>
                                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                                        <Clock className="w-3 h-3" /> {vid.duration || '60 mins'}
                                      </span>
                                    </div>
                                    <h4 className="font-bold text-slate-900 dark:text-white text-sm">{vid.title}</h4>
                                    {vid.description && <p className="text-xs text-slate-600 dark:text-slate-400">{vid.description}</p>}
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    {isDirect ? (
                                      <button
                                        type="button"
                                        onClick={() => setPreviewVideo(vid)}
                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer"
                                      >
                                        <Play className="w-3.5 h-3.5" />
                                        Play
                                      </button>
                                    ) : (
                                      <a
                                        href={vid.videoUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold"
                                      >
                                        <ExternalLink className="w-3.5 h-3.5" />
                                        Watch
                                      </a>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteTrainerVideo(vid.id)}
                                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-red-600 text-xs font-bold cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      Delete
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Inline Video Player Modal */}
      {previewVideo && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full p-4 sm:p-6 shadow-2xl space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base truncate">{previewVideo.title}</h3>
              <button
                type="button"
                onClick={() => setPreviewVideo(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <video
              src={previewVideo.videoUrl}
              controls
              autoPlay
              className="w-full rounded-xl bg-black max-h-[70vh]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
