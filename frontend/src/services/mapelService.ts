import { collection, deleteDoc, doc, getDocs, addDoc, orderBy, query } from "firebase/firestore";
import { db } from "../firebase";
import type { MapelDoc } from "../types";

export async function getMapel(): Promise<MapelDoc[]> {
  const q = query(collection(db, "mapel"), orderBy("nama"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, nama: d.data().nama }));
}

export async function tambahMapel(nama: string): Promise<void> {
  await addDoc(collection(db, "mapel"), { nama });
}

export async function hapusMapel(id: string): Promise<void> {
  await deleteDoc(doc(db, "mapel", id));
}
