import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyB9qOZgCqTSUGkXMRgDSZxLU43rWeBITAE",
  authDomain: "sdn-absensi-sekolah.firebaseapp.com",
  projectId: "sdn-absensi-sekolah",
  storageBucket: "sdn-absensi-sekolah.firebasestorage.app",
  messagingSenderId: "932682923580",
  appId: "1:932682923580:web:56b71835f52c75ac604d39"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

// Instance kedua, terpisah dari sesi login utama - dipakai khusus untuk
// membuat akun guru baru dari panel Admin tanpa membuat sesi Admin
// ter-switch ke akun yang baru dibuat (lihat authService.buatAkunGuruBaru).
const secondaryApp = getApps().some((a) => a.name === "secondary")
  ? getApp("secondary")
  : initializeApp(firebaseConfig, "secondary");
export const secondaryAuth = getAuth(secondaryApp);
