import { collection, deleteDoc, doc, getDocs, addDoc, orderBy, query, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import type { KelasDoc, Shift } from "../types";

export async function getKelas(): Promise<KelasDoc[]> {
  const q = query(collection(db, "kelas"), orderBy("nama"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    nama: d.data().nama,
    // kelas lama (dibuat sebelum ada shift) otomatis dianggap Pagi
    shift: (d.data().shift as Shift) || "Pagi",
  }));
}

export async function tambahKelas(nama: string, shift: Shift = "Pagi"): Promise<void> {
  await addDoc(collection(db, "kelas"), { nama, shift });
}

export async function ubahShiftKelas(id: string, shift: Shift): Promise<void> {
  await updateDoc(doc(db, "kelas", id), { shift });
}

export async function hapusKelas(id: string): Promise<void> {
  await deleteDoc(doc(db, "kelas", id));
}
