import {useState} from 'react';
import type {FormEvent} from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Mail,
  Send,
} from 'lucide-react';
import {PORTFOLIO_OWNER} from '../data/portfolio';

interface FieldErrors {
  fullName?: string;
  email?: string;
  message?: string;
}

type SubmitStatus =
  | {type: 'idle'}
  | {type: 'submitting'}
  | {type: 'success'; text: string}
  | {type: 'activation_required'; text: string}
  | {type: 'error'; text: string; mailtoHref: string};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function buildMailtoHref(params: {
  recipient: string;
  fullName: string;
  email: string;
  subject: string;
  message: string;
}): string {
  const subjectText = params.subject.trim()
    ? `[Portfolio] ${params.subject.trim()}`
    : `[Portfolio] Pesan dari ${params.fullName.trim()}`;
  const bodyText = [
    `Nama: ${params.fullName.trim()}`,
    `Email: ${params.email.trim()}`,
    '',
    params.message.trim(),
  ].join('\n');

  return `mailto:${encodeURIComponent(params.recipient)}?subject=${encodeURIComponent(
    subjectText,
  )}&body=${encodeURIComponent(bodyText)}`;
}

export function ContactSection() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<SubmitStatus>({type: 'idle'});
  const [copied, setCopied] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState('');

  const validateField = (
    field: keyof FieldErrors,
    value: string,
  ): string | undefined => {
    const trimmed = value.trim();
    if (field === 'fullName') {
      if (trimmed.length < 2) {
        return 'Nama harus terdiri dari minimal 2 karakter.';
      }
      return undefined;
    }
    if (field === 'email') {
      if (!EMAIL_PATTERN.test(trimmed)) {
        return 'Masukkan alamat email yang valid.';
      }
      return undefined;
    }
    if (field === 'message') {
      if (trimmed.length < 10) {
        return 'Pesan minimal terdiri dari 10 karakter.';
      }
      return undefined;
    }
    return undefined;
  };

  const handleCopyEmail = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(PORTFOLIO_OWNER.email);
      } else {
        const input = document.createElement('textarea');
        input.value = PORTFOLIO_OWNER.email;
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        input.remove();
      }
      setCopied(true);
      setCopyFeedback('Alamat email berhasil disalin.');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyFeedback('Gagal menyalin email. Silakan salin secara manual.');
    }
  };

  const submitViaFormSubmit = async (recipient: string) => {
    const cleanSubject = subject.trim()
      ? `[Portfolio] ${subject.trim()}`
      : `[Portfolio] Pesan baru dari ${fullName.trim()}`;

    const response = await fetch(
      `https://formsubmit.co/ajax/${encodeURIComponent(recipient)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name: fullName.trim(),
          email: email.trim(),
          _replyto: email.trim(),
          _subject: cleanSubject,
          message: message.trim(),
          _template: 'table',
          _captcha: 'false',
        }),
      },
    );

    const result = (await response.json().catch(() => ({}))) as {
      success?: boolean | string;
      message?: string;
    };

    const resultMsg = String(result.message || '');
    const needsActivation =
      /activate|activation|confirm/i.test(resultMsg) &&
      result.success !== true &&
      result.success !== 'true';

    if (needsActivation) {
      return {ok: true as const, activationRequired: true as const};
    }

    if (response.ok && (result.success === true || result.success === 'true')) {
      return {ok: true as const, activationRequired: false as const};
    }

    throw new Error(resultMsg || 'FormSubmit request failed');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: FieldErrors = {
      fullName: validateField('fullName', fullName),
      email: validateField('email', email),
      message: validateField('message', message),
    };

    setErrors(nextErrors);
    if (nextErrors.fullName || nextErrors.email || nextErrors.message) {
      setStatus({
        type: 'error',
        text: 'Periksa kembali data yang Anda masukkan.',
        mailtoHref: buildMailtoHref({
          recipient: PORTFOLIO_OWNER.email,
          fullName,
          email,
          subject,
          message,
        }),
      });
      return;
    }

    setStatus({type: 'submitting'});

    const fallbackMailto = buildMailtoHref({
      recipient: PORTFOLIO_OWNER.email,
      fullName,
      email,
      subject,
      message,
    });

    try {
      const apiRes = await fetch('/api/contact', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
          website,
        }),
      });

      const apiData = (await apiRes.json().catch(() => ({}))) as {
        ok?: boolean;
        delivery?: string;
        recipient?: string;
        message?: string;
        error?: string;
        fallbackMode?: string;
      };

      const targetEmail = apiData.recipient || PORTFOLIO_OWNER.email;

      if (apiRes.ok && (apiData.delivery === 'smtp' || apiData.delivery === 'resend' || apiData.delivery === 'accepted')) {
        setStatus({
          type: 'success',
          text: `Pesan berhasil dikirim ke ${targetEmail}! Terima kasih telah menghubungi.`,
        });
        setFullName('');
        setEmail('');
        setSubject('');
        setMessage('');
        setErrors({});
        return;
      }

      if (
        (apiRes.ok && apiData.delivery === 'client_forward') ||
        apiData.fallbackMode === 'client_forward'
      ) {
        const forwarded = await submitViaFormSubmit(targetEmail);
        if (forwarded.activationRequired) {
          setStatus({
            type: 'activation_required',
            text: `Pesan sedang diproses ke ${targetEmail}. Untuk pengiriman pertama kali, silakan buka inbox ${targetEmail} (atau folder Spam) dan klik tautan aktivasi FormSubmit agar semua pesan berikutnya langsung masuk otomatis.`,
          });
        } else {
          setStatus({
            type: 'success',
            text: `Pesan berhasil dikirim ke ${targetEmail}! Terima kasih telah menghubungi.`,
          });
        }
        setFullName('');
        setEmail('');
        setSubject('');
        setMessage('');
        setErrors({});
        return;
      }

      setStatus({
        type: 'error',
        text:
          apiData.error ||
          'Gagal mengirim pesan secara otomatis. Silakan kirim langsung lewat aplikasi email Anda.',
        mailtoHref: fallbackMailto,
      });
    } catch {
      try {
        const forwarded = await submitViaFormSubmit(PORTFOLIO_OWNER.email);
        if (forwarded.activationRequired) {
          setStatus({
            type: 'activation_required',
            text: `Pesan sedang diproses ke ${PORTFOLIO_OWNER.email}. Silakan cek inbox ${PORTFOLIO_OWNER.email} dan klik tautan aktivasi FormSubmit pada email pertama.`,
          });
        } else {
          setStatus({
            type: 'success',
            text: `Pesan berhasil dikirim ke ${PORTFOLIO_OWNER.email}! Terima kasih telah menghubungi.`,
          });
        }
        setFullName('');
        setEmail('');
        setSubject('');
        setMessage('');
        setErrors({});
      } catch {
        setStatus({
          type: 'error',
          text: 'Koneksi pengiriman pesan gagal. Anda dapat mengirim pesan langsung melalui aplikasi email di bawah ini.',
          mailtoHref: fallbackMailto,
        });
      }
    }
  };

  return (
    <section id="contact" className="py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid grid-cols-1 gap-12 bg-[var(--panel-green)] p-8 text-[#fffef9] sm:p-12 lg:grid-cols-12 lg:gap-14 lg:p-16">
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-[#d2bc8e]">
                05. Hubungi Saya
              </p>
              <h2 className="font-editorial mt-4 text-4xl leading-tight tracking-tight sm:text-5xl">
                Mari ciptakan sesuatu{' '}
                <em className="not-italic text-[#d2bc8e]">yang berarti.</em>
              </h2>
              <p className="mt-5 max-w-md text-sm leading-relaxed text-[#fffef9]/80 sm:text-base">
                Terbuka untuk terhubung, berbagi ide, bertukar pengalaman, dan
                menjelajahi kesempatan baru. Setiap pesan dari formulir ini
                diteruskan langsung ke email saya.
              </p>
            </div>

            <div className="mt-10 border-t border-white/20 pt-6">
              <p className="text-xs font-semibold tracking-[0.14em] text-[#d2bc8e]">
                Email Tujuan
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <a
                  href={`mailto:${PORTFOLIO_OWNER.email}`}
                  className="text-sm font-semibold text-[#fffef9] underline-offset-4 hover:underline sm:text-base break-all focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d2bc8e]"
                >
                  {PORTFOLIO_OWNER.email}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  aria-label="Salin alamat email"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/30 text-[#fffef9] transition-colors duration-150 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d2bc8e]"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-[#d2bc8e]" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              <p
                aria-live="polite"
                className="mt-2 min-h-5 text-xs text-[#d2bc8e]"
              >
                {copyFeedback}
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="border border-white/15 bg-white/[0.07] p-6 sm:p-8 lg:col-span-6"
          >
            <div className="flex items-center justify-between border-b border-white/15 pb-4 text-xs font-semibold tracking-[0.14em] text-[#d2bc8e]">
              <span>Kirim Pesan ke Email</span>
              <Send className="h-4 w-4" aria-hidden="true" />
            </div>

            <div className="sr-only" aria-hidden="true">
              <label htmlFor="website">Website</label>
              <input
                id="website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            <div className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="fullName"
                  className="block text-xs font-semibold text-[#fffef9]/90"
                >
                  Nama lengkap
                </label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  required
                  minLength={2}
                  placeholder="Masukkan nama Anda"
                  value={fullName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFullName(val);
                    if (errors.fullName) {
                      setErrors((prev) => ({
                        ...prev,
                        fullName: validateField('fullName', val),
                      }));
                    }
                  }}
                  onBlur={() =>
                    setErrors((prev) => ({
                      ...prev,
                      fullName: validateField('fullName', fullName),
                    }))
                  }
                  aria-invalid={Boolean(errors.fullName)}
                  className={`mt-2 block w-full rounded-sm border bg-white/[0.08] px-3.5 py-3 text-sm text-[#fffef9] placeholder:text-[#fffef9]/45 focus:outline-none ${
                    errors.fullName
                      ? 'border-[#ffaaa0]'
                      : 'border-white/20 focus:border-[#d2bc8e]'
                  }`}
                />
                {errors.fullName && (
                  <p className="mt-1.5 text-xs text-[#ffc0b8]">{errors.fullName}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-semibold text-[#fffef9]/90"
                >
                  Alamat email Anda
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="nama@email.com"
                  value={email}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEmail(val);
                    if (errors.email) {
                      setErrors((prev) => ({
                        ...prev,
                        email: validateField('email', val),
                      }));
                    }
                  }}
                  onBlur={() =>
                    setErrors((prev) => ({
                      ...prev,
                      email: validateField('email', email),
                    }))
                  }
                  aria-invalid={Boolean(errors.email)}
                  className={`mt-2 block w-full rounded-sm border bg-white/[0.08] px-3.5 py-3 text-sm text-[#fffef9] placeholder:text-[#fffef9]/45 focus:outline-none ${
                    errors.email
                      ? 'border-[#ffaaa0]'
                      : 'border-white/20 focus:border-[#d2bc8e]'
                  }`}
                />
                {errors.email && (
                  <p className="mt-1.5 text-xs text-[#ffc0b8]">{errors.email}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="subject"
                  className="block text-xs font-semibold text-[#fffef9]/90"
                >
                  Subjek <span className="font-normal text-[#fffef9]/60">(opsional)</span>
                </label>
                <input
                  id="subject"
                  name="subject"
                  type="text"
                  maxLength={140}
                  placeholder="Misalnya: Kolaborasi proyek atau perkenalan"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-2 block w-full rounded-sm border border-white/20 bg-white/[0.08] px-3.5 py-3 text-sm text-[#fffef9] placeholder:text-[#fffef9]/45 focus:border-[#d2bc8e] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="message"
                  className="block text-xs font-semibold text-[#fffef9]/90"
                >
                  Pesan
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows={4}
                  required
                  minLength={10}
                  placeholder="Tuliskan pesan Anda..."
                  value={message}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMessage(val);
                    if (errors.message) {
                      setErrors((prev) => ({
                        ...prev,
                        message: validateField('message', val),
                      }));
                    }
                  }}
                  onBlur={() =>
                    setErrors((prev) => ({
                      ...prev,
                      message: validateField('message', message),
                    }))
                  }
                  aria-invalid={Boolean(errors.message)}
                  className={`mt-2 block w-full resize-y rounded-sm border bg-white/[0.08] px-3.5 py-3 text-sm text-[#fffef9] placeholder:text-[#fffef9]/45 focus:outline-none ${
                    errors.message
                      ? 'border-[#ffaaa0]'
                      : 'border-white/20 focus:border-[#d2bc8e]'
                  }`}
                />
                {errors.message && (
                  <p className="mt-1.5 text-xs text-[#ffc0b8]">{errors.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={status.type === 'submitting'}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-sm bg-[#f6f4ed] px-5 py-3 text-sm font-bold text-[#173d30] transition-colors duration-150 hover:bg-[#eeece3] disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d2bc8e]"
              >
                <span>
                  {status.type === 'submitting' ? 'Mengirim pesan...' : 'Kirim Pesan'}
                </span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>

              {status.type === 'success' && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 border border-[#a5c9ae]/40 bg-[#a5c9ae]/10 p-3.5 text-xs leading-relaxed text-[#e8f5ec]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#a5c9ae]" aria-hidden="true" />
                  <span>{status.text}</span>
                </div>
              )}

              {status.type === 'activation_required' && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 border border-[#d2bc8e]/50 bg-[#d2bc8e]/10 p-3.5 text-xs leading-relaxed text-[#f7ebd1]"
                >
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#d2bc8e]" aria-hidden="true" />
                  <span>{status.text}</span>
                </div>
              )}

              {status.type === 'error' && (
                <div
                  role="alert"
                  className="space-y-2.5 border border-[#ffc0b8]/45 bg-[#ffc0b8]/10 p-3.5 text-xs leading-relaxed text-[#ffd9d4]"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#ffc0b8]" aria-hidden="true" />
                    <span>{status.text}</span>
                  </div>
                  <a
                    href={status.mailtoHref}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#fffef9] underline underline-offset-4 hover:text-[#d2bc8e]"
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Kirim via Aplikasi Email ({PORTFOLIO_OWNER.email})</span>
                  </a>
                </div>
              )}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
