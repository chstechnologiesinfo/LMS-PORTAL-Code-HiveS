import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  CreditCard, 
  TrendingUp, 
  DollarSign, 
  Check, 
  Calculator, 
  Sparkles, 
  Users, 
  Building2, 
  Layers, 
  PieChart, 
  ArrowUpRight, 
  X,
  Wallet
} from 'lucide-react';
import { payTrainerSalary } from '../utils/api';

export default function PaymentBlockTab({ paymentData, admins = [], students = [], courses = [], onRefresh }) {
  const [payingTrainerId, setPayingTrainerId] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // Profit Calculator State (Interactive Simulator)
  const [simEnrollments, setSimEnrollments] = useState(600);
  const [simAvgPrice, setSimAvgPrice] = useState(7999);
  const [simTrainerSalaries, setSimTrainerSalaries] = useState(350000);
  const [simOverhead, setSimOverhead] = useState(80000);
  const [collegeSharePct, setCollegeSharePct] = useState(20);

  const trainers = paymentData?.trainers || [];
  const financials = paymentData?.financials || {};
  const summary = paymentData?.summary || {};
  const revenueHistory = financials?.monthlyRevenueHistory || [];

  // Profit Calculator Derived Numbers
  const simGrossRevenue = simEnrollments * simAvgPrice;
  const simTotalExpenses = simTrainerSalaries + simOverhead;
  const simNetProfit = simGrossRevenue - simTotalExpenses;
  const simMargin = simGrossRevenue > 0 ? ((simNetProfit / simGrossRevenue) * 100).toFixed(1) : 0;

  // College-wise Student Count, Revenue & College Share Breakdown
  const coursePriceMap = new Map(
    (courses || []).map((c) => [c.id, Number(c.price) || 0])
  );
  const collegeMap = new Map();
  (admins || []).forEach((adm) => {
    const key = adm.collegeId || adm.collegeName;
    if (!key) return;
    collegeMap.set(key, {
      collegeId: adm.collegeId || key,
      collegeName: adm.collegeName || 'Unnamed College',
      collegeCode: adm.collegeCode || 'COL',
      studentCount: 0,
      paidCount: 0,
      actualPayment: 0,
    });
  });
  (students || []).forEach((st) => {
    const key = st.collegeId || st.collegeName || 'unassigned';
    if (!collegeMap.has(key)) {
      collegeMap.set(key, {
        collegeId: key,
        collegeName: st.collegeName || 'Unassigned College',
        collegeCode: st.collegeCode || 'COL',
        studentCount: 0,
        paidCount: 0,
        actualPayment: 0,
      });
    }
    const entry = collegeMap.get(key);
    entry.studentCount += 1;
    const courseFees = (st.enrolledCourses || []).reduce((sum, ec) => {
      const fee = Number(ec.price ?? ec.amountPaid ?? coursePriceMap.get(ec.courseId) ?? 0);
      return sum + (Number.isFinite(fee) ? fee : 0);
    }, 0);
    const isPaid = Boolean(st.feePaid) || courseFees > 0;
    if (isPaid) {
      entry.paidCount += 1;
      entry.actualPayment += courseFees > 0 ? courseFees : simAvgPrice;
    }
  });
  const collegeBreakdown = Array.from(collegeMap.values()).map((col) => {
    const collegeRevenue = col.actualPayment;
    const collegeShare = Math.round(collegeRevenue * (collegeSharePct / 100));
    const netRevenue = collegeRevenue - collegeShare;
    return {
      ...col,
      collegeRevenue,
      collegeShare,
      netRevenue,
    };
  });
  const totalCollegeStudents = collegeBreakdown.reduce((sum, c) => sum + c.studentCount, 0);
  const totalPaidStudents = collegeBreakdown.reduce((sum, c) => sum + c.paidCount, 0);
  const totalCollegeRevenue = collegeBreakdown.reduce((sum, c) => sum + c.collegeRevenue, 0);
  const totalCollegeShare = collegeBreakdown.reduce((sum, c) => sum + c.collegeShare, 0);
  const totalCollegeNet = collegeBreakdown.reduce((sum, c) => sum + c.netRevenue, 0);

  const handlePayTrainer = async (trainer) => {
    const amount = trainer.pendingSalary || 25000;
    setPayingTrainerId(trainer.id);
    try {
      const res = await payTrainerSalary(trainer.id, amount);
      if (res?.success) {
        setToastMessage(res.message || `Salary of ₹${amount.toLocaleString()} paid to ${trainer.name}!`);
        if (onRefresh) onRefresh();
        setTimeout(() => setToastMessage(null), 4000);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to disburse salary');
    } finally {
      setPayingTrainerId(null);
    }
  };

  // Find max revenue in history for proportional SVG bar heights
  const maxMonthlyRev = Math.max(...revenueHistory.map(m => m.revenue || 0), 10000);

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700">
          <Sparkles className="w-5 h-5 text-emerald-400" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50 flex items-center gap-1">
              <CreditCard className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Financial Oversight & Revenue Engine
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Payment Structures & Profit Engine</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Analyze institutional course payments, modify curriculum pricing, monitor trainer payroll, and simulate profit margins.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-slate-900 dark:bg-slate-800 text-white px-4 py-2.5 rounded-xl shadow-sm border border-slate-800 dark:border-slate-700">
          <TrendingUp className="w-5 h-5 text-emerald-400" />
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Estimated Gross Revenue</p>
            <p className="text-sm font-black text-emerald-400 font-mono">
              ₹{(summary.totalGrossRevenue ?? 0).toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* 4 Financial Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Total Course Fees Collected</span>
          <p className="text-2xl font-black text-slate-900 dark:text-white font-mono">
            ₹{(summary.totalGrossRevenue ?? 0).toLocaleString()}
          </p>
          <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
            <ArrowUpRight className="w-3.5 h-3.5" />
            Tracked live from current enrollments
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Trainer Salaries Disbursed</span>
          <p className="text-2xl font-black text-slate-900 dark:text-white font-mono">
            ₹{(summary.totalTrainerSalaries ?? 0).toLocaleString()}
          </p>
          <p className="text-xs text-purple-600 dark:text-purple-400 font-semibold">
            Live payroll tracking
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Platform & Cloud Overhead</span>
          <p className="text-2xl font-black text-slate-900 dark:text-white font-mono">
            ₹{((summary.overhead ?? 0) + (summary.cloudCost ?? 0)).toLocaleString()} / mo
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">AWS Infrastructure &amp; Cloud Nodes</p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Estimated Net Operating Profit</span>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
            ₹{(summary.netProfit ?? 0).toLocaleString()}
          </p>
          <p className="text-xs text-emerald-700 dark:text-emerald-300 font-bold">
            Profit Margin: {summary.profitMargin ?? '0.0'}%
          </p>
        </div>
      </div>

      {/* SECTION 2: GRAPHS (Monthly Revenue & Profit Growth) */}
      <motion.div 
        className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        initial={{ opacity: 0, y: 35 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Monthly Revenue Chart (8 cols) */}
        <motion.div 
          className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Monthly Revenue & Expense Performance</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Historical performance trends over the last 6 months.</p>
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

          {/* SVG Clean Bar Chart */}
          <div className="pt-6">
            <div className="grid grid-cols-6 gap-3 sm:gap-6 h-56 items-end pb-4 border-b border-slate-200 dark:border-slate-800">
              {revenueHistory.map((item, index) => {
                const revHeight = Math.round((item.revenue / maxMonthlyRev) * 100);
                const profHeight = Math.round((item.profit / maxMonthlyRev) * 100);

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
          </div>
        </motion.div>

        {/* Revenue Contribution Breakdown (4 cols) */}
        <motion.div 
          className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Revenue by Program</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Distribution across skill domains.</p>
          </div>

          <div className="space-y-3.5">
            {[
              { name: 'AI & Machine Learning Internship', percentage: 38, color: 'bg-purple-600' },
              { name: 'Full-Stack & Cloud Internship', percentage: 32, color: 'bg-teal-600' },
              { name: 'Cloud DevOps & Kubernetes', percentage: 16, color: 'bg-emerald-600' },
              { name: 'Cybersecurity & Ethical Hacking', percentage: 14, color: 'bg-amber-500' }
            ].map((d, i) => (
              <motion.div 
                key={i} 
                className="space-y-1"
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
                  <span className="font-mono">{d.percentage}%</span>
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

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Overall Collection Efficiency:</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">99.2% Paid</span>
          </div>
        </motion.div>
      </motion.div>

      {/* SECTION 3: SALARIES TO THE TRAINERS */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Salaries to the Trainers & Payroll</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage base pay, per-batch performance compensation, and disburse pending salaries.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-bold uppercase border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">Trainer Name</th>
                <th className="px-4 py-3">Domain / Specialization</th>
                <th className="px-4 py-3">Base Salary (₹)</th>
                <th className="px-4 py-3">Rate / Batch (₹)</th>
                <th className="px-4 py-3 text-center">Active Batches</th>
                <th className="px-4 py-3">Total Paid (₹)</th>
                <th className="px-4 py-3">Pending Salary (₹)</th>
                <th className="px-4 py-3 text-right">Payroll Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium text-slate-700 dark:text-slate-300">
              {trainers.map(trn => (
                <tr key={trn.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white">{trn.name}</td>
                  <td className="px-4 py-3.5 text-purple-600 dark:text-purple-400 font-semibold">{trn.domain}</td>
                  <td className="px-4 py-3.5 font-mono text-slate-800 dark:text-slate-200">₹{trn.baseSalary?.toLocaleString()}</td>
                  <td className="px-4 py-3.5 font-mono text-slate-800 dark:text-slate-200">₹{trn.perBatchRate?.toLocaleString()}</td>
                  <td className="px-4 py-3.5 text-center font-bold text-slate-800 dark:text-slate-200">{trn.activeBatches}</td>
                  <td className="px-4 py-3.5 font-mono text-emerald-700 dark:text-emerald-400 font-bold">
                    ₹{trn.totalPaid?.toLocaleString()}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-amber-700 dark:text-amber-400 font-bold">
                    ₹{trn.pendingSalary?.toLocaleString()}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    {trn.pendingSalary > 0 ? (
                      <button
                        disabled={payingTrainerId === trn.id}
                        onClick={() => handlePayTrainer(trn)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all cursor-pointer disabled:opacity-50"
                      >
                        <Wallet className="w-3.5 h-3.5" />
                        {payingTrainerId === trn.id ? 'Disbursing...' : 'Disburse Pay'}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/50 px-2.5 py-0.5 rounded-full">
                        <Check className="w-3 h-3" />
                        Settled
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 5: PROFIT CALCULATOR (Interactive Simulator) */}
      <div className="bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl space-y-6 border border-purple-900/50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-white/10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/30 flex items-center gap-1">
                <Calculator className="w-3 h-3" />
                Interactive Financial Modeling
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">Super Admin Profit Calculator</h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Simulate student enrollment targets, course pricing elasticity, trainer payroll and calculate instant net platform margin.
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/15 text-center">
            <span className="text-[10px] uppercase font-bold text-purple-200 tracking-wider">Projected Net Margin</span>
            <p className="text-2xl font-black text-emerald-400 font-mono">{simMargin}%</p>
          </div>
        </div>

        {/* Sliders Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300 font-semibold">Total Students:</span>
              <span className="font-bold text-purple-300 font-mono">{simEnrollments} Seats</span>
            </div>
            <input
              type="range"
              min="100"
              max="2000"
              step="50"
              value={simEnrollments}
              onChange={(e) => setSimEnrollments(Number(e.target.value))}
              className="w-full accent-purple-500 cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300 font-semibold">Average Course Fee:</span>
              <span className="font-bold text-emerald-300 font-mono">₹{simAvgPrice.toLocaleString()}</span>
            </div>
            <input
              type="range"
              min="3000"
              max="20000"
              step="500"
              value={simAvgPrice}
              onChange={(e) => setSimAvgPrice(Number(e.target.value))}
              className="w-full accent-emerald-500 cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300 font-semibold">Trainer Payroll:</span>
              <span className="font-bold text-amber-300 font-mono">₹{simTrainerSalaries.toLocaleString()}</span>
            </div>
            <input
              type="range"
              min="100000"
              max="1500000"
              step="25000"
              value={simTrainerSalaries}
              onChange={(e) => setSimTrainerSalaries(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300 font-semibold">College Shares:</span>
              <span className="font-bold text-fuchsia-300 font-mono">₹{simOverhead.toLocaleString()}</span>
            </div>
            <input
              type="range"
              min="20000"
              max="300000"
              step="10000"
              value={simOverhead}
              onChange={(e) => setSimOverhead(Number(e.target.value))}
              className="w-full accent-fuchsia-500 cursor-pointer"
            />
          </div>
        </div>

        {/* Projection Results Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/10">
          <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-1">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Total Projected Revenue</span>
            <p className="text-xl font-black text-white font-mono">₹{simGrossRevenue.toLocaleString()}</p>
            <p className="text-[11px] text-purple-300">{simEnrollments} × ₹{simAvgPrice.toLocaleString()}</p>
          </div>

          <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-1">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Total Projected Expenses</span>
            <p className="text-xl font-black text-rose-300 font-mono">₹{simTotalExpenses.toLocaleString()}</p>
            <p className="text-[11px] text-rose-200">Salaries + Cloud Ops</p>
          </div>

          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-1">
            <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-300">Projected Net Profit</span>
            <p className="text-xl font-black text-emerald-400 font-mono">₹{simNetProfit.toLocaleString()}</p>
            <p className="text-[11px] text-emerald-200">Net Return: {simMargin}% Margin</p>
          </div>
        </div>

        {/* College-Wise Students & Payment Breakdown */}
        <div className="pt-5 border-t border-white/10 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-purple-300" />
                <h3 className="text-sm font-black tracking-tight text-white">College-Wise Students &amp; Payment</h3>
              </div>
              <span className="text-[11px] text-slate-300 font-medium">
                {collegeBreakdown.length} {collegeBreakdown.length === 1 ? 'College' : 'Colleges'} • {totalPaidStudents}/{totalCollegeStudents} Paid Students
              </span>
            </div>

            <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl border border-white/15 text-xs">
              <span className="text-slate-300 font-semibold">College Share %:</span>
              <input
                type="number"
                min="0"
                max="100"
                value={collegeSharePct}
                onChange={(e) => setCollegeSharePct(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                className="w-14 px-2 py-0.5 rounded-lg bg-slate-900/80 border border-white/20 text-fuchsia-300 font-mono font-bold text-center focus:outline-none focus:ring-1 focus:ring-purple-400"
              />
            </div>
          </div>

          {collegeBreakdown.length === 0 ? (
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-300 text-center">
              No colleges registered yet.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-white/10 bg-white/5">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/5 text-slate-300 uppercase text-[10px] font-bold tracking-wider border-b border-white/10">
                  <tr>
                    <th className="px-4 py-3">College Name</th>
                    <th className="px-4 py-3 text-center">No. of Students (Paid / Total)</th>
                    <th className="px-4 py-3 text-right">College Revenue</th>
                    <th className="px-4 py-3 text-right">College Share ({collegeSharePct}%)</th>
                    <th className="px-4 py-3 text-right">Net Platform</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {collegeBreakdown.map((col) => (
                    <tr key={col.collegeId} className="hover:bg-white/5 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-purple-500/20 border border-purple-400/30 flex items-center justify-center shrink-0">
                            <Building2 className="w-4 h-4 text-purple-300" />
                          </div>
                          <div>
                            <p className="font-bold text-white">{col.collegeName}</p>
                            <p className="text-[10px] font-mono text-slate-400">{col.collegeCode}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-500/20 text-purple-200 font-mono font-bold">
                          <Users className="w-3 h-3" />
                          <span>{col.paidCount} / {col.studentCount}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-emerald-300">
                        ₹{col.collegeRevenue.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-fuchsia-300">
                        ₹{col.collegeShare.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-white">
                        ₹{col.netRevenue.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-white/10 border-t border-white/15 font-bold text-xs">
                  <tr>
                    <td className="px-4 py-3 text-purple-200">Total Across Colleges</td>
                    <td className="px-4 py-3 text-center font-mono text-white">{totalPaidStudents} / {totalCollegeStudents}</td>
                    <td className="px-4 py-3 text-right font-mono text-emerald-300">₹{totalCollegeRevenue.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right font-mono text-fuchsia-300">₹{totalCollegeShare.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right font-mono text-white">₹{totalCollegeNet.toLocaleString()}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
