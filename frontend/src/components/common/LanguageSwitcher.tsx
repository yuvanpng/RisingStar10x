import { Languages } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface LanguageSwitcherProps {
  className?: string;
}

export function LanguageSwitcher({ className = '' }: LanguageSwitcherProps) {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div
      role="group"
      aria-label={t('common.switchLanguage')}
      className={`inline-flex items-center rounded-full bg-white border border-slate-200/80 p-0.5 shadow-sm ${className}`}
    >
      <span className="pl-2 pr-1 text-slate-400 hidden sm:inline-flex" aria-hidden="true">
        <Languages className="w-3.5 h-3.5" />
      </span>
      <button
        type="button"
        onClick={() => setLanguage('en')}
        aria-pressed={language === 'en'}
        className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
          language === 'en'
            ? 'bg-[#111315] text-white shadow-sm'
            : 'text-slate-600 hover:text-[#111315]'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage('ta')}
        aria-pressed={language === 'ta'}
        className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
          language === 'ta'
            ? 'bg-[#111315] text-white shadow-sm'
            : 'text-slate-600 hover:text-[#111315]'
        }`}
      >
        தமிழ்
      </button>
    </div>
  );
}
