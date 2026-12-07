import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updatePassword,
  type User,
} from "firebase/auth";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { auth, db, secondaryAuth } from "../firebase";
import { buatEmailDariNama, slugDariNama } from "../utils/emailSintetis";
import type { UserAkun } from "../types";

export const PASSWORD_DEFAULT = "sekolah123";

export async function ambilProfilUser(uid: string): Promise<UserAkun | null> {
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return null;

  const data = snap.data();
  return {
    id: snap.id,
    nama: data.nama,
    role: data.role,
    mapelAmpuan: Array.isArray(data.mapelAmpuan)
      ? data.mapelAmpuan
      : data.mapelAmpuan ? [data.mapelAmpuan] : [],
    kelasAmpuan: data.kelasAmpuan || [],
    status: data.status,
    uid: data.uid,
    email: data.email,
    wajibGantiPassword: !!data.wajibGantiPassword,
  };
}

export async function login(identifier: string, password: string): Promise<UserAkun> {
  let email = identifier.trim().toLowerCase();
  if (!email.includes("@")) {
    const alias = await getDoc(doc(db, "loginAliases", slugDariNama(identifier.trim())));
    email = String(alias.data()?.email || buatEmailDariNama(identifier.trim())).toLowerCase();
  }
  const cred = await signInWithEmailAndPassword(auth, email, password);

  const profil = await ambilProfilUser(cred.user.uid);
  if (!profil) {
    await signOut(auth);
    throw new Error("Akun ditemukan tapi data profil tidak ada di database. Hubungi Admin.");
  }
  if (profil.status !== "Aktif") {
    await signOut(auth);
    throw new Error("Akun ini dinonaktifkan. Hubungi Admin.");
  }
  return profil;
}

export async function kirimResetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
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

/**
 * Bikin akun Firebase Auth baru untuk guru, dipanggil dari panel Admin.
 * Pakai instance Firebase kedua (secondaryAuth) supaya sesi login Admin
 * yang sedang aktif di instance utama tidak ikut ke-switch ke akun baru ini.
 */
export async function buatAkunGuruBaru(emailInput: string): Promise<{ uid: string; email: string }> {
  const email = emailInput.trim().toLowerCase();
  const cred = await createUserWithEmailAndPassword(secondaryAuth, email, PASSWORD_DEFAULT);
  const uid = cred.user.uid;
  await signOut(secondaryAuth);
  return { uid, email };
}
