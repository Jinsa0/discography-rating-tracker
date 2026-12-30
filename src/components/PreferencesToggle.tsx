import { Moon, Sun } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { Tooltip } from './Tooltip';

export function PreferencesToggle() {
  const { lang, theme, setLang, toggleTheme, t } = usePreferences();

  return (
    <div className="inline-flex items-center p-0.5 rounded-xl bg-[#13151c] border border-white/[0.08] shrink-0">
      <Tooltip content={lang === 'uk' ? 'Switch language to EN' : 'Змінити мову на UA'} position="bottom">
        <button
          type="button"
          onClick={() => setLang(lang === 'uk' ? 'en' : 'uk')}
          aria-label={lang === 'uk' ? 'Switch language to EN' : 'Змінити мову на UA'}
          className="h-7 px-2 rounded-lg text-[11px] font-bold uppercase text-[#d1d5db] hover:text-[#f3efe6] hover:bg-white/10 transition-colors cursor-pointer"
        >
          {lang === 'uk' ? 'UA' : 'EN'}
        </button>
      </Tooltip>

      <div className="w-px h-3.5 bg-white/10" aria-hidden="true" />

      <Tooltip
        content={theme === 'dark' ? t.switchToLight : t.switchToDark}
        position="bottom"
        align="end"
      >
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? t.switchToLight : t.switchToDark}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#e09f5a] hover:bg-white/10 transition-colors cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>
      </Tooltip>
    </div>
  );
}
