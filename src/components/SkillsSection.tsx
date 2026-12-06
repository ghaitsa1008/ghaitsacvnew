import {useState} from 'react';
import {ChevronDown, Code2, Terminal, Users} from 'lucide-react';
import {SKILL_ITEMS} from '../data/portfolio';
import type {SkillItem} from '../data/portfolio';

type FilterCategory = 'all' | SkillItem['category'];

const FILTER_OPTIONS: {value: FilterCategory; label: string}[] = [
  {value: 'all', label: 'Semua Bidang'},
  {value: 'web', label: 'Pengembangan Web'},
  {value: 'engineering', label: 'Rekayasa Perangkat Lunak'},
  {value: 'collaboration', label: 'Kolaborasi'},
];

function SkillIcon({category}: {category: SkillItem['category']}) {
  const cls = 'h-6 w-6 text-[#285b47] dark:text-[#a5c9ae]';
  if (category === 'web') return <Code2 className={cls} aria-hidden="true" />;
  if (category === 'engineering')
    return <Terminal className={cls} aria-hidden="true" />;
  return <Users className={cls} aria-hidden="true" />;
}

export function SkillsSection() {
  const [filter, setFilter] = useState<FilterCategory>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const visibleSkills =
    filter === 'all'
      ? SKILL_ITEMS
      : SKILL_ITEMS.filter((item) => item.category === filter);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({...prev, [id]: !prev[id]}));
  };

  return (
    <section
      id="skills"
      className="border-t border-[var(--border-hairline)] bg-[var(--bg-soft)] py-20 md:py-28"
    >
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#285b47] dark:text-[#a5c9ae]">
              04. Keahlian
            </p>
            <h2 className="font-editorial mt-3 text-3xl leading-tight tracking-tight text-[var(--text-main)] sm:text-5xl">
              Bidang yang terus{' '}
              <em className="not-italic text-[#285b47] dark:text-[#a5c9ae]">
                saya kembangkan.
              </em>
            </h2>
            <p className="mt-4 text-base text-[var(--text-muted)]">
              Kumpulan pengetahuan dan kemampuan yang menjadi bagian dari proses
              belajar saya.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter bidang keahlian"
            className="flex flex-wrap items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1"
          >
            {FILTER_OPTIONS.map((option) => {
              const active = filter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setFilter(option.value)}
                  className={`rounded-sm px-3.5 py-2 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-gold)] ${
                    active
                      ? 'bg-[var(--panel-green)] text-[#fffef9]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {visibleSkills.map((item) => {
            const isExpanded = Boolean(expandedIds[item.id]);
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-7 transition-colors duration-150 hover:border-[var(--accent-gold)]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-editorial text-2xl tabular-nums text-[var(--accent-gold)]">
                      {item.index}
                    </span>
                    <SkillIcon category={item.category} />
                  </div>

                  <h3 className="mt-7 text-lg font-bold text-[var(--text-main)]">
                    {item.title}
                  </h3>

                  <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
                    {item.description}
                  </p>

                  <p className="mt-5 text-xs font-medium leading-relaxed text-[var(--text-muted)]">
                    {item.topics.join(' · ')}
                  </p>
                </div>

                <div className="mt-6 border-t border-[var(--border-hairline)] pt-4">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleExpand(item.id)}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[#285b47] transition-colors hover:text-[var(--accent-gold)] dark:text-[#a5c9ae] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-gold)]"
                  >
                    <span>
                      {isExpanded ? 'Tutup fokus belajar' : 'Lihat fokus belajar'}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-150 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {isExpanded && (
                    <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[var(--text-muted)]">
                      {item.learningFocus.map((point) => (
                        <li key={point} className="flex items-start gap-2">
                          <span aria-hidden="true" className="text-[var(--accent-gold)]">
                            —
                          </span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
