import { initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const serviceAccountPath = join(__dirname, "..", "..", "serviceAccountKey.json");

let serviceAccount;
try {
  serviceAccount = JSON.parse(readFileSync(serviceAccountPath, "utf-8"));
} catch {
  console.error("Tidak menemukan serviceAccountKey.json di folder root project.");
  process.exit(1);
}

const PASSWORD_DEFAULT = "sekolah123";
const DOMAIN_SINTETIS = "sdn.106817";

function buatEmailDariNama(nama) {
  const slug = nama
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, "")
    .trim()
    .replace(/\s+/g, ".");
  return `${slug}@${DOMAIN_SINTETIS}`;
}

const namaGuru = process.argv.slice(2).join(" ").trim();

if (!namaGuru) {
  console.error('Cara pakai: npm run reset-password -- "Nama Guru Persis Seperti Di Database"');
  process.exit(1);
}

initializeApp({ credential: cert(serviceAccount) });
const auth = getAuth();
const db = getFirestore();

async function resetPassword() {
  const email = buatEmailDariNama(namaGuru);
  console.log(`Mencari akun untuk "${namaGuru}" (${email})...`);

  let userRecord;
  try {
    userRecord = await auth.getUserByEmail(email);
  } catch {
    console.error(
      `Akun tidak ditemukan. Pastikan nama dieja PERSIS sama seperti di database ` +
      `(cek kolom "nama" di Firestore koleksi users kalau ragu).`
    );
    process.exit(1);
  }

  await auth.updateUser(userRecord.uid, { password: PASSWORD_DEFAULT });
  await db.collection("users").doc(userRecord.uid).update({ wajibGantiPassword: true });

  console.log(`\nBerhasil. Password "${namaGuru}" direset ke: ${PASSWORD_DEFAULT}`);
  console.log("Guru akan diminta ganti password lagi saat login berikutnya.");
}

resetPassword()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Gagal:", err.message);
    process.exit(1);
  });
