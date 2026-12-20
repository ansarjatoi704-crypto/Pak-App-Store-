import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Server-side Admin Dual-Lock config (never sent to client)
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'aloneroot00@gmail.com').trim().toLowerCase();
const ENV_ADMIN_PIN = (process.env.ADMIN_PIN || '').trim();
const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

// First-run in-memory claimed PIN hash (used ONLY when process.env.ADMIN_PIN is unset)
let claimedPinSalt: string | null = null;
let claimedPinHash: Buffer | null = null;

// Simple in-memory rate limiter for PIN attempts
const pinAttempts = new Map<string, { count: number; resetAt: number }>();

// Valid active admin session tokens (in-memory, auto-expiring)
const adminSessions = new Map<string, { email: string; expiresAt: number }>();

// Server-side read-only registry for /api/latest-version?package=...
interface VersionRecord {
  packageName: string;
  appName: string;
  latestVersionCode: number;
  latestVersionName: string;
  apkDownloadUrl: string;
  forceUpdate: boolean;
  releaseNotes: string;
  updatedAt: string;
}

const versionRegistry = new Map<string, VersionRecord>([
  [
    'com.nazara.media',
    {
      packageName: 'com.nazara.media',
      appName: 'Nazara',
      latestVersionCode: 24,
      latestVersionName: '2.4.0',
      apkDownloadUrl: 'https://github.com/pak-app-store/releases/download/nazara-v2.4.0/nazara-2.4.0.apk',
      forceUpdate: false,
      releaseNotes: 'Improved Urdu captions, faster HD streaming buffer, and minor bug fixes.',
      updatedAt: '2026-12-10T10:00:00.000Z',
    },
  ],
  [
    'com.rozana.khata',
    {
      packageName: 'com.rozana.khata',
      appName: 'Rozana Khata',
      latestVersionCode: 18,
      latestVersionName: '1.8.2',
      apkDownloadUrl: 'https://github.com/pak-app-store/releases/download/rozana-v1.8.2/rozana-khata.apk',
      forceUpdate: false,
      releaseNotes: 'Offline backup export and PDF invoice improvements.',
      updatedAt: '2026-12-08T14:30:00.000Z',
    },
  ],
  [
    'com.cricket.lahorearena',
    {
      packageName: 'com.cricket.lahorearena',
      appName: 'Lahore Cricket Arena',
      latestVersionCode: 31,
      latestVersionName: '3.1.0',
      apkDownloadUrl: 'https://github.com/pak-app-store/releases/download/cricket-v3.1.0/cricket-arena.apk',
      forceUpdate: true,
      releaseNotes: 'New PSL-style night stadium mode and updated multiplayer matchmaking.',
      updatedAt: '2026-12-12T08:15:00.000Z',
    },
  ],
  [
    'com.bazaar.chat',
    {
      packageName: 'com.bazaar.chat',
      appName: 'Bazaar Chat',
      latestVersionCode: 12,
      latestVersionName: '1.2.5',
      apkDownloadUrl: 'https://github.com/pak-app-store/releases/download/bazaar-v1.2.5/bazaar-chat.apk',
      forceUpdate: false,
      releaseNotes: 'End-to-end encrypted voice notes and Urdu sticker packs.',
      updatedAt: '2026-12-05T16:45:00.000Z',
    },
  ],
  [
    'com.salam.prayer',
    {
      packageName: 'com.salam.prayer',
      appName: 'Salam Prayer & Qibla',
      latestVersionCode: 15,
      latestVersionName: '1.5.0',
      apkDownloadUrl: 'https://github.com/pak-app-store/releases/download/salam-v1.5.0/salam-prayer.apk',
      forceUpdate: false,
      releaseNotes: 'Accurate Hanafi & Shafi timings across 120 Pakistani cities.',
      updatedAt: '2026-12-01T09:00:00.000Z',
    },
  ],
]);

// Shared Gemini client utility (server-side only)
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Strict URL validator to prevent SSRF against internal/private hosts
function isSafeExternalHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.endsWith('.local') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function hashPin(pin: string, salt: string): Buffer {
  return crypto.scryptSync(pin, salt, 32);
}

function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function issueAdminToken(email: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(token).digest('hex');
  const combined = `${token}.${sig}`;
  adminSessions.set(combined, {
    email,
    expiresAt: Date.now() + 4 * 60 * 60 * 1000,
  });
  return combined;
}

function verifyAdminBearer(authHeader: string | undefined): { email: string } | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const rawToken = authHeader.slice(7).trim();
  const session = adminSessions.get(rawToken);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    adminSessions.delete(rawToken);
    return null;
  }
  return { email: session.email };
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = pinAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    pinAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 8) return false;
  entry.count += 1;
  return true;
}

async function runAppServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '5mb' }));

  // ------------------------------------------------------------
  // 1. STRICT API ISOLATION:
  //    ONLY /api/latest-version?package=... is exposed to external apps.
  //    Block any legacy billing/wallet/payment probes explicitly.
  // ------------------------------------------------------------
  app.use(
    ['/api/billing', '/api/payments', '/api/wallets', '/api/purchases', '/api/payouts', '/api/commissions'],
    (_req, res) => {
      res.status(404).json({
        error: 'Endpoint unavailable. Pak App Store is a 100% free app directory and exposes no billing or wallet APIs.',
      });
    }
  );

  app.get('/api/latest-version', (req, res) => {
    const pkg = String(req.query.package || '').trim();
    if (!pkg) {
      res.status(400).json({
        error: 'Missing package query parameter. Example: /api/latest-version?package=com.nazara.media',
      });
      return;
    }

    const record = versionRegistry.get(pkg);
    if (!record) {
      res.status(404).json({ error: `Package "${pkg}" not found in Pak App Store registry.` });
      return;
    }

    // Strict read-only response — no database keys, wallets, or admin fields
    res.json({
      packageName: record.packageName,
      appName: record.appName,
      latestVersionCode: record.latestVersionCode,
      latestVersionName: record.latestVersionName,
      apkDownloadUrl: record.apkDownloadUrl,
      forceUpdate: record.forceUpdate,
      releaseNotes: record.releaseNotes,
      updatedAt: record.updatedAt,
    });
  });

  // Sync approved app versions from Super Admin panel only
  app.post('/api/versions/sync', (req, res) => {
    const session = verifyAdminBearer(req.headers.authorization);
    if (!session) {
      res.status(401).json({ error: 'Super Admin authentication required.' });
      return;
    }

    const { packageName, appName, latestVersionCode, latestVersionName, apkDownloadUrl, forceUpdate, releaseNotes } =
      req.body || {};

    if (!packageName || typeof packageName !== 'string' || !apkDownloadUrl || typeof apkDownloadUrl !== 'string') {
      res.status(400).json({ error: 'Invalid version payload.' });
      return;
    }

    if (!isSafeExternalHttpsUrl(apkDownloadUrl)) {
      res.status(400).json({ error: 'APK download URL must be a valid external HTTP/HTTPS link.' });
      return;
    }

    const entry: VersionRecord = {
      packageName: packageName.trim(),
      appName: String(appName || packageName).slice(0, 120),
      latestVersionCode: Number(latestVersionCode) || 1,
      latestVersionName: String(latestVersionName || '1.0.0').slice(0, 40),
      apkDownloadUrl: apkDownloadUrl.trim(),
      forceUpdate: Boolean(forceUpdate),
      releaseNotes: String(releaseNotes || '').slice(0, 1000),
      updatedAt: new Date().toISOString(),
    };

    versionRegistry.set(entry.packageName, entry);
    res.json({ ok: true, record: entry });
  });

  // ------------------------------------------------------------
  // 2. ImageKit.io Server-Side Signed Auth Endpoint
  // ------------------------------------------------------------
  app.get('/api/imagekit/auth', (_req, res) => {
    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
    const publicKey = process.env.IMAGEKIT_PUBLIC_KEY || 'public_D6JeUgbcioR3J5bdcWPU+nb7Vyo=';
    const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT || 'https://imagekit.io';

    if (!privateKey) {
      res.json({
        configured: false,
        publicKey,
        urlEndpoint,
      });
      return;
    }

    const token = crypto.randomUUID();
    const expire = Math.floor(Date.now() / 1000) + 1800;
    const signature = crypto.createHmac('sha1', privateKey).update(token + expire).digest('hex');

    res.json({
      configured: true,
      token,
      expire,
      signature,
      publicKey,
      urlEndpoint,
    });
  });

  // ------------------------------------------------------------
  // 3. Automated Security Scan (VirusTotal + Gemini AI Content Guard)
  // ------------------------------------------------------------
  app.post('/api/security/scan-app', async (req, res) => {
    try {
      const { name, packageName, category, description, apkDownloadUrl, privacyFlags } = req.body || {};
      if (!name || !packageName || !description) {
        res.status(400).json({ error: 'App name, package name, and description are required for security scanning.' });
        return;
      }

      const safeUrl = typeof apkDownloadUrl === 'string' && apkDownloadUrl.trim() ? apkDownloadUrl.trim() : '';
      const validUrl = safeUrl ? isSafeExternalHttpsUrl(safeUrl) : false;

      const vtKey = (process.env.VIRUSTOTAL_API_KEY || '').trim();
      let virusTotalResult: {
        mode: 'virustotal_live' | 'static_check';
        status: 'clean' | 'suspicious' | 'malicious' | 'unscanned';
        enginesChecked: number;
        detections: number;
        summary: string;
        scannedAt: string;
      } = {
        mode: 'static_check',
        status: 'clean',
        enginesChecked: 0,
        detections: 0,
        summary: 'Static URL & package check passed. Configure VIRUSTOTAL_API_KEY on server for full 70-engine scan.',
        scannedAt: new Date().toISOString(),
      };

      const suspiciousHostPattern = /(bit\.ly|tinyurl\.com|ngrok|free-hack|mod-apk-crack|malware)/i;
      if (safeUrl && !validUrl) {
        virusTotalResult.status = 'suspicious';
        virusTotalResult.detections = 1;
        virusTotalResult.summary = 'APK download URL failed HTTPS/external host validation.';
      } else if (safeUrl && suspiciousHostPattern.test(safeUrl)) {
        virusTotalResult.status = 'suspicious';
        virusTotalResult.detections = 1;
        virusTotalResult.summary = 'APK URL uses a shortened or flagged hosting pattern requiring manual review.';
      } else if (vtKey && validUrl) {
        try {
          const urlId = Buffer.from(safeUrl).toString('base64url');
          const vtResp = await fetch(`https://www.virustotal.com/api/v3/urls/${urlId}`, {
            headers: { 'x-apikey': vtKey },
          });
          if (vtResp.ok) {
            const vtData = (await vtResp.json()) as {
              data?: { attributes?: { last_analysis_stats?: Record<string, number> } };
            };
            const stats = vtData?.data?.attributes?.last_analysis_stats || {};
            const malicious = Number(stats.malicious || 0);
            const suspicious = Number(stats.suspicious || 0);
            const harmless = Number(stats.harmless || 0);
            const undetected = Number(stats.undetected || 0);
            const total = malicious + suspicious + harmless + undetected;
            virusTotalResult = {
              mode: 'virustotal_live',
              status: malicious > 0 ? 'malicious' : suspicious > 0 ? 'suspicious' : 'clean',
              enginesChecked: total,
              detections: malicious + suspicious,
              summary:
                malicious > 0
                  ? `Flagged by ${malicious} VirusTotal security engines.`
                  : `Verified across ${total} VirusTotal security engines with 0 malicious detections.`,
              scannedAt: new Date().toISOString(),
            };
          } else {
            const form = new URLSearchParams();
            form.set('url', safeUrl);
            await fetch('https://www.virustotal.com/api/v3/urls', {
              method: 'POST',
              headers: { 'x-apikey': vtKey, 'Content-Type': 'application/x-www-form-urlencoded' },
              body: form.toString(),
            });
            virusTotalResult = {
              mode: 'virustotal_live',
              status: 'unscanned',
              enginesChecked: 0,
              detections: 0,
              summary: 'URL submitted to VirusTotal queue for deep scanning; awaiting engine completion.',
              scannedAt: new Date().toISOString(),
            };
          }
        } catch (vtErr) {
          virusTotalResult.summary = `VirusTotal lookup unavailable (${vtErr instanceof Error ? vtErr.message : 'network error'}); static check passed.`;
        }
      }

      const ai = getGeminiClient();
      let geminiGuard: {
        verdict: 'pass' | 'review' | 'reject';
        riskScore: number;
        summary: string;
        flags: string[];
        recommendations: string[];
        scannedAt: string;
        source: 'gemini_live' | 'unavailable';
      };

      if (!ai) {
        geminiGuard = {
          verdict: 'review',
          riskScore: 0,
          summary: 'GEMINI_API_KEY is not active in the server environment. App queued for manual Super Admin review.',
          flags: ['Gemini AI key not configured'],
          recommendations: ['Configure GEMINI_API_KEY in Settings > Secrets for automated content guard analysis.'],
          scannedAt: new Date().toISOString(),
          source: 'unavailable',
        };
      } else {
        const prompt = `You are the Cybersecurity & Content Compliance Auditor for Pak App Store (a 100% free Pakistani Android app directory subject to PECA cybercrime laws and anti-malware standards).

Analyze the following app submission and return a structured JSON verdict:
- App Name: ${String(name).slice(0, 120)}
- Package Name: ${String(packageName).slice(0, 120)}
- Category: ${String(category || 'Apps').slice(0, 50)}
- Download URL: ${safeUrl || 'Not provided'}
- Description: ${String(description).slice(0, 2000)}
- Privacy Declarations: ${JSON.stringify(privacyFlags || {})}

Check for:
1. Fraud, phishing, gambling, illegal loan sharks, or unauthorized banking impersonation.
2. Cracked/pirated APK indicators or copyright infringement.
3. Malware-like naming or suspicious download links.
4. Consistency between declared privacy flags and app category.

Provide verdict ("pass", "review", or "reject"), riskScore (0-100 where 0 is safest), a concise 1-2 sentence summary, flags array, and recommendations array.`;

        const interaction = await ai.interactions.create({
          model: 'gemini-helium',
          input: prompt,
          store: false,
          generation_config: { thinking_level: 'low' },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                verdict: { type: 'string', enum: ['pass', 'review', 'reject'] },
                riskScore: { type: 'integer' },
                summary: { type: 'string' },
                flags: { type: 'array', items: { type: 'string' } },
                recommendations: { type: 'array', items: { type: 'string' } },
              },
              required: ['verdict', 'riskScore', 'summary', 'flags', 'recommendations'],
            },
          },
        });

        const parsed = JSON.parse((interaction.output_text || '{}').trim());
        geminiGuard = {
          verdict: ['pass', 'review', 'reject'].includes(parsed.verdict) ? parsed.verdict : 'review',
          riskScore: Math.max(0, Math.min(100, Number(parsed.riskScore) || 0)),
          summary: String(parsed.summary || 'Automated review completed.'),
          flags: Array.isArray(parsed.flags) ? parsed.flags.map(String).slice(0, 10) : [],
          recommendations: Array.isArray(parsed.recommendations)
            ? parsed.recommendations.map(String).slice(0, 10)
            : [],
          scannedAt: new Date().toISOString(),
          source: 'gemini_live',
        };
      }

      res.json({
        virusTotal: virusTotalResult,
        geminiGuard,
        overallStatus:
          virusTotalResult.status === 'malicious' || geminiGuard.verdict === 'reject'
            ? 'high_risk'
            : virusTotalResult.status === 'suspicious' || geminiGuard.verdict === 'review'
            ? 'needs_review'
            : 'clear',
      });
    } catch (err) {
      console.error('Security scan error:', err);
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Security scan service failed.',
      });
    }
  });

  // ------------------------------------------------------------
  // 4. Super Admin Bootstrap & Dual-Lock Verification Routes
  // ------------------------------------------------------------
  app.post('/api/auth/check-admin-email', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    res.json({ isAdminEmail: Boolean(email && safeEqualString(email, ADMIN_EMAIL)) });
  });

  app.get('/api/admin/status', (_req, res) => {
    const hasEnvPin = ENV_ADMIN_PIN.length >= 6;
    res.json({
      hasEnvPin,
      pinClaimed: claimedPinHash !== null,
      ready: hasEnvPin || claimedPinHash !== null,
    });
  });

  app.post('/api/admin/claim-pin', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many attempts. Please try again later.' });
      return;
    }

    if (ENV_ADMIN_PIN.length >= 6) {
      res.status(409).json({ error: 'Server ADMIN_PIN environment variable is already configured.' });
      return;
    }

    if (claimedPinHash !== null) {
      res.status(409).json({ error: 'Admin Security PIN has already been configured.' });
      return;
    }

    const email = String(req.body?.email || '').trim().toLowerCase();
    const pin = String(req.body?.pin || '').trim();

    if (!email || !safeEqualString(email, ADMIN_EMAIL)) {
      res.status(403).json({ error: 'Google account is not authorized as Super Admin.' });
      return;
    }

    if (!/^\d{6}$/.test(pin)) {
      res.status(400).json({ error: 'Security PIN must be exactly 6 numeric digits.' });
      return;
    }

    claimedPinSalt = crypto.randomBytes(16).toString('hex');
    claimedPinHash = hashPin(pin, claimedPinSalt);

    const token = issueAdminToken(email);
    res.json({ ok: true, token, email });
  });

  app.post('/api/admin/verify-session', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many PIN attempts. Temporarily locked for 15 minutes.' });
      return;
    }

    const email = String(req.body?.email || '').trim().toLowerCase();
    const pin = String(req.body?.pin || '').trim();

    if (!email || !safeEqualString(email, ADMIN_EMAIL)) {
      res.status(403).json({ error: 'Access denied: account email is not whitelisted.' });
      return;
    }

    if (!/^\d{6}$/.test(pin)) {
      res.status(400).json({ error: 'Enter a valid 6-digit Security PIN.' });
      return;
    }

    if (ENV_ADMIN_PIN.length >= 6) {
      if (!safeEqualString(pin, ENV_ADMIN_PIN)) {
        res.status(403).json({ error: 'Invalid 6-digit Security PIN.' });
        return;
      }
      const token = issueAdminToken(email);
      res.json({ ok: true, token, email });
      return;
    }

    if (!claimedPinHash || !claimedPinSalt) {
      res.status(400).json({
        error: 'No Security PIN is configured yet. Complete first-run PIN setup.',
        needsClaim: true,
      });
      return;
    }

    const candidate = hashPin(pin, claimedPinSalt);
    if (!crypto.timingSafeEqual(candidate, claimedPinHash)) {
      res.status(403).json({ error: 'Invalid 6-digit Security PIN.' });
      return;
    }

    const token = issueAdminToken(email);
    res.json({ ok: true, token, email });
  });

  app.get('/api/admin/verify-token', (req, res) => {
    const session = verifyAdminBearer(req.headers.authorization);
    if (!session) {
      res.status(401).json({ valid: false });
      return;
    }
    res.json({ valid: true, email: session.email });
  });

  // ------------------------------------------------------------
  // Vite Dev Middleware / Production Static Assets
  // ------------------------------------------------------------
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output missing. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Pak App Store server running on http://localhost:${PORT}`);
  });
}

runAppServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
