import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Users, 
  UserPlus, 
  Search, 
  Eye, 
  EyeOff, 
  Edit2, 
  Trash2, 
  X, 
  Sparkles, 
  Mail, 
  Phone, 
  Building2, 
  GraduationCap, 
  Calendar, 
  CheckCircle2, 
  AlertCircle, 
  ShieldCheck, 
  BookOpen, 
  Award, 
  Lock, 
  Unlock, 
  Key, 
  Flame, 
  TrendingUp, 
  FileText, 
  ExternalLink,
  Plus,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { 
  createStudent, 
  updateStudent, 
  deleteStudent, 
  enrollStudentInCourse,
  unenrollStudentFromCourse,
  togglePlacementUnlock 
} from '../utils/api';

const DEFAULT_DEPARTMENTS = [
  'Computer Science & Engineering',
  'Information Technology',
  'Artificial Intelligence & Data Science',
  'Electronics & Communication Engineering',
  'Electrical & Electronics Engineering',
  'Mechanical Engineering'
];

const GRADUATION_YEARS = Array.from({ length: 51 }, (_, i) => String(2000 + i));
const DEFAULT_SEMESTERS = [
  '1st Semester', '2nd Semester', '3rd Semester', '4th Semester',
  '5th Semester', '6th Semester', '7th Semester', '8th Semester'
];

export default function StudentsTab({ 
  students = [], 
  admins = [], 
  courses = [], 
  onRefresh 
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [collegeFilter, setCollegeFilter] = useState('All');
  const [deptFilter, setDeptFilter] = useState('All');
  const [placementFilter, setPlacementFilter] = useState('All');
  const [selectedSchool, setSelectedSchool] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // Modal States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [activeStudent, setActiveStudent] = useState(null);
  const [selectedCourseToAdd, setSelectedCourseToAdd] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createError, setCreateError] = useState('');

  useEffect(() => {
    const isAnyModalOpen = isCreateModalOpen || isEditModalOpen || isViewModalOpen;
    if (isAnyModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isCreateModalOpen, isEditModalOpen, isViewModalOpen]);

  const stripDigits = (val) => val.replace(/[0-9]/g, '');
  const onlyDigits = (val, maxLen) => val.replace(/\D/g, '').slice(0, maxLen);

  // Password Visibility States
  const [showPassword, setShowPassword] = useState(false);
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [showViewPassword, setShowViewPassword] = useState(false);

  // Form State for Onboarding
  const initialCreateForm = {
    name: '',
    rollNo: '',
    email: '',
    password: '',
    phone: '',
    collegeId: '',
    department: '',
    year: '',
    semester: '',
    cgpa: '',
    paymentStatus: 'Not Paid',
    feePaid: false,
    initialCourseId: ''
  };
  const [formData, setFormData] = useState(initialCreateForm);

  // Form State for Editing
  const [editFormData, setEditFormData] = useState({
    id: '',
    name: '',
    rollNo: '',
    email: '',
    password: '',
    phone: '',
    collegeId: '',
    department: '',
    year: '',
    semester: '',
    cgpa: '8.00',
    paymentStatus: 'Not Paid',
    feePaid: false,
    placementUnlocked: false
  });

  const internshipCourses = courses.filter(
    (c) =>
      c.isInternship ||
      c.code?.toUpperCase().includes('INT') ||
      c.title?.toLowerCase().includes('internship')
  );
  const canOnboardStudent = internshipCourses.length > 0 && admins.length > 0;

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Filter Students
  const filteredStudents = students.filter(st => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = 
      st.name?.toLowerCase().includes(q) ||
      st.rollNo?.toLowerCase().includes(q) ||
      st.email?.toLowerCase().includes(q) ||
      st.collegeName?.toLowerCase().includes(q) ||
      st.department?.toLowerCase().includes(q);

    const matchesCollege = collegeFilter === 'All' || st.collegeId === collegeFilter;
    const matchesDept = deptFilter === 'All' || st.department === deptFilter;
    
    let matchesPlacement = true;
    if (placementFilter === 'Unlocked') matchesPlacement = Boolean(st.placementUnlocked);
    if (placementFilter === 'Locked') matchesPlacement = !st.placementUnlocked;
    if (placementFilter === 'Requested') matchesPlacement = Boolean(st.placementUnlockRequested);

    return matchesSearch && matchesCollege && matchesDept && matchesPlacement;
  });

  // Group filtered students by School / College Name
  const schoolGroups = Object.values(
    filteredStudents.reduce((acc, st) => {
      const schoolKey = st.collegeName || 'Unassigned School';
      if (!acc[schoolKey]) {
        acc[schoolKey] = {
          schoolName: schoolKey,
          collegeId: st.collegeId || '',
          collegeCode: st.collegeCode || 'SCHOOL',
          students: []
        };
      }
      acc[schoolKey].students.push(st);
      return acc;
    }, {})
  );

  const selectedGroup = schoolGroups.find((g) => g.schoolName === selectedSchool) || null;

  // Calculate High-level Directorate Stats
  const totalStudentsCount = students.length;
  const totalUnlockedPlacement = students.filter(s => s.placementUnlocked).length;
  const totalCoursesEnrolled = students.reduce((acc, s) => acc + (s.enrolledCourses?.length || 0), 0);
  const uniqueCollegesCount = new Set(students.map(s => s.collegeId)).size;

  // Placement Unlock / Lock Handler
  const handleTogglePlacement = async (student, shouldUnlock) => {
    try {
      const res = await togglePlacementUnlock(student.id, shouldUnlock, 'Super Admin');
      if (res?.success) {
        showToast(`Placement Assistance ${shouldUnlock ? 'Unlocked' : 'Locked'} for ${student.name}`);
        if (onRefresh) onRefresh();
        if (activeStudent && activeStudent.id === student.id) {
          setActiveStudent({ ...activeStudent, placementUnlocked: shouldUnlock, placementUnlockRequested: false });
        }
      } else {
        alert(res?.message || 'Error updating placement status');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to update placement status');
    }
  };

  // Open Handlers
  const generateStudentPassword = () => {
    const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lower = 'abcdefghijklmnopqrstuvwxyz';
    const digits = '0123456789';
    const all = upper + lower + digits;
    const chars = [
      upper[Math.floor(Math.random() * upper.length)],
      upper[Math.floor(Math.random() * upper.length)],
      lower[Math.floor(Math.random() * lower.length)],
      lower[Math.floor(Math.random() * lower.length)],
      digits[Math.floor(Math.random() * digits.length)],
      digits[Math.floor(Math.random() * digits.length)],
    ];
    for (let i = chars.length; i < 14; i++) {
      chars.push(all[Math.floor(Math.random() * all.length)]);
    }
    for (let i = chars.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    return chars.join('');
  };

  const handleOpenCreate = () => {
    setCreateError('');
    setFormData({
      ...initialCreateForm,
      rollNo: `STU-${Math.floor(10000 + Math.random() * 90000)}`,
      password: generateStudentPassword()
    });
    setShowPassword(false);
    setIsCreateModalOpen(true);
  };

  const handleOpenEdit = (student) => {
    setActiveStudent(student);
    setEditFormData({
      id: student.id || '',
      name: student.name || '',
      rollNo: student.rollNo || '',
      email: student.email || '',
      password: student.password || '',
      phone: student.phone || '',
      collegeId: student.collegeId || (admins[0]?.collegeId || 'col-1'),
      department: student.department || DEFAULT_DEPARTMENTS[0],
      year: student.year || '3rd Year',
      semester: student.semester || '6th Semester',
      cgpa: student.cgpa || '8.50',
      paymentStatus:
        student.paymentStatus || (student.feePaid ? 'Paid to CHS' : 'Not Paid'),
      feePaid: Boolean(student.feePaid),
      placementUnlocked: Boolean(student.placementUnlocked)
    });
    setShowEditPassword(false);
    setIsEditModalOpen(true);
  };

  const handleOpenView = (student) => {
    setActiveStudent(student);
    setSelectedCourseToAdd('');
    setShowViewPassword(false);
    setIsViewModalOpen(true);
  };

  const handleAssignCourse = async () => {
    if (!activeStudent || !selectedCourseToAdd) return;
    try {
      const res = await enrollStudentInCourse(activeStudent.id, selectedCourseToAdd);
      if (res?.success && res.student) {
        setActiveStudent(res.student);
        setSelectedCourseToAdd('');
        showToast(res.message || 'Course assigned to student!');
        if (onRefresh) onRefresh();
      } else {
        alert(res?.message || 'Could not assign course');
      }
    } catch (err) {
      console.error(err);
      alert('Error assigning course');
    }
  };

  const handleRemoveCourse = async (courseId) => {
    if (!activeStudent) return;
    try {
      const res = await unenrollStudentFromCourse(activeStudent.id, courseId);
      if (res?.success && res.student) {
        setActiveStudent(res.student);
        showToast('Course removed from student!');
        if (onRefresh) onRefresh();
      } else {
        alert(res?.message || 'Could not remove course');
      }
    } catch (err) {
      console.error(err);
      alert('Error removing course');
    }
  };

  // CRUD Submissions
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setCreateError('');

    if (!formData.name?.trim() || /[0-9]/.test(formData.name)) {
      setCreateError('Student Full Name must not contain numbers.');
      return;
    }
    if (!formData.email?.trim().toLowerCase().endsWith('@gmail.com')) {
      setCreateError('Official Student Email must end with @gmail.com.');
      return;
    }
    const normalizedCreateEmail = formData.email.trim().toLowerCase();
    if (students.some((s) => String(s.email || '').trim().toLowerCase() === normalizedCreateEmail)) {
      setCreateError('Email ID is taken. Please use a different email address.');
      return;
    }
    if (!/^\d{10}$/.test(formData.phone || '')) {
      setCreateError('Contact Phone must contain exactly 10 numeric digits.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createStudent(formData);
      if (res?.success) {
        setIsCreateModalOpen(false);
        showToast(`Student ${formData.name} registered successfully!`);
        if (onRefresh) onRefresh();
      } else {
        setCreateError(res?.message || 'Failed to onboard student');
      }
    } catch (err) {
      console.error(err);
      setCreateError('Error creating student');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!activeStudent) return;
    const normalizedEditEmail = (editFormData.email || '').trim().toLowerCase();
    if (students.some((s) => s.id !== activeStudent.id && String(s.email || '').trim().toLowerCase() === normalizedEditEmail)) {
      alert('Email ID is taken. Please use a different email address.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await updateStudent(activeStudent.id, editFormData);
      if (res?.success) {
        setIsEditModalOpen(false);
        showToast(`Student ${editFormData.name} record updated!`);
        if (onRefresh) onRefresh();
      } else {
        alert(res?.message || 'Failed to update student');
      }
    } catch (err) {
      console.error(err);
      alert('Error updating student');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (student) => {
    if (!window.confirm(`Are you sure you want to remove student "${student.name}" (${student.rollNo}) from the platform?`)) {
      return;
    }
    try {
      const res = await deleteStudent(student.id);
      if (res?.success) {
        showToast(`Student ${student.name} removed successfully.`);
        if (onRefresh) onRefresh();
      } else {
        alert(res?.message || 'Failed to remove student');
      }
    } catch (err) {
      console.error(err);
      alert('Error deleting student');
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
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200 dark:border-purple-800 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-purple-700 dark:text-purple-400" />
              National Academic Directorate
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Centralized Students Registry
          </h1>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-nowrap items-stretch sm:items-center gap-3 shrink-0">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, roll no, college, email..."
              className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 transition-all"
            />
          </div>
          <button
            onClick={handleOpenCreate}
            disabled={!canOnboardStudent}
            title={
              !canOnboardStudent
                ? 'Create at least 1 Internship Course and 1 College first'
                : 'Onboard New Student'
            }
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-45 disabled:cursor-not-allowed text-white font-bold text-xs shadow-md shadow-purple-600/20 transition-all cursor-pointer shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Onboard New Student</span>
          </button>
        </div>
      </div>

      {!canOnboardStudent && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <strong>Onboarding Order Required:</strong> First create at least{' '}
            <strong>1 Internship Course</strong> ({internshipCourses.length}/1) and onboard at least{' '}
            <strong>1 College</strong> ({admins.length}/1) before onboarding students.
          </div>
        </div>
      )}

      {/* High-Level Directorate Overview Chips */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1 shadow-xs text-center flex flex-col items-center justify-center">
          <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider">Total Enrolled Students</span>
          <p className="text-2xl font-black text-slate-900 dark:text-white font-mono">{totalStudentsCount}</p>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1 shadow-xs text-center flex flex-col items-center justify-center">
          <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider">Partner Campuses</span>
          <p className="text-2xl font-black text-teal-600 dark:text-teal-400 font-mono">{uniqueCollegesCount}</p>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1 shadow-xs text-center flex flex-col items-center justify-center">
          <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider">Active Course Seats</span>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">{totalCoursesEnrolled}</p>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1 shadow-xs text-center flex flex-col items-center justify-center">
          <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider">Placement Unlocked</span>
          <p className="text-2xl font-black text-purple-600 dark:text-purple-400 font-mono">{totalUnlockedPlacement}</p>
        </div>
      </div>

      {/* ZERO RESULTS STATE */}
      {filteredStudents.length === 0 && (
        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-3">
          <Users className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto" />
          <h3 className="font-bold text-slate-800 dark:text-slate-200">No students match criteria</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Try adjusting your search query, selecting another college, or click "Onboard New Student" to add a record.
          </p>
          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 text-white font-bold text-xs shadow-md shadow-purple-600/20 hover:bg-purple-700 transition cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Onboard New Student
          </button>
        </div>
      )}

      {/* SCHOOL-WISE GROUPED STUDENTS DIRECTORY */}
      {filteredStudents.length > 0 && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {schoolGroups.map((group) => {
              const isSelected = selectedSchool === group.schoolName;
              return (
                <motion.div
                  key={group.schoolName}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  onClick={() => setSelectedSchool(isSelected ? null : group.schoolName)}
                  className={`aspect-square bg-white dark:bg-slate-900 rounded-2xl border p-5 shadow-xs flex flex-col items-center justify-between text-center cursor-pointer transition-all hover:shadow-md ${
                    isSelected
                      ? 'border-purple-500 ring-2 ring-purple-500/30 bg-purple-50/40 dark:bg-purple-950/20'
                      : 'border-slate-200 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-700'
                  }`}
                >
                  {/* College Logo */}
                  <div className="w-14 h-14 rounded-2xl bg-purple-600/10 dark:bg-purple-500/20 border border-purple-200 dark:border-purple-700/60 flex items-center justify-center shrink-0 mt-1">
                    <Building2 className="w-7 h-7 text-purple-600 dark:text-purple-400" />
                  </div>

                  {/* College Name & Enrolled Count */}
                  <div className="space-y-1.5 px-1">
                    <h3 className="text-sm font-black text-slate-900 dark:text-white tracking-tight line-clamp-2">
                      {group.schoolName}
                    </h3>
                    <p className="text-xs font-bold text-purple-600 dark:text-purple-400 flex items-center justify-center gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      <span>
                        {group.students.length} {group.students.length === 1 ? 'Student' : 'Students'} Enrolled
                      </span>
                    </p>
                  </div>

                  {/* Add Student Button */}
                  <div className="w-full pt-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => {
                        setCreateError('');
                        setFormData({
                          ...initialCreateForm,
                          rollNo: `STU-${Math.floor(10000 + Math.random() * 90000)}`,
                          password: generateStudentPassword(),
                          collegeId: group.collegeId || ''
                        });
                        setShowPassword(false);
                        setIsCreateModalOpen(true);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Add Student</span>
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Selected College Students List */}
          {selectedGroup && (
            <motion.div
              key={selectedGroup.schoolName}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden"
            >
              <div className="px-5 py-4 bg-gradient-to-r from-purple-50/90 via-slate-50 to-white dark:from-purple-950/40 dark:via-slate-900 dark:to-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-600/10 dark:bg-purple-500/20 border border-purple-200 dark:border-purple-700/60 flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white tracking-tight">
                      {selectedGroup.schoolName}
                    </h3>
                    <p className="text-xs font-bold text-purple-600 dark:text-purple-400">
                      {selectedGroup.students.length} {selectedGroup.students.length === 1 ? 'Student' : 'Students'} Enrolled
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedSchool(null)}
                  className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white cursor-pointer"
                  title="Close Students List"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 font-bold uppercase border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="px-4 py-3">Student Profile</th>
                      <th className="px-4 py-3">Department &amp; Year</th>
                      <th className="px-4 py-3 text-center font-mono">CGPA</th>
                      <th className="px-4 py-3 text-center">Courses &amp; Progress</th>
                      <th className="px-4 py-3 text-center">Placement Access</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
                    {selectedGroup.students.map(st => {
                      const enrolledCount = st.enrolledCourses?.length || 0;
                      const avgProgress = enrolledCount > 0 
                        ? Math.round(st.enrolledCourses.reduce((acc, c) => acc + (c.progress || 0), 0) / enrolledCount) 
                        : 0;

                      return (
                        <tr 
                          key={st.id} 
                          onClick={() => handleOpenView(st)}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                        >
                          {/* 1. Student Identity */}
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 flex items-center justify-center shrink-0 font-black text-xs font-mono shadow-2xs">
                                {(st.name || 'S').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                              </div>
                              <div>
                                <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                  <span>{st.name}</span>
                                  {st.loginStreak > 2 && (
                                    <span className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                                      <Flame className="w-2.5 h-2.5 text-amber-500 fill-amber-500" />
                                      {st.loginStreak}d
                                    </span>
                                  )}
                                </p>
                                <p className="text-[11px] font-mono text-purple-600 dark:text-purple-400 font-semibold">{st.rollNo}</p>
                                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono truncate max-w-[180px]">{st.email}</p>
                              </div>
                            </div>
                          </td>

                          {/* 2. Department & Academic Year */}
                          <td className="px-4 py-3.5">
                            <div>
                              <p className="text-slate-800 dark:text-slate-200 font-medium line-clamp-1 max-w-[180px]">{st.department}</p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {st.year || '3rd Year'} • {st.semester || '6th Sem'}
                              </p>
                            </div>
                          </td>

                          {/* 3. CGPA */}
                          <td className="px-4 py-3.5 text-center font-mono">
                            <span className="px-2.5 py-1 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 font-bold border border-purple-200 dark:border-purple-800/60">
                              {st.cgpa || '8.50'}
                            </span>
                          </td>

                          {/* 4. Courses & Progress */}
                          <td className="px-4 py-3.5 text-center">
                            <div className="space-y-1">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                                {enrolledCount} {enrolledCount === 1 ? 'Course' : 'Courses'}
                              </span>
                              {enrolledCount > 0 && (
                                <div className="w-24 mx-auto space-y-0.5">
                                  <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                    <div 
                                      className="h-full bg-emerald-500 rounded-full" 
                                      style={{ width: `${Math.min(100, Math.max(0, avgProgress))}%` }}
                                    />
                                  </div>
                                  <span className="text-[9px] font-mono text-slate-400 block">{avgProgress}% avg</span>
                                </div>
                              )}
                            </div>
                          </td>

                          {/* 5. Placement Access Status */}
                          <td className="px-4 py-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => handleTogglePlacement(st, !st.placementUnlocked)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold transition-all cursor-pointer shadow-2xs ${
                                st.placementUnlocked
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 hover:bg-emerald-200'
                                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 hover:bg-amber-200'
                              }`}
                              title={st.placementUnlocked ? "Click to Lock Placement" : "Click to Unlock Placement"}
                            >
                              {st.placementUnlocked ? (
                                <>
                                  <Unlock className="w-3 h-3 text-emerald-600" />
                                  <span>Unlocked</span>
                                </>
                              ) : (
                                <>
                                  <Lock className="w-3 h-3 text-amber-600" />
                                  <span>Locked</span>
                                </>
                              )}
                            </button>
                          </td>

                          {/* 6. Action Controls */}
                          <td className="px-4 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => handleOpenView(st)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
                                title="View Full Student Record"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleOpenEdit(st)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/40 transition-colors cursor-pointer"
                                title="Edit Student Info"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(st)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                                title="Remove Student"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. VIEW STUDENT COMPLETE MASTER PROFILE MODAL */}
      {/* ========================================================= */}
      {isViewModalOpen && activeStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-purple-600" />
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                  Student Master Dossier &amp; Academic Record
                </h3>
              </div>
              <button 
                onClick={() => setIsViewModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Student Profile Hero Banner */}
            <div className="flex items-center gap-4 p-5 rounded-2xl bg-purple-50/70 dark:bg-purple-950/40 border border-purple-100 dark:border-purple-900/40">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center font-black text-xl shadow-md shrink-0 font-mono">
                {(activeStudent.name || 'S').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
              </div>

              <div className="flex-1 space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                    {activeStudent.name}
                  </h4>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-200/80 text-purple-900 dark:bg-purple-900 dark:text-purple-200">
                    {activeStudent.rollNo}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    activeStudent.placementUnlocked
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                  }`}>
                    {activeStudent.placementUnlocked ? 'Placement Unlocked' : 'Placement Locked'}
                  </span>
                </div>

                <p className="text-xs font-bold text-purple-600 dark:text-purple-400">
                  {activeStudent.collegeName} ({activeStudent.collegeCode})
                </p>

                <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400 font-medium">
                  <span className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                    <a href={`mailto:${activeStudent.email}`} className="hover:underline font-mono text-[11px]">
                      {activeStudent.email}
                    </a>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="font-mono text-[11px]">{activeStudent.phone || '+91 90000 00000'}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Academic & Identity Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block">Department</span>
                <span className="text-xs font-black text-slate-900 dark:text-white line-clamp-1">{activeStudent.department}</span>
                <span className="text-[10px] text-slate-500 block">Branch Track</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block">Semester &amp; Year</span>
                <span className="text-xs font-black text-purple-600 dark:text-purple-400 font-mono">
                  {activeStudent.year} • {activeStudent.semester}
                </span>
                <span className="text-[10px] text-slate-500 block">Academic Standing</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block">Cumulative GPA</span>
                <span className="text-base font-black text-emerald-600 dark:text-emerald-400 font-mono">{activeStudent.cgpa || '8.50'}</span>
                <span className="text-[10px] text-slate-500 block">Out of 10.0</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block">Login Activity</span>
                <span className="text-base font-black text-slate-900 dark:text-white font-mono flex items-center justify-center gap-1">
                  <Flame className="w-4 h-4 text-amber-500 fill-amber-500" />
                  {activeStudent.loginStreak || 1}d
                </span>
                <span className="text-[10px] text-slate-500 block">{activeStudent.totalLogins || 1} Total Sessions</span>
              </div>
            </div>

            {/* Login Credentials Management Card (Super Admin Access) */}
            <div className="p-4 rounded-2xl bg-purple-50/70 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/80 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-purple-900 dark:text-purple-300 flex items-center gap-1.5">
                  <Key className="w-4 h-4 text-purple-600" />
                  Student Portal Login Credentials
                </span>
                <span className="px-2 py-0.5 rounded-md bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-200 text-[10px] font-bold uppercase tracking-wider">
                  Super Admin Authority
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1 border-t border-purple-200/60 dark:border-purple-800/60">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Portal Login Email:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{activeStudent.email}</span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px]">Portal Access Password:</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono font-bold text-purple-600 dark:text-purple-400 bg-white dark:bg-slate-900 px-2.5 py-1 rounded-lg border border-purple-200 dark:border-purple-800/70">
                      {showViewPassword ? (activeStudent.password || 'student@123') : '••••••••••••'}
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

            {/* Enrolled Courses & Real-Time Progress */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-purple-600" />
                  Enrolled Courses &amp; Certification Progress
                </span>
                <span className="text-[10px] font-mono font-bold text-slate-500">
                  {activeStudent.enrolledCourses?.length || 0} Registered Track(s)
                </span>
              </div>

              {(!activeStudent.enrolledCourses || activeStudent.enrolledCourses.length === 0) ? (
                <p className="text-xs text-slate-400 italic">No course tracks currently enrolled for this student.</p>
              ) : (
                <div className="space-y-2.5">
                  {activeStudent.enrolledCourses.map((c, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-white">{c.title}</p>
                          <p className="text-[10px] font-mono text-purple-600 dark:text-purple-400">{c.code}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            c.completed 
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}>
                            {c.certificationStatus || (c.completed ? 'Completed' : 'In Progress')}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveCourse(c.courseId)}
                            className="p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                            title="Remove Course Enrollment"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                          <span>Progress: {c.progress || 0}%</span>
                          <span>Enrolled: {c.enrolledOn || 'Spring 2026'}</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-r from-purple-500 to-emerald-500 rounded-full" 
                            style={{ width: `${Math.min(100, Math.max(0, c.progress || 0))}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Admin Course Assignment Bar */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <select
                  value={selectedCourseToAdd}
                  onChange={(e) => setSelectedCourseToAdd(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="">-- Assign Additional Course / Track --</option>
                  {courses
                    .filter(c => !(activeStudent.enrolledCourses || []).some(ec => ec.courseId === c.id))
                    .map(c => (
                      <option key={c.id} value={c.id}>
                        {c.title} ({c.code})
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  disabled={!selectedCourseToAdd}
                  onClick={handleAssignCourse}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-40 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Enroll Student</span>
                </button>
              </div>
            </div>

            {/* Placement Assistance & Career Controls */}
            <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-emerald-600" />
                  Career &amp; Placement Assistance Authorization
                </span>
                <button
                  type="button"
                  onClick={() => handleTogglePlacement(activeStudent, !activeStudent.placementUnlocked)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs ${
                    activeStudent.placementUnlocked
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-amber-500 text-white hover:bg-amber-600'
                  }`}
                >
                  {activeStudent.placementUnlocked ? 'Lock Placement' : 'Unlock Placement'}
                </button>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                {activeStudent.placementUnlocked 
                  ? `Access unlocked by ${activeStudent.placementUnlockedBy || 'Super Admin'}. Student can view and apply to top corporate job listings.` 
                  : 'Placement portal is currently locked for this student. Click button above to unlock.'}
              </p>
            </div>

            {/* Modal Actions */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setIsViewModalOpen(false);
                  handleOpenEdit(activeStudent);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/50 flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Edit2 className="w-3.5 h-3.5" />
                Edit Student Details
              </button>

              <button
                type="button"
                onClick={() => setIsViewModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. ONBOARD NEW STUDENT MODAL */}
      {/* ========================================================= */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 overscroll-contain">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-5 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-purple-600" />
                <h3 className="font-bold text-base text-slate-900 dark:text-white">Onboard New Student</h3>
              </div>
              <button 
                onClick={() => setIsCreateModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-3">
              {createError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{createError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Student Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: stripDigits(e.target.value) })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Roll / Hall Ticket No *</label>
                  <input
                    type="text"
                    required
                    value={formData.rollNo}
                    onChange={(e) => setFormData({ ...formData, rollNo: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Official Student Email (@gmail.com) *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  {formData.email?.trim() && students.some((s) => String(s.email || '').trim().toLowerCase() === formData.email.trim().toLowerCase()) && (
                    <p className="text-[11px] font-bold text-red-600 mt-1">Email ID is taken.</p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Contact Phone (10 Digits) *</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: onlyDigits(e.target.value, 10) })}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              {/* Student Password Block */}
              <div className="p-3.5 rounded-xl bg-purple-50/60 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800/60">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-purple-600" />
                    Student Password *
                  </label>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, password: generateStudentPassword() })}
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
                    className="w-full pl-9 pr-10 py-2 text-xs font-mono rounded-xl border border-purple-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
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

              {/* College Selection */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Assigned College / Campus *</label>
                <select
                  required
                  value={formData.collegeId}
                  onChange={(e) => setFormData({ ...formData, collegeId: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-semibold"
                >
                  <option value="">Select College / Campus</option>
                  {admins.map(adm => (
                    <option key={adm.collegeId} value={adm.collegeId}>
                      {adm.collegeName} ({adm.collegeCode})
                    </option>
                  ))}
                </select>
              </div>

              {/* Department & Graduation Year */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Department</label>
                  <select
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">Select Department</option>
                    {DEFAULT_DEPARTMENTS.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Graduation Year</label>
                  <select
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">Select Graduation Year</option>
                    {GRADUATION_YEARS.map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Optional Initial Course Enrollment */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Initial Track Enrollment (Optional)</label>
                <select
                  value={formData.initialCourseId}
                  onChange={(e) => setFormData({ ...formData, initialCourseId: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="">No Course (Enroll Later)</option>
                  {courses.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.code}) - {c.isInternship ? 'Internship' : 'Masterclass'}
                    </option>
                  ))}
                </select>
              </div>

              {/* Fee Payment Status Buttons */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col gap-3">
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-white block">Fee Payment Status</span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">Select how this student&apos;s enrollment fee was handled</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { value: 'Paid to CHS', activeClass: 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-500/40', idleClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100' },
                    { value: 'Not Paid', activeClass: 'bg-rose-600 text-white shadow-sm ring-2 ring-rose-500/40', idleClass: 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100' },
                    { value: 'Collected by College', activeClass: 'bg-amber-600 text-white shadow-sm ring-2 ring-amber-500/40', idleClass: 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          paymentStatus: opt.value,
                          feePaid: opt.value === 'Paid to CHS',
                        })
                      }
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                        formData.paymentStatus === opt.value ? opt.activeClass : opt.idleClass
                      }`}
                    >
                      {opt.value}
                    </button>
                  ))}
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
                  {isSubmitting ? 'Onboarding...' : 'Onboard Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. EDIT STUDENT MODAL */}
      {/* ========================================================= */}
      {isEditModalOpen && activeStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-purple-600" />
                <h3 className="font-bold text-base text-slate-900 dark:text-white">Edit Student Record</h3>
              </div>
              <button 
                onClick={() => setIsEditModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Student Record ID</label>
                <input
                  type="text"
                  required
                  value={editFormData.id || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, id: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Student Full Name *</label>
                  <input
                    type="text"
                    required
                    value={editFormData.name}
                    onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Roll / Hall Ticket No *</label>
                  <input
                    type="text"
                    required
                    value={editFormData.rollNo}
                    onChange={(e) => setEditFormData({ ...editFormData, rollNo: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Official Student Email *</label>
                  <input
                    type="email"
                    required
                    value={editFormData.email}
                    onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  {editFormData.email?.trim() && students.some((s) => s.id !== activeStudent?.id && String(s.email || '').trim().toLowerCase() === editFormData.email.trim().toLowerCase()) && (
                    <p className="text-[11px] font-bold text-red-600 mt-1">Email ID is taken.</p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={editFormData.phone}
                    onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              {/* Student Password Block */}
              <div className="p-3.5 rounded-xl bg-purple-50/60 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800/60">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-purple-600" />
                    Student Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setEditFormData({ ...editFormData, password: `Student@${Math.floor(1000 + Math.random() * 9000)}` })}
                    className="text-[10px] text-purple-600 dark:text-purple-400 hover:underline cursor-pointer font-bold"
                  >
                    Generate Password
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showEditPassword ? 'text' : 'password'}
                    value={editFormData.password}
                    onChange={(e) => setEditFormData({ ...editFormData, password: e.target.value })}
                    className="w-full pl-9 pr-10 py-2 text-xs font-mono rounded-xl border border-purple-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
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

              {/* Assigned College */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Assigned College / Campus *</label>
                <select
                  value={editFormData.collegeId}
                  onChange={(e) => setEditFormData({ ...editFormData, collegeId: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-semibold"
                >
                  {admins.map(adm => (
                    <option key={adm.collegeId} value={adm.collegeId}>
                      {adm.collegeName} ({adm.collegeCode})
                    </option>
                  ))}
                </select>
              </div>

              {/* Department & CGPA */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Department</label>
                  <select
                    value={editFormData.department}
                    onChange={(e) => setEditFormData({ ...editFormData, department: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {DEFAULT_DEPARTMENTS.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Cumulative CGPA</label>
                  <input
                    type="text"
                    value={editFormData.cgpa}
                    onChange={(e) => setEditFormData({ ...editFormData, cgpa: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              {/* Academic Year & Semester */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Graduation Year</label>
                  <select
                    value={GRADUATION_YEARS.includes(String(editFormData.year)) ? String(editFormData.year) : '2027'}
                    onChange={(e) => setEditFormData({ ...editFormData, year: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {GRADUATION_YEARS.map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">Semester</label>
                  <select
                    value={editFormData.semester}
                    onChange={(e) => setEditFormData({ ...editFormData, semester: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {DEFAULT_SEMESTERS.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Fee Payment Status */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col gap-2.5">
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-white block">Fee Payment Status</span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">Select how this student&apos;s enrollment fee was handled</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { value: 'Paid to CHS', activeClass: 'bg-emerald-600 text-white shadow-xs', idleClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
                    { value: 'Not Paid', activeClass: 'bg-rose-600 text-white shadow-xs', idleClass: 'bg-rose-50 text-rose-700 border border-rose-200' },
                    { value: 'Collected by College', activeClass: 'bg-amber-600 text-white shadow-xs', idleClass: 'bg-amber-50 text-amber-800 border border-amber-200' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setEditFormData({
                          ...editFormData,
                          paymentStatus: opt.value,
                          feePaid: opt.value === 'Paid to CHS',
                        })
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                        editFormData.paymentStatus === opt.value ? opt.activeClass : opt.idleClass
                      }`}
                    >
                      {opt.value}
                    </button>
                  ))}
                </div>
              </div>

              {/* Placement Status Toggle */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-white block">Career Placement Assistance</span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">Unlock job portal access and verified interview schedules</span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditFormData({ ...editFormData, placementUnlocked: !editFormData.placementUnlocked })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                    editFormData.placementUnlocked 
                      ? 'bg-emerald-600 text-white' 
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {editFormData.placementUnlocked ? 'Unlocked' : 'Locked'}
                </button>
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
    </div>
  );
}
