import { addDoc, collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../firebase";
import type { AgendaInput, AgendaRow } from "../types";

function formatJamMenit(d: Date): string {
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

export async function tambahAgenda(data: AgendaInput, namaGuru: string): Promise<void> {
  await addDoc(collection(db, "agenda"), {
    ...data,
    jam: formatJamMenit(new Date()),
    namaGuru,
  });
}

export async function getAgenda(namaGuru: string): Promise<AgendaRow[]> {
  const q = query(collection(db, "agenda"), where("namaGuru", "==", namaGuru));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() } as AgendaRow))
    .sort((a, b) => (a.tanggal < b.tanggal ? 1 : -1));
}
