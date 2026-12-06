import {FileText} from 'lucide-react';
import {ABOUT_DETAILS, PORTFOLIO_OWNER} from '../data/portfolio';

interface AboutSectionProps {
  onOpenCv: () => void;
}

export function AboutSection({onOpenCv}: AboutSectionProps) {
  return (
    <section
      id="about"
      className="border-t border-[var(--border-hairline)] bg-[var(--bg-soft)] py-20 md:py-28"
    >
      <div className="mx-auto max-w-6xl px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#285b47] dark:text-[#a5c9ae]">
            01. Tentang Saya
          </p>
          <h2 className="font-editorial mt-3 text-3xl leading-tight tracking-tight text-[var(--text-main)] sm:text-5xl">
            Mengenal lebih dekat{' '}
            <em className="not-italic text-[#285b47] dark:text-[#a5c9ae]">
              perjalanan saya.
            </em>
          </h2>
          <p className="mt-4 text-base text-[var(--text-muted)]">
            Sebuah ruang untuk mengenal latar belakang, ketertarikan, dan
            prinsip yang menjadi bagian dari perjalanan saya.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between bg-[var(--panel-green)] p-8 text-[#fffef9] sm:p-12 lg:col-span-6">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#d2bc8e]">
                Perkenalan Singkat
              </p>
              <h3 className="font-editorial mt-5 text-3xl leading-tight sm:text-4xl">
                Mengubah ide menjadi sesuatu yang berarti.
              </h3>
              <p className="mt-5 text-sm leading-relaxed text-[#fffef9]/80 sm:text-base">
                Saya percaya proses belajar, rasa ingin tahu, dan konsistensi
                adalah bagian penting untuk menghasilkan karya yang baik. Bagi
                saya, teknologi bukan hanya tentang alat, tetapi juga tentang
                bagaimana menciptakan solusi yang bermanfaat.
              </p>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6">
              <p className="font-editorial text-xl text-[#d2bc8e]">
                {PORTFOLIO_OWNER.fullName}
              </p>
              <button
                type="button"
                onClick={onOpenCv}
                className="inline-flex min-h-10 items-center gap-2 rounded-sm border border-[#d2bc8e]/45 px-4 py-2 text-xs font-semibold text-[#fffef9] transition-colors duration-150 hover:bg-white/10 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d2bc8e]"
              >
                <FileText className="h-3.5 w-3.5 text-[#d2bc8e]" aria-hidden="true" />
                <span>Curriculum Vitae (PDF)</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between lg:col-span-6">
            {ABOUT_DETAILS.map((item) => (
              <div
                key={item.index}
                className="flex items-start gap-6 border-b border-[var(--border-hairline)] py-6 first:pt-2 last:border-b-0"
              >
                <span className="font-editorial text-2xl tabular-nums text-[var(--accent-gold)]">
                  {item.index}
                </span>
                <div>
                  <p className="text-xs font-semibold tracking-wider text-[var(--text-muted)]">
                    {item.label}
                  </p>
                  <h3 className="mt-1 text-base font-bold text-[var(--text-main)]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
