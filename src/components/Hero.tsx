import {useState} from 'react';
import {ArrowDown, ArrowUpRight, FileText, Moon, Sun, User} from 'lucide-react';
import {PORTFOLIO_OWNER} from '../data/portfolio';

interface HeroProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenCv: () => void;
}

export function Hero({theme, onToggleTheme, onOpenCv}: HeroProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <section id="home" className="pt-14 pb-16 md:pt-20 md:pb-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid grid-cols-1 items-stretch gap-12 lg:grid-cols-12 lg:gap-14">
          <div className="flex flex-col justify-center lg:col-span-7">
            <div className="flex items-center gap-3 text-xs font-semibold tracking-[0.14em] text-[#285b47] dark:text-[#a5c9ae]">
              <span className="h-px w-8 bg-[var(--accent-gold)]" aria-hidden="true" />
              <span>Mahasiswa Sistem Informasi</span>
            </div>

            <p className="mt-7 text-base text-[var(--text-muted)]">Halo, saya</p>

            <h1 className="font-editorial mt-2 text-5xl leading-[1.02] tracking-tight text-[var(--text-main)] sm:text-6xl lg:text-[4.25rem]">
              Ghaitsa Kesyafa{' '}
              <span className="block text-[#285b47] dark:text-[#a5c9ae]">
                Syahlarana.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-[var(--text-muted)]">
              Mahasiswa S1 Sistem Informasi di Universitas Komputama Cilacap yang
              memiliki ketertarikan pada web development, software engineering,
              UI/UX, dan perkembangan teknologi digital.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#about"
                className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-sm bg-[var(--panel-green)] px-6 py-3 text-sm font-semibold text-[#fffef9] transition-colors duration-150 hover:bg-[var(--panel-green-hover)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-gold)]"
              >
                <span>Kenali Saya</span>
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={onOpenCv}
                className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-3 text-sm font-semibold text-[var(--text-main)] transition-colors duration-150 hover:border-[var(--accent-gold)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-gold)]"
              >
                <FileText className="h-4 w-4 text-[var(--accent-gold)]" aria-hidden="true" />
                <span>Lihat CV</span>
              </button>
              <a
                href="#contact"
                className="inline-flex min-h-12 items-center gap-1.5 px-2 py-3 text-sm font-semibold text-[#285b47] underline-offset-4 hover:underline dark:text-[#a5c9ae] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-gold)]"
              >
                <span>Mari Terhubung</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="flex flex-col justify-center lg:col-span-5">
            <figure className="mx-auto w-full max-w-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 shadow-sm lg:h-full lg:flex lg:flex-col">
              <div className="relative aspect-[3/4] w-full overflow-hidden bg-[var(--bg-soft)] lg:flex-1 lg:aspect-auto lg:min-h-[420px]">
                {!imageError ? (
                  <img
                    src={PORTFOLIO_OWNER.profileImage}
                    alt={`Foto profil ${PORTFOLIO_OWNER.fullName}`}
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full min-h-[380px] flex-col items-center justify-center gap-3 p-6 text-center text-[var(--text-muted)]">
                    <User className="h-12 w-12 text-[var(--accent-gold)]" aria-hidden="true" />
                    <span className="font-editorial text-lg text-[var(--text-main)]">
                      {PORTFOLIO_OWNER.fullName}
                    </span>
                    <span className="text-xs">
                      {PORTFOLIO_OWNER.role} · {PORTFOLIO_OWNER.university}
                    </span>
                  </div>
                )}
              </div>
              <figcaption className="flex items-center justify-between pt-3 text-xs font-medium text-[var(--text-muted)]">
                <span>Profil Pribadi</span>
                <span className="tabular-nums">01 — 05</span>
              </figcaption>
            </figure>
          </div>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-6 border-t border-[var(--border-hairline)] pt-7 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[var(--text-muted)]">
              Lokasi
            </p>
            <p className="mt-1 text-sm font-semibold text-[var(--text-main)]">
              {PORTFOLIO_OWNER.location}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-wider text-[var(--text-muted)]">
              Status
            </p>
            <p className="mt-1 text-sm font-semibold text-[var(--text-main)]">
              Mahasiswa S1
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-wider text-[var(--text-muted)]">
              Fokus Pembelajaran
            </p>
            <p className="mt-1 text-sm font-semibold text-[var(--text-main)]">
              Learning · Growing · Creating
            </p>
          </div>

          <div className="flex items-center sm:justify-end">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'dark' ? 'Aktifkan tema terang' : 'Aktifkan tema gelap'
              }
              className="inline-flex min-h-10 items-center gap-2 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-main)] transition-colors duration-150 hover:border-[var(--accent-gold)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-gold)]"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4 text-[var(--accent-gold)]" aria-hidden="true" />
                  <span>Tema Terang</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-[var(--accent-gold)]" aria-hidden="true" />
                  <span>Tema Gelap</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
