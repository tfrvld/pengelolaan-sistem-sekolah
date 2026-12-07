import { doc, getDocs, collection, setDoc, updateDoc, addDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebase";
import { slugDariNama } from "../utils/emailSintetis";
import { buatAkunGuruBaru, kirimResetPassword } from "./authService";
import type { UserAkun } from "../types";

export async function getUsersAktif(): Promise<UserAkun[]> {
  const snap = await getDocs(collection(db, "users"));
  return snap.docs.map((d) => ({
    id: d.id,
    nama: d.data().nama,
    role: d.data().role,
    mapelAmpuan: Array.isArray(d.data().mapelAmpuan)
      ? d.data().mapelAmpuan
      : d.data().mapelAmpuan ? [d.data().mapelAmpuan] : [],
    status: d.data().status,
    uid: d.data().uid || d.id,
    email: d.data().email || "",
    kelasAmpuan: d.data().kelasAmpuan || [],
  }));
}

export async function tambahGuru(nama: string, emailInput: string, mapelAmpuan: string[], kelasAmpuan: string[]): Promise<void> {
  const email = emailInput.trim().toLowerCase();
  const { uid } = await buatAkunGuruBaru(email);
  await setDoc(doc(db, "users", uid), {
    nama,
    role: "Guru",
    mapelAmpuan,
    kelasAmpuan,
    status: "Aktif",
    uid,
    email,
    wajibGantiPassword: true,
  });
  await setDoc(doc(db, "loginAliases", slugDariNama(nama)), { email, uid });
  await catatAudit("akun_guru_dibuat", { targetUid: uid, targetNama: nama, email });
}

export async function perbaruiGuru(id: string, data: { mapelAmpuan: string[]; kelasAmpuan: string[]; status: "Aktif" | "Nonaktif" }): Promise<void> {
  await updateDoc(doc(db, "users", id), data);
  await catatAudit("akun_guru_diperbarui", { targetUid: id, ...data });
}

export async function resetPasswordGuru(email: string): Promise<void> {
  await kirimResetPassword(email);
  await catatAudit("reset_password_dikirim", { targetEmail: email });
}

async function catatAudit(aksi: string, detail: Record<string, unknown>): Promise<void> {
  const actor = auth.currentUser;
  if (!actor) return;
  await addDoc(collection(db, "auditLogs"), {
    aksi, detail, actorUid: actor.uid, actorEmail: actor.email || "", waktu: serverTimestamp(),
  });
}
