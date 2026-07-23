import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, doc, updateDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyB9qOZgCqTSUGkXMRgDSZxLU43rWeBITAE",
  authDomain: "sdn-absensi-sekolah.firebaseapp.com",
  projectId: "sdn-absensi-sekolah",
  storageBucket: "sdn-absensi-sekolah.firebasestorage.app",
  messagingSenderId: "932682923580",
  appId: "1:932682923580:web:56b71835f52c75ac604d39",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

function toTitleCase(nama) {
  return nama
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

async function migrasi() {
  console.log("Membaca koleksi users...");
  const snap = await getDocs(collection(db, "users"));

  let diubah = 0;
  for (const d of snap.docs) {
    const namaAsli = d.data().nama;
    const namaBaru = toTitleCase(namaAsli);
    if (namaAsli !== namaBaru) {
      await updateDoc(doc(db, "users", d.id), { nama: namaBaru });
      console.log(`  "${namaAsli}" -> "${namaBaru}"`);
      diubah++;
    }
  }

  console.log(`Selesai. ${diubah} dari ${snap.docs.length} nama diubah ke Title Case.`);
  process.exit(0);
}

migrasi().catch((err) => {
  console.error("Gagal migrasi:", err.message);
  process.exit(1);
});
