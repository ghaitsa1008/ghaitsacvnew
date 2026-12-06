import {GraduationCap, Leaf, Lightbulb} from 'lucide-react';
import {HIGHLIGHT_ITEMS} from '../data/portfolio';

function HighlightIcon({index, featured}: {index: string; featured?: boolean}) {
  const iconClass = `h-6 w-6 ${featured ? 'text-[#d2bc8e]' : 'text-[var(--accent-gold)]'}`;
  if (index === '01') {
    return <GraduationCap className={iconClass} aria-hidden="true" />;
  }
  if (index === '02') {
    return <Lightbulb className={iconClass} aria-hidden="true" />;
  }
  return <Leaf className={iconClass} aria-hidden="true" />;
}

export function HighlightsSection() {
  return (
    <section
      id="highlights"
      className="border-t border-[var(--border-hairline)] py-20 md:py-28"
    >
      <div className="mx-auto max-w-6xl px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#285b47] dark:text-[#a5c9ae]">
            03. Sorotan Pribadi
          </p>
          <h2 className="font-editorial mt-3 text-3xl leading-tight tracking-tight text-[var(--text-main)] sm:text-5xl">
            Hal yang menjadi bagian dari{' '}
            <em className="not-italic text-[#285b47] dark:text-[#a5c9ae]">
              diri saya.
            </em>
          </h2>
          <p className="mt-4 text-base text-[var(--text-muted)]">
            Beberapa hal yang menggambarkan identitas akademik, ketertarikan,
            dan prinsip yang saya pegang.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {HIGHLIGHT_ITEMS.map((item) => {
            const isFeatured = Boolean(item.featured);
            return (
              <article
                key={item.index}
                className={`flex flex-col justify-between rounded-2xl border p-8 transition-transform duration-150 hover:-translate-y-1 ${
                  isFeatured
                    ? 'border-[var(--panel-green)] bg-[var(--panel-green)] text-[#fffef9]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-main)]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-editorial text-2xl tabular-nums ${
                        isFeatured ? 'text-[#d2bc8e]' : 'text-[var(--accent-gold)]'
                      }`}
                    >
                      {item.index}
                    </span>
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                        isFeatured ? 'bg-white/10' : 'bg-[var(--bg-soft)]'
                      }`}
                    >
                      <HighlightIcon index={item.index} featured={isFeatured} />
                    </div>
                  </div>

                  <p
                    className={`mt-8 text-xs font-semibold tracking-wider ${
                      isFeatured ? 'text-[#d2bc8e]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {item.label}
                  </p>
                  <h3 className="font-editorial mt-2 text-2xl leading-snug">
                    {item.title}
                  </h3>
                </div>

                <p
                  className={`mt-6 text-sm leading-relaxed ${
                    isFeatured ? 'text-[#fffef9]/85' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {item.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
