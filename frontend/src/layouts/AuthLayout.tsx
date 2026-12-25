import React from 'react';
import { motion } from 'framer-motion';
import { Flame } from 'lucide-react';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher';
import { useLanguage } from '../context/LanguageContext';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#EDF4DC] via-[#F7F8F5] to-[#F7F8F5] flex flex-col justify-center gap-5 px-4 py-8 sm:px-6 relative">
      <div className="fixed top-4 right-4 z-40">
        <LanguageSwitcher />
      </div>
      <div className="mx-auto w-full max-w-md text-center">
        {/* Glowing wellness orb inspired by Health Timeline */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="mx-auto mb-4 relative w-16 h-16 rounded-full bg-white shadow-lg shadow-lime-500/15 flex items-center justify-center border border-lime-200"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-1 rounded-full border-2 border-dashed border-lime-400/60"
          />
          <Flame className="w-7 h-7 text-amber-500 fill-amber-400/30" />
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 mb-1"
        >
          RisingStar10x
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="font-display text-2xl sm:text-3xl font-extrabold text-[#111315] tracking-tight"
        >
          {title}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="mt-1 text-sm text-slate-500"
        >
          {subtitle}
        </motion.p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="mx-auto w-full max-w-md wellness-card p-6 sm:p-8"
      >
        {children}
      </motion.div>

      <p className="text-center text-xs text-slate-400">
        {t('brand.tagline')}
      </p>
    </div>
  );
}
