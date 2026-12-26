import React, { useState } from 'react';
import { 
  Clock, 
  BookOpen, 
  Star, 
  Users, 
  CheckCircle, 
  Briefcase, 
  Award, 
  Sparkles, 
  X,
  Search,
  Code2,
  User,
  RotateCcw,
  Lock
} from 'lucide-react';

function highlightMatch(text, query) {
  if (!query || !query.trim() || !text) return text;
  const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, i) => 
    part.toLowerCase() === query.trim().toLowerCase() ? (
      <mark key={i} className="bg-amber-200 text-amber-950 font-black px-1 rounded-sm shadow-xs">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

// Dynamically calculates percentage strictly based on fees: Math.round(((original - final) / original) * 100)
// Guarantees that 73.5% evaluates accurately to 74%
export const calculateDiscountPercentage = (originalPrice, finalPrice) => {
  const orig = Number(originalPrice);
  const final = Number(finalPrice);
  if (!orig || orig <= 0 || !final || final >= orig) return 0;
  const rawPct = ((orig - final) / orig) * 100;
  return Math.round(Number(rawPct.toFixed(6)));
};

function CourseCard({ 
  course, 
  isEnrolled, 
  onEnroll, 
  onOpenSyllabus, 
  isEnrolling, 
  onGoToLearning, 
  type = 'internship',
  searchQuery = '',
  onLockedClick
}) {
  const discountPct = course.discountPercentage !== undefined
    ? course.discountPercentage
    : calculateDiscountPercentage(course.originalPrice, course.price);
  const borderStyles = {
    internship: 'border-2 border-amber-300 hover:border-amber-500 shadow-amber-500/5',
    certification: 'border-2 border-blue-300 hover:border-blue-500 shadow-blue-500/5',
    technical: 'border-2 border-purple-300 hover:border-purple-500 shadow-purple-500/5'
  }[type] || 'border-2 border-slate-200 hover:border-slate-400';

  const badgeStyles = {
    internship: {
      bg: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: Briefcase,
      label: 'Internship'
    },
    certification: {
      bg: 'bg-blue-50 text-blue-800 border-blue-200',
      icon: Award,
      label: 'Certification'
    },
    technical: {
      bg: 'bg-purple-50 text-purple-800 border-purple-200',
      icon: Code2,
      label: 'Technical'
    }
  }[type];

  const BadgeIcon = badgeStyles.icon;

  return (
    <div className={`w-full h-full bg-white rounded-2xl ${borderStyles} p-5 flex flex-col justify-between transition-all duration-200 hover:shadow-lg group overflow-hidden`}>
      {/* Top Header */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono border border-slate-200">
            {course.code || course.category}
          </span>
          <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border flex items-center gap-1 shrink-0 ${badgeStyles.bg}`}>
            {type === 'certification' ? <Lock className="w-3 h-3" /> : <BadgeIcon className="w-3 h-3" />}
            {badgeStyles.label}
          </span>
        </div>

        <div>
          <h3 className="font-bold text-slate-900 text-base leading-snug group-hover:text-blue-600 transition-colors" title={course.title}>
            {highlightMatch(course.title, searchQuery)}
          </h3>
          <p className="text-xs text-slate-500 line-clamp-2 mt-1.5 leading-relaxed">
            {course.description}
          </p>
        </div>

        {/* Metadata Strip */}
        <div className="pt-1 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-xl">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {course.duration}
            </span>
            <span className="flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-slate-400" />
              {course.modules?.length || 5} Modules
            </span>
            <span className="flex items-center gap-1 text-amber-600 font-bold">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {course.rating || 4.9}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 px-1">
            <span className="truncate flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <strong className="text-slate-700 font-medium truncate">
                {course.isInternship 
                  ? (course.trainerName || 'Industry Mentor') 
                  : 'Super Admin (Video Lectures)'}
              </strong>
            </span>
            <span className="text-[11px] text-slate-400 shrink-0 flex items-center gap-1">
              <Users className="w-3 h-3" />
              {course.enrolledCount || 100}+ Enrolled
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Pricing & Actions */}
      <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-3">
        <div>
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-base font-black text-slate-900">₹{course.price?.toLocaleString()}</span>
            {course.originalPrice && (
              <span className="text-xs text-slate-400 line-through">₹{course.originalPrice?.toLocaleString()}</span>
            )}
            {discountPct > 0 && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                {discountPct}% OFF
              </span>
            )}
          </div>
          <span className="text-[10px] text-emerald-600 font-bold block">College Subsidized</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenSyllabus(course)}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Syllabus
          </button>

          {type === 'certification' ? (
            <button
              type="button"
              onClick={onLockedClick}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition-all cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              Updating Soon
            </button>
          ) : isEnrolled ? (
            <button
              type="button"
              onClick={onGoToLearning}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
              Enrolled
            </button>
          ) : (
            <button
              type="button"
              disabled={isEnrolling}
              onClick={() => onEnroll(course.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer disabled:opacity-50"
            >
              {isEnrolling ? 'Enrolling...' : 'Enroll Now'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ExploreCoursesTab({ 
  allCourses = [], 
  enrolledCourseIds = [], 
  onEnroll, 
  onGoToLearning 
}) {
  const [activeModalCourse, setActiveModalCourse] = useState(null);
  const [enrollingId, setEnrollingId] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [showUpdatingModal, setShowUpdatingModal] = useState(false);

  const filterCourse = (c) => {
    if (!c) return false;
    const query = appliedSearch.trim().toLowerCase();
    if (!query) return true;

    // Filter strictly by the course name / title
    const title = (c.title || '').toLowerCase();

    // Direct match or all typed tokens matched in the course title
    if (title.includes(query)) return true;
    const tokens = query.split(/\s+/).filter(Boolean);
    return tokens.every(token => title.includes(token));
  };

  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    setAppliedSearch(searchInput.trim());
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setAppliedSearch('');
  };

  const isNotEnrolled = (c) => {
    if (!c) return false;
    return !enrolledCourseIds.includes(c.id) && !(c.courseId && enrolledCourseIds.includes(c.courseId));
  };

  const rawInternships = (allCourses || []).filter(c => c.isInternship && isNotEnrolled(c));
  const rawCertifications = (allCourses || []).filter(c => !c.isInternship && !c.isTechnical && isNotEnrolled(c));
  const rawTechnical = (allCourses || []).filter(c => c.isTechnical && isNotEnrolled(c));

  const internshipCourses = rawInternships;
  const certificationCourses = rawCertifications.filter(filterCourse);
  const technicalCourses = rawTechnical;

  const handleEnrollClick = async (courseId) => {
    setEnrollingId(courseId);
    try {
      const res = await onEnroll(courseId);
      if (res?.success) {
        setToastMessage(`🎉 Successfully enrolled in ${res.enrollment.title}! Added to My Learning.`);
        setTimeout(() => setToastMessage(null), 4000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setEnrollingId(null);
    }
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 transition-all duration-300">
          <Sparkles className="w-5 h-5 text-amber-400" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* ======================================================== */}
      {/* 1. INTERNSHIP COURSES CARDS (Unaffected by Search)      */}
      {/* ======================================================== */}
      {internshipCourses.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-amber-200 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shadow-xs">
                <Briefcase className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Internship Courses</h2>
                <p className="text-xs text-slate-500">Live industry projects, hands-on capstones, and verifiable internship experience</p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
              {internshipCourses.length} Programs
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {internshipCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                type="internship"
                isEnrolled={enrolledCourseIds.includes(course.id)}
                onEnroll={handleEnrollClick}
                onOpenSyllabus={setActiveModalCourse}
                isEnrolling={enrollingId === course.id}
                onGoToLearning={onGoToLearning}
                onLockedClick={() => setShowUpdatingModal(true)}
              />
            ))}
          </div>
        </section>
      )}

      {/* ======================================================== */}
      {/* 2. CERTIFICATION COURSES WITH SEARCH BAR ABOVE           */}
      {/* ======================================================== */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-blue-200 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shadow-xs">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Certification Courses</h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-50 text-red-700 border border-red-200">
                  <Lock className="w-3 h-3" />
                  Updating Soon
                </span>
              </div>
              <p className="text-xs text-slate-500">Industry-recognized skill development programs with verified digital credentials</p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200 self-start sm:self-auto">
            {certificationCourses.length} Programs
          </span>
        </div>

        {/* Search Bar with Explicit Search Button */}
        <form onSubmit={handleSearchSubmit} className="bg-white rounded-2xl border border-blue-200 p-3 sm:p-4 shadow-sm space-y-2.5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-blue-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Type course name (e.g. Data, AWS, Java) and click Search..."
                className="w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white transition-all font-medium"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full cursor-pointer"
                  title="Clear input"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs sm:text-sm shadow-sm transition-all cursor-pointer shrink-0"
            >
              <Search className="w-4 h-4" />
              Search
            </button>
          </div>

          {appliedSearch && (
            <div className="flex items-center justify-between text-xs px-2.5 py-1.5 bg-blue-50 rounded-xl border border-blue-100 text-slate-600">
              <span>
                Showing courses with name containing: <strong className="text-blue-700 font-bold">&quot;{appliedSearch}&quot;</strong> ({certificationCourses.length} {certificationCourses.length === 1 ? 'course' : 'courses'} found)
              </span>
              <button
                type="button"
                onClick={handleClearSearch}
                className="text-blue-600 hover:underline font-bold cursor-pointer text-xs"
              >
                Clear filter
              </button>
            </div>
          )}
        </form>

        {certificationCourses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {certificationCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                type="certification"
                searchQuery={appliedSearch}
                isEnrolled={enrolledCourseIds.includes(course.id)}
                onEnroll={handleEnrollClick}
                onOpenSyllabus={setActiveModalCourse}
                isEnrolling={enrollingId === course.id}
                onGoToLearning={onGoToLearning}
                onLockedClick={() => setShowUpdatingModal(true)}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-blue-100 p-8 text-center shadow-sm">
            <Search className="w-8 h-8 text-blue-300 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-800">No matching certification courses found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              No certification courses have &quot;{appliedSearch}&quot; in their name. Try typing another course name.
            </p>
            <button
              type="button"
              onClick={handleClearSearch}
              className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 text-white font-bold text-xs hover:bg-blue-700 transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Search
            </button>
          </div>
        )}
      </section>

      {/* ======================================================== */}
      {/* 3. ALL TECHNICAL COURSES CARDS (Square with Purple Border)*/}
      {/* ======================================================== */}
      {technicalCourses.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-purple-200 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center shadow-xs">
                <Code2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">All Technical Courses</h2>
                <p className="text-xs text-slate-500">Deep-dive technical specializations covering modern frameworks, system design, and AI</p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-800 border border-purple-200">
              {technicalCourses.length} Programs
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {technicalCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                type="technical"
                isEnrolled={enrolledCourseIds.includes(course.id)}
                onEnroll={handleEnrollClick}
                onOpenSyllabus={setActiveModalCourse}
                isEnrolling={enrollingId === course.id}
                onGoToLearning={onGoToLearning}
                onLockedClick={() => setShowUpdatingModal(true)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Course Syllabus Modal */}
      {activeModalCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs transition-all">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-bold uppercase text-blue-600 font-mono">
                  {activeModalCourse.code} • {activeModalCourse.category}
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-1">{activeModalCourse.title}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  {activeModalCourse.isInternship 
                    ? `Lead Mentor: ${activeModalCourse.trainerName || 'Industry Expert'}`
                    : 'Course Publisher: Super Admin (Pre-Recorded Video Masterclass)'}
                </p>
              </div>
              <button 
                type="button"
                onClick={() => setActiveModalCourse(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Curriculum Modules</h4>
              <div className="space-y-3">
                {(activeModalCourse.modules || []).map((mod, index) => (
                  <div key={mod.id || index} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-900 mb-1">
                      <span>Module {index + 1}: {mod.title}</span>
                      <span className="text-slate-500 font-normal font-mono">{mod.duration}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {(mod.topics || []).map((t, ti) => (
                        <span key={ti} className="text-[11px] px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setActiveModalCourse(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Close
              </button>
              {!activeModalCourse.isInternship && !activeModalCourse.isTechnical ? (
                <button
                  type="button"
                  onClick={() => {
                    setActiveModalCourse(null);
                    setShowUpdatingModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold text-xs cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Updating Soon
                </button>
              ) : !enrolledCourseIds.includes(activeModalCourse.id) && (
                <button
                  type="button"
                  onClick={() => {
                    handleEnrollClick(activeModalCourse.id);
                    setActiveModalCourse(null);
                  }}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 cursor-pointer"
                >
                  Enroll Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Updating Soon Modal for Certification Courses */}
      {showUpdatingModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-red-100 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center text-red-600">
              <Lock className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-extrabold text-slate-900">Updating Soon</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                We are working on it and we will let you know those soon in next update
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowUpdatingModal(false)}
              className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
