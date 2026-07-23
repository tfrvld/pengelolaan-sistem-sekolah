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
  console.error(
    "Tidak menemukan serviceAccountKey.json di folder root project.\n" +
    "Lihat panduan Fase 2: download dari Firebase Console > Project Settings > Service Accounts,\n" +
    "lalu simpan sebagai sdn-absensi-sekolah/serviceAccountKey.json"
  );
  process.exit(1);
}

initializeApp({ credential: cert(serviceAccount) });
const auth = getAuth();
const db = getFirestore();

const PASSWORD_DEFAULT = "sekolah123";
const DOMAIN_SINTETIS = "sdn.106817";

function buatSlug(nama) {
  return nama
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, "")
    .trim()
    .replace(/\s+/g, ".");
}

function buatEmailUnik(nama, usedSlugs) {
  const slugDasar = buatSlug(nama);
  let slug = slugDasar;
  let counter = 2;
  while (usedSlugs.has(slug)) {
    slug = `${slugDasar}${counter}`;
    counter++;
  }
  usedSlugs.add(slug);
  return `${slug}@${DOMAIN_SINTETIS}`;
}

async function buatAkunUntukSemuaGuru() {
  console.log("Membaca koleksi users dari Firestore...");
  const snap = await db.collection("users").get();

  if (snap.empty) {
    console.log("Tidak ada user di Firestore. Jalankan seed:asli dulu.");
    return;
  }

  const usedSlugs = new Set();
  let dibuat = 0;
  let dilewati = 0;

  for (const docSnap of snap.docs) {
    const data = docSnap.data();

    if (data.uid) {
      console.log(`  Lewati "${data.nama}" - sudah punya akun Auth (uid: ${data.uid})`);
      dilewati++;
      continue;
    }

    const email = buatEmailUnik(data.nama, usedSlugs);

    try {
      const userRecord = await auth.createUser({
        email,
        password: PASSWORD_DEFAULT,
        displayName: data.nama,
      });

      await db.collection("users").doc(docSnap.id).update({
        uid: userRecord.uid,
        email,
        wajibGantiPassword: true,
      });

      console.log(`  Dibuat: "${data.nama}" -> ${email}`);
      dibuat++;
    } catch (err) {
      console.error(`  Gagal membuat akun untuk "${data.nama}": ${err.message}`);
    }
  }

  console.log(`\nSelesai. ${dibuat} akun baru dibuat, ${dilewati} dilewati (sudah ada).`);
  console.log(`Password default semua akun baru: ${PASSWORD_DEFAULT} (wajib diganti saat login pertama).`);
}

buatAkunUntukSemuaGuru()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Gagal:", err.message);
    process.exit(1);
  });
