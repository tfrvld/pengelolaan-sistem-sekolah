import { initializeApp } from "firebase/app";
import { getFirestore, collection, doc, setDoc } from "firebase/firestore";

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

const dummyUsers = [
  { nama: "Administrator", role: "Admin", mapelAmpuan: "Semua", status: "Aktif" },
  { nama: "Guru Satu", role: "Guru", mapelAmpuan: "Matematika", status: "Aktif" },
  { nama: "Guru Dua", role: "Guru", mapelAmpuan: "Bahasa Indonesia", status: "Aktif" },
  { nama: "Guru Tiga", role: "Guru", mapelAmpuan: "IPA", status: "Aktif" },
  { nama: "Guru Empat", role: "Guru", mapelAmpuan: "IPS", status: "Aktif" },
  { nama: "Guru Lima", role: "Guru", mapelAmpuan: "PJOK", status: "Aktif" },
];

const dummyConfig = {
  namaSekolah: "SD NEGERI CONTOH",
  linkSpreadsheet: "",
  jamTepatWaktu: "07:15",
  jamBatasAlpa: "08:00",
};

async function seed() {
  console.log("Menulis data dummy ke Firestore...");

  for (const u of dummyUsers) {
    const ref = doc(collection(db, "users"));
    await setDoc(ref, u);
    console.log("  users:", u.nama);
  }

  await setDoc(doc(db, "config", "main"), dummyConfig);
  console.log("  config: main");

  console.log("Selesai. 6 user dan 1 config berhasil ditulis.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Gagal seed:", err.message);
  process.exit(1);
});
