import { addDoc, collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../firebase";
import type { CatatanBimbinganInput, CatatanBimbinganRow, SiswaBimbinganDoc } from "../types";

export async function simpanSiswaBimbingan(
  namaSiswa: string,
  kelas: string,
  guruWali: string
): Promise<void> {
  await addDoc(collection(db, "siswaBimbingan"), { namaSiswa, kelas, guruWali });
}

export async function getSiswaBimbingan(guruWali: string): Promise<SiswaBimbinganDoc[]> {
  const q = query(collection(db, "siswaBimbingan"), where("guruWali", "==", guruWali));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, namaSiswa: d.data().namaSiswa, kelas: d.data().kelas }));
}

export async function simpanCatatanBimbingan(
  data: CatatanBimbinganInput,
  guruWali: string
): Promise<void> {
  await addDoc(collection(db, "bimbinganWali"), { ...data, guruWali });
}

export async function getRiwayatBimbingan(guruWali: string): Promise<CatatanBimbinganRow[]> {
  const q = query(collection(db, "bimbinganWali"), where("guruWali", "==", guruWali));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() } as CatatanBimbinganRow))
    .sort((a, b) => (a.tanggal < b.tanggal ? 1 : -1));
}
