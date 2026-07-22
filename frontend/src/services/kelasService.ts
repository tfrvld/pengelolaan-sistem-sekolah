import { collection, deleteDoc, doc, getDocs, addDoc, orderBy, query } from "firebase/firestore";
import { db } from "../firebase";
import type { KelasDoc } from "../types";

export async function getKelas(): Promise<KelasDoc[]> {
  const q = query(collection(db, "kelas"), orderBy("nama"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, nama: d.data().nama }));
}

export async function tambahKelas(nama: string): Promise<void> {
  await addDoc(collection(db, "kelas"), { nama });
}

export async function hapusKelas(id: string): Promise<void> {
  await deleteDoc(doc(db, "kelas", id));
}
