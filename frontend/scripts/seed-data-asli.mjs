import { initializeApp } from "firebase/app";
import { getFirestore, collection, doc, setDoc, getDocs, deleteDoc } from "firebase/firestore";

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

// Sumber: daftar-guru & daftar-tendik UPT SPF SD NEGERI 106817 SIDODADI (2026-07-15)
const guruList = [
  "DEVI BR GINTING",
  "Ester Kessia Gurning",
  "FAUZIAH HAFNI",
  "IKA RAHMA WATI",
  "Ira Tania Tarigan",
  "Irena Br Barus",
  "Juni Veronika Br Sitepu",
  "Mira Br Barus",
  "Mitra Susanti",
  "MUHAMMAD HIDAYAT",
  "Nurliana Br Perangin Angin",
  "Pengarapen",
  "Rasmin Natalia Br Sembiring",
  "Ratna Barus",
  "SELLY FERBINA GINTING",
  "Suprapto",
  "IRMA LESTARI UJUNG",
  "MUHAMMAD RIZAL",
  "PICA WARDANI",
];

const adminList = [{ nama: "Ngatiman", keterangan: "Kepala Sekolah" }];

async function hapusSemuaUser() {
  const snap = await getDocs(collection(db, "users"));
  for (const d of snap.docs) {
    await deleteDoc(d.ref);
  }
  console.log(`  Menghapus ${snap.docs.length} user lama...`);
}

async function seed() {
  console.log("Membersihkan data user dummy...");
  await hapusSemuaUser();

  console.log("Menulis data guru & staf asli...");

  for (const nama of guruList) {
    const ref = doc(collection(db, "users"));
    await setDoc(ref, { nama, role: "Guru", mapelAmpuan: "-", status: "Aktif" });
    console.log("  guru:", nama);
  }

  for (const a of adminList) {
    const ref = doc(collection(db, "users"));
    await setDoc(ref, { nama: a.nama, role: "Admin", mapelAmpuan: a.keterangan, status: "Aktif" });
    console.log("  admin:", a.nama, `(${a.keterangan})`);
  }

  console.log(`Selesai. ${guruList.length} guru dan ${adminList.length} admin berhasil ditulis.`);
  process.exit(0);
}

seed().catch((err) => {
  console.error("Gagal seed:", err.message);
  process.exit(1);
});
