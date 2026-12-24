import React, { useState } from 'react';
import { 
  Lock, 
  Unlock, 
  ShieldCheck, 
  Search, 
  Sparkles, 
  Building2, 
  GraduationCap, 
  KeyRound, 
  AlertCircle,
  Clock,
  CheckCircle2,
  Filter
} from 'lucide-react';
import { togglePlacementUnlock } from '../utils/api';

export default function PlacementBlockTab({ students, onRefresh }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [toastMessage, setToastMessage] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  const studentList = students || [];

  const filteredStudents = studentList.filter(st => {
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch = !query || (
      st.name?.toLowerCase().includes(query) ||
      st.rollNo?.toLowerCase().includes(query) ||
      st.email?.toLowerCase().includes(query) ||
      st.collegeName?.toLowerCase().includes(query)
    );

    if (statusFilter === 'Unlocked') return matchesSearch && st.placementUnlocked;
    if (statusFilter === 'Locked') return matchesSearch && !st.placementUnlocked && !st.placementUnlockRequested;
    if (statusFilter === 'Requested') return matchesSearch && !st.placementUnlocked && st.placementUnlockRequested;
    return matchesSearch;
  });

  const handleToggle = async (student, shouldUnlock) => {
    setProcessingId(student.id);
    try {
      const res = await togglePlacementUnlock(student.id, shouldUnlock, 'Super Admin');
      if (res?.success) {
        setToastMessage(`Placement Assistance ${shouldUnlock ? 'Unlocked' : 'Locked'} for ${student.name} by Super Admin!`);
        if (onRefresh) onRefresh();
        setTimeout(() => setToastMessage(null), 4000);
      } else {
        alert(res?.message || 'Error updating placement status');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to update placement authorization');
    } finally {
      setProcessingId(null);
    }
  };

  const unlockedCount = studentList.filter(s => s.placementUnlocked).length;
  const requestedCount = studentList.filter(s => !s.placementUnlocked && s.placementUnlockRequested).length;
  const lockedCount = studentList.filter(s => !s.placementUnlocked && !s.placementUnlockRequested).length;

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 transition-all duration-300">
          <Sparkles className="w-5 h-5 text-purple-400" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200 dark:border-purple-800 flex items-center gap-1">
              <Lock className="w-3.5 h-3.5 text-purple-700 dark:text-purple-400" />
              National Directorate Placement Oversight
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Placement Assistance Authorization</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Placement assistance AI tools are locked by default. Super Admin and College Admins hold executive authority to unlock or lock access for individual students.
          </p>
        </div>

        {/* Stats Badges */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-center">
            <span className="text-xs font-bold text-amber-800 dark:text-amber-300 block">{requestedCount}</span>
            <span className="text-[10px] text-amber-700 dark:text-amber-400 font-semibold uppercase">Pending Requests</span>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-center">
            <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 block">{unlockedCount}</span>
            <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold uppercase">Unlocked</span>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">{lockedCount}</span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase">Locked</span>
          </div>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search students by name, roll no, college..."
            className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 transition-all"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto">
          {['All', 'Requested', 'Unlocked', 'Locked'].map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {st === 'All' ? 'All Students' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Students Placement Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-bold uppercase border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3.5">Roll Number</th>
                <th className="px-4 py-3.5">Student Details</th>
                <th className="px-4 py-3.5">Affiliated College</th>
                <th className="px-4 py-3.5">Department</th>
                <th className="px-4 py-3.5">Placement Status</th>
                <th className="px-4 py-3.5 text-right">Directorate Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-slate-400 dark:text-slate-500">
                    No students found matching your search.
                  </td>
                </tr>
              ) : (
                filteredStudents.map(student => {
                  const isProcessing = processingId === student.id;
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="px-4 py-3.5 font-mono font-bold text-slate-900 dark:text-white">{student.rollNo}</td>
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-slate-900 dark:text-white text-xs">{student.name}</p>
                        <p className="text-[11px] text-slate-400 dark:text-slate-500 font-mono truncate max-w-[200px]">{student.email}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-800 dark:text-slate-200">{student.collegeName}</p>
                        <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500">{student.collegeCode}</span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 dark:text-slate-400">{student.department}</td>
                      <td className="px-4 py-3.5">
                        {student.placementUnlocked ? (
                          <div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              Unlocked
                            </span>
                            {student.placementUnlockedBy && (
                              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">by {student.placementUnlockedBy}</p>
                            )}
                          </div>
                        ) : student.placementUnlockRequested ? (
                          <div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800/60 animate-pulse">
                              <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                              Unlock Requested
                            </span>
                            <p className="text-[10px] text-amber-600 dark:text-amber-400 mt-0.5">Awaiting Authorization</p>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                            <Lock className="w-3 h-3 text-slate-400" />
                            Locked
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {student.placementUnlocked ? (
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() => handleToggle(student, false)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 transition-all cursor-pointer disabled:opacity-50"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            Lock Access
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() => handleToggle(student, true)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-white shadow-xs transition-all cursor-pointer disabled:opacity-50 ${
                              student.placementUnlockRequested
                                ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                                : 'bg-purple-600 hover:bg-purple-700 shadow-purple-600/20'
                            }`}
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            {student.placementUnlockRequested ? 'Approve & Unlock' : 'Unlock Placement'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
