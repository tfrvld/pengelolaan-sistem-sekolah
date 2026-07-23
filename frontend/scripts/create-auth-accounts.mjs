import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import admin from "firebase-admin";

const __dirname = dirname(fileURLToPath(import.meta.url));
const serviceAccountPath = join(__dirname, "..", "..", "serviceAccountKey.json");

let serviceAccount;
try {
  serviceAccount = JSON.parse(readFileSync(serviceAccountPath, "utf-8"));
} catch {
  console.error("Tidak menemukan serviceAccountKey.json di folder root project.");
  console.error("Pastikan file ada di: " + serviceAccountPath);
  process.exit(1);
}

admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();
const auth = admin.auth();

const DEFAULT_PASSWORD = "sekolah123";
const EMAIL_DOMAIN = "sdn-absensi-sekolah.local";

function buatSlugEmail(nama, dipakai) {
  const slug = nama
    .trim()
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .trim()
    .split(/\s+/)
    .join(".");

  let email = `${slug}@${EMAIL_DOMAIN}`;
  let counter = 2;
  while (dipakai.has(email)) {
    email = `${slug}${counter}@${EMAIL_DOMAIN}`;
    counter++;
  }
  dipakai.add(email);
  return email;
}

async function buatAkunMassal() {
  console.log("Membaca koleksi users...");
  const snap = await db.collection("users").get();
  const emailDipakai = new Set();

  let dibuat = 0;
  let dilewati = 0;

  for (const docSnap of snap.docs) {
    const data = docSnap.data();

    if (data.uid) {
      console.log(`  Lewati "${data.nama}" (sudah punya akun Auth)`);
      dilewati++;
      continue;
    }

    const email = buatSlugEmail(data.nama, emailDipakai);

    try {
      const userRecord = await auth.createUser({
        email,
        password: DEFAULT_PASSWORD,
        displayName: data.nama,
      });

      await docSnap.ref.update({
        uid: userRecord.uid,
        email,
        mustChangePassword: true,
      });

      console.log(`  Dibuat: ${data.nama} -> ${email}`);
      dibuat++;
    } catch (err) {
      console.error(`  Gagal untuk "${data.nama}": ${err.message}`);
    }
  }

  console.log(`\nSelesai. ${dibuat} akun dibuat, ${dilewati} dilewati (sudah ada akun).`);
  console.log(`Password default semua akun baru: ${DEFAULT_PASSWORD}`);
  console.log("Setiap akun ditandai wajib ganti password saat login pertama.");
  process.exit(0);
}

buatAkunMassal().catch((err) => {
  console.error("Gagal menjalankan skrip:", err.message);
  process.exit(1);
});
