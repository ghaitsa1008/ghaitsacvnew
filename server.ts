import dotenv from 'dotenv';
import express from 'express';
import type {Request, Response} from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import nodemailer from 'nodemailer';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const RECIPIENT_EMAIL =
  process.env.CONTACT_RECIPIENT_EMAIL?.trim() || 'kesyafaghaitsa@gmail.com';

const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() ||
  crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 2 * 60 * 60 * 1000;

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'owner-cv.json');

interface ContactPayload {
  fullName?: unknown;
  email?: unknown;
  subject?: unknown;
  message?: unknown;
  website?: unknown;
}

interface CvEducationEntry {
  institution: string;
  program: string;
  level: string;
  period: string;
  description: string;
}

interface CvExperienceEntry {
  role: string;
  organization: string;
  division: string;
  location: string;
  period: string;
  description: string;
}

interface CvDocument {
  headline: string;
  summary: string;
  phone: string;
  portfolioLink: string;
  education: CvEducationEntry[];
  experience: CvExperienceEntry[];
  technicalSkills: string[];
  softSkills: string[];
  languages: string[];
}

interface OwnerCredentialHash {
  salt: string;
  hash: string;
  claimedAt: string;
}

interface PersistedStore {
  ownerCredential?: OwnerCredentialHash;
  cv?: CvDocument;
}

const DEFAULT_CV: CvDocument = {
  headline: 'Mahasiswa S1 Sistem Informasi · Web Development & UI/UX',
  summary:
    'Mahasiswa S1 Sistem Informasi di Universitas Komputama Cilacap dengan latar belakang pendidikan kejuruan Rekayasa Perangkat Lunak serta pengalaman Praktik Kerja Lapangan di Biro Administrasi Akademik (BAA), Universitas Amikom Purwokerto. Memiliki ketertarikan kuat pada pengembangan web, rekayasa perangkat lunak, dan perancangan antarmuka digital yang rapi serta fungsional.',
  phone: '',
  portfolioLink: '',
  education: [
    {
      institution: 'Universitas Komputama Cilacap',
      program: 'S1 Sistem Informasi',
      level: 'Sarjana (S1)',
      period: 'Sekarang',
      description:
        'Mempelajari analisis sistem informasi, pengelolaan basis data, logika pemrograman, dan pengembangan aplikasi web modern.',
    },
    {
      institution: 'SMK Farmasi Majenang',
      program: 'Rekayasa Perangkat Lunak (RPL)',
      level: 'Sekolah Menengah Kejuruan',
      period: 'Lulus',
      description:
        'Menempuh pendidikan kejuruan di bidang Rekayasa Perangkat Lunak sebagai fondasi pemrograman dan pengembangan sistem.',
    },
  ],
  experience: [
    {
      role: 'Peserta Praktik Kerja Lapangan (PKL)',
      organization: 'Universitas Amikom Purwokerto',
      division: 'Biro Administrasi Akademik (BAA)',
      location: 'Purwokerto, Jawa Tengah',
      period: 'PKL',
      description:
        'Terlibat dalam alur kerja administrasi akademik, pengelolaan dokumen dan layanan akademik mahasiswa, serta kolaborasi tim di lingkungan kerja profesional.',
    },
  ],
  technicalSkills: [
    'HTML5 & Struktur Semantik',
    'CSS3 & Tailwind CSS',
    'React & Antarmuka Responsif',
    'Logika Pemrograman & Database',
    'Git & Manajemen Kode',
    'Dasar UI/UX Design',
  ],
  softSkills: [
    'Alur Kerja Administrasi Akademik',
    'Kolaborasi & Kerja Tim',
    'Komunikasi Profesional',
    'Tanggung Jawab & Ketelitian',
    'Problem Solving',
  ],
  languages: ['Bahasa Indonesia (Aktif)', 'Bahasa Inggris (Dasar – Menengah)'],
};

interface RateBucket {
  count: number;
  resetAt: number;
}

const contactRateLimits = new Map<string, RateBucket>();
const authRateLimits = new Map<string, RateBucket>();

function checkBucket(
  store: Map<string, RateBucket>,
  key: string,
  windowMs: number,
  maxRequests: number,
): boolean {
  const now = Date.now();
  const bucket = store.get(key);
  if (!bucket || now > bucket.resetAt) {
    store.set(key, {count: 1, resetAt: now + windowMs});
    return true;
  }
  if (bucket.count >= maxRequests) {
    return false;
  }
  bucket.count += 1;
  return true;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function stripControlChars(value: string): string {
  return value.replace(/[\r\n\t]+/g, ' ').trim();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return req.ip || 'unknown';
}

function readStore(): PersistedStore {
  try {
    if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
      return {};
    }
    if (!fs.existsSync(STORE_PATH)) {
      return {};
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as PersistedStore;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStore(next: PersistedStore): void {
  if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid store path');
  }
  fs.mkdirSync(DATA_DIR, {recursive: true});
  const tmpPath = path.resolve(DATA_DIR, `owner-cv.${process.pid}.tmp`);
  if (!tmpPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp store path');
  }
  fs.writeFileSync(tmpPath, JSON.stringify(next, null, 2), {mode: 0o600});
  fs.renameSync(tmpPath, STORE_PATH);
}

function hashPassword(password: string): {salt: string; hash: string} {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return {salt, hash};
}

function verifyScryptPassword(
  password: string,
  cred: OwnerCredentialHash,
): boolean {
  try {
    const derived = crypto.scryptSync(password, cred.salt, 64);
    const stored = Buffer.from(cred.hash, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

function verifyEnvPasscode(input: string, envPasscode: string): boolean {
  const digestInput = crypto.createHash('sha256').update(input).digest();
  const digestTarget = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(digestInput, digestTarget);
}

function signOwnerToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'owner',
      exp: Date.now() + SESSION_TTL_MS,
      jti: crypto.randomBytes(8).toString('hex'),
    }),
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyOwnerToken(authHeader: string | undefined): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return false;
  }
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  const sigBuf = Buffer.from(sigB64);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const decoded = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8'),
    ) as {role?: string; exp?: number};
    return (
      decoded.role === 'owner' &&
      typeof decoded.exp === 'number' &&
      decoded.exp > Date.now()
    );
  } catch {
    return false;
  }
}

function sanitizeHttpUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const candidate =
    trimmed.startsWith('http://') || trimmed.startsWith('https://')
      ? trimmed
      : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString().slice(0, 240);
    }
    return '';
  } catch {
    return '';
  }
}

function sanitizeStringList(raw: unknown, maxItems = 12, maxLen = 100): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is string => typeof item === 'string')
    .map((item) => stripControlChars(item).slice(0, maxLen))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
}

function sanitizeCvInput(raw: unknown): CvDocument | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const headline =
    typeof obj.headline === 'string'
      ? stripControlChars(obj.headline).slice(0, 140)
      : '';
  const summary =
    typeof obj.summary === 'string' ? obj.summary.trim().slice(0, 1500) : '';
  const phone =
    typeof obj.phone === 'string'
      ? stripControlChars(obj.phone).slice(0, 40)
      : '';
  const portfolioLink = sanitizeHttpUrl(obj.portfolioLink);

  if (headline.length < 3 || summary.length < 20) {
    return null;
  }

  const educationRaw = Array.isArray(obj.education) ? obj.education : [];
  const education: CvEducationEntry[] = educationRaw
    .filter((item): item is Record<string, unknown> =>
      Boolean(item && typeof item === 'object'),
    )
    .slice(0, 8)
    .map((item) => ({
      institution:
        typeof item.institution === 'string'
          ? stripControlChars(item.institution).slice(0, 120)
          : '',
      program:
        typeof item.program === 'string'
          ? stripControlChars(item.program).slice(0, 120)
          : '',
      level:
        typeof item.level === 'string'
          ? stripControlChars(item.level).slice(0, 80)
          : '',
      period:
        typeof item.period === 'string'
          ? stripControlChars(item.period).slice(0, 50)
          : '',
      description:
        typeof item.description === 'string'
          ? item.description.trim().slice(0, 500)
          : '',
    }))
    .filter((item) => item.institution.length > 0 && item.program.length > 0);

  const experienceRaw = Array.isArray(obj.experience) ? obj.experience : [];
  const experience: CvExperienceEntry[] = experienceRaw
    .filter((item): item is Record<string, unknown> =>
      Boolean(item && typeof item === 'object'),
    )
    .slice(0, 10)
    .map((item) => ({
      role:
        typeof item.role === 'string'
          ? stripControlChars(item.role).slice(0, 120)
          : '',
      organization:
        typeof item.organization === 'string'
          ? stripControlChars(item.organization).slice(0, 120)
          : '',
      division:
        typeof item.division === 'string'
          ? stripControlChars(item.division).slice(0, 120)
          : '',
      location:
        typeof item.location === 'string'
          ? stripControlChars(item.location).slice(0, 80)
          : '',
      period:
        typeof item.period === 'string'
          ? stripControlChars(item.period).slice(0, 50)
          : '',
      description:
        typeof item.description === 'string'
          ? item.description.trim().slice(0, 600)
          : '',
    }))
    .filter((item) => item.role.length > 0 && item.organization.length > 0);

  const technicalSkills = sanitizeStringList(obj.technicalSkills, 15, 80);
  const softSkills = sanitizeStringList(obj.softSkills, 15, 80);
  const languages = sanitizeStringList(obj.languages, 8, 60);

  return {
    headline,
    summary,
    phone,
    portfolioLink,
    education: education.length > 0 ? education : DEFAULT_CV.education,
    experience: experience.length > 0 ? experience : DEFAULT_CV.experience,
    technicalSkills:
      technicalSkills.length > 0 ? technicalSkills : DEFAULT_CV.technicalSkills,
    softSkills: softSkills.length > 0 ? softSkills : DEFAULT_CV.softSkills,
    languages: languages.length > 0 ? languages : DEFAULT_CV.languages,
  };
}

function buildHtmlEmail(params: {
  fullName: string;
  email: string;
  subject: string;
  message: string;
  sentAt: string;
}): string {
  const safeName = escapeHtml(params.fullName);
  const safeEmail = escapeHtml(params.email);
  const safeSubject = escapeHtml(params.subject);
  const safeMessage = escapeHtml(params.message).replaceAll('\n', '<br />');
  const safeDate = escapeHtml(params.sentAt);

  return `<!doctype html>
<html lang="id">
  <body style="margin:0;padding:24px;background:#f6f4ed;font-family:'Plus Jakarta Sans',Arial,sans-serif;color:#202a24;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#fffef9;border:1px solid #deded3;">
      <tr>
        <td style="padding:28px 32px;background:#173d30;color:#fffef9;">
          <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#d2bc8e;font-weight:700;">
            Portfolio Contact Message
          </p>
          <h1 style="margin:0;font-size:24px;font-weight:400;line-height:1.25;">
            Pesan Baru dari ${safeName}
          </h1>
        </td>
      </tr>
      <tr>
        <td style="padding:28px 32px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin-bottom:20px;">
            <tr>
              <td style="padding:8px 0;font-size:12px;color:#68736b;width:110px;">Nama Pengirim</td>
              <td style="padding:8px 0;font-size:14px;font-weight:600;color:#202a24;">${safeName}</td>
            </tr>
            <tr>
              <td style="padding:8px 0;font-size:12px;color:#68736b;border-top:1px solid #eeece3;">Email Pengirim</td>
              <td style="padding:8px 0;font-size:14px;border-top:1px solid #eeece3;">
                <a href="mailto:${safeEmail}" style="color:#173d30;text-decoration:underline;">${safeEmail}</a>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 0;font-size:12px;color:#68736b;border-top:1px solid #eeece3;">Subjek</td>
              <td style="padding:8px 0;font-size:14px;border-top:1px solid #eeece3;color:#202a24;">${safeSubject}</td>
            </tr>
            <tr>
              <td style="padding:8px 0;font-size:12px;color:#68736b;border-top:1px solid #eeece3;">Waktu Kirim</td>
              <td style="padding:8px 0;font-size:13px;border-top:1px solid #eeece3;color:#68736b;">${safeDate}</td>
            </tr>
          </table>
          <div style="padding:18px 20px;background:#f6f4ed;border:1px solid #deded3;">
            <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#68736b;font-weight:700;">Isi Pesan</p>
            <p style="margin:0;font-size:14px;line-height:1.7;color:#202a24;">${safeMessage}</p>
          </div>
          <p style="margin:20px 0 0;font-size:12px;color:#68736b;">
            Anda dapat membalas email ini secara langsung untuk menghubungi ${safeName}.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

async function sendViaSmtp(params: {
  fullName: string;
  email: string;
  subject: string;
  message: string;
  sentAt: string;
}): Promise<boolean> {
  const smtpUser =
    process.env.SMTP_USER?.trim() || process.env.GMAIL_USER?.trim() || '';
  const smtpPass =
    process.env.SMTP_PASS?.trim() ||
    process.env.GMAIL_APP_PASSWORD?.trim() ||
    '';
  const smtpHost = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const smtpPort = Number(process.env.SMTP_PORT) || 465;

  if (!smtpUser || !smtpPass) {
    return false;
  }

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  const emailSubject = `[Portfolio] ${params.subject} — ${params.fullName}`;
  const textBody = [
    `Pesan baru dari halaman portfolio Ghaitsa Kesyafa Syahlarana`,
    ``,
    `Nama    : ${params.fullName}`,
    `Email   : ${params.email}`,
    `Subjek  : ${params.subject}`,
    `Waktu   : ${params.sentAt}`,
    ``,
    `Pesan:`,
    params.message,
  ].join('\n');

  await transporter.sendMail({
    from: `"Portfolio Ghaitsa" <${smtpUser}>`,
    to: RECIPIENT_EMAIL,
    replyTo: `"${params.fullName}" <${params.email}>`,
    subject: emailSubject,
    text: textBody,
    html: buildHtmlEmail(params),
  });

  return true;
}

async function sendViaResend(params: {
  fullName: string;
  email: string;
  subject: string;
  message: string;
  sentAt: string;
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return false;
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: 'Portfolio Ghaitsa <onboarding@resend.dev>',
      to: [RECIPIENT_EMAIL],
      reply_to: params.email,
      subject: `[Portfolio] ${params.subject} — ${params.fullName}`,
      html: buildHtmlEmail(params),
      text: `Dari: ${params.fullName} (${params.email})\nSubjek: ${params.subject}\n\n${params.message}`,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Resend API error (${response.status}): ${errText}`);
  }

  return true;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({limit: '32kb'}));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ok: true});
  });

  // Public read-only CV endpoint
  app.get('/api/cv', (_req: Request, res: Response) => {
    const store = readStore();
    const envPasscodeSet = Boolean(process.env.OWNER_PASSCODE?.trim());
    const hasClaimedPassword = Boolean(store.ownerCredential?.hash);

    res.json({
      ok: true,
      cv: store.cv ?? DEFAULT_CV,
      ownerAuth: {
        isConfigured: envPasscodeSet || hasClaimedPassword,
        canClaimFirstRun: !envPasscodeSet && !hasClaimedPassword,
      },
    });
  });

  // One-time owner password bootstrap when OWNER_PASSCODE is unset and not yet claimed
  app.post('/api/owner/claim', (req: Request, res: Response) => {
    const clientIp = getClientIp(req);
    if (!checkBucket(authRateLimits, clientIp, 15 * 60 * 1000, 10)) {
      res.status(429).json({
        ok: false,
        error: 'Terlalu banyak percobaan. Silakan coba lagi beberapa menit lagi.',
      });
      return;
    }

    const envPasscode = process.env.OWNER_PASSCODE?.trim() || '';
    const store = readStore();
    if (envPasscode || store.ownerCredential?.hash) {
      res.status(403).json({
        ok: false,
        error: 'Kata sandi pemilik sudah ditetapkan.',
      });
      return;
    }

    const body = (req.body ?? {}) as {password?: unknown};
    const password = typeof body.password === 'string' ? body.password : '';
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({
        ok: false,
        error: 'Kata sandi pemilik harus minimal 8 karakter.',
      });
      return;
    }

    const {salt, hash} = hashPassword(password);
    writeStore({
      ...store,
      ownerCredential: {
        salt,
        hash,
        claimedAt: new Date().toISOString(),
      },
    });

    const token = signOwnerToken();
    res.json({ok: true, token});
  });

  // Owner sign-in
  app.post('/api/owner/login', (req: Request, res: Response) => {
    const clientIp = getClientIp(req);
    if (!checkBucket(authRateLimits, clientIp, 15 * 60 * 1000, 10)) {
      res.status(429).json({
        ok: false,
        error: 'Terlalu banyak percobaan login. Silakan tunggu beberapa menit.',
      });
      return;
    }

    const body = (req.body ?? {}) as {password?: unknown};
    const password = typeof body.password === 'string' ? body.password : '';
    if (!password) {
      res.status(400).json({ok: false, error: 'Masukkan kata sandi pemilik.'});
      return;
    }

    const envPasscode = process.env.OWNER_PASSCODE?.trim() || '';
    if (envPasscode) {
      if (!verifyEnvPasscode(password, envPasscode)) {
        res.status(401).json({ok: false, error: 'Kata sandi pemilik salah.'});
        return;
      }
      res.json({ok: true, token: signOwnerToken()});
      return;
    }

    const store = readStore();
    if (!store.ownerCredential) {
      res.status(403).json({
        ok: false,
        error: 'Kata sandi pemilik belum diatur. Silakan buat kata sandi terlebih dahulu.',
      });
      return;
    }

    if (!verifyScryptPassword(password, store.ownerCredential)) {
      res.status(401).json({ok: false, error: 'Kata sandi pemilik salah.'});
      return;
    }

    res.json({ok: true, token: signOwnerToken()});
  });

  // Protected owner-only CV update
  app.put('/api/cv', (req: Request, res: Response) => {
    if (!verifyOwnerToken(req.headers.authorization)) {
      res.status(401).json({
        ok: false,
        error: 'Hanya pemilik portofolio yang dapat mengubah CV.',
      });
      return;
    }

    const body = (req.body ?? {}) as {cv?: unknown};
    const sanitized = sanitizeCvInput(body.cv);
    if (!sanitized) {
      res.status(400).json({
        ok: false,
        error:
          'Data CV tidak valid. Pastikan headline dan ringkasan profil terisi dengan benar.',
      });
      return;
    }

    const store = readStore();
    writeStore({
      ...store,
      cv: sanitized,
    });

    res.json({ok: true, cv: sanitized});
  });

  app.post('/api/contact', async (req: Request, res: Response) => {
    const clientIp = getClientIp(req);
    if (!checkBucket(contactRateLimits, clientIp, 10 * 60 * 1000, 8)) {
      res.status(429).json({
        ok: false,
        error:
          'Terlalu banyak percobaan pengiriman. Silakan tunggu beberapa menit sebelum mencoba lagi.',
      });
      return;
    }

    const body = (req.body ?? {}) as ContactPayload;

    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      res.json({ok: true, delivery: 'accepted'});
      return;
    }

    const fullName =
      typeof body.fullName === 'string'
        ? stripControlChars(body.fullName)
        : '';
    const email =
      typeof body.email === 'string' ? stripControlChars(body.email) : '';
    const rawSubject =
      typeof body.subject === 'string' ? stripControlChars(body.subject) : '';
    const subject =
      rawSubject.length > 0 ? rawSubject.slice(0, 140) : 'Pesan dari Portfolio';
    const message =
      typeof body.message === 'string' ? body.message.trim() : '';

    if (fullName.length < 2 || fullName.length > 100) {
      res.status(400).json({
        ok: false,
        error: 'Nama lengkap harus terdiri dari 2 hingga 100 karakter.',
      });
      return;
    }

    if (!isValidEmail(email)) {
      res.status(400).json({
        ok: false,
        error: 'Masukkan alamat email yang valid.',
      });
      return;
    }

    if (message.length < 10 || message.length > 5000) {
      res.status(400).json({
        ok: false,
        error: 'Pesan harus terdiri dari 10 hingga 5000 karakter.',
      });
      return;
    }

    const sentAt = new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'full',
      timeStyle: 'short',
      timeZone: 'Asia/Jakarta',
    }).format(new Date());

    const payload = {fullName, email, subject, message, sentAt};

    try {
      const sentSmtp = await sendViaSmtp(payload);
      if (sentSmtp) {
        res.json({
          ok: true,
          delivery: 'smtp',
          recipient: RECIPIENT_EMAIL,
          message: `Pesan berhasil dikirim ke ${RECIPIENT_EMAIL}.`,
        });
        return;
      }

      const sentResend = await sendViaResend(payload);
      if (sentResend) {
        res.json({
          ok: true,
          delivery: 'resend',
          recipient: RECIPIENT_EMAIL,
          message: `Pesan berhasil dikirim ke ${RECIPIENT_EMAIL}.`,
        });
        return;
      }

      res.json({
        ok: true,
        delivery: 'client_forward',
        recipient: RECIPIENT_EMAIL,
      });
    } catch (error) {
      console.error('Contact delivery error:', error);
      res.status(502).json({
        ok: false,
        error:
          'Server pengiriman email sedang mengalami kendala. Anda tetap dapat mengirim melalui opsi cadangan.',
        fallbackMode: 'client_forward',
        recipient: RECIPIENT_EMAIL,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
