import React, { useState, useEffect } from 'react';
import {
  ReaderSettings,
  ReaderTheme,
  ReaderFont,
  ReaderMaxWidth,
  ViewMode
} from '../types/novel';
import {
  X,
  Settings,
  Layout,
  Type,
  Palette,
  Languages,
  Volume2,
  Minus,
  Plus,
  BookOpen,
  Infinity as InfinityIcon,
  Check,
  ChevronRight,
  ChevronLeft,
  Cloud,
  Scroll,
  Zap,
  Sliders,
  Keyboard,
  ListOrdered
} from 'lucide-react';

interface ReaderSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: ReaderSettings;
  onChange: (settings: ReaderSettings) => void;
  onOpenAISettings?: () => void;
}

export const ReaderSettingsModal: React.FC<ReaderSettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onChange,
  onOpenAISettings
}) => {
  const [view, setView] = useState<'quick' | 'all'>('quick');
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [showVoicePicker, setShowVoicePicker] = useState(false);
  const [showAllShortcuts, setShowAllShortcuts] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setView('quick');
    }
  }, [isOpen]);

  useEffect(() => {
    if ('speechSynthesis' in window) {
      const updateVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        setAvailableVoices(voices);
      };
      updateVoices();
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }, []);

  if (!isOpen) return null;

  const handleResetDefaults = () => {
    onChange({
      theme: 'default',
      fontFamily: 'georgia',
      fontSize: 18,
      lineHeight: 1.8,
      maxWidth: 'medium',
      viewMode: 'english',
      showChineseOnHover: true,
      hideHeaderInReader: false,
      infiniteScrollEnabled: false,
      paragraphComments: false,
      autoUnlock: false,
      autoplayMode: 'scroll',
      scrollSpeedPreset: 'normal',
      readingPaceWpm: 240,
      ttsHighlightMode: 'paragraph',
      ttsRate: 1.0,
      followText: true,
      scrollingBehavior: 'page',
      readingLine: 'middle',
      continueNextChapter: true
    });
  };

  const updateSetting = <K extends keyof ReaderSettings>(key: K, value: ReaderSettings[K]) => {
    onChange({
      ...settings,
      [key]: value
    });
  };

  // Exact 6 themes from KaynScans
  const themes: { id: ReaderTheme; name: string; bg: string; text: string; border: string }[] = [
    { id: 'default', name: 'Default', bg: 'bg-[#0c0d10]', text: 'text-slate-100', border: 'border-white/10' },
    { id: 'dark',    name: 'Dark',    bg: 'bg-[#181a24]', text: 'text-slate-200', border: 'border-[#262838]' },
    { id: 'gray',    name: 'Gray',    bg: 'bg-[#262833]', text: 'text-slate-200', border: 'border-[#373a48]' },
    { id: 'sepia',   name: 'Sepia',   bg: 'bg-[#f4ecd8]', text: 'text-[#38271d]', border: 'border-[#dfc49e]' },
    { id: 'light',   name: 'Light',   bg: 'bg-[#f1f1f3]', text: 'text-[#1a1a1a]', border: 'border-slate-300' },
    { id: 'white',   name: 'White',   bg: 'bg-[#ffffff]', text: 'text-black',     border: 'border-slate-200' }
  ];

  // Exact 9 fonts from KaynScans
  const fonts: { id: ReaderFont; name: string; fontClass: string }[] = [
    { id: 'georgia',      name: 'Georgia',      fontClass: 'font-georgia' },
    { id: 'merriweather', name: 'Merriweather', fontClass: 'font-merriweather' },
    { id: 'lora',         name: 'Lora',         fontClass: 'font-lora' },
    { id: 'literata',     name: 'Literata',     fontClass: 'font-literata' },
    { id: 'sourceserif',  name: 'Source Serif', fontClass: 'font-sourceserif' },
    { id: 'lexend',       name: 'Lexend',       fontClass: 'font-lexend' },
    { id: 'sans',         name: 'System Sans',  fontClass: 'font-sans' },
    { id: 'opensans',     name: 'Open Sans',    fontClass: 'font-opensans' },
    { id: 'mono',         name: 'Monospace',    fontClass: 'font-mono' }
  ];

  const currentFontObj = fonts.find((f) => f.id === settings.fontFamily) || fonts[0];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 select-none">
      {/* Dimmed backdrop overlay */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity duration-300"
        onClick={onClose}
      />

      {/* ── View 1: Compact Quick Reading Settings (Exact KaynScans Screenshot 1 Match) ── */}
      {view === 'quick' ? (
        <div className="relative w-full max-w-md bg-[#0c0d10] border border-white/[0.1] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col z-10 animate-in slide-in-from-bottom-5 sm:zoom-in-95 duration-250 text-slate-100 overflow-hidden max-h-[90vh]">
          {/* Header */}
          <div className="px-5 py-4 border-b border-white/[0.06] flex items-center justify-between shrink-0 bg-[#0e1015]">
            <div className="flex items-center gap-2.5">
              <Settings className="w-5 h-5 text-slate-300" />
              <h2 className="text-base font-bold text-slate-100">Reading Settings</h2>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-slate-400 hover:text-white transition touch-active"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Settings Content */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {/* 1. Scrolling Mode: Smooth vs Page by page */}
            <div className="grid grid-cols-2 gap-2 bg-[#14161f] p-1.5 rounded-2xl border border-white/[0.06]">
              <button
                type="button"
                onClick={() => updateSetting('scrollingBehavior', 'smooth')}
                className={`py-3 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 touch-active ${
                  (settings.scrollingBehavior || 'page') === 'smooth'
                    ? 'bg-amber-500 text-black shadow-md shadow-amber-500/25'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <span>Smooth</span>
              </button>

              <button
                type="button"
                onClick={() => updateSetting('scrollingBehavior', 'page')}
                className={`py-3 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 touch-active ${
                  (settings.scrollingBehavior || 'page') === 'page'
                    ? 'bg-amber-500 text-black shadow-md shadow-amber-500/25'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <span>Page by page</span>
              </button>
            </div>

            {/* 2. Reading line: Top third | Middle | My spot */}
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-2">Reading line</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'top', label: 'Top third' },
                  { id: 'middle', label: 'Middle' },
                  { id: 'spot', label: 'My spot' }
                ].map((rl) => {
                  const isSelected = (settings.readingLine || 'middle') === rl.id;
                  return (
                    <button
                      key={rl.id}
                      type="button"
                      onClick={() => updateSetting('readingLine', rl.id as any)}
                      className={`py-2.5 rounded-xl border text-center text-xs font-bold transition touch-active ${
                        isSelected
                          ? 'bg-amber-500 border-amber-500 text-black shadow-md shadow-amber-500/20'
                          : 'border-white/[0.08] bg-[#14161f] text-slate-300 hover:bg-white/[0.05]'
                      }`}
                    >
                      {rl.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Continue into the next chapter (Toggle) */}
            <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <ListOrdered className="w-5 h-5 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <span className="text-xs sm:text-sm font-semibold text-slate-200 block">
                    Continue into the next chapter
                  </span>
                  <span className="text-[11px] text-slate-400 block mt-0.5">
                    Never unlocks a chapter by itself.
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => updateSetting('continueNextChapter', !settings.continueNextChapter)}
                className={`w-11 h-6 rounded-full transition relative shrink-0 p-0.5 ${
                  settings.continueNextChapter !== false ? 'bg-amber-500' : 'bg-white/10'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-black shadow-md transition-transform ${
                    settings.continueNextChapter !== false ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* 4. Link: More in Settings > Read aloud */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setView('all')}
                className="text-xs font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1 transition"
              >
                <span>More in Settings › Read aloud</span>
              </button>
            </div>

            {/* 5. Keyboard Shortcuts Card (Image 1) */}
            <div className="bg-[#14161f] border border-white/[0.08] rounded-2xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-slate-400" />
                <span className="text-xs font-bold text-slate-200">Keyboard Shortcuts</span>
              </div>

              <div className="space-y-2.5 pt-1 text-xs">
                <div className="flex items-center justify-between text-slate-300">
                  <span>Previous chapter</span>
                  <div className="flex items-center gap-1.5">
                    <span className="w-6 h-6 rounded bg-white/[0.08] text-slate-200 font-mono text-[11px] font-bold border border-white/[0.06] flex items-center justify-center">
                      ←
                    </span>
                    <span className="w-6 h-6 rounded bg-white/[0.08] text-slate-200 font-mono text-[11px] font-bold border border-white/[0.06] flex items-center justify-center">
                      J
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-slate-300">
                  <span>Next chapter</span>
                  <div className="flex items-center gap-1.5">
                    <span className="w-6 h-6 rounded bg-white/[0.08] text-slate-200 font-mono text-[11px] font-bold border border-white/[0.06] flex items-center justify-center">
                      →
                    </span>
                    <span className="w-6 h-6 rounded bg-white/[0.08] text-slate-200 font-mono text-[11px] font-bold border border-white/[0.06] flex items-center justify-center">
                      K
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-slate-300">
                  <span>Cycle font family</span>
                  <span className="w-6 h-6 rounded bg-white/[0.08] text-slate-200 font-mono text-[11px] font-bold border border-white/[0.06] flex items-center justify-center">
                    F
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowAllShortcuts(!showAllShortcuts)}
                className="pt-2 border-t border-white/[0.06] w-full flex items-center justify-between text-xs text-amber-400 hover:text-amber-300 font-semibold cursor-pointer transition"
              >
                <span>All keyboard shortcuts</span>
                <ChevronRight className={`w-4 h-4 transition-transform ${showAllShortcuts ? 'rotate-90' : ''}`} />
              </button>

              {showAllShortcuts && (
                <div className="pt-2 space-y-2 text-xs border-t border-white/[0.06] text-slate-400 animate-in fade-in">
                  <div className="flex items-center justify-between">
                    <span>Toggle Header/Controls</span>
                    <span className="px-1.5 py-0.5 rounded bg-white/[0.08] font-mono text-[10px] text-slate-300">H</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Play/Pause Autoplay</span>
                    <span className="px-1.5 py-0.5 rounded bg-white/[0.08] font-mono text-[10px] text-slate-300">Space</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Cycle Display Mode</span>
                    <span className="px-1.5 py-0.5 rounded bg-white/[0.08] font-mono text-[10px] text-slate-300">D</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Close Settings / Drawers</span>
                    <span className="px-1.5 py-0.5 rounded bg-white/[0.08] font-mono text-[10px] text-slate-300">Esc</span>
                  </div>
                </div>
              )}
            </div>

            {/* 6. Reset to Default Button */}
            <button
              type="button"
              onClick={handleResetDefaults}
              className="w-full py-3.5 rounded-2xl bg-[#14161f] hover:bg-white/[0.08] border border-white/[0.08] text-slate-200 font-bold text-xs transition touch-active text-center"
            >
              Reset to Default
            </button>

            {/* 7. All Reading Settings Button */}
            <button
              type="button"
              onClick={() => setView('all')}
              className="w-full p-3.5 rounded-2xl bg-[#14161f] hover:bg-[#1a1d28] border border-white/[0.08] flex items-center justify-between text-slate-200 cursor-pointer transition touch-active mb-2"
            >
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                  <Settings className="w-4 h-4" />
                </div>
                <span className="font-bold text-sm text-slate-100">All reading settings</span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </div>
      ) : (
        /* ── View 2: Full Comprehensive Reading Settings Drawer ── */
        <div className="relative w-full max-w-md sm:max-w-[460px] bg-[#0c0d10] border border-white/[0.1] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col z-10 animate-in slide-in-from-bottom-5 sm:zoom-in-95 duration-250 text-slate-100 overflow-hidden max-h-[92vh]">
          {/* Header with Back button */}
          <div className="px-5 py-4 border-b border-white/[0.06] flex items-center justify-between shrink-0 bg-[#0e1015]">
            <button
              type="button"
              onClick={() => setView('quick')}
              className="flex items-center gap-1.5 text-xs text-amber-400 font-bold hover:text-amber-300 transition"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <h2 className="text-sm font-bold text-slate-100">All Reading Settings</h2>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-slate-400 hover:text-white transition touch-active"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Full Settings Scrollable Area */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
            {/* Live Preview Card */}
            <div className="bg-[#13151b] border border-white/[0.08] rounded-2xl p-5 shadow-inner">
              <div className="flex items-center justify-between mb-3">
                <span className={`text-2xl font-bold text-slate-100 ${currentFontObj.fontClass}`}>
                  Aa
                </span>
                <span className="text-[10px] tracking-widest text-slate-500 font-bold uppercase">
                  LIVE PREVIEW
                </span>
              </div>
              <p
                className={`text-slate-200 transition-all ${currentFontObj.fontClass}`}
                style={{
                  fontSize: `${Math.min(20, Math.max(14, settings.fontSize))}px`,
                  lineHeight: settings.lineHeight
                }}
              >
                The lantern guttered in the night wind, and for a long moment she let the silence settle around her like fresh snow.
              </p>
              <div className="flex items-center gap-1.5 mt-4 text-[11px] text-emerald-400 font-medium">
                <Cloud className="w-3.5 h-3.5" />
                <span>Synced to your account</span>
              </div>
            </div>

            {/* Typography Card */}
            <div className="bg-[#13151b] border border-white/[0.08] rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
                  <Type className="w-4 h-4" />
                </div>
                <span className="font-bold text-sm text-slate-100">Typography</span>
              </div>

              {/* Font Size */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-300">Font Size</span>
                  <span className="text-xs font-mono text-slate-400">{settings.fontSize}px</span>
                </div>

                <div className="flex items-center gap-2 mb-2.5">
                  <button
                    type="button"
                    onClick={() => updateSetting('fontSize', Math.max(12, settings.fontSize - 1))}
                    className="w-9 h-9 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] flex items-center justify-center text-slate-200 transition touch-active"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="range"
                    min="12"
                    max="36"
                    step="1"
                    value={settings.fontSize}
                    onChange={(e) => updateSetting('fontSize', Number(e.target.value))}
                    className="flex-1 accent-amber-500 h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => updateSetting('fontSize', Math.min(36, settings.fontSize + 1))}
                    className="w-9 h-9 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] flex items-center justify-center text-slate-200 transition touch-active"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  <div className="w-12 h-9 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-xs font-mono font-bold text-slate-200">
                    {settings.fontSize}
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="grid grid-cols-7 gap-1">
                  {[14, 16, 18, 20, 24, 28, 32].map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => updateSetting('fontSize', sz)}
                      className={`py-1 rounded-lg text-xs font-bold transition touch-active ${
                        settings.fontSize === sz
                          ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20'
                          : 'bg-white/[0.03] text-slate-400 hover:bg-white/[0.08] border border-white/[0.04]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              {/* Line Height */}
              <div className="pt-2 border-t border-white/[0.06]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-300">Line Height</span>
                  <span className="text-xs font-mono text-slate-400">{settings.lineHeight}</span>
                </div>

                <input
                  type="range"
                  min="1.3"
                  max="2.8"
                  step="0.1"
                  value={settings.lineHeight}
                  onChange={(e) => updateSetting('lineHeight', Number(e.target.value))}
                  className="w-full accent-amber-500 h-1.5 bg-white/10 rounded-lg cursor-pointer mb-2.5"
                />

                <div className="grid grid-cols-4 gap-1.5">
                  {[1.5, 1.8, 2.0, 2.5].map((lh) => (
                    <button
                      key={lh}
                      type="button"
                      onClick={() => updateSetting('lineHeight', lh)}
                      className={`py-1 rounded-lg text-xs font-bold transition touch-active ${
                        settings.lineHeight === lh
                          ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20'
                          : 'bg-white/[0.03] text-slate-400 hover:bg-white/[0.08] border border-white/[0.04]'
                      }`}
                    >
                      {lh}
                    </button>
                  ))}
                </div>
              </div>

              {/* Font Family */}
              <div className="pt-2 border-t border-white/[0.06]">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-semibold text-slate-300">Font Family</span>
                  <span className="text-[10px] uppercase font-bold text-slate-500 bg-white/[0.04] px-2 py-0.5 rounded">
                    F TO CYCLE
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {fonts.map((f) => {
                    const isSelected = settings.fontFamily === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => updateSetting('fontFamily', f.id)}
                        className={`p-2.5 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 touch-active ${
                          isSelected
                            ? 'border-amber-500 bg-amber-500/10 text-amber-400 shadow-sm'
                            : 'border-white/[0.06] bg-white/[0.02] text-slate-300 hover:bg-white/[0.06]'
                        }`}
                      >
                        <span className={`text-base font-bold ${f.fontClass}`}>Aa</span>
                        <span className="text-[11px] truncate max-w-full font-medium">{f.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Appearance Card */}
            <div className="bg-[#13151b] border border-white/[0.08] rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-purple-500/15 text-purple-400 flex items-center justify-center">
                  <Palette className="w-4 h-4" />
                </div>
                <span className="font-bold text-sm text-slate-100">Appearance</span>
              </div>

              <div>
                <span className="text-xs font-semibold text-slate-400 block mb-2.5">Theme</span>
                <div className="grid grid-cols-3 gap-2">
                  {themes.map((t) => {
                    const isSelected = settings.theme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => updateSetting('theme', t.id)}
                        className={`relative p-3 rounded-xl border transition flex flex-col items-center justify-center gap-1 touch-active ${t.bg} ${t.text} ${
                          isSelected
                            ? 'border-amber-500 ring-2 ring-amber-500/30 shadow-md'
                            : 'border-white/[0.1] hover:border-white/25'
                        }`}
                      >
                        {isSelected && (
                          <div className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-amber-500 text-black flex items-center justify-center">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </div>
                        )}
                        <span className="text-base font-bold">Aa</span>
                        <span className={`text-[11px] font-semibold ${isSelected ? 'text-amber-400' : ''}`}>
                          {t.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Autoplay & Voice Card */}
            <div className="bg-[#13151b] border border-white/[0.08] rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center">
                  <Volume2 className="w-4 h-4" />
                </div>
                <span className="font-bold text-sm text-slate-100">Autoplay & voice</span>
              </div>

              {/* Mode */}
              <div>
                <span className="text-xs font-semibold text-slate-400 block mb-2">Mode</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => updateSetting('autoplayMode', 'scroll')}
                    className={`py-3 px-3 rounded-xl border text-center transition flex items-center justify-center gap-2 text-xs font-bold touch-active ${
                      (settings.autoplayMode || 'scroll') === 'scroll'
                        ? 'bg-amber-500 border-amber-500 text-black shadow-md shadow-amber-500/20'
                        : 'border-white/[0.06] bg-white/[0.02] text-slate-300 hover:bg-white/[0.06]'
                    }`}
                  >
                    <Scroll className="w-4 h-4" />
                    <span>Scroll</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => updateSetting('autoplayMode', 'readaloud')}
                    className={`py-3 px-3 rounded-xl border text-center transition flex items-center justify-center gap-2 text-xs font-bold touch-active ${
                      settings.autoplayMode === 'readaloud'
                        ? 'bg-amber-500 border-amber-500 text-black shadow-md shadow-amber-500/20'
                        : 'border-white/[0.06] bg-white/[0.02] text-slate-300 hover:bg-white/[0.06]'
                    }`}
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>Read aloud</span>
                  </button>
                </div>
              </div>

              {/* Voice Speed Slider */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-slate-400">Speed</span>
                  <span className="text-xs font-mono text-amber-400">{settings.ttsRate || 1}x</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.1"
                  value={settings.ttsRate || 1}
                  onChange={(e) => updateSetting('ttsRate', Number(e.target.value))}
                  className="w-full accent-amber-500 h-1.5 bg-white/10 rounded-lg cursor-pointer mb-1"
                />
              </div>

              {/* Voice Picker */}
              <div className="pt-2 border-t border-white/[0.06]">
                <span className="text-xs font-semibold text-slate-400 block mb-2">Voice</span>
                <div
                  onClick={() => setShowVoicePicker(!showVoicePicker)}
                  className="p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] flex items-center justify-between text-xs cursor-pointer transition touch-active"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/[0.08] text-slate-300 uppercase">
                      Device
                    </span>
                    <span className="truncate text-slate-200">
                      {settings.ttsVoice
                        ? availableVoices.find((v) => v.name === settings.ttsVoice)?.name || 'Device Voice'
                        : 'Choose a voice · Device voices'}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </div>

                {showVoicePicker && availableVoices.length > 0 && (
                  <div className="mt-2 max-h-40 overflow-y-auto rounded-xl bg-[#181a24] border border-white/[0.1] p-1.5 space-y-1">
                    {availableVoices.map((v) => (
                      <button
                        key={v.name}
                        type="button"
                        onClick={() => {
                          updateSetting('ttsVoice', v.name);
                          setShowVoicePicker(false);
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs truncate transition ${
                          settings.ttsVoice === v.name
                            ? 'bg-amber-500 text-black font-bold'
                            : 'text-slate-300 hover:bg-white/[0.06]'
                        }`}
                      >
                        {v.name} ({v.lang})
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Translation Settings Action */}
            <div className="bg-[#13151b] border border-white/[0.08] rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-teal-500/15 text-teal-400 flex items-center justify-center">
                  <Languages className="w-4 h-4" />
                </div>
                <span className="font-bold text-sm text-slate-100">AI Translation API</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Connect your Gemini, DeepSeek, OpenRouter, or OpenAI keys for ultra-fast translations.
              </p>
              {onOpenAISettings && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAISettings();
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs transition shadow-lg shadow-teal-500/20 flex items-center justify-center gap-2 touch-active"
                >
                  <span>Configure Translation APIs</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
