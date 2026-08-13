import {
  collection,
  getDocs,
  query,
  where,
  writeBatch,
  doc,
  updateDoc,
} from "firebase/firestore";
import { db } from "../firebase";
import { normalisasiNomorWA } from "../utils/nomorWA";
import type { SiswaDoc } from "../types";

export async function getSiswaByKelas(kelas: string): Promise<SiswaDoc[]> {
  const q = query(collection(db, "siswa"), where("kelas", "==", kelas));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({
      id: d.id,
      nama: d.data().nama,
      kelas: d.data().kelas,
      barcode: d.data().barcode || "",
      nomorOrtu: d.data().nomorOrtu || "",
    }))
    .sort((a, b) => a.nama.localeCompare(b.nama));
}

export async function importSiswaBulk(namaList: string[], kelas: string): Promise<number> {
  const namaBersih = namaList.map((n) => n.trim()).filter((n) => n !== "");
  if (namaBersih.length === 0) return 0;

  const batch = writeBatch(db);
  namaBersih.forEach((nama) => {
    const ref = doc(collection(db, "siswa"));
    batch.set(ref, { nama, kelas, barcode: "" });
  });
  await batch.commit();
  return namaBersih.length;
}

function buatKodeBarcode(): string {
  const random = crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();
  return `SDN${random}`;
}

export async function generateBarcodeMassal(): Promise<number> {
  const q = query(collection(db, "siswa"), where("barcode", "==", ""));
  const snap = await getDocs(q);
  if (snap.empty) return 0;

  const batch = writeBatch(db);
  snap.docs.forEach((d) => {
    batch.update(d.ref, { barcode: buatKodeBarcode() });
  });
  await batch.commit();
  return snap.docs.length;
}

export async function getSiswaBarcode(kelas: string): Promise<SiswaDoc[]> {
  const all = await getSiswaByKelas(kelas);
  return all.filter((s) => s.barcode !== "");
}

export async function updateNomorOrtu(siswaId: string, nomorMentah: string): Promise<string> {
  const nomorBersih = nomorMentah.trim();

  if (nomorBersih === "") {
    await updateDoc(doc(db, "siswa", siswaId), { nomorOrtu: "" });
    return "";
  }

  const normal = normalisasiNomorWA(nomorBersih);
  if (!normal) {
    throw new Error("Format nomor tidak valid. Contoh yang benar: 081234567890");
  }

  await updateDoc(doc(db, "siswa", siswaId), { nomorOrtu: normal });
  return normal;
}
