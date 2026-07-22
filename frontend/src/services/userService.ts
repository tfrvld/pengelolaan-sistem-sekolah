import { addDoc, collection, deleteDoc, doc, getDocs, query, where } from "firebase/firestore";
import { db } from "../firebase";
import type { UserAkun } from "../types";

export async function getUsersAktif(): Promise<UserAkun[]> {
  const q = query(collection(db, "users"), where("status", "==", "Aktif"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    nama: d.data().nama,
    role: d.data().role,
    mapelAmpuan: d.data().mapelAmpuan || "",
    status: d.data().status,
  }));
}

export async function tambahGuru(nama: string, mapelAmpuan: string): Promise<void> {
  await addDoc(collection(db, "users"), {
    nama,
    role: "Guru",
    mapelAmpuan,
    status: "Aktif",
  });
}

export async function hapusUser(id: string): Promise<void> {
  await deleteDoc(doc(db, "users", id));
}
