import {PORTFOLIO_OWNER} from '../data/portfolio';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[var(--border-hairline)] py-8">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 sm:flex-row sm:items-center">
        <a
          href="#home"
          className="font-editorial text-lg text-[var(--text-main)] whitespace-nowrap shrink-0"
        >
          {PORTFOLIO_OWNER.brandShort} {PORTFOLIO_OWNER.brandName}
        </a>

        <p className="text-xs text-[var(--text-muted)]">
          {PORTFOLIO_OWNER.tagline}
        </p>

        <p className="text-xs tabular-nums text-[var(--text-muted)]">
          © {year} {PORTFOLIO_OWNER.fullName}.
        </p>
      </div>
    </footer>
  );
}
