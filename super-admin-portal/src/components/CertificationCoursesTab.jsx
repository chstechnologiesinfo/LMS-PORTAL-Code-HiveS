import React, { useState, useRef } from 'react';
import { 
  Award, 
  Search, 
  Edit3, 
  Trash2, 
  Check, 
  TrendingUp, 
  BookOpenCheck, 
  Users, 
  Sparkles, 
  X, 
  Clock, 
  ShieldCheck, 
  Tag, 
  Camera, 
  ImagePlus, 
  Upload, 
  AlertTriangle,
  Plus
} from 'lucide-react';
import { updateCourse, deleteCourse, createCourse } from '../utils/api';

// Dynamically calculates percentage strictly based on fees: Math.round(((original - final) / original) * 100)
// Guarantees that 73.5% evaluates accurately to 74%
export const calculateDiscountPercentage = (originalPrice, finalPrice) => {
  const orig = Number(originalPrice);
  const final = Number(finalPrice);
  if (!orig || orig <= 0 || !final || final >= orig) return 0;
  const rawPct = ((orig - final) / orig) * 100;
  return Math.round(Number(rawPct.toFixed(6)));
};

const getFallbackTheme = (code = '') => {
  const c = code.toUpperCase();
  if (c.includes('AWS') || c.includes('CLOUD') || c.includes('OPS')) {
    return { bg: 'from-amber-500 to-orange-600', label: 'CLOUD', icon: '☁️' };
  }
  if (c.includes('DATA') || c.includes('SCI') || c.includes('BI') || c.includes('ENG')) {
    return { bg: 'from-emerald-500 to-teal-700', label: 'DATA', icon: '📊' };
  }
  if (c.includes('AI') || c.includes('GENAI') || c.includes('ML')) {
    return { bg: 'from-fuchsia-600 to-purple-800', label: 'AI/ML', icon: '🤖' };
  }
  if (c.includes('CYB') || c.includes('SEC')) {
    return { bg: 'from-rose-500 to-red-700', label: 'SEC', icon: '🛡️' };
  }
  if (c.includes('JAVA')) {
    return { bg: 'from-amber-600 to-red-600', label: 'JAVA', icon: '☕' };
  }
  if (c.includes('FSW') || c.includes('REACT')) {
    return { bg: 'from-purple-600 to-pink-600', label: 'DEV', icon: '💻' };
  }
  return { bg: 'from-purple-600 to-teal-600', label: 'TECH', icon: '⚡' };
};

function CourseThumbnail({ src, code, title, onInsert }) {
  const [hasError, setHasError] = useState(false);
  const theme = getFallbackTheme(code);

  return (
    <div className="relative group shrink-0 w-12 h-12 rounded-xl overflow-hidden shadow-2xs border border-slate-200 dark:border-slate-700">
      {src && !hasError ? (
        <img 
          src={src} 
          alt={title} 
          onError={() => setHasError(true)} 
          className="w-full h-full object-cover group-hover:scale-105 transition-transform" 
        />
      ) : (
        <div className={`w-full h-full bg-gradient-to-br ${theme.bg} flex flex-col items-center justify-center text-white text-[10px] font-black tracking-wider`}>
          <span className="text-base leading-none mb-0.5">{theme.icon}</span>
          <span className="text-[9px] uppercase font-mono font-bold">{theme.label}</span>
        </div>
      )}
      <button 
        type="button"
        onClick={onInsert}
        title="Insert or Change Image"
        className="absolute inset-0 bg-slate-900/60 rounded-xl opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity cursor-pointer"
      >
        <Camera className="w-4 h-4" />
      </button>
    </div>
  );
}

export default function CertificationCoursesTab({ courses = [], onRefresh }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [editingCourse, setEditingCourse] = useState(null);
  const [deletingCourse, setDeletingCourse] = useState(null);
  
  // Edit Form Fields
  const [editTitle, setEditTitle] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editDuration, setEditDuration] = useState('');
  const [editPrice, setEditPrice] = useState(0);
  const [editOrigPrice, setEditOrigPrice] = useState(0);
  const [editImage, setEditImage] = useState('');
  const [savingCourse, setSavingCourse] = useState(false);
  const [removingCourse, setRemovingCourse] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Add Course Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newDuration, setNewDuration] = useState('8 Weeks');
  const [newCategory, setNewCategory] = useState('Computer Science');
  const [newOrigPrice, setNewOrigPrice] = useState(9999);
  const [newPrice, setNewPrice] = useState(4999);
  const [newImage, setNewImage] = useState('');
  const [newTrainer, setNewTrainer] = useState('');
  const [creatingCourse, setCreatingCourse] = useState(false);

  const fileInputRef = useRef(null);
  const addFileInputRef = useRef(null);
  const quickFileInputRef = useRef(null);
  const [quickImageCourse, setQuickImageCourse] = useState(null);

  // Filter only certification courses
  const certCourses = courses.filter(c => 
    !c.isInternship && 
    !c.code?.toUpperCase().includes('INT') && 
    !c.title?.toLowerCase().includes('internship')
  );

  // Filtered courses by search
  const filteredCourses = certCourses.filter(c => {
    return (
      c.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.duration?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  // KPI Metrics
  const totalCertPrograms = certCourses.length;
  const totalEnrolled = certCourses.reduce((sum, c) => sum + (c.enrolledCount || 0), 0);
  const totalRevenue = certCourses.reduce((sum, c) => sum + ((c.price || 0) * (c.enrolledCount || 0)), 0);
  const avgFee = totalCertPrograms > 0 ? Math.round(certCourses.reduce((sum, c) => sum + (c.price || 0), 0) / totalCertPrograms) : 0;

  const processImageFile = (file, callback) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 800;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        callback(dataUrl);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleOpenEdit = (course) => {
    setEditingCourse(course);
    setEditTitle(course.title || '');
    setEditCode(course.code || '');
    setEditDuration(course.duration || '6 Weeks');
    setEditPrice(course.price || 0);
    setEditOrigPrice(course.originalPrice || course.price || 0);
    setEditImage(course.image || '');
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      processImageFile(file, (dataUrl) => {
        setEditImage(dataUrl);
      });
    }
  };

  const handleQuickImageClick = (course) => {
    setQuickImageCourse(course);
    if (quickFileInputRef.current) {
      quickFileInputRef.current.value = '';
      quickFileInputRef.current.click();
    }
  };

  const handleQuickFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (file && quickImageCourse) {
      processImageFile(file, async (dataUrl) => {
        try {
          const res = await updateCourse(quickImageCourse.id, { image: dataUrl });
          if (res?.success) {
            setToastMessage(`Course image for "${quickImageCourse.title}" updated successfully!`);
            if (onRefresh) onRefresh();
            setTimeout(() => setToastMessage(null), 3500);
          }
        } catch (err) {
          console.error(err);
          alert('Failed to upload course image');
        } finally {
          setQuickImageCourse(null);
        }
      });
    }
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    if (!editingCourse) return;

    setSavingCourse(true);
    try {
      const payload = {
        title: editTitle,
        code: editCode,
        duration: editDuration,
        price: Number(editPrice),
        originalPrice: Number(editOrigPrice),
        image: editImage
      };

      const res = await updateCourse(editingCourse.id, payload);
      if (res?.success) {
        setEditingCourse(null);
        setToastMessage(`Course "${editTitle}" updated successfully!`);
        if (onRefresh) onRefresh();
        setTimeout(() => setToastMessage(null), 3500);
      } else {
        alert(res?.message || 'Failed to update course');
      }
    } catch (err) {
      console.error(err);
      alert('Network error while updating course');
    } finally {
      setSavingCourse(false);
    }
  };

  const handleOpenAddModal = () => {
    setNewTitle('');
    setNewCode(`CERT-${Math.floor(100 + Math.random() * 900)}-2026`);
    setNewDuration('8 Weeks');
    setNewCategory('Computer Science');
    setNewOrigPrice(9999);
    setNewPrice(4999);
    setNewImage('');
    setNewTrainer('');
    setIsAddModalOpen(true);
  };

  const handleAddFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      processImageFile(file, (dataUrl) => {
        setNewImage(dataUrl);
      });
    }
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newCode.trim()) {
      alert('Please provide a course title and course code');
      return;
    }

    setCreatingCourse(true);
    try {
      const payload = {
        title: newTitle.trim(),
        code: newCode.trim().toUpperCase(),
        duration: newDuration.trim() || '8 Weeks',
        category: newCategory,
        price: Number(newPrice) || 0,
        originalPrice: Number(newOrigPrice) || Number(newPrice) || 0,
        image: newImage || null,
        trainerName: 'Super Admin',
        postedBy: 'Super Admin',
        isInternship: false
      };

      const res = await createCourse(payload);
      if (res?.success) {
        setIsAddModalOpen(false);
        setToastMessage(`Certification course "${newTitle}" created successfully!`);
        if (onRefresh) onRefresh();
        setTimeout(() => setToastMessage(null), 3500);
      } else {
        alert(res?.message || 'Failed to create certification course');
      }
    } catch (err) {
      console.error(err);
      alert('Network error while creating course');
    } finally {
      setCreatingCourse(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingCourse) return;
    setRemovingCourse(true);
    try {
      const res = await deleteCourse(deletingCourse.id);
      if (res?.success) {
        setDeletingCourse(null);
        setToastMessage(`Course "${deletingCourse.title}" has been removed.`);
        if (onRefresh) onRefresh();
        setTimeout(() => setToastMessage(null), 3500);
      } else {
        alert(res?.message || 'Failed to delete course');
      }
    } catch (err) {
      console.error(err);
      alert('Error removing course');
    } finally {
      setRemovingCourse(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hidden input for quick image upload */}
      <input 
        type="file" 
        ref={quickFileInputRef} 
        onChange={handleQuickFileChange} 
        accept="image/*" 
        className="hidden" 
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl bg-purple-900 text-white shadow-xl border border-purple-700 animate-slide-up text-xs font-semibold">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60">
              <BookOpenCheck className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Certification Courses & Video Masterclasses
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 ml-9">
            Self-paced video modules published by Super Admin • Not assigned to industry trainers
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60">
            <ShieldCheck className="w-3.5 h-3.5" />
            Super Admin Authority
          </span>
        </div>
      </div>

      {/* Analytics KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Total Programs</span>
            <span className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 border border-purple-100 dark:border-purple-900/50">
              <Award className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white font-mono">{totalCertPrograms}</p>
          <p className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            Active Certifications
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Enrolled Students</span>
            <span className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/50">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white font-mono">{totalEnrolled.toLocaleString()}</p>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
            Across Partner Colleges
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Average Course Fee</span>
            <span className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/50">
              <Tag className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white font-mono">₹{avgFee.toLocaleString()}</p>
          <p className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold">
            Subsidized Tier Mean
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Projected Revenue</span>
            <span className="p-2 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 border border-teal-100 dark:border-teal-900/50">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-teal-600 dark:text-teal-400 font-mono">₹{totalRevenue.toLocaleString()}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Total Certification Yield
          </p>
        </div>
      </div>

      {/* Search Toolbar with Add Certification Course Button */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-1 max-w-xl">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search course code, title, duration..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/20 whitespace-nowrap cursor-pointer transition-transform hover:scale-[1.02] shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Certification Course
          </button>
        </div>
        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0 self-end sm:self-auto">
          {filteredCourses.length} out of {certCourses.length} courses
        </div>
      </div>

      {/* Courses Pricing Structure Table (Code, Title, Duration, Original Fee, Final Fee, Enrolled, Actions) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Courses Pricing Structure Table ({filteredCourses.length})</h2>
            {/* <p className="text-xs text-slate-500 dark:text-slate-400">
              Contains code, title, duration, original fee, final fee, enrolled count, and actions.
            </p> */}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-bold uppercase border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Original Fee</th>
                <th className="px-4 py-3">Final Fee</th>
                <th className="px-4 py-3 text-center">Enrolled</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
              {filteredCourses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-400 dark:text-slate-500">
                    No certification courses found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredCourses.map(crs => {
                  const discountPct = calculateDiscountPercentage(crs.originalPrice, crs.price);

                  return (
                    <tr key={crs.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                      {/* 1. Code */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="font-mono font-bold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/60 px-2.5 py-1 rounded-md border border-purple-200/80 dark:border-purple-800/60 inline-block shadow-2xs">
                          {crs.code}
                        </span>
                      </td>

                      {/* 2. Title with Image & Insert Image button */}
                      <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white">
                        <div className="flex items-center gap-3">
                          <CourseThumbnail 
                            src={crs.image} 
                            code={crs.code} 
                            title={crs.title} 
                            onInsert={() => handleQuickImageClick(crs)} 
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 dark:text-white truncate max-w-xs" title={crs.title}>
                              {crs.title}
                            </div>
                            <div className="text-[11px] font-normal text-slate-400 dark:text-slate-500 flex items-center gap-2 mt-0.5">
                              <button 
                                type="button"
                                onClick={() => handleQuickImageClick(crs)}
                                className="text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 font-semibold text-[10px] cursor-pointer"
                              >
                                <ImagePlus className="w-3 h-3" />
                                Insert Image
                              </button>
                              <span className="inline-flex items-center gap-1 font-semibold text-[10px] text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-900/30 px-1.5 py-0.5 rounded border border-purple-200 dark:border-purple-800">
                                🎬 Video Lectures • Posted by Super Admin
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 3. Duration */}
                      <td className="px-4 py-3.5 whitespace-nowrap font-medium text-slate-600 dark:text-slate-400">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{crs.duration || '6 Weeks'}</span>
                        </div>
                      </td>

                      {/* 4. Original Fee */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="font-mono text-slate-400 dark:text-slate-500 line-through">
                          ₹{(crs.originalPrice || crs.price || 0).toLocaleString()}
                        </span>
                      </td>

                      {/* 5. Final Fee */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-slate-900 dark:text-white text-sm">
                            ₹{(crs.price || 0).toLocaleString()}
                          </span>
                          {discountPct > 0 && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50">
                              {discountPct}% OFF
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 6. Enrolled */}
                      <td className="px-4 py-3.5 text-center whitespace-nowrap font-bold text-slate-900 dark:text-white">
                        <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-mono font-bold">
                          {crs.enrolledCount || 0}
                        </span>
                      </td>

                      {/* 7. Actions (Edit, Remove) */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(crs)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/60 dark:hover:bg-purple-900/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60 font-bold text-xs transition-colors cursor-pointer"
                            title="Edit course details and pricing"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingCourse(crs)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60 font-bold text-xs transition-colors cursor-pointer"
                            title="Remove this course"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* EDIT COURSE MODAL WITH INSERT IMAGE */}
      {editingCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 my-8 animate-scale-up">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                <h3 className="font-bold text-base text-slate-900 dark:text-white">Edit Course & Pricing</h3>
              </div>
              <button 
                onClick={() => setEditingCourse(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCourse} className="space-y-4">
              {/* Image Preview & Insert Image Feature */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  Course Image / Thumbnail
                </label>
                <div className="flex items-center gap-4">
                  <div className="relative w-24 h-16 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shrink-0 flex items-center justify-center">
                    {editImage ? (
                      <img src={editImage} alt="Course preview" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-purple-600 to-teal-600 flex flex-col items-center justify-center text-white text-[10px] font-bold">
                        <Camera className="w-5 h-5 mb-0.5" />
                        <span>NO IMAGE</span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-1.5">
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleFileChange} 
                      accept="image/*" 
                      className="hidden" 
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-sm cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Insert Image from Device
                    </button>
                    {editImage && (
                      <button
                        type="button"
                        onClick={() => setEditImage('')}
                        className="block text-[11px] text-rose-500 hover:underline cursor-pointer"
                      >
                        Remove custom image
                      </button>
                    )}
                    <p className="text-[10px] text-slate-400 dark:text-slate-500">
                      Upload PNG, JPG, or WebP from your device.
                    </p>
                  </div>
                </div>

                {/* Optional Image URL Input */}
                <div className="pt-2">
                  <input
                    type="url"
                    placeholder="Or enter direct image URL (https://...)"
                    value={editImage}
                    onChange={(e) => setEditImage(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-purple-500"
                  />
                </div>
              </div>

              {/* Title & Code */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Course Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={editCode}
                    onChange={(e) => setEditCode(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Duration *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 6 Weeks"
                    value={editDuration}
                    onChange={(e) => setEditDuration(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Course Title *
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              {/* Original Fee & Final Fee */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Original Fee (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="250"
                    value={editOrigPrice}
                    onChange={(e) => setEditOrigPrice(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Final Fee (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="250"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              {/* Dynamically calculated percentage strictly according to fees */}
              {calculateDiscountPercentage(editOrigPrice, editPrice) > 0 && (
                <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-medium">Calculated Discount:</span>
                  <span className="font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60">
                    {calculateDiscountPercentage(editOrigPrice, editPrice)}% OFF
                  </span>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingCourse(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCourse}
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/20 disabled:opacity-50 cursor-pointer"
                >
                  {savingCourse ? 'Saving Changes...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM REMOVE MODAL */}
      {deletingCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 animate-scale-up">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <span className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900/50">
                <AlertTriangle className="w-5 h-5" />
              </span>
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">Remove Course</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Confirm course removal from directory</p>
              </div>
            </div>

            <div className="p-3 bg-rose-50/60 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900/50 text-xs space-y-1">
              <p className="font-bold text-rose-950 dark:text-rose-200">{deletingCourse.title}</p>
              <p className="text-rose-700 dark:text-rose-400 font-mono font-semibold">{deletingCourse.code}</p>
              <p className="text-rose-600 dark:text-rose-400 pt-1">
                This course has <span className="font-bold">{deletingCourse.enrolledCount || 0} enrolled students</span>. Removing it will archive it from active catalog offerings.
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeletingCourse(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={removingCourse}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/20 disabled:opacity-50 cursor-pointer"
              >
                {removingCourse ? 'Removing...' : 'Confirm Remove'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD NEW CERTIFICATION COURSE MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 my-8 animate-scale-up">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                  <Plus className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">Add New Certification Course</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Configure curriculum details, tuition pricing, and media asset</p>
                </div>
              </div>
              <button 
                onClick={() => setIsAddModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCourse} className="space-y-4">
              {/* Image Preview & Insert Image */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  Course Image / Thumbnail
                </label>
                <div className="flex items-center gap-4">
                  <div className="relative w-24 h-16 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shrink-0 flex items-center justify-center">
                    {newImage ? (
                      <img src={newImage} alt="Course preview" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-purple-600 to-teal-600 flex flex-col items-center justify-center text-white text-[10px] font-bold">
                        <Camera className="w-5 h-5 mb-0.5" />
                        <span>NO IMAGE</span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-1.5">
                    <input 
                      type="file" 
                      ref={addFileInputRef} 
                      onChange={handleAddFileChange} 
                      accept="image/*" 
                      className="hidden" 
                    />
                    <button
                      type="button"
                      onClick={() => addFileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-sm cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Insert Image from Device
                    </button>
                    {newImage && (
                      <button
                        type="button"
                        onClick={() => setNewImage('')}
                        className="block text-[11px] text-rose-500 hover:underline cursor-pointer"
                      >
                        Clear image
                      </button>
                    )}
                    <p className="text-[10px] text-slate-400 dark:text-slate-500">
                      Upload PNG, JPG, or WebP from your device.
                    </p>
                  </div>
                </div>

                <div className="pt-2">
                  <input
                    type="url"
                    placeholder="Or enter direct image URL (https://...)"
                    value={newImage}
                    onChange={(e) => setNewImage(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-purple-500"
                  />
                </div>
              </div>

              {/* Title & Code */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Course Code *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. TECH-CERT-2026"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 uppercase"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Duration *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 8 Weeks"
                    value={newDuration}
                    onChange={(e) => setNewDuration(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Course Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Advanced Generative AI & LLM Systems Certification"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              {/* Category & Lead Trainer */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Domain / Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="Computer Science">Computer Science</option>
                    <option value="AI & ML">AI & ML</option>
                    <option value="Data Science">Data Science</option>
                    <option value="Data Engineering">Data Engineering</option>
                    <option value="Cloud & DevOps">Cloud & DevOps</option>
                    <option value="Full Stack">Full Stack</option>
                    <option value="Cybersecurity">Cybersecurity</option>
                    <option value="Technology">Technology</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Course Author & Publisher
                  </label>
                  <div className="w-full px-3 py-2 text-xs rounded-xl border border-purple-200 dark:border-purple-800 bg-purple-50/70 dark:bg-purple-950/40 text-purple-900 dark:text-purple-300 font-semibold flex items-center justify-between">
                    <span>🎬 Super Admin</span>
                    <span className="text-[10px] text-purple-600 dark:text-purple-400 font-normal">Video Masterclass</span>
                  </div>
                </div>
              </div>

              {/* Original Fee & Final Fee */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Original Base Fee (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="250"
                    value={newOrigPrice}
                    onChange={(e) => setNewOrigPrice(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Final Subsidized Fee (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="250"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              {/* Dynamically calculated percentage strictly according to fees */}
              {calculateDiscountPercentage(newOrigPrice, newPrice) > 0 && (
                <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-medium">Calculated Discount:</span>
                  <span className="font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60">
                    {calculateDiscountPercentage(newOrigPrice, newPrice)}% OFF
                  </span>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingCourse}
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/20 disabled:opacity-50 cursor-pointer"
                >
                  {creatingCourse ? 'Adding Course...' : 'Add Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
