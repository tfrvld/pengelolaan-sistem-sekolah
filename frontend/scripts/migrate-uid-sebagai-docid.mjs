import { initializeApp, cert } from "firebase-admin/app";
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
    "Lihat panduan Fase 2 (Auth) untuk cara mendapatkannya."
  );
  process.exit(1);
}

initializeApp({ credential: cert(serviceAccount) });
const db = getFirestore();

async function migrasi() {
  console.log("Membaca koleksi users...");
  const snap = await db.collection("users").get();

  let dipindah = 0;
  let dilewati = 0;

  for (const docSnap of snap.docs) {
    const data = docSnap.data();

    if (!data.uid) {
      console.log(`  Lewati "${data.nama}" - belum punya akun Auth. Jalankan setup:auth-accounts dulu.`);
      dilewati++;
      continue;
    }

    if (docSnap.id === data.uid) {
      console.log(`  Lewati "${data.nama}" - ID dokumen sudah sesuai UID.`);
      dilewati++;
      continue;
    }

    await db.collection("users").doc(data.uid).set(data);
    await db.collection("users").doc(docSnap.id).delete();
    console.log(`  Dipindah: "${data.nama}" (${docSnap.id} -> ${data.uid})`);
    dipindah++;
  }

  console.log(`\nSelesai. ${dipindah} dokumen dipindah, ${dilewati} dilewati.`);
}

migrasi()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Gagal migrasi:", err.message);
    process.exit(1);
  });
