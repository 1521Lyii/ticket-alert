// 監看售票頁：只偵測與通知，不自動購票
import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const key = process.env.FIREBASE_SERVICE_ACCOUNT
  ?? readFileSync('serviceAccount.json', 'utf8');
initializeApp({ credential: cert(JSON.parse(key)) });
const db = getFirestore();
const INTERVAL = Math.max(Number(process.env.INTERVAL_SEC) || 30, 20) * 1000;
const { TELEGRAM_TOKEN, TELEGRAM_CHAT_ID } = process.env;

async function telegram(t) {
  if (!TELEGRAM_TOKEN || !TELEGRAM_CHAT_ID) return;
  const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text: `🎫 釋票了：${t.name}\n${t.url}` }),
  });
  if (!res.ok) console.error('Telegram 失敗', res.status);
}

async function check(doc) {
  const t = doc.data();
  try {
    const res = await fetch(t.url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    // mustContain 用來確認抓到的是正確頁面，避免錯誤頁造成誤報
    if (!t.mustContain || !html.includes(t.mustContain)) throw new Error('頁面內容不符 mustContain');
    if (!t.availableText && !t.soldOutText) throw new Error('請設定 availableText 或 soldOutText');
    const available = t.availableText
      ? html.includes(t.availableText)
      : !html.includes(t.soldOutText);
    const released = available && !t.available;
    await doc.ref.update({
      available, error: null, checkedAt: FieldValue.serverTimestamp(),
      ...(released && { releasedAt: FieldValue.serverTimestamp() }),
    });
    if (released) await telegram(t);
    console.log(t.name, available ? '有票' : '無票');
  } catch (e) {
    console.error(t.name, e.message);
    await doc.ref.update({ error: e.message, checkedAt: FieldValue.serverTimestamp() });
  }
}

async function run() {
  const snap = await db.collection('targets').get();
  await Promise.all(snap.docs.map(check));
}

do {
  await run().catch(console.error);
  if (process.argv.includes('--once')) break;
  await new Promise(r => setTimeout(r, INTERVAL));
} while (true);
