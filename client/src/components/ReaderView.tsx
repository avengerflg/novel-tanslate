import React, { useState, useEffect, useRef } from 'react';
import { Chapter, Novel, ReaderSettings, TranslationSettings, GlossaryItem } from '../types/novel';
import {
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  Globe,
  CheckCircle2,
  AlertTriangle,
  Maximize2,
  Minimize2,
  Sliders,
  List,
  Menu,
  Settings,
  Play,
  Pause,
  Languages,
  Scroll,
  Volume2,
  X,
  ArrowUp
} from 'lucide-react';

interface ReaderViewProps {
  novel: Novel;
  chapter: Chapter;
  chapters: Chapter[];
  settings: ReaderSettings;
  translationSettings: TranslationSettings;
  bgPreloadingStatus?: string | null;
  onTranslateChapter: (chapterId: string) => Promise<void>;
  onNavigateChapter: (chapterId: string) => void;
  onBackToDetail?: () => void;
  onFetchNextWebChapter?: (nextUrl: string) => Promise<void>;
  onAddGlossaryItems?: (items: GlossaryItem[]) => void;
  discoveredTerms?: GlossaryItem[];
  onDismissDiscoveredTerms?: () => void;
  isTranslating: boolean;
  onOpenDrawer?: () => void;
  onOpenReaderSettings?: () => void;
  onOpenAISettings?: () => void;
  onUpdateSettings?: (newSettings: Partial<ReaderSettings>) => void;
}

export const ReaderView: React.FC<ReaderViewProps> = ({
  novel,
  chapter,
  chapters,
  settings,
  translationSettings,
  bgPreloadingStatus,
  onTranslateChapter,
  onNavigateChapter,
  onBackToDetail,
  onFetchNextWebChapter,
  onAddGlossaryItems,
  discoveredTerms = [],
  onDismissDiscoveredTerms,
  isTranslating,
  onOpenDrawer,
  onOpenReaderSettings,
  onOpenAISettings,
  onUpdateSettings
}) => {
  const isChapterTranslating = isTranslating || chapter.status === 'translating';
  const isTranslated =
    chapter.status === 'translated' ||
    (Boolean(chapter.translatedContent) && chapter.translatedContent!.trim().length > 20);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [isFetchingNext, setIsFetchingNext] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Dynamic Scroll Visibility: show at first, hide when scrolling down, show when scrolling up
  const [controlsVisible, setControlsVisible] = useState(true);
  const [displayModeToast, setDisplayModeToast] = useState<string | null>(null);
  const lastScrollY = useRef(0);
  const toastTimeoutRef = useRef<any>(null);
  const isAutoNavigatingRef = useRef(false);
  const [autoContinueCountdown, setAutoContinueCountdown] = useState<number | null>(null);
  const autoContinueTimerRef = useRef<any>(null);

  const cancelAutoContinue = () => {
    if (autoContinueTimerRef.current) {
      clearInterval(autoContinueTimerRef.current);
      autoContinueTimerRef.current = null;
    }
    setAutoContinueCountdown(null);
    isAutoNavigatingRef.current = false;
  };

  useEffect(() => {
    cancelAutoContinue();
  }, [chapter.id]);

  // Autoplay popup & execution state (matches Image 2)
  const [autoplayMenuOpen, setAutoplayMenuOpen] = useState(false);
  const [isAutoScrolling, setIsAutoScrolling] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState<number>(1.2); // pixels per frame
  const [isReadingAloud, setIsReadingAloud] = useState(false);
  const [activeSpeechIdx, setActiveSpeechIdx] = useState<number>(-1);

  // Sync scroll speed with settings (low, normal, high, or wpm)
  useEffect(() => {
    if (settings.scrollSpeedPreset === 'low') {
      setScrollSpeed(0.6);
    } else if (settings.scrollSpeedPreset === 'high') {
      setScrollSpeed(2.2);
    } else {
      const pace = settings.readingPaceWpm ? Math.max(0.6, settings.readingPaceWpm / 200) : 1.2;
      setScrollSpeed(pace);
    }
  }, [settings.scrollSpeedPreset, settings.readingPaceWpm]);

  const autoScrollRef = useRef<number | null>(null);

  // Helper to filter out rogue pirate site ad stories (Emily Hotel / 萧琰 / 艾米丽)
  const filterAdContent = (text: string, isEnglish: boolean) => {
    if (!text) return [];
    const adPattern = isEnglish
      ? /(?:[“"”]?(?:Hey,?\s*(?:is\s*that\s*you,?\s*)?Xiao\s*Yan|The\s*girl\s*from\s*(?:the\s*)?Emily|Upon\s*hearing\s*the\s*name\s*["“]?Emily|As\s*soon\s*as\s*Xiao\s*Yan\s*heard|Hearing\s*the\s*words\s*["“]?Emily|Hearing\s*the\s*name\s*["“]?Emily|Emily\s*(?:Grand\s*)?Hotel|Seven\s*years\s*ago,?\s*(?:at\s*)?(?:the\s*)?Emily)).*$/si
      : /(?:[“"”]?(?:喂，?萧[琰炎]|七年前[，,]?\s*艾米丽|萧[琰炎]一听到[“"”]艾米丽|艾米丽大酒店)|为您提供大神.*最快更新|网页版章节内容慢，请下载|没有了\s*\n\s*目录).*$/s;
    const cleanText = text.replace(adPattern, '').trim();
    return cleanText
      .split(/\n+/)
      .map((p) => p.trim())
      .filter((p) => p.length > 0);
  };

  // Split content into clean paragraphs
  const rawParagraphs = filterAdContent(chapter.rawChineseContent || '', false);
  const translatedParagraphs = filterAdContent(chapter.translatedContent || '', true);

  // Clean chapter title: removes repetitive "Chapter 26:", "Ch. 26", "第26章", etc.
  const cleanTitle = (rawTitle?: string) => {
    if (!rawTitle) return '';
    return rawTitle
      .replace(/^Chapter\s*\d+\s*[:：\-—]?\s*/i, '')
      .replace(/^Ch\s*\.?\s*\d+\s*[:：\-—]?\s*/i, '')
      .replace(/^第\s*[0-9零一二三四五六七八九十百千万]+\s*[章回节话集]\s*[:：\-—]?\s*/, '')
      .trim() || rawTitle;
  };

  const displayTitle = cleanTitle(chapter.translatedTitle || chapter.chineseTitle) || `Chapter ${chapter.index}`;

  const firstParaHasHeading =
    translatedParagraphs.length > 0 &&
    /^(Chapter\s*\d+|第\s*[0-9零一二三四五六七八九十百千万]+\s*[章回节话集])/i.test(translatedParagraphs[0]);

  // Translation timer
  useEffect(() => {
    let timer: any;
    if (isChapterTranslating) {
      setElapsedSeconds(0);
      timer = setInterval(() => {
        setElapsedSeconds((s) => s + 1);
      }, 1000);
    } else {
      setElapsedSeconds(0);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isChapterTranslating]);

  // Scroll direction & progress tracker: hide on scroll down, show on scroll up
  useEffect(() => {
    let lastY = window.scrollY;
    let accumulatedDelta = 0;

    const handleScroll = () => {
      const currentY = window.scrollY;
      const delta = currentY - lastY;

      // Keep controls visible near the very top of chapter
      if (currentY <= 60) {
        setControlsVisible(true);
        accumulatedDelta = 0;
      } else {
        // Reset accumulator on direction change
        if ((delta > 0 && accumulatedDelta < 0) || (delta < 0 && accumulatedDelta > 0)) {
          accumulatedDelta = 0;
        }
        accumulatedDelta += delta;

        // Scrolling DOWN (> 20px deliberate reading scroll) -> hide smoothly
        if (accumulatedDelta > 20) {
          setControlsVisible(false);
          setAutoplayMenuOpen(false);
          accumulatedDelta = 0;
        }
        // Scrolling UP (< -10px upward swipe) -> reveal controls immediately on screen bottom
        else if (accumulatedDelta < -10) {
          setControlsVisible(true);
          accumulatedDelta = 0;
        }
      }

      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 0) {
        const pct = Math.min(100, Math.max(0, (currentY / docHeight) * 100));
        setScrollProgress(pct);

        // Auto-continue countdown into next chapter when reaching bottom (>= 98.5% or within 100px of bottom)
        const shouldContinue = settings.continueNextChapter !== false;
        const isNearBottom = pct >= 98.5 || (window.innerHeight + currentY >= document.documentElement.scrollHeight - 100);

        if (
          shouldContinue &&
          isNearBottom &&
          !isAutoNavigatingRef.current &&
          !isFetchingNext &&
          !isChapterTranslating
        ) {
          if (autoContinueTimerRef.current === null && autoContinueCountdown === null) {
            let count = 3;
            setAutoContinueCountdown(3);
            autoContinueTimerRef.current = setInterval(() => {
              count -= 1;
              if (count <= 0) {
                if (autoContinueTimerRef.current) {
                  clearInterval(autoContinueTimerRef.current);
                  autoContinueTimerRef.current = null;
                }
                setAutoContinueCountdown(null);
                isAutoNavigatingRef.current = true;
                handleNextClick();
              } else {
                setAutoContinueCountdown(count);
              }
            }, 1000);
          }
        } else if (pct < 94 && autoContinueTimerRef.current) {
          cancelAutoContinue();
        }
      }

      lastY = currentY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (autoContinueTimerRef.current) {
        clearInterval(autoContinueTimerRef.current);
      }
    };
  }, [settings.infiniteScrollEnabled, settings.continueNextChapter, isFetchingNext, isChapterTranslating, autoContinueCountdown]);

  // Tap on text area toggles controls visibility or turns page
  const handleContentClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (
      target.closest('button') ||
      target.closest('a') ||
      target.closest('input') ||
      target.closest('nav') ||
      target.closest('header') ||
      target.closest('[role="dialog"]')
    ) {
      return;
    }

    if (settings.scrollingBehavior === 'page') {
      const clickX = e.clientX;
      const screenWidth = window.innerWidth;
      // Right 35% -> Turn page forward
      if (clickX > screenWidth * 0.65) {
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 80) {
          handleNextClick();
        } else {
          window.scrollBy({ top: window.innerHeight * 0.85, behavior: 'smooth' });
        }
        return;
      }
      // Left 35% -> Turn page backward
      if (clickX < screenWidth * 0.35) {
        if (window.scrollY <= 40 && prevChapter) {
          handlePrevClick();
        } else {
          window.scrollBy({ top: -window.innerHeight * 0.85, behavior: 'smooth' });
        }
        return;
      }
      // Center 30% -> Toggle controls visibility
      setControlsVisible((prev) => !prev);
    } else {
      // Smooth scrolling mode: Tap anywhere toggles controls
      setControlsVisible((prev) => !prev);
    }
  };

  // Cycle display mode on 文/A button click
  const handleCycleViewMode = () => {
    const order: Array<ReaderSettings['viewMode']> = ['english', 'bilingual', 'raw'];
    const currentIdx = order.indexOf(settings.viewMode);
    const nextMode = order[(currentIdx + 1) % order.length];

    if (onUpdateSettings) {
      onUpdateSettings({ viewMode: nextMode });
    }

    const labels: Record<string, string> = {
      english: 'Display: English Only',
      bilingual: 'Display: Bilingual (Side-by-Side)',
      raw: 'Display: Original Chinese'
    };

    setDisplayModeToast(labels[nextMode]);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      setDisplayModeToast(null);
    }, 2200);
  };

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Auto-scroll loop
  useEffect(() => {
    if (isAutoScrolling) {
      let lastTime = performance.now();
      const step = (now: number) => {
        const delta = (now - lastTime) / 16.6;
        lastTime = now;
        window.scrollBy(0, scrollSpeed * delta);
        if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 10) {
          setIsAutoScrolling(false);
          return;
        }
        autoScrollRef.current = requestAnimationFrame(step);
      };
      autoScrollRef.current = requestAnimationFrame(step);
    } else if (autoScrollRef.current) {
      cancelAnimationFrame(autoScrollRef.current);
      autoScrollRef.current = null;
    }
    return () => {
      if (autoScrollRef.current) cancelAnimationFrame(autoScrollRef.current);
    };
  }, [isAutoScrolling, scrollSpeed]);

  // Read Aloud feature using Web Speech API
  useEffect(() => {
    if (!isReadingAloud) {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setActiveSpeechIdx(-1);
    }
  }, [isReadingAloud]);

  const startReadAloud = () => {
    if (!('speechSynthesis' in window)) {
      alert('Speech synthesis is not supported on this browser.');
      return;
    }
    window.speechSynthesis.cancel();
    setIsReadingAloud(true);
    setAutoplayMenuOpen(false);

    const paragraphs =
      chapter.status === 'translated' && translatedParagraphs.length > 0
        ? translatedParagraphs
        : rawParagraphs;

    let currentIdx = 0;

    const speakNext = () => {
      if (currentIdx >= paragraphs.length) {
        setIsReadingAloud(false);
        setActiveSpeechIdx(-1);
        if (settings.continueNextChapter !== false && (nextChapter || chapter.nextUrl)) {
          handleNextClick();
        }
        return;
      }

      setActiveSpeechIdx(currentIdx);

      // Follow text auto-scrolling
      if (settings.followText !== false) {
        const el = document.getElementById(`para-${currentIdx}`);
        if (el) {
          const block =
            settings.readingLine === 'top'
              ? 'start'
              : settings.readingLine === 'spot'
              ? 'nearest'
              : 'center';
          el.scrollIntoView({
            behavior: settings.scrollingBehavior === 'page' ? ('instant' as any) : 'smooth',
            block
          });
        }
      }

      const utterance = new SpeechSynthesisUtterance(paragraphs[currentIdx]);
      utterance.rate = settings.ttsRate || 1.0;
      utterance.pitch = 1.0;
      utterance.lang = chapter.status === 'translated' ? 'en-US' : 'zh-CN';

      if (settings.ttsVoice && 'speechSynthesis' in window) {
        const voices = window.speechSynthesis.getVoices();
        const v = voices.find((vox) => vox.name === settings.ttsVoice);
        if (v) utterance.voice = v;
      }

      utterance.onend = () => {
        currentIdx++;
        speakNext();
      };

      utterance.onerror = () => {
        setIsReadingAloud(false);
        setActiveSpeechIdx(-1);
      };

      window.speechSynthesis.speak(utterance);
    };

    speakNext();
  };

  const stopAllAutoplay = () => {
    setIsAutoScrolling(false);
    setIsReadingAloud(false);
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  // Deduplicate chapters by index to guarantee clean navigation without getting stuck on duplicates
  const uniqueChaptersMap = new Map<number, Chapter>();
  for (const c of chapters) {
    const existing = uniqueChaptersMap.get(c.index);
    if (!existing) {
      uniqueChaptersMap.set(c.index, c);
    } else {
      // Prefer translated chapter over raw
      if (c.status === 'translated' || (c.translatedContent && c.translatedContent.length > 20)) {
        uniqueChaptersMap.set(c.index, c);
      }
    }
  }
  const sortedChapters = Array.from(uniqueChaptersMap.values()).sort((a, b) => a.index - b.index);

  // Match current chapter by ID first, then by index
  const currentIndex = sortedChapters.findIndex((c) => c.id === chapter.id) !== -1
    ? sortedChapters.findIndex((c) => c.id === chapter.id)
    : sortedChapters.findIndex((c) => c.index === chapter.index);

  const prevChapter = currentIndex > 0 ? sortedChapters[currentIndex - 1] : null;
  const nextChapter = currentIndex >= 0 && currentIndex < sortedChapters.length - 1 ? sortedChapters[currentIndex + 1] : null;

  // Auto-compute nextUrl if missing (e.g. for fanyedao.com mirrors)
  const computedNextUrl = chapter.nextUrl || (() => {
    if (chapter.sourceUrl && chapter.sourceUrl.includes('fanyedao.com/read/')) {
      const match = chapter.sourceUrl.match(/\/read\/(\d+)\/(\d+)/);
      if (match) {
        return `https://fanyedao.com/read/${match[1]}/${parseInt(match[2], 10) + 1}`;
      }
    }
    return undefined;
  })();

  // Responsive max width style
  const maxWidthClass =
    settings.maxWidth === 'narrow'
      ? 'max-w-[640px]'
      : settings.maxWidth === 'medium'
      ? 'max-w-[780px]'
      : settings.maxWidth === 'wide'
      ? 'max-w-[940px]'
      : 'max-w-5xl';

  // Font family class
  const fontClass =
    settings.fontFamily === 'georgia'
      ? 'font-georgia'
      : settings.fontFamily === 'merriweather'
      ? 'font-merriweather'
      : settings.fontFamily === 'lora'
      ? 'font-lora'
      : settings.fontFamily === 'literata'
      ? 'font-literata'
      : settings.fontFamily === 'sourceserif'
      ? 'font-sourceserif'
      : settings.fontFamily === 'lexend'
      ? 'font-lexend'
      : settings.fontFamily === 'opensans'
      ? 'font-opensans'
      : settings.fontFamily === 'mono'
      ? 'font-mono'
      : settings.fontFamily === 'sans'
      ? 'font-sans'
      : 'font-serif';

  const handleNextClick = async () => {
    cancelAutoContinue();
    stopAllAutoplay();
    if (nextChapter) {
      onNavigateChapter(nextChapter.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      const targetUrl = chapter.nextUrl || computedNextUrl;
      if (targetUrl && onFetchNextWebChapter) {
        setIsFetchingNext(true);
        try {
          await onFetchNextWebChapter(targetUrl);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } finally {
          setIsFetchingNext(false);
        }
      }
    }
  };

  const handlePrevClick = () => {
    cancelAutoContinue();
    stopAllAutoplay();
    if (prevChapter) {
      onNavigateChapter(prevChapter.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div
      onClick={handleContentClick}
      className={`min-h-[100dvh] pb-36 sm:pb-44 transition-colors duration-200 theme-${settings.theme} relative`}
    >
      
      {/* Top Reading Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-1 bg-white/[0.06] z-50 pointer-events-none">
        <div
          className="h-full bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 transition-all duration-150 relative"
          style={{ width: `${scrollProgress}%` }}
        >
          <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-amber-300 shadow-[0_0_8px_#f59e0b]" />
        </div>
      </div>

      {/* ── Top Header (Exact Kayn Scans Style) ── */}
      <header
        className={`fixed top-0 left-0 right-0 z-40 bg-[#0c0d10]/90 backdrop-blur-md px-4 sm:px-6 h-16 flex items-center justify-between text-slate-100 select-none transition-all duration-300 ease-in-out ${
          controlsVisible
            ? 'translate-y-0 opacity-100 pointer-events-auto'
            : '-translate-y-full opacity-0 pointer-events-none'
        }`}
      >
        {/* Left: Circular Back Button `<` */}
        <button
          onClick={onBackToDetail || (() => window.history.back())}
          className="w-11 h-11 rounded-full bg-[#15161b] hover:bg-[#1f2027] border border-white/[0.08] flex items-center justify-center text-slate-200 hover:text-white transition shadow-sm touch-active shrink-0 z-10"
          title="Back to Novel Details"
        >
          <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
        </button>

        {/* Center Title: "Ch. 26 / 390: Raise the Price" (Absolute Perfect Centering) */}
        <div className="absolute inset-x-16 top-0 bottom-0 flex flex-col items-center justify-center text-center pointer-events-none px-2">
          <p className="text-xs sm:text-sm truncate tracking-tight text-center max-w-full">
            <span className="text-slate-200 font-medium">Ch. {chapter.index}</span>
            <span className="text-slate-500 font-normal"> / {chapters.length}: </span>
            <span className="text-slate-300 font-normal">{displayTitle}</span>
          </p>
          {bgPreloadingStatus && (
            <span className="text-[10px] text-amber-400 font-medium tracking-wide flex items-center justify-center gap-1 animate-pulse leading-none mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block animate-ping" />
              {bgPreloadingStatus}
            </span>
          )}
        </div>

        {/* Right: Circular Menu Button `≡` */}
        <button
          onClick={onOpenDrawer}
          className="w-11 h-11 rounded-full bg-[#15161b] hover:bg-[#1f2027] border border-white/[0.08] flex items-center justify-center text-slate-200 hover:text-white transition shadow-sm touch-active shrink-0 z-10"
          title="Table of Contents"
        >
          <Menu className="w-5 h-5 stroke-[2.2]" />
        </button>
      </header>

      {/* ── Main Prose Content ── */}
      <article
        id="chapter-article"
        role="article"
        onClick={handleContentClick}
        className="chapter-content article hentry entry-content reader-article mx-auto px-4 sm:px-8 md:px-12 pt-20 sm:pt-24 cursor-pointer"
        itemScope
        itemType="http://schema.org/Article"
      >
        <div className={`mx-auto ${maxWidthClass}`}>
          
          {/* Chapter Main Title Display (Matches Image: Clean Title in Center) */}
          <div className="text-center my-6 sm:my-10">
            <h1 className="text-xl sm:text-2xl font-bold tracking-normal text-slate-200">
              {displayTitle}
            </h1>
          </div>

          {/* Quick Translate Button if not translated */}
          {!isTranslated && (
            <div className="mb-10 p-6 rounded-3xl bg-amber-500/10 border border-amber-500/25 text-center space-y-4">
              <div>
                <p className="text-base font-bold text-amber-300">
                  {chapter.status === 'error' ? 'Translation Error' : 'Raw Chinese Chapter'}
                </p>
                <p className="text-xs text-amber-200/70 mt-1 max-w-md mx-auto">
                  Translate this chapter using {translationSettings.provider.toUpperCase()} with genre terminology memory.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onTranslateChapter(chapter.id)}
                  disabled={isChapterTranslating}
                  className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-sm shadow-xl shadow-amber-500/20 flex items-center gap-2 transition disabled:opacity-50 touch-active"
                >
                  {isChapterTranslating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Translating ({elapsedSeconds}s)...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Translate Chapter</span>
                    </>
                  )}
                </button>

                {onOpenAISettings && (
                  <button
                    type="button"
                    onClick={onOpenAISettings}
                    className="px-4 py-3 rounded-2xl bg-white/[0.06] hover:bg-white/[0.1] text-amber-400 border border-white/[0.1] text-xs font-semibold flex items-center gap-1.5 transition touch-active"
                  >
                    <Settings className="w-4 h-4" />
                    <span>API Settings</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Translating Skeleton */}
          {isChapterTranslating && (
            <div className="my-12 p-8 sm:p-12 rounded-3xl border border-dashed border-amber-500/30 bg-amber-500/5 text-center space-y-4 animate-pulse">
              <Loader2 className="w-10 h-10 text-amber-400 animate-spin mx-auto" />
              <div>
                <p className="font-bold text-base sm:text-lg">
                  Translating with {translationSettings.provider.toUpperCase()} ({elapsedSeconds}s elapsed)...
                </p>
                <p className="text-xs sm:text-sm opacity-60 mt-1.5 max-w-md mx-auto">
                  Applying genre memory, resolving pronouns, and generating English novel prose.
                </p>
              </div>
            </div>
          )}

          {/* Discovered Entities Banner */}
          {discoveredTerms && discoveredTerms.length > 0 && onAddGlossaryItems && (
            <div className="mb-8 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in slide-in-from-top">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-bold text-amber-300">
                    {discoveredTerms.length} New Glossary Terms Found
                  </p>
                  <p className="text-xs text-amber-200/70 mt-0.5">
                    {discoveredTerms.slice(0, 2).map((t) => `${t.original} → ${t.translation}`).join(', ')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onAddGlossaryItems(discoveredTerms)}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs transition touch-active"
                >
                  Accept All
                </button>
                {onDismissDiscoveredTerms && (
                  <button
                    type="button"
                    onClick={onDismissDiscoveredTerms}
                    className="px-2.5 py-1.5 text-xs text-amber-300/60 hover:text-amber-300 transition"
                  >
                    Dismiss
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Prose Content */}
          {!isChapterTranslating && (
            <div
              className={`entry-content ${fontClass}`}
              itemProp="articleBody"
              style={{
                fontSize: `${settings.fontSize}px`,
                lineHeight: settings.lineHeight
              }}
            >
              {/* Mode 1: English Only */}
              {(settings.viewMode === 'english' || !settings.viewMode) && isTranslated && (
                <div className="space-y-6 sm:space-y-7">
                  {!firstParaHasHeading && (
                    <p className="text-left text-slate-200 font-medium">
                      Chapter {chapter.index}: {displayTitle}
                    </p>
                  )}
                  {translatedParagraphs.map((para, idx) => {
                    const isSpeaking = activeSpeechIdx === idx && settings.ttsHighlightMode !== 'off';
                    return (
                      <div
                        id={`para-${idx}`}
                        key={idx}
                        className={`relative group rounded-xl transition duration-150 ${
                          isSpeaking ? 'bg-amber-500/15 p-3 rounded-xl ring-1 ring-amber-500/40 shadow-sm' : ''
                        }`}
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                      >
                        <p itemProp="text" className="text-left selection:bg-amber-500/30">
                          {para}
                        </p>

                        {/* Tooltip with raw Chinese on hover */}
                        {settings.showChineseOnHover && hoveredIdx === idx && rawParagraphs[idx] && (
                          <div className="mt-2 p-3 rounded-2xl bg-[#14161d] text-white text-xs sm:text-sm font-chinese leading-relaxed border border-white/10 shadow-2xl animate-in fade-in">
                            <span className="text-[10px] uppercase font-bold text-amber-400 block mb-1 tracking-wider">
                              Original Chinese
                            </span>
                            {rawParagraphs[idx]}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Mode 2: Bilingual */}
              {settings.viewMode === 'bilingual' && isTranslated && (
                <div className="space-y-6 sm:space-y-7">
                  {translatedParagraphs.map((para, idx) => {
                    const isSpeaking = activeSpeechIdx === idx && settings.ttsHighlightMode !== 'off';
                    return (
                      <div
                        id={`para-${idx}`}
                        key={idx}
                        className={`p-4 sm:p-5 rounded-2xl border border-white/[0.06] bg-white/[0.02] ${
                          isSpeaking ? 'ring-2 ring-amber-500/50 bg-amber-500/5' : ''
                        }`}
                      >
                        <p itemProp="text" className="text-justify md:text-left font-medium">
                          {para}
                        </p>
                        {rawParagraphs[idx] && (
                          <p className="mt-2.5 text-xs sm:text-sm opacity-55 font-chinese leading-relaxed border-t border-white/[0.06] pt-2.5">
                            {rawParagraphs[idx]}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Mode 3: Raw Chinese */}
              {(settings.viewMode === 'raw' || !isTranslated) && (
                <div className="font-chinese space-y-5 sm:space-y-6 opacity-90">
                  {rawParagraphs.length === 0 ? (
                    <div className="text-center opacity-40 py-16">No content available</div>
                  ) : (
                    rawParagraphs.map((para, idx) => (
                      <p id={`para-${idx}`} key={idx} itemProp="text" className="indent-8 leading-loose tracking-wide">
                        {para}
                      </p>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── Friendly End-of-Chapter Completion Card ── */}
          <div className="mt-20 pt-10 pb-16 border-t border-white/[0.08] flex flex-col items-center select-none">
            {/* Elegant Completion Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-semibold mb-6 shadow-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Chapter {chapter.index} Finished</span>
            </div>

            {/* Next Chapter Card */}
            {nextChapter || chapter.nextUrl || computedNextUrl ? (
              <div className="w-full max-w-md bg-gradient-to-b from-[#181a24] to-[#12141c] border border-white/[0.1] rounded-3xl p-5 sm:p-6 shadow-2xl shadow-black/60 text-center space-y-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
                    Up Next
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-slate-100 mt-1 line-clamp-2">
                    {nextChapter ? `Chapter ${nextChapter.index}: ${cleanTitle(nextChapter.translatedTitle || nextChapter.chineseTitle) || 'Next Chapter'}` : `Chapter ${chapter.index + 1}`}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 flex items-center justify-center gap-1.5">
                    {nextChapter?.status === 'translated' || (nextChapter?.translatedContent && nextChapter.translatedContent.length > 20) ? (
                      <span className="text-emerald-400 font-medium flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Ready to read
                      </span>
                    ) : isFetchingNext ? (
                      <span className="text-amber-400 font-medium flex items-center gap-1 animate-pulse">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Preparing next chapter...
                      </span>
                    ) : (
                      <span>Tap below to start reading</span>
                    )}
                  </p>
                </div>

                {/* Auto-Continue Countdown Pill */}
                {autoContinueCountdown !== null && (
                  <div className="flex items-center justify-center gap-3 py-1 animate-in fade-in">
                    <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold shadow-sm">
                      <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                      <span>Next chapter in {autoContinueCountdown}s...</span>
                    </div>
                    <button
                      type="button"
                      onClick={cancelAutoContinue}
                      className="px-3 py-2 rounded-2xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-slate-200 transition touch-active"
                    >
                      Pause
                    </button>
                  </div>
                )}

                {/* Primary Action Button */}
                <button
                  type="button"
                  onClick={handleNextClick}
                  disabled={isFetchingNext}
                  className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-black font-extrabold text-sm sm:text-base shadow-xl shadow-amber-500/25 flex items-center justify-center gap-2 transition touch-active active:scale-[0.98]"
                >
                  {isFetchingNext ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-black" />
                      <span>Loading Chapter...</span>
                    </>
                  ) : (
                    <>
                      <span>Continue Chapter {nextChapter?.index || (chapter.index + 1)}</span>
                      <ChevronRight className="w-5 h-5 stroke-[2.5]" />
                    </>
                  )}
                </button>

                {/* Secondary Navigation Row */}
                <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] text-xs text-slate-400">
                  {prevChapter ? (
                    <button
                      type="button"
                      onClick={handlePrevClick}
                      className="hover:text-slate-200 flex items-center gap-1 transition p-1 touch-active"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Ch. {prevChapter.index}</span>
                    </button>
                  ) : (
                    <div />
                  )}

                  <button
                    type="button"
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    className="hover:text-amber-400 flex items-center gap-1 transition p-1 touch-active"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                    <span>Top</span>
                  </button>

                  {onOpenDrawer && (
                    <button
                      type="button"
                      onClick={onOpenDrawer}
                      className="hover:text-slate-200 flex items-center gap-1 transition p-1 touch-active"
                    >
                      <Menu className="w-4 h-4" />
                      <span>Chapters</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-3xl bg-[#14161f] border border-white/[0.08] text-center max-w-sm space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto text-xl">
                  🎉
                </div>
                <h3 className="text-base font-bold text-slate-100">You're All Caught Up!</h3>
                <p className="text-xs text-slate-400">
                  You've reached the latest chapter for this novel.
                </p>
                {onBackToDetail && (
                  <button
                    type="button"
                    onClick={onBackToDetail}
                    className="mt-2 px-5 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.12] text-xs font-semibold text-slate-200 transition touch-active"
                  >
                    Back to Novel
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </article>

      {/* ── Autoplay Popup Menu (Matches Image 2 Exactly!) ── */}
      {autoplayMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
          style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))' }}
        >
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setAutoplayMenuOpen(false)}
          />

          {/* Autoplay Popup Card */}
          <div className="relative w-full max-w-sm bg-[#16181f] border border-white/[0.1] rounded-3xl p-5 shadow-2xl shadow-black/80 z-10 modal-enter text-slate-100">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-100">Autoplay</h3>
              <button
                onClick={() => setAutoplayMenuOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-200 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Item 1: Auto Scroll */}
            <div
              onClick={() => {
                if (onUpdateSettings) onUpdateSettings({ autoplayMode: 'scroll' });
                setIsReadingAloud(false);
                setIsAutoScrolling(!isAutoScrolling);
                setAutoplayMenuOpen(false);
              }}
              className="p-3.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] flex items-center gap-3.5 cursor-pointer transition touch-active mb-2.5"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                <Scroll className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-100">Scroll</span>
                  {isAutoScrolling && (
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-0.5">The page moves at your reading speed</p>
              </div>
            </div>

            {/* Speed selector for Auto Scroll if active */}
            {isAutoScrolling && (
              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.02] border border-white/[0.06] mb-2.5 text-xs">
                <span className="text-slate-400 font-medium">Scroll Speed</span>
                <div className="flex items-center gap-1.5">
                  {[0.5, 1, 1.5, 2.5].map((s) => (
                    <button
                      key={s}
                      onClick={() => setScrollSpeed(s)}
                      className={`px-2 py-0.5 rounded-lg font-mono font-bold transition ${
                        scrollSpeed === s
                          ? 'bg-amber-500 text-black'
                          : 'bg-white/[0.06] text-slate-300 hover:bg-white/[0.1]'
                      }`}
                    >
                      {s}x
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Item 2: Read Aloud */}
            <div
              onClick={() => {
                if (onUpdateSettings) onUpdateSettings({ autoplayMode: 'readaloud' });
                if (isReadingAloud) {
                  stopAllAutoplay();
                } else {
                  startReadAloud();
                }
              }}
              className="p-3.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] flex items-center gap-3.5 cursor-pointer transition touch-active"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                <Volume2 className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-100">Read aloud</span>
                  {isReadingAloud && (
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full animate-pulse">
                      Playing
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-0.5">A voice reads and the page follows</p>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 mt-3.5 leading-relaxed">
              Your choice is remembered. Press Autoplay at any time to change it.
            </p>
          </div>
        </div>
      )}

      {/* Temporary Display Mode Toast */}
      {displayModeToast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-bottom-2 pointer-events-none">
          <div className="px-4 py-2 rounded-full bg-[#181a22]/95 backdrop-blur-xl border border-amber-500/30 text-amber-300 font-semibold text-xs shadow-2xl flex items-center gap-2">
            <Languages className="w-3.5 h-3.5" />
            <span>{displayModeToast}</span>
          </div>
        </div>
      )}

      {/* ── Floating Mobile Bar ── */}
      <nav
        aria-label="Floating Reader Navigation"
        className={`fixed z-50 bg-[#10121a]/95 backdrop-blur-2xl border border-white/[0.12] rounded-full px-2.5 sm:px-3 py-1.5 sm:py-2 flex items-center justify-between gap-1 sm:gap-2 shadow-2xl shadow-black/90 transition-all duration-300 ease-in-out ${
          controlsVisible
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
        style={{
          left: '50%',
          bottom: 'max(1rem, calc(0.75rem + env(safe-area-inset-bottom, 0px)))',
          transform: controlsVisible
            ? 'translateX(-50%) translateY(0)'
            : 'translateX(-50%) translateY(140%)'
        }}
      >
        {/* 1. Prev Chapter `<` */}
        <button
          type="button"
          onClick={handlePrevClick}
          disabled={!prevChapter}
          aria-label="Previous Chapter"
          className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full flex items-center justify-center text-slate-300 hover:text-white disabled:opacity-20 touch-active transition active:scale-90"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        {/* 2. Autoplay `▷` */}
        <button
          type="button"
          onClick={() => setAutoplayMenuOpen(!autoplayMenuOpen)}
          aria-label="Autoplay"
          className={`w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full flex items-center justify-center transition touch-active active:scale-90 ${
            isAutoScrolling || isReadingAloud
              ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/30'
              : 'text-slate-300 hover:text-amber-400 hover:bg-white/[0.06]'
          }`}
          title="Autoplay & Read Aloud"
        >
          {isAutoScrolling || isReadingAloud ? (
            <Pause className="w-4 h-4 fill-current" />
          ) : (
            <Play className="w-4 h-4 fill-current ml-0.5" />
          )}
        </button>

        {/* 3. Language / Display Mode `文/A` */}
        <button
          type="button"
          onClick={handleCycleViewMode}
          aria-label="Display Mode"
          className={`w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full flex items-center justify-center transition touch-active active:scale-90 ${
            settings.viewMode === 'bilingual'
              ? 'text-amber-400 bg-amber-500/10'
              : settings.viewMode === 'raw'
              ? 'text-orange-400 bg-orange-500/10'
              : 'text-slate-300 hover:text-amber-400 hover:bg-white/[0.06]'
          }`}
          title={`Display Mode: ${settings.viewMode.toUpperCase()} (Click to toggle English/Bilingual/Raw)`}
        >
          <Languages className="w-4 h-4" />
        </button>

        {/* 4. Settings `⚙` */}
        <button
          type="button"
          onClick={onOpenReaderSettings}
          aria-label="Reading Settings"
          className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full flex items-center justify-center text-slate-300 hover:text-amber-400 hover:bg-white/[0.06] transition touch-active active:scale-90"
          title="Reading Settings"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* 5. Chapters `≡` */}
        {onOpenDrawer && (
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Table of Contents"
            className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full flex items-center justify-center text-slate-300 hover:text-amber-400 hover:bg-white/[0.06] transition touch-active active:scale-90"
            title="Table of Contents"
          >
            <Menu className="w-4 h-4 stroke-[2.2]" />
          </button>
        )}

        {/* 6. Next Chapter `>` */}
        <button
          type="button"
          onClick={handleNextClick}
          disabled={!nextChapter && !chapter.nextUrl && !computedNextUrl}
          aria-label="Next Chapter"
          className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full flex items-center justify-center text-amber-400 hover:text-amber-300 disabled:opacity-20 touch-active transition active:scale-90 relative"
          title={
            nextChapter?.status === 'translated' || (nextChapter?.translatedContent && nextChapter.translatedContent.length > 20)
              ? 'Next Chapter (Ready ✓)'
              : bgPreloadingStatus
              ? bgPreloadingStatus
              : 'Next Chapter'
          }
        >
          {isFetchingNext ? (
            <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
          ) : bgPreloadingStatus && !bgPreloadingStatus.includes('Ready') ? (
            <span className="relative flex items-center justify-center">
              <ChevronRight className="w-5 h-5 text-amber-400 opacity-70" />
              <span className="absolute -top-1 -right-1 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
              </span>
            </span>
          ) : (
            <ChevronRight className="w-5 h-5" />
          )}
        </button>
      </nav>
    </div>
  );
};
