import React, { useEffect, useState } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';

function AnimatedCounter({ value }) {
  const spring = useSpring(0, { mass: 0.7, stiffness: 60, damping: 14 });
  const display = useTransform(spring, (current) => Math.round(current));
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    spring.set(Number(value) || 0);
  }, [spring, value]);

  useEffect(() => {
    return display.on('change', (latest) => {
      setDisplayValue(latest);
    });
  }, [display]);

  return <>{displayValue}</>;
}

export default function AnimatedStatCard({
  type,
  title,
  value,
  subtitle,
  icon: Icon,
  actionText,
  onAction,
  statusLabel,
  statusValue,
}) {
  // Theme configuration for strictly NON-BLUE colors
  const themeConfig = {
    admins: {
      gradientBg: 'from-purple-500/10 via-purple-500/5 to-transparent',
      borderColor: 'border-purple-200/70 dark:border-purple-800/40',
      badgeBg: 'bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300',
      numGradient: 'from-purple-600 via-violet-600 to-fuchsia-600',
      numGlow: 'rgba(168, 85, 247, 0.35)',
      ringColor: '#a855f7',
      ringColor2: '#c084fc',
      accentText: 'text-purple-600 dark:text-purple-400',
      hoverBorder: 'hover:border-purple-400 dark:hover:border-purple-600',
      actionColor: 'text-purple-600 dark:text-purple-400 hover:text-purple-700',
    },
    students: {
      gradientBg: 'from-teal-500/10 via-teal-500/5 to-transparent',
      borderColor: 'border-teal-200/70 dark:border-teal-800/40',
      badgeBg: 'bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300',
      numGradient: 'from-teal-500 via-emerald-500 to-teal-700',
      numGlow: 'rgba(20, 184, 166, 0.35)',
      ringColor: '#14b8a6',
      ringColor2: '#2dd4bf',
      accentText: 'text-teal-600 dark:text-teal-400',
      hoverBorder: 'hover:border-teal-400 dark:hover:border-teal-600',
      actionColor: 'text-teal-600 dark:text-teal-400 hover:text-teal-700',
    },
    courses: {
      gradientBg: 'from-fuchsia-500/10 via-fuchsia-500/5 to-transparent',
      borderColor: 'border-fuchsia-200/70 dark:border-fuchsia-800/40',
      badgeBg: 'bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-950/70 dark:text-fuchsia-300',
      numGradient: 'from-fuchsia-600 via-pink-600 to-purple-600',
      numGlow: 'rgba(217, 70, 239, 0.35)',
      ringColor: '#d946ef',
      ringColor2: '#f472b6',
      accentText: 'text-fuchsia-600 dark:text-fuchsia-400',
      hoverBorder: 'hover:border-fuchsia-400 dark:hover:border-fuchsia-600',
      actionColor: 'text-fuchsia-600 dark:text-fuchsia-400 hover:text-fuchsia-700',
    },
    trainers: {
      gradientBg: 'from-emerald-500/10 via-emerald-500/5 to-transparent',
      borderColor: 'border-emerald-200/70 dark:border-emerald-800/40',
      badgeBg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
      numGradient: 'from-emerald-600 via-teal-600 to-amber-600',
      numGlow: 'rgba(16, 185, 129, 0.35)',
      ringColor: '#10b981',
      ringColor2: '#34d399',
      accentText: 'text-emerald-600 dark:text-emerald-400',
      hoverBorder: 'hover:border-emerald-400 dark:hover:border-emerald-600',
      actionColor: 'text-emerald-700 dark:text-emerald-400 hover:text-emerald-800',
    },
  };

  const theme = themeConfig[type] || themeConfig.admins;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      className={`group relative bg-white dark:bg-slate-900 rounded-2xl border ${theme.borderColor} ${theme.hoverBorder} shadow-xs hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col justify-between`}
    >
      {/* Ambient gradient top backdrop */}
      <div className={`absolute top-0 inset-x-0 h-36 bg-gradient-to-b ${theme.gradientBg} pointer-events-none`} />

      {/* Header Info Row */}
      <div className="relative p-5 pb-2 flex items-center justify-between">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          {title}
        </span>
        <div className={`w-8 h-8 rounded-xl ${theme.badgeBg} flex items-center justify-center shadow-xs transition-transform group-hover:scale-110 duration-200`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>

      {/* Centerpiece: Animated Graphic Design Number */}
      <div className="relative py-3 px-5 flex items-center justify-center min-h-[140px] select-none">
        {/* Animated SVG Backdrop tailored per category */}
        <div className="absolute inset-0 flex items-center justify-center overflow-hidden pointer-events-none">
          {type === 'admins' && (
            <svg className="w-48 h-48 opacity-25 dark:opacity-30" viewBox="0 0 200 200">
              {/* Outer rotating dashed tech circle */}
              <motion.circle
                cx="100"
                cy="100"
                r="70"
                fill="none"
                stroke={theme.ringColor}
                strokeWidth="1.5"
                strokeDasharray="8 6"
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 25, ease: 'linear' }}
                style={{ transformOrigin: 'center' }}
              />
              {/* Counter-rotating octagon shield */}
              <motion.polygon
                points="100,38 144,56 162,100 144,144 100,162 56,144 38,100 56,56"
                fill="none"
                stroke={theme.ringColor2}
                strokeWidth="1.2"
                strokeDasharray="4 4"
                animate={{ rotate: -360 }}
                transition={{ repeat: Infinity, duration: 35, ease: 'linear' }}
                style={{ transformOrigin: 'center' }}
              />
              {/* Pulsing inner diamond */}
              <motion.polygon
                points="100,48 152,100 100,152 48,100"
                fill="none"
                stroke={theme.ringColor}
                strokeWidth="0.8"
                animate={{ scale: [0.95, 1.05, 0.95] }}
                transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
                style={{ transformOrigin: 'center' }}
              />
            </svg>
          )}

          {type === 'students' && (
            <svg className="w-48 h-48 opacity-25 dark:opacity-30" viewBox="0 0 200 200">
              {/* Expanding pulse radar wave 1 */}
              <motion.circle
                cx="100"
                cy="100"
                r="45"
                fill="none"
                stroke={theme.ringColor}
                strokeWidth="1.5"
                animate={{ r: [45, 75, 45], opacity: [0.3, 0.7, 0.3] }}
                transition={{ repeat: Infinity, duration: 3.5, ease: 'easeInOut' }}
              />
              {/* Expanding pulse wave 2 */}
              <motion.circle
                cx="100"
                cy="100"
                r="65"
                fill="none"
                stroke={theme.ringColor2}
                strokeWidth="1.2"
                strokeDasharray="6 6"
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 30, ease: 'linear' }}
                style={{ transformOrigin: 'center' }}
              />
              {/* Orbiting student connection nodes */}
              <motion.g
                animate={{ rotate: -360 }}
                transition={{ repeat: Infinity, duration: 18, ease: 'linear' }}
                style={{ transformOrigin: 'center' }}
              >
                <circle cx="100" cy="32" r="4.5" fill={theme.ringColor} />
                <circle cx="168" cy="100" r="3.5" fill={theme.ringColor2} />
                <circle cx="45" cy="135" r="4" fill={theme.ringColor} />
              </motion.g>
            </svg>
          )}

          {type === 'courses' && (
            <svg className="w-48 h-48 opacity-25 dark:opacity-30" viewBox="0 0 200 200">
              {/* Geometric hexagon grid */}
              <motion.polygon
                points="100,32 159,66 159,134 100,168 41,134 41,66"
                fill="none"
                stroke={theme.ringColor}
                strokeWidth="1.8"
                strokeDasharray="10 5"
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 30, ease: 'linear' }}
                style={{ transformOrigin: 'center' }}
              />
              <motion.polygon
                points="100,48 145,74 145,126 100,152 55,126 55,74"
                fill="none"
                stroke={theme.ringColor2}
                strokeWidth="1.2"
                animate={{ rotate: -360 }}
                transition={{ repeat: Infinity, duration: 22, ease: 'linear' }}
                style={{ transformOrigin: 'center' }}
              />
              {/* Star sparkles */}
              <motion.circle
                cx="100"
                cy="25"
                r="3"
                fill={theme.ringColor}
                animate={{ opacity: [0.2, 1, 0.2] }}
                transition={{ repeat: Infinity, duration: 2 }}
              />
              <motion.circle
                cx="175"
                cy="100"
                r="3.5"
                fill={theme.ringColor2}
                animate={{ opacity: [1, 0.2, 1] }}
                transition={{ repeat: Infinity, duration: 2.4 }}
              />
            </svg>
          )}

          {type === 'trainers' && (
            <svg className="w-48 h-48 opacity-25 dark:opacity-30" viewBox="0 0 200 200">
              {/* Compass starburst rays */}
              <motion.g
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 28, ease: 'linear' }}
                style={{ transformOrigin: 'center' }}
              >
                <line x1="100" y1="20" x2="100" y2="180" stroke={theme.ringColor} strokeWidth="1" strokeDasharray="3 3" />
                <line x1="20" y1="100" x2="180" y2="100" stroke={theme.ringColor} strokeWidth="1" strokeDasharray="3 3" />
                <line x1="43" y1="43" x2="157" y2="157" stroke={theme.ringColor2} strokeWidth="1" strokeDasharray="3 3" />
                <line x1="43" y1="157" x2="157" y2="43" stroke={theme.ringColor2} strokeWidth="1" strokeDasharray="3 3" />
                <circle cx="100" cy="100" r="70" fill="none" stroke={theme.ringColor} strokeWidth="1.5" strokeDasharray="6 4" />
              </motion.g>
              {/* Pulsing inner ring */}
              <motion.circle
                cx="100"
                cy="100"
                r="52"
                fill="none"
                stroke={theme.ringColor2}
                strokeWidth="1.2"
                animate={{ scale: [0.95, 1.05, 0.95] }}
                transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
                style={{ transformOrigin: 'center' }}
              />
            </svg>
          )}
        </div>

        {/* The Graphic Number Emblem */}
        <motion.div
          whileHover={{ scale: 1.08, rotate: [0, -1, 1, 0] }}
          transition={{ duration: 0.3 }}
          className="relative flex items-center justify-center"
        >
          {/* Radiant Soft Glow Disc */}
          <div
            className="absolute w-24 h-24 rounded-full blur-xl pointer-events-none opacity-40 dark:opacity-60"
            style={{ backgroundColor: theme.numGlow }}
          />

          {/* Stylized Animated Number Graphic */}
          <div className="relative flex items-center justify-center">
            <span
              className={`text-6xl sm:text-7xl font-black tracking-tighter bg-gradient-to-br ${theme.numGradient} bg-clip-text text-transparent drop-shadow-sm font-sans`}
              style={{
                filter: `drop-shadow(0 4px 14px ${theme.numGlow})`,
              }}
            >
              <AnimatedCounter value={value} />
            </span>
          </div>
        </motion.div>
      </div>

      {/* Sublabel & Action Footer */}
      <div className="relative p-5 pt-1 space-y-3">
        <div>
          <p className={`text-xs ${theme.accentText} font-bold tracking-wide`}>
            {subtitle}
          </p>
        </div>

        <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px]">
          {actionText ? (
            <button
              onClick={onAction}
              className={`${theme.actionColor} font-bold hover:underline flex items-center gap-1 cursor-pointer transition-colors`}
            >
              {actionText}
            </button>
          ) : (
            <span className="text-slate-400 dark:text-slate-500 font-medium">
              {statusLabel}
            </span>
          )}

          {statusValue && (
            <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/50 px-2 py-0.5 rounded-md">
              {statusValue}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
