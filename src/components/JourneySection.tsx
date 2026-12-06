import {useState} from 'react';
import {Building2, GraduationCap} from 'lucide-react';
import {JOURNEY_ITEMS} from '../data/portfolio';
import type {JourneyItem} from '../data/portfolio';

function InstitutionLogo({item}: {item: JourneyItem}) {
  const [failed, setFailed] = useState(false);

  if (!item.logoSrc || failed) {
    return (
      <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-[var(--border-hairline)] bg-[var(--bg-soft)] text-[var(--accent-gold)]">
        <Building2 className="h-6 w-6" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div
      className={`flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden border border-[var(--border-hairline)] bg-white p-1.5 ${
        item.logoRounded === 'circle' ? 'rounded-full' : 'rounded-md'
      }`}
    >
      <img
        src={item.logoSrc}
        alt={item.logoAlt || item.institution}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-contain"
      />
    </div>
  );
}

export function JourneySection() {
  return (
    <section id="experience" className="py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#285b47] dark:text-[#a5c9ae]">
            02. Perjalanan
          </p>
          <h2 className="font-editorial mt-3 text-3xl leading-tight tracking-tight text-[var(--text-main)] sm:text-5xl">
            Perjalanan{' '}
            <em className="not-italic text-[#285b47] dark:text-[#a5c9ae]">
              pendidikan &amp; pengalaman.
            </em>
          </h2>
          <p className="mt-4 text-base text-[var(--text-muted)]">
            Jejak perjalanan pendidikan dan pengalaman yang menjadi bagian dari
            proses belajar saya.
          </p>
        </div>

        <div className="relative mt-14 space-y-8 pl-6 sm:pl-10">
          <div
            className="absolute top-3 bottom-3 left-2 w-px bg-[var(--border-hairline)] sm:left-3"
            aria-hidden="true"
          />

          {JOURNEY_ITEMS.map((item) => (
            <article
              key={item.index}
              className="relative border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 transition-colors duration-150 hover:border-[var(--accent-gold)] sm:p-8"
            >
              <span
                aria-hidden="true"
                className="absolute top-8 -left-[22px] h-3 w-3 rounded-full border-2 border-[var(--bg-canvas)] bg-[var(--accent-gold)] sm:-left-[34px]"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                <div className="flex items-center gap-2">
                  <span className="font-editorial text-lg tabular-nums text-[var(--accent-gold)]">
                    {item.index}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[var(--text-muted)]">
                    {item.category}
                  </span>
                </div>
                <span className="text-xs font-medium text-[#285b47] dark:text-[#a5c9ae]">
                  {item.type}
                </span>
              </div>

              <div className="mt-5 flex items-center gap-4">
                <InstitutionLogo item={item} />
                <div>
                  <h3 className="text-lg font-bold text-[var(--text-main)] sm:text-xl">
                    {item.institution}
                  </h3>
                  <p className="text-sm font-semibold text-[#285b47] dark:text-[#a5c9ae]">
                    {item.field}
                  </p>
                </div>
              </div>

              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--text-muted)]">
                {item.description}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[var(--border-hairline)] pt-4 text-xs text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{item.locationOrLevel}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    item.isCurrent
                      ? 'font-semibold text-[#285b47] dark:text-[#a5c9ae]'
                      : ''
                  }
                >
                  {item.status}
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
