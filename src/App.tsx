import {useEffect, useState} from 'react';
import {AboutSection} from './components/AboutSection';
import {ContactSection} from './components/ContactSection';
import {CvModal} from './components/CvModal';
import {Footer} from './components/Footer';
import {Hero} from './components/Hero';
import {HighlightsSection} from './components/HighlightsSection';
import {JourneySection} from './components/JourneySection';
import {Navbar} from './components/Navbar';
import {SkillsSection} from './components/SkillsSection';

const THEME_STORAGE_KEY = 'ghaitsa-theme';

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [cvOpen, setCvOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-main)]">
      <div className="no-print">
        <Navbar />
        <main>
          <Hero
            theme={theme}
            onToggleTheme={toggleTheme}
            onOpenCv={() => setCvOpen(true)}
          />
          <AboutSection onOpenCv={() => setCvOpen(true)} />
          <JourneySection />
          <HighlightsSection />
          <SkillsSection />
          <ContactSection />
        </main>
        <Footer />
      </div>

      <CvModal isOpen={cvOpen} onClose={() => setCvOpen(false)} />
    </div>
  );
}
