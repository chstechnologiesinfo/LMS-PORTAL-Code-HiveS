import React from 'react';
import { motion } from 'framer-motion';
import { 
  Building2, 
  Users, 
  BookOpen, 
  GraduationCap, 
  ShieldCheck, 
  Award, 
  ArrowRight,
  CreditCard,
  TrendingUp,
  DollarSign
} from 'lucide-react';
import AnimatedStatCard from './AnimatedStatCard';

const CURRENT_MONTH_LABEL = new Date().toLocaleString('en-US', { month: 'short', year: 'numeric' });
const DEFAULT_REVENUE_HISTORY = [
  { month: CURRENT_MONTH_LABEL, revenue: 0, profit: 0 }
];

const PROGRAM_COLORS = ['bg-purple-600', 'bg-teal-600', 'bg-emerald-600', 'bg-amber-500'];

export default function DashboardTab({ 
  dashboardData, 
  onGoToStudents,
  onGoToPlacements,
  onGoToCertifications, 
  onGoToPayments,
  onGoToCertCourses,
  onGoToInternshipCourses
}) {
  const metrics = dashboardData?.metrics || {};
  const collegeBreakdown = dashboardData?.collegeBreakdown || [];
  const financials = dashboardData?.financials || {};
  const revenueHistory = financials.monthlyRevenueHistory?.length 
    ? financials.monthlyRevenueHistory 
    : DEFAULT_REVENUE_HISTORY;

  const maxMonthlyRev = Math.max(...revenueHistory.map(r => r.revenue || 0), 10000);

  const programRevenueMap = financials.programRevenue || {};
  const totalProgRev = Object.values(programRevenueMap).reduce((sum, v) => sum + (Number(v) || 0), 0);
  const programEntries = Object.entries(programRevenueMap);
  const programContributions = programEntries.length > 0 && totalProgRev > 0
    ? programEntries.slice(0, 4).map(([name, rev], idx) => ({
        name,
        percentage: Math.round(((Number(rev) || 0) / totalProgRev) * 100),
        color: PROGRAM_COLORS[idx % PROGRAM_COLORS.length]
      }))
    : [
        { name: 'AI & Machine Learning Internship', percentage: 0, color: 'bg-purple-600' },
        { name: 'Full-Stack & Cloud Architecture', percentage: 0, color: 'bg-teal-600' },
        { name: 'Cloud DevOps & Automation', percentage: 0, color: 'bg-emerald-600' },
        { name: 'Cybersecurity & Threat Intel', percentage: 0, color: 'bg-amber-500' }
      ];

  return (
    <div className="space-y-6">
      {/* 4 Core Stat Cards with Animated Graphic Designs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Metric 1: Total Students Enrolled (Primary CRUD) */}
        <AnimatedStatCard
          type="students"
          title="Total Enrolled Students"
          value={metrics.totalStudents || 0}
          subtitle="Full Student Records & CRUD"
          icon={Users}
          actionText="Students Directory (CRUD) →"
          onAction={onGoToStudents}
          statusLabel="Verified Credentials"
          statusValue="100% Active"
        />

        {/* Metric 2: No of Courses Offered */}
        <AnimatedStatCard
          type="courses"
          title="Courses & Internships"
          value={metrics.totalCourses || 0}
          subtitle="Industry Capstone Programs"
          icon={BookOpen}
          actionText="Certification & Internship Pricing →"
          onAction={onGoToCertCourses || onGoToPayments}
        />

        {/* Metric 3: Placement Controls */}
        <AnimatedStatCard
          type="admins"
          title="Placement Controls"
          value={metrics.unlockedPlacementsCount ?? metrics.totalStudents ?? 0}
          subtitle="Student Placement Access"
          icon={ShieldCheck}
          actionText="Manage Placement Locks →"
          onAction={onGoToPlacements}
        />

        {/* Metric 4: Certifications */}
        <AnimatedStatCard
          type="trainers"
          title="Pending Certifications"
          value={metrics.pendingCertifications || 0}
          subtitle="Escalated & Issued Certificates"
          icon={Award}
          actionText="Certification Block →"
          onAction={onGoToCertifications}
        />
      </div>
    

      {/* Section 2: PAYMENT & REVENUE PERFORMANCE GRAPHS */}
      <motion.div 
        className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        initial={{ opacity: 0, y: 35 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Monthly Revenue & Expense Performance Bar Chart (8 cols) */}
        <motion.div 
          className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Monthly Revenue & Profit Growth</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Gross revenue vs net operating margin trajectory.</p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                <span className="w-3 h-3 rounded bg-purple-600"></span> Gross Revenue
              </span>
              <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                <span className="w-3 h-3 rounded bg-emerald-500"></span> Net Profit
              </span>
            </div>
          </div>

          {/* SVG Bar Chart Visualization */}
          <div className="pt-6">
            <div className="grid grid-cols-6 gap-3 sm:gap-6 h-56 items-end pb-4 border-b border-slate-200 dark:border-slate-800">
              {revenueHistory.map((item, index) => {
                const revHeight = Math.max(10, Math.round((item.revenue / maxMonthlyRev) * 100));
                const profHeight = Math.max(8, Math.round((item.profit / maxMonthlyRev) * 100));

                return (
                  <div key={index} className="flex flex-col items-center h-full justify-end group">
                    <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mb-2 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                      ₹{(item.revenue / 100000).toFixed(1)}L
                    </div>
                    <div className="w-full flex items-end justify-center gap-1.5 h-full">
                      {/* Revenue Bar - Popping up from below */}
                      <motion.div 
                        className="w-1/2 max-w-[28px] bg-gradient-to-t from-purple-700 to-purple-500 rounded-t-lg shadow-xs hover:brightness-110 cursor-pointer"
                        initial={{ height: 0, opacity: 0, scaleY: 0 }}
                        animate={{ height: `${revHeight}%`, opacity: 1, scaleY: 1 }}
                        transition={{ 
                          type: "spring",
                          stiffness: 90,
                          damping: 15,
                          mass: 0.8,
                          delay: index * 0.08
                        }}
                        style={{ transformOrigin: "bottom" }}
                        title={`${item.month} Revenue: ₹${item.revenue.toLocaleString()}`}
                      />
                      {/* Profit Bar - Popping up from below */}
                      <motion.div 
                        className="w-1/2 max-w-[28px] bg-gradient-to-t from-emerald-600 to-emerald-400 rounded-t-lg shadow-xs hover:brightness-110 cursor-pointer"
                        initial={{ height: 0, opacity: 0, scaleY: 0 }}
                        animate={{ height: `${profHeight}%`, opacity: 1, scaleY: 1 }}
                        transition={{ 
                          type: "spring",
                          stiffness: 90,
                          damping: 15,
                          mass: 0.8,
                          delay: index * 0.08 + 0.05
                        }}
                        style={{ transformOrigin: "bottom" }}
                        title={`${item.month} Profit: ₹${item.profit.toLocaleString()}`}
                      />
                    </div>
                    <motion.span 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.06 + 0.25 }}
                      className="text-[10px] font-bold text-slate-600 dark:text-slate-400 mt-2 font-mono truncate w-full text-center"
                    >
                      {item.month.split(' ')[0]}
                    </motion.span>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Current Monthly Run-rate: <strong className="text-slate-900 dark:text-white font-mono">₹{(revenueHistory[revenueHistory.length - 1]?.revenue ?? 0).toLocaleString()}</strong></span>
              <button 
                onClick={onGoToPayments}
                className="text-purple-600 dark:text-purple-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
              >
                Payment Block Details →
              </button>
            </div>
          </div>
        </motion.div>

        {/* Revenue Contribution by Program (4 cols) */}
        <motion.div 
          className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-5 flex flex-col justify-between"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
        >
          <div>
            <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Revenue by Program</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Enrollment fee share by technical specialization.</p>
            </div>

            <div className="space-y-4 pt-4">
              {programContributions.map((d, i) => (
                <motion.div 
                  key={i} 
                  className="space-y-1.5"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ 
                    type: "spring",
                    stiffness: 95,
                    damping: 15,
                    delay: 0.15 + i * 0.09 
                  }}
                >
                  <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <span className="truncate">{d.name}</span>
                    <span className="font-mono text-purple-600 dark:text-purple-400 font-bold">{d.percentage}%</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden p-0.5">
                    <motion.div 
                      className={`h-full ${d.color} rounded-full`}
                      initial={{ width: 0, scaleX: 0 }}
                      animate={{ width: `${d.percentage}%`, scaleX: 1 }}
                      transition={{ 
                        type: "spring",
                        stiffness: 75,
                        damping: 14,
                        delay: 0.25 + i * 0.1 
                      }}
                      style={{ transformOrigin: "left" }}
                    />
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={onGoToPayments}
              className="w-full py-2.5 px-4 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/50 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-purple-200 dark:border-purple-800"
            >
              <span>Explore Profit Engine & Course Fees</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      </motion.div>
      <motion.div 
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4"
        initial={{ opacity: 0, y: 35 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Students Enrolled from Each College</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Institutional enrollment breakdown and active participation share.</p>
            </div>
          </div>

          <button
            onClick={onGoToStudents}
            className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:text-purple-800 dark:hover:text-purple-300 flex items-center gap-1 cursor-pointer"
          >
            Manage All Students (CRUD)
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
               {/* Section 2: No of Students Enrolled from Each College */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 font-bold uppercase border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">College Code</th>
                <th className="px-4 py-3">Institution Name</th>
                <th className="px-4 py-3">Assigned Admin</th>
                <th className="px-4 py-3 text-center">Enrolled Students</th>
                <th className="px-4 py-3 text-center">Course Seats Taken</th>
                <th className="px-4 py-3 text-right">Enrollment Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
              {collegeBreakdown.map((col, idx) => {
                const totalAll = metrics.totalStudents || 1;
                const percentage = Math.round((col.studentsCount / totalAll) * 100);
                return (
                  <tr key={col.collegeId} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-4 py-3.5 font-mono font-bold text-slate-900 dark:text-white">{col.collegeCode}</td>
                    <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white">{col.collegeName}</td>
                    <td className="px-4 py-3.5 text-slate-600 dark:text-slate-400">{col.adminName}</td>
                    <td className="px-4 py-3.5 text-center font-bold text-slate-900 dark:text-white">{col.studentsCount}</td>
                    <td className="px-4 py-3.5 text-center font-mono font-semibold text-purple-600 dark:text-purple-400">
                      {col.totalCourseEnrollments} Courses
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <div className="w-20 bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                          <motion.div 
                            className="h-full rounded-full bg-gradient-to-r from-purple-500 to-emerald-500"
                            initial={{ width: 0 }}
                            animate={{ width: `${percentage}%` }}
                            transition={{ duration: 0.7, delay: 0.3 + idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                          />
                        </div>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{percentage}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}
