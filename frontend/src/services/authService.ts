import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  type User,
} from "firebase/auth";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import { buatEmailDariNama } from "../utils/emailSintetis";
import type { UserAkun } from "../types";

export async function ambilProfilUser(uid: string): Promise<UserAkun | null> {
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return null;

  const data = snap.data();
  return {
    id: snap.id,
    nama: data.nama,
    role: data.role,
    mapelAmpuan: data.mapelAmpuan || "",
    status: data.status,
    uid: data.uid,
    email: data.email,
    wajibGantiPassword: !!data.wajibGantiPassword,
  };
}

export async function login(nama: string, password: string): Promise<UserAkun> {
  const email = buatEmailDariNama(nama);
  const cred = await signInWithEmailAndPassword(auth, email, password);

  const profil = await ambilProfilUser(cred.user.uid);
  if (!profil) {
    await signOut(auth);
    throw new Error("Akun ditemukan tapi data profil tidak ada di database. Hubungi Admin.");
  }
  return profil;
}

export async function logout(): Promise<void> {
  await signOut(auth);
}

export function pantauStatusLogin(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function gantiPasswordWajib(userId: string, passwordBaru: string): Promise<void> {
  if (!auth.currentUser) {
    throw new Error("Sesi tidak valid, silakan login ulang.");
  }
  await updatePassword(auth.currentUser, passwordBaru);
  await updateDoc(doc(db, "users", userId), { wajibGantiPassword: false });
}
