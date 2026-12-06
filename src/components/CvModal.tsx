import {useEffect, useState} from 'react';
import type {FormEvent} from 'react';
import {
  CheckCircle2,
  Download,
  KeyRound,
  Link2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  PencilLine,
  Phone,
  Printer,
  Save,
  X,
} from 'lucide-react';
import {DEFAULT_CV_DOCUMENT, PORTFOLIO_OWNER} from '../data/portfolio';
import type {CvDocument} from '../data/portfolio';
import {downloadCvPdf} from '../utils/generateCvPdf';

interface CvModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface OwnerAuthStatus {
  isConfigured: boolean;
  canClaimFirstRun: boolean;
}

function sanitizeSafeHttpUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(
      trimmed.startsWith('http://') || trimmed.startsWith('https://')
        ? trimmed
        : `https://${trimmed}`,
    );
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function CvModal({isOpen, onClose}: CvModalProps) {
  const [cv, setCv] = useState<CvDocument>(DEFAULT_CV_DOCUMENT);
  const [draft, setDraft] = useState<CvDocument>(DEFAULT_CV_DOCUMENT);
  const [ownerAuth, setOwnerAuth] = useState<OwnerAuthStatus>({
    isConfigured: true,
    canClaimFirstRun: false,
  });

  // Owner session token kept strictly in React memory (never localStorage/sessionStorage)
  const [ownerToken, setOwnerToken] = useState<string | null>(null);
  const [showOwnerAuthPanel, setShowOwnerAuthPanel] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [saveFeedback, setSaveFeedback] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saveBusy, setSaveBusy] = useState(false);
  const [pdfFeedback, setPdfFeedback] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    fetch('/api/cv')
      .then((res) => res.json())
      .then(
        (data: {
          ok?: boolean;
          cv?: CvDocument;
          ownerAuth?: OwnerAuthStatus;
        }) => {
          if (cancelled || !data.ok) return;
          if (data.cv) {
            setCv(data.cv);
            setDraft(data.cv);
          }
          if (data.ownerAuth) {
            setOwnerAuth(data.ownerAuth);
          }
        },
      )
      .catch(() => {
        // Keep default CV if offline
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeCv = isEditing && ownerToken ? draft : cv;
  const safeExternalLink = sanitizeSafeHttpUrl(activeCv.portfolioLink);

  const handlePrint = () => {
    setPdfFeedback('');
    window.print();
  };

  const handleDownloadPdf = () => {
    try {
      downloadCvPdf(cv);
      setPdfFeedback('File CV PDF berhasil diunduh.');
      window.setTimeout(() => setPdfFeedback(''), 3000);
    } catch {
      setPdfFeedback('Gagal membuat file PDF. Gunakan tombol Cetak CV.');
    }
  };

  const handleClaimPassword = async (event: FormEvent) => {
    event.preventDefault();
    setAuthError('');

    if (passwordInput.length < 8) {
      setAuthError('Kata sandi pemilik minimal 8 karakter.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setAuthBusy(true);
    try {
      const res = await fetch('/api/owner/claim', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({password: passwordInput}),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.token) {
        setAuthError(data.error || 'Gagal menetapkan kata sandi pemilik.');
        return;
      }
      setOwnerToken(data.token);
      setOwnerAuth({isConfigured: true, canClaimFirstRun: false});
      setShowOwnerAuthPanel(false);
      setIsEditing(true);
      setDraft(cv);
      setPasswordInput('');
      setConfirmPasswordInput('');
    } catch {
      setAuthError('Terjadi kendala koneksi saat menghubungi server.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleOwnerLogin = async (event: FormEvent) => {
    event.preventDefault();
    setAuthError('');

    if (!passwordInput) {
      setAuthError('Masukkan kata sandi pemilik.');
      return;
    }

    setAuthBusy(true);
    try {
      const res = await fetch('/api/owner/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({password: passwordInput}),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.token) {
        setAuthError(data.error || 'Kata sandi pemilik salah.');
        return;
      }
      setOwnerToken(data.token);
      setShowOwnerAuthPanel(false);
      setIsEditing(true);
      setDraft(cv);
      setPasswordInput('');
    } catch {
      setAuthError('Terjadi kendala koneksi saat menghubungi server.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveCv = async (event: FormEvent) => {
    event.preventDefault();
    if (!ownerToken) return;
    setSaveError('');
    setSaveFeedback('');
    setSaveBusy(true);

    try {
      const res = await fetch('/api/cv', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({cv: draft}),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        cv?: CvDocument;
        error?: string;
      };

      if (res.status === 401) {
        setOwnerToken(null);
        setIsEditing(false);
        setShowOwnerAuthPanel(true);
        setAuthError('Sesi pemilik berakhir. Silakan masuk kembali.');
        return;
      }

      if (!res.ok || !data.ok || !data.cv) {
        setSaveError(data.error || 'Gagal menyimpan perubahan CV.');
        return;
      }

      setCv(data.cv);
      setDraft(data.cv);
      setIsEditing(false);
      setSaveFeedback('Perubahan CV berhasil disimpan.');
      window.setTimeout(() => setSaveFeedback(''), 3500);
    } catch {
      setSaveError('Terjadi kendala koneksi saat menyimpan CV.');
    } finally {
      setSaveBusy(false);
    }
  };

  const handleLogoutOwner = () => {
    setOwnerToken(null);
    setIsEditing(false);
    setShowOwnerAuthPanel(false);
    setDraft(cv);
    setSaveFeedback('');
    setSaveError('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cv-modal-title"
      className="print-dialog-shell fixed inset-0 z-50 overflow-y-auto bg-black/70 p-4 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        className="print-dialog-card mx-auto my-2 max-w-4xl bg-[var(--bg-surface)] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Toolbar — disembunyikan saat cetak */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-soft)] px-6 py-4">
          <div>
            <p
              id="cv-modal-title"
              className="font-editorial text-lg text-[var(--text-main)]"
            >
              Curriculum Vitae
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {pdfFeedback ||
                saveFeedback ||
                'Dokumen profil resmi siap cetak dan unduh PDF (A4)'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {ownerToken && (
              <button
                type="button"
                onClick={() => {
                  setIsEditing((prev) => !prev);
                  setDraft(cv);
                  setSaveError('');
                }}
                className="inline-flex min-h-10 items-center gap-2 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-main)] transition-colors hover:border-[var(--accent-gold)] whitespace-nowrap shrink-0"
              >
                <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isEditing ? 'Lihat Pratinjau' : 'Edit CV'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex min-h-10 items-center gap-2 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-main)] transition-colors hover:border-[var(--accent-gold)] whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cetak CV</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex min-h-10 items-center gap-2 rounded-sm bg-[var(--panel-green)] px-4 py-2 text-xs font-semibold text-[#fffef9] transition-colors hover:bg-[var(--panel-green-hover)] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Unduh PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup tampilan CV"
              className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-main)] transition-colors hover:border-[var(--accent-gold)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Panel Login / Setup Pemilik — hanya tampil saat diklik pemilik */}
        {showOwnerAuthPanel && !ownerToken && (
          <div className="no-print border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-6 py-6">
            {ownerAuth.canClaimFirstRun ? (
              <form onSubmit={handleClaimPassword} className="max-w-lg space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#285b47] dark:text-[#a5c9ae]">
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                  <span>Pengaturan Kata Sandi Pemilik (Pertama Kali)</span>
                </div>
                <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                  Buat kata sandi pemilik agar hanya Anda yang dapat mengedit
                  isi CV. Pengunjung hanya dapat melihat, mencetak, dan
                  mengunduh PDF.
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="claim-pass"
                      className="block text-xs font-medium text-[var(--text-main)]"
                    >
                      Kata Sandi Pemilik
                    </label>
                    <input
                      id="claim-pass"
                      type="password"
                      minLength={8}
                      required
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="Minimal 8 karakter"
                      className="mt-1 w-full rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-main)] focus:border-[var(--accent-gold)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="claim-pass-confirm"
                      className="block text-xs font-medium text-[var(--text-main)]"
                    >
                      Konfirmasi Kata Sandi
                    </label>
                    <input
                      id="claim-pass-confirm"
                      type="password"
                      minLength={8}
                      required
                      value={confirmPasswordInput}
                      onChange={(e) => setConfirmPasswordInput(e.target.value)}
                      placeholder="Ulangi kata sandi"
                      className="mt-1 w-full rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-main)] focus:border-[var(--accent-gold)] focus:outline-none"
                    />
                  </div>
                </div>
                {authError && (
                  <p className="text-xs text-red-700 dark:text-red-300">
                    {authError}
                  </p>
                )}
                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="inline-flex min-h-9 items-center gap-2 rounded-sm bg-[var(--panel-green)] px-4 py-2 text-xs font-semibold text-[#fffef9] hover:bg-[var(--panel-green-hover)] disabled:opacity-70"
                  >
                    <span>
                      {authBusy ? 'Menyimpan...' : 'Tetapkan Kata Sandi & Edit'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowOwnerAuthPanel(false)}
                    className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)]"
                  >
                    Batal
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleOwnerLogin} className="max-w-md space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#285b47] dark:text-[#a5c9ae]">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  <span>Masuk Pemilik Portofolio</span>
                </div>
                <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                  Masukkan kata sandi pemilik untuk mengubah isi CV. Pengunjung
                  umum tidak memiliki akses edit.
                </p>
                <div>
                  <label
                    htmlFor="owner-pass"
                    className="block text-xs font-medium text-[var(--text-main)]"
                  >
                    Kata Sandi Pemilik
                  </label>
                  <input
                    id="owner-pass"
                    type="password"
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Masukkan kata sandi pemilik"
                    className="mt-1 w-full rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-main)] focus:border-[var(--accent-gold)] focus:outline-none"
                  />
                </div>
                {authError && (
                  <p className="text-xs text-red-700 dark:text-red-300">
                    {authError}
                  </p>
                )}
                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="inline-flex min-h-9 items-center gap-2 rounded-sm bg-[var(--panel-green)] px-4 py-2 text-xs font-semibold text-[#fffef9] hover:bg-[var(--panel-green-hover)] disabled:opacity-70"
                  >
                    <span>{authBusy ? 'Memverifikasi...' : 'Masuk'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowOwnerAuthPanel(false)}
                    className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)]"
                  >
                    Batal
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Form Editor Khusus Pemilik — hanya dirender saat ownerToken terverifikasi */}
        {isEditing && ownerToken && (
          <form
            onSubmit={handleSaveCv}
            className="no-print space-y-6 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-6 py-6 sm:px-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold tracking-wider text-[#285b47] dark:text-[#a5c9ae]">
                Mode Edit Pemilik — Perubahan tersimpan untuk semua pengunjung
              </p>
              {saveFeedback && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#285b47] dark:text-[#a5c9ae]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{saveFeedback}</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="edit-headline"
                  className="block text-xs font-semibold text-[var(--text-main)]"
                >
                  Headline / Posisi
                </label>
                <input
                  id="edit-headline"
                  type="text"
                  required
                  value={draft.headline}
                  onChange={(e) =>
                    setDraft((prev) => ({...prev, headline: e.target.value}))
                  }
                  className="mt-1 w-full rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-main)] focus:border-[var(--accent-gold)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-phone"
                  className="block text-xs font-semibold text-[var(--text-main)]"
                >
                  No. Telepon / WhatsApp (opsional)
                </label>
                <input
                  id="edit-phone"
                  type="tel"
                  value={draft.phone}
                  placeholder="Contoh: 0812-xxxx-xxxx"
                  onChange={(e) =>
                    setDraft((prev) => ({...prev, phone: e.target.value}))
                  }
                  className="mt-1 w-full rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-main)] focus:border-[var(--accent-gold)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-link"
                  className="block text-xs font-semibold text-[var(--text-main)]"
                >
                  Tautan LinkedIn / GitHub (opsional)
                </label>
                <input
                  id="edit-link"
                  type="url"
                  value={draft.portfolioLink}
                  placeholder="https://linkedin.com/in/..."
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      portfolioLink: e.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-main)] focus:border-[var(--accent-gold)] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="edit-summary"
                  className="block text-xs font-semibold text-[var(--text-main)]"
                >
                  Ringkasan Profil
                </label>
                <textarea
                  id="edit-summary"
                  rows={3}
                  required
                  value={draft.summary}
                  onChange={(e) =>
                    setDraft((prev) => ({...prev, summary: e.target.value}))
                  }
                  className="mt-1 w-full rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-main)] focus:border-[var(--accent-gold)] focus:outline-none"
                />
              </div>
            </div>

            {/* Edit Pendidikan */}
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[var(--text-main)]">
                Pendidikan
              </p>
              {draft.education.map((edu, index) => (
                <div
                  key={`${edu.institution}-${index}`}
                  className="grid grid-cols-1 gap-3 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:grid-cols-3"
                >
                  <input
                    type="text"
                    aria-label={`Institusi pendidikan ${index + 1}`}
                    value={edu.institution}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        education: prev.education.map((item, i) =>
                          i === index
                            ? {...item, institution: e.target.value}
                            : item,
                        ),
                      }))
                    }
                    placeholder="Institusi"
                    className="rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-main)]"
                  />
                  <input
                    type="text"
                    aria-label={`Program studi ${index + 1}`}
                    value={edu.program}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        education: prev.education.map((item, i) =>
                          i === index ? {...item, program: e.target.value} : item,
                        ),
                      }))
                    }
                    placeholder="Program / Jurusan"
                    className="rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-main)]"
                  />
                  <input
                    type="text"
                    aria-label={`Periode pendidikan ${index + 1}`}
                    value={edu.period}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        education: prev.education.map((item, i) =>
                          i === index ? {...item, period: e.target.value} : item,
                        ),
                      }))
                    }
                    placeholder="Periode (mis. 2024 – Sekarang)"
                    className="rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-main)]"
                  />
                  <textarea
                    rows={2}
                    aria-label={`Deskripsi pendidikan ${index + 1}`}
                    value={edu.description}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        education: prev.education.map((item, i) =>
                          i === index
                            ? {...item, description: e.target.value}
                            : item,
                        ),
                      }))
                    }
                    placeholder="Deskripsi singkat"
                    className="rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-main)] sm:col-span-3"
                  />
                </div>
              ))}
            </div>

            {/* Edit Pengalaman */}
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[var(--text-main)]">
                Pengalaman
              </p>
              {draft.experience.map((exp, index) => (
                <div
                  key={`${exp.organization}-${index}`}
                  className="grid grid-cols-1 gap-3 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:grid-cols-3"
                >
                  <input
                    type="text"
                    aria-label={`Peran pengalaman ${index + 1}`}
                    value={exp.role}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        experience: prev.experience.map((item, i) =>
                          i === index ? {...item, role: e.target.value} : item,
                        ),
                      }))
                    }
                    placeholder="Peran / Posisi"
                    className="rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-main)]"
                  />
                  <input
                    type="text"
                    aria-label={`Organisasi pengalaman ${index + 1}`}
                    value={exp.organization}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        experience: prev.experience.map((item, i) =>
                          i === index
                            ? {...item, organization: e.target.value}
                            : item,
                        ),
                      }))
                    }
                    placeholder="Instansi / Perusahaan"
                    className="rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-main)]"
                  />
                  <input
                    type="text"
                    aria-label={`Periode pengalaman ${index + 1}`}
                    value={exp.period}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        experience: prev.experience.map((item, i) =>
                          i === index ? {...item, period: e.target.value} : item,
                        ),
                      }))
                    }
                    placeholder="Periode"
                    className="rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-main)]"
                  />
                  <textarea
                    rows={2}
                    aria-label={`Deskripsi pengalaman ${index + 1}`}
                    value={exp.description}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        experience: prev.experience.map((item, i) =>
                          i === index
                            ? {...item, description: e.target.value}
                            : item,
                        ),
                      }))
                    }
                    placeholder="Deskripsi pengalaman"
                    className="rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-main)] sm:col-span-3"
                  />
                </div>
              ))}
            </div>

            {/* Edit Keahlian & Bahasa */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="edit-tech-skills"
                  className="block text-xs font-semibold text-[var(--text-main)]"
                >
                  Keahlian Teknis (pisah koma)
                </label>
                <textarea
                  id="edit-tech-skills"
                  rows={3}
                  value={draft.technicalSkills.join(', ')}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      technicalSkills: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    }))
                  }
                  className="mt-1 w-full rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-main)]"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-soft-skills"
                  className="block text-xs font-semibold text-[var(--text-main)]"
                >
                  Kolaborasi &amp; Administrasi (pisah koma)
                </label>
                <textarea
                  id="edit-soft-skills"
                  rows={3}
                  value={draft.softSkills.join(', ')}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      softSkills: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    }))
                  }
                  className="mt-1 w-full rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-main)]"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-languages"
                  className="block text-xs font-semibold text-[var(--text-main)]"
                >
                  Bahasa (pisah koma)
                </label>
                <textarea
                  id="edit-languages"
                  rows={3}
                  value={draft.languages.join(', ')}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      languages: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    }))
                  }
                  className="mt-1 w-full rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-main)]"
                />
              </div>
            </div>

            {saveError && (
              <p className="text-xs text-red-700 dark:text-red-300">
                {saveError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={saveBusy}
                className="inline-flex min-h-10 items-center gap-2 rounded-sm bg-[var(--panel-green)] px-5 py-2 text-xs font-semibold text-[#fffef9] hover:bg-[var(--panel-green-hover)] disabled:opacity-70"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{saveBusy ? 'Menyimpan...' : 'Simpan Perubahan CV'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setDraft(cv);
                }}
                className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)]"
              >
                Batal
              </button>
            </div>
          </form>
        )}

        {/* Dokumen CV A4 (Read-Only untuk pengunjung & siap cetak) */}
        <article
          id="printable-cv"
          className="print-only-cv bg-[#fffef9] p-8 text-[#202a24] sm:p-12"
        >
          <header className="border-b-2 border-[#173d30] pb-6">
            <p className="text-xs font-bold tracking-[0.16em] text-[#a88952]">
              CURRICULUM VITAE
            </p>
            <h1 className="font-editorial mt-2 text-3xl leading-tight text-[#173d30] sm:text-4xl">
              {PORTFOLIO_OWNER.fullName}
            </h1>
            <p className="mt-1.5 text-sm font-semibold text-[#285b47]">
              {activeCv.headline}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#4b564f]">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-[#173d30]" aria-hidden="true" />
                <span>{PORTFOLIO_OWNER.email}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#173d30]" aria-hidden="true" />
                <span>Cilacap, {PORTFOLIO_OWNER.domicileDetail}</span>
              </span>
              {activeCv.phone.trim() && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-[#173d30]" aria-hidden="true" />
                  <span>{activeCv.phone.trim()}</span>
                </span>
              )}
              {safeExternalLink && (
                <a
                  href={safeExternalLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#173d30] underline underline-offset-2"
                >
                  <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{safeExternalLink.replace(/^https?:\/\//, '')}</span>
                </a>
              )}
            </div>
          </header>

          <section className="mt-6 border-b border-[#deded3] pb-6">
            <h2 className="text-xs font-bold tracking-[0.14em] text-[#173d30]">
              RINGKASAN PROFIL
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#38433c]">
              {activeCv.summary}
            </p>
          </section>

          <section className="mt-6 border-b border-[#deded3] pb-6">
            <h2 className="text-xs font-bold tracking-[0.14em] text-[#173d30]">
              PENDIDIKAN
            </h2>
            <div className="mt-4 space-y-5">
              {activeCv.education.map((edu, index) => (
                <div key={`${edu.institution}-${index}`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-base font-bold text-[#202a24]">
                      {edu.institution}
                    </h3>
                    {edu.period && (
                      <span className="text-xs font-semibold tabular-nums text-[#285b47]">
                        {edu.period}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs font-semibold text-[#5d6860]">
                    {edu.program}
                    {edu.level ? ` · ${edu.level}` : ''}
                  </p>
                  {edu.description && (
                    <p className="mt-1.5 text-sm leading-relaxed text-[#38433c]">
                      {edu.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="mt-6 border-b border-[#deded3] pb-6">
            <h2 className="text-xs font-bold tracking-[0.14em] text-[#173d30]">
              PENGALAMAN
            </h2>
            <div className="mt-4 space-y-4">
              {activeCv.experience.map((exp, index) => (
                <div key={`${exp.organization}-${index}`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-base font-bold text-[#202a24]">
                      {exp.role}
                    </h3>
                    <span className="text-xs font-semibold text-[#5d6860]">
                      {[exp.location, exp.period].filter(Boolean).join(' · ')}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-semibold text-[#285b47]">
                    {exp.division
                      ? `${exp.division} — ${exp.organization}`
                      : exp.organization}
                  </p>
                  {exp.description && (
                    <p className="mt-1.5 text-sm leading-relaxed text-[#38433c]">
                      {exp.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="mt-6 grid grid-cols-1 gap-8 sm:grid-cols-2">
            <div>
              <h2 className="text-xs font-bold tracking-[0.14em] text-[#173d30]">
                KEAHLIAN TEKNIS
              </h2>
              <ul className="mt-3 space-y-1.5 text-sm text-[#38433c]">
                {activeCv.technicalSkills.map((skill) => (
                  <li key={skill} className="flex items-start gap-2">
                    <span className="text-[#a88952]" aria-hidden="true">
                      ·
                    </span>
                    <span>{skill}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-6">
              <div>
                <h2 className="text-xs font-bold tracking-[0.14em] text-[#173d30]">
                  KEMAMPUAN KOLABORASI &amp; ADMINISTRASI
                </h2>
                <ul className="mt-3 space-y-1.5 text-sm text-[#38433c]">
                  {activeCv.softSkills.map((skill) => (
                    <li key={skill} className="flex items-start gap-2">
                      <span className="text-[#a88952]" aria-hidden="true">
                        ·
                      </span>
                      <span>{skill}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h2 className="text-xs font-bold tracking-[0.14em] text-[#173d30]">
                  BAHASA
                </h2>
                <p className="mt-2.5 text-sm text-[#38433c]">
                  {activeCv.languages.join(' · ')}
                </p>
              </div>
            </div>
          </section>
        </article>

        {/* Footer bar khusus pemilik — disembunyikan saat cetak */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] bg-[var(--bg-soft)] px-6 py-3">
          <span className="text-xs text-[var(--text-muted)]">
            {ownerToken
              ? 'Masuk sebagai pemilik portofolio'
              : 'Tampilan baca-saja untuk pengunjung'}
          </span>

          {ownerToken ? (
            <button
              type="button"
              onClick={handleLogoutOwner}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-main)] hover:text-[var(--accent-gold)]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Keluar Mode Pemilik</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setShowOwnerAuthPanel((prev) => !prev);
                setAuthError('');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-main)]"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Masuk Pemilik (Edit CV)</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
