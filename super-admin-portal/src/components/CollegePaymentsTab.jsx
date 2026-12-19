import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  Users,
  BarChart3,
  Table2
} from 'lucide-react';

export default function CollegePaymentsTab({ admins = [], students = [] }) {
  const [collegeSharePct, setCollegeSharePct] = useState(20);
  const [programRates, setProgramRates] = useState({
    p1: 3000,
    p2: 5000,
    p3: 8000,
  });

  // Per-college overrides for Intern Program 1, 2, 3 (Paid / Unpaid counts) and College Share
  const [programEntries, setProgramEntries] = useState({});

  const updateProgramCount = (collegeId, field, value) => {
    const num = Math.max(0, Number(value) || 0);
    setProgramEntries((prev) => ({
      ...prev,
      [collegeId]: {
        ...(prev[collegeId] || {}),
        [field]: num,
      },
    }));
  };

  const collegeRows = useMemo(() => {
    const map = new Map();

    (admins || []).forEach((adm) => {
      const key = adm.collegeId || adm.collegeName;
      if (!key) return;
      map.set(key, {
        collegeId: adm.collegeId || key,
        collegeName: adm.collegeName || 'Unnamed College',
        collegeCode: adm.collegeCode || 'COL',
        totalStudents: 0,
        defaultPaid: 0,
        defaultUnpaid: 0,
      });
    });

    (students || []).forEach((st) => {
      const key = st.collegeId || st.collegeName || 'unassigned';
      if (!map.has(key)) {
        map.set(key, {
          collegeId: key,
          collegeName: st.collegeName || 'Unassigned College',
          collegeCode: st.collegeCode || 'COL',
          totalStudents: 0,
          defaultPaid: 0,
          defaultUnpaid: 0,
        });
      }
      const entry = map.get(key);
      entry.totalStudents += 1;
      const hasCourses = (st.enrolledCourses || []).length > 0;
      if (st.feePaid || hasCourses) {
        entry.defaultPaid += 1;
      } else {
        entry.defaultUnpaid += 1;
      }
    });

    return Array.from(map.values()).map((col) => {
      const custom = programEntries[col.collegeId] || {};
      const p1Paid = custom.p1Paid !== undefined ? custom.p1Paid : col.defaultPaid;
      const p1Unpaid = custom.p1Unpaid !== undefined ? custom.p1Unpaid : col.defaultUnpaid;
      const p2Paid = custom.p2Paid !== undefined ? custom.p2Paid : 0;
      const p2Unpaid = custom.p2Unpaid !== undefined ? custom.p2Unpaid : 0;
      const p3Paid = custom.p3Paid !== undefined ? custom.p3Paid : 0;
      const p3Unpaid = custom.p3Unpaid !== undefined ? custom.p3Unpaid : 0;

      const p1PaidAmt = p1Paid * programRates.p1;
      const p1UnpaidAmt = p1Unpaid * programRates.p1;
      const p2PaidAmt = p2Paid * programRates.p2;
      const p2UnpaidAmt = p2Unpaid * programRates.p2;
      const p3PaidAmt = p3Paid * programRates.p3;
      const p3UnpaidAmt = p3Unpaid * programRates.p3;

      const totalPaidAmount = p1PaidAmt + p2PaidAmt + p3PaidAmt;
      const totalUnpaidAmount = p1UnpaidAmt + p2UnpaidAmt + p3UnpaidAmt;
      const collegeShare = Math.round(totalPaidAmount * (collegeSharePct / 100));
      const remainingBalance = totalPaidAmount - collegeShare;

      return {
        ...col,
        p1Paid,
        p1Unpaid,
        p2Paid,
        p2Unpaid,
        p3Paid,
        p3Unpaid,
        p1PaidAmt,
        p1UnpaidAmt,
        p2PaidAmt,
        p2UnpaidAmt,
        p3PaidAmt,
        p3UnpaidAmt,
        totalPaidAmount,
        totalUnpaidAmount,
        collegeShare,
        remainingBalance,
      };
    });
  }, [admins, students, programEntries, programRates, collegeSharePct]);

  const totals = useMemo(() => {
    return collegeRows.reduce(
      (acc, r) => ({
        totalStudents: acc.totalStudents + r.totalStudents,
        p1Paid: acc.p1Paid + r.p1Paid,
        p1Unpaid: acc.p1Unpaid + r.p1Unpaid,
        p2Paid: acc.p2Paid + r.p2Paid,
        p2Unpaid: acc.p2Unpaid + r.p2Unpaid,
        p3Paid: acc.p3Paid + r.p3Paid,
        p3Unpaid: acc.p3Unpaid + r.p3Unpaid,
        totalPaidAmount: acc.totalPaidAmount + r.totalPaidAmount,
        totalUnpaidAmount: acc.totalUnpaidAmount + r.totalUnpaidAmount,
        collegeShare: acc.collegeShare + r.collegeShare,
        remainingBalance: acc.remainingBalance + r.remainingBalance,
      }),
      {
        totalStudents: 0,
        p1Paid: 0,
        p1Unpaid: 0,
        p2Paid: 0,
        p2Unpaid: 0,
        p3Paid: 0,
        p3Unpaid: 0,
        totalPaidAmount: 0,
        totalUnpaidAmount: 0,
        collegeShare: 0,
        remainingBalance: 0,
      }
    );
  }, [collegeRows]);

  const maxPayment = Math.max(...collegeRows.map((r) => r.totalPaidAmount), 1);

  return (
    <div className="space-y-6">
      {/* Graph View: College Payments Bar Chart */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              College Payments Graph
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
              <span className="font-bold text-slate-600 dark:text-slate-300">College Share %:</span>
              <input
                type="number"
                min="0"
                max="100"
                value={collegeSharePct}
                onChange={(e) => setCollegeSharePct(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                className="w-14 px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-purple-600 dark:text-purple-400 font-mono font-bold text-center focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
                Remaining Balance ({100 - collegeSharePct}%)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-fuchsia-500 inline-block" />
                College Share ({collegeSharePct}%)
              </span>
            </div>
          </div>
        </div>

        {collegeRows.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
            No colleges registered yet. Add colleges in Assigned Colleges to view payment analytics.
          </div>
        ) : (
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-1 gap-4">
              {collegeRows.map((col, idx) => {
                const balWidthPct = col.totalPaidAmount > 0 ? Math.round((col.remainingBalance / maxPayment) * 100) : 0;
                const shareWidthPct = col.totalPaidAmount > 0 ? Math.round((col.collegeShare / maxPayment) * 100) : 0;

                return (
                  <motion.div
                    key={col.collegeId}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-purple-600/10 dark:bg-purple-500/20 border border-purple-200 dark:border-purple-700/60 flex items-center justify-center shrink-0">
                          <Building2 className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                        </div>
                        <div>
                          <p className="text-xs font-black text-slate-900 dark:text-white">{col.collegeName}</p>
                          <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                            {col.collegeCode} • {col.totalStudents} {col.totalStudents === 1 ? 'Student' : 'Students'} Enrolled
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-xs font-mono font-bold">
                        <span className="text-purple-600 dark:text-purple-300">
                          Paid: ₹{col.totalPaidAmount.toLocaleString()}
                        </span>
                        <span className="text-fuchsia-600 dark:text-fuchsia-400">
                          Share: ₹{col.collegeShare.toLocaleString()}
                        </span>
                        <span className="text-emerald-600 dark:text-emerald-400">
                          Remaining: ₹{col.remainingBalance.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="h-3.5 w-full bg-slate-200/80 dark:bg-slate-900 rounded-full overflow-hidden flex">
                      <div
                        className="h-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${balWidthPct}%` }}
                        title={`Remaining Balance: ₹${col.remainingBalance.toLocaleString()}`}
                      />
                      <div
                        className="h-full bg-fuchsia-500 transition-all duration-500"
                        style={{ width: `${shareWidthPct}%` }}
                        title={`College Share: ₹${col.collegeShare.toLocaleString()}`}
                      />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Data View Format (Table) - White Theme */}
      <div className="bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Table2 className="w-4 h-4 text-slate-700" />
            <h2 className="text-base font-black text-slate-900">
              College Payments Data View
            </h2>
          </div>

          {/* Program Fee Rates */}
          <div className="flex flex-wrap items-center gap-2.5 text-[11px]">
            <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
              <span className="font-bold text-slate-600">Intern 1 ₹:</span>
              <input
                type="number"
                min="0"
                step="500"
                value={programRates.p1}
                onChange={(e) => setProgramRates({ ...programRates, p1: Math.max(0, Number(e.target.value) || 0) })}
                className="w-16 bg-transparent font-mono font-bold text-slate-900 text-center focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
              <span className="font-bold text-slate-600">Intern 2 ₹:</span>
              <input
                type="number"
                min="0"
                step="500"
                value={programRates.p2}
                onChange={(e) => setProgramRates({ ...programRates, p2: Math.max(0, Number(e.target.value) || 0) })}
                className="w-16 bg-transparent font-mono font-bold text-slate-900 text-center focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
              <span className="font-bold text-slate-600">Intern 3 ₹:</span>
              <input
                type="number"
                min="0"
                step="500"
                value={programRates.p3}
                onChange={(e) => setProgramRates({ ...programRates, p3: Math.max(0, Number(e.target.value) || 0) })}
                className="w-16 bg-transparent font-mono font-bold text-slate-900 text-center focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto bg-white">
          <table className="w-full text-left text-xs border-collapse bg-white text-slate-800">
            <thead className="bg-slate-50 text-slate-700 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
              <tr>
                <th rowSpan={2} className="px-4 py-3 border-r border-slate-200 text-slate-700">
                  College Name
                </th>
                <th rowSpan={2} className="px-4 py-3 text-center border-r border-slate-200 text-slate-700">
                  No. of Students Enrolled
                </th>
                <th colSpan={2} className="px-3 py-2 text-center border-b border-r border-slate-200 text-slate-800">
                  Intern Program 1
                </th>
                <th colSpan={2} className="px-3 py-2 text-center border-b border-r border-slate-200 text-slate-800">
                  Intern Program 2
                </th>
                <th colSpan={2} className="px-3 py-2 text-center border-b border-r border-slate-200 text-slate-800">
                  Intern Program 3
                </th>
                <th rowSpan={2} className="px-4 py-3 text-right border-r border-slate-200 text-slate-700">
                  College Share ({collegeSharePct}%)
                </th>
                <th rowSpan={2} className="px-4 py-3 text-right text-slate-700">
                  Remaining Balance
                </th>
              </tr>
              <tr className="bg-slate-100/80 text-slate-700">
                <th className="px-2.5 py-2 text-center border-r border-slate-200">Paid</th>
                <th className="px-2.5 py-2 text-center border-r border-slate-200">Unpaid</th>
                <th className="px-2.5 py-2 text-center border-r border-slate-200">Paid</th>
                <th className="px-2.5 py-2 text-center border-r border-slate-200">Unpaid</th>
                <th className="px-2.5 py-2 text-center border-r border-slate-200">Paid</th>
                <th className="px-2.5 py-2 text-center border-r border-slate-200">Unpaid</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-medium text-slate-800 bg-white">
              {collegeRows.map((col) => (
                <tr key={col.collegeId} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3.5 border-r border-slate-200">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                        <Building2 className="w-4 h-4 text-slate-700" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{col.collegeName}</p>
                        <p className="text-[10px] font-mono text-slate-500">{col.collegeCode}</p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 text-center border-r border-slate-200">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-mono font-bold border border-slate-200">
                      <Users className="w-3.5 h-3.5 text-slate-600" />
                      {col.totalStudents}
                    </span>
                  </td>

                  {/* Intern Program 1: Paid & Unpaid */}
                  <td className="px-2.5 py-3 text-center border-r border-slate-200">
                    <input
                      type="number"
                      min="0"
                      value={col.p1Paid}
                      onChange={(e) => updateProgramCount(col.collegeId, 'p1Paid', e.target.value)}
                      className="w-12 px-1 py-0.5 bg-transparent border-0 text-slate-900 font-mono font-bold text-center text-xs focus:outline-none focus:ring-1 focus:ring-slate-300 rounded"
                    />
                    <span className="block text-[10px] font-mono text-slate-500 mt-1">₹{col.p1PaidAmt.toLocaleString()}</span>
                  </td>
                  <td className="px-2.5 py-3 text-center border-r border-slate-200">
                    <input
                      type="number"
                      min="0"
                      value={col.p1Unpaid}
                      onChange={(e) => updateProgramCount(col.collegeId, 'p1Unpaid', e.target.value)}
                      className="w-12 px-1 py-0.5 bg-transparent border-0 text-slate-900 font-mono font-bold text-center text-xs focus:outline-none focus:ring-1 focus:ring-slate-300 rounded"
                    />
                    <span className="block text-[10px] font-mono text-slate-500 mt-1">₹{col.p1UnpaidAmt.toLocaleString()}</span>
                  </td>

                  {/* Intern Program 2: Paid & Unpaid */}
                  <td className="px-2.5 py-3 text-center border-r border-slate-200">
                    <input
                      type="number"
                      min="0"
                      value={col.p2Paid}
                      onChange={(e) => updateProgramCount(col.collegeId, 'p2Paid', e.target.value)}
                      className="w-12 px-1 py-0.5 bg-transparent border-0 text-slate-900 font-mono font-bold text-center text-xs focus:outline-none focus:ring-1 focus:ring-slate-300 rounded"
                    />
                    <span className="block text-[10px] font-mono text-slate-500 mt-1">₹{col.p2PaidAmt.toLocaleString()}</span>
                  </td>
                  <td className="px-2.5 py-3 text-center border-r border-slate-200">
                    <input
                      type="number"
                      min="0"
                      value={col.p2Unpaid}
                      onChange={(e) => updateProgramCount(col.collegeId, 'p2Unpaid', e.target.value)}
                      className="w-12 px-1 py-0.5 bg-transparent border-0 text-slate-900 font-mono font-bold text-center text-xs focus:outline-none focus:ring-1 focus:ring-slate-300 rounded"
                    />
                    <span className="block text-[10px] font-mono text-slate-500 mt-1">₹{col.p2UnpaidAmt.toLocaleString()}</span>
                  </td>

                  {/* Intern Program 3: Paid & Unpaid */}
                  <td className="px-2.5 py-3 text-center border-r border-slate-200">
                    <input
                      type="number"
                      min="0"
                      value={col.p3Paid}
                      onChange={(e) => updateProgramCount(col.collegeId, 'p3Paid', e.target.value)}
                      className="w-12 px-1 py-0.5 bg-transparent border-0 text-slate-900 font-mono font-bold text-center text-xs focus:outline-none focus:ring-1 focus:ring-slate-300 rounded"
                    />
                    <span className="block text-[10px] font-mono text-slate-500 mt-1">₹{col.p3PaidAmt.toLocaleString()}</span>
                  </td>
                  <td className="px-2.5 py-3 text-center border-r border-slate-200">
                    <input
                      type="number"
                      min="0"
                      value={col.p3Unpaid}
                      onChange={(e) => updateProgramCount(col.collegeId, 'p3Unpaid', e.target.value)}
                      className="w-12 px-1 py-0.5 bg-transparent border-0 text-slate-900 font-mono font-bold text-center text-xs focus:outline-none focus:ring-1 focus:ring-slate-300 rounded"
                    />
                    <span className="block text-[10px] font-mono text-slate-500 mt-1">₹{col.p3UnpaidAmt.toLocaleString()}</span>
                  </td>

                  <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-800 border-r border-slate-200">
                    ₹{col.collegeShare.toLocaleString()}
                  </td>

                  <td className="px-4 py-3.5 text-right font-mono font-black text-slate-900">
                    ₹{col.remainingBalance.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-100 border-t border-slate-300 font-black text-xs text-slate-900">
              <tr>
                <td className="px-4 py-3.5 text-slate-900 border-r border-slate-200">
                  Total Remaining Balance &amp; Summary
                </td>
                <td className="px-4 py-3.5 text-center font-mono text-slate-900 border-r border-slate-200">
                  {totals.totalStudents}
                </td>
                <td className="px-2.5 py-3.5 text-center font-mono text-slate-900 border-r border-slate-200">
                  {totals.p1Paid}
                </td>
                <td className="px-2.5 py-3.5 text-center font-mono text-slate-900 border-r border-slate-200">
                  {totals.p1Unpaid}
                </td>
                <td className="px-2.5 py-3.5 text-center font-mono text-slate-900 border-r border-slate-200">
                  {totals.p2Paid}
                </td>
                <td className="px-2.5 py-3.5 text-center font-mono text-slate-900 border-r border-slate-200">
                  {totals.p2Unpaid}
                </td>
                <td className="px-2.5 py-3.5 text-center font-mono text-slate-900 border-r border-slate-200">
                  {totals.p3Paid}
                </td>
                <td className="px-2.5 py-3.5 text-center font-mono text-slate-900 border-r border-slate-200">
                  {totals.p3Unpaid}
                </td>
                <td className="px-4 py-3.5 text-right font-mono text-slate-900 border-r border-slate-200">
                  ₹{totals.collegeShare.toLocaleString()}
                </td>
                <td className="px-4 py-3.5 text-right font-mono text-slate-900 text-sm">
                  ₹{totals.remainingBalance.toLocaleString()}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
