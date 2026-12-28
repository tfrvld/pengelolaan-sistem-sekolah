import {
  collection,
  getDocs,
  query,
  where,
  writeBatch,
  doc,
  updateDoc,
  type DocumentReference,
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

  const UKURAN_BATCH = 400;
  for (let i = 0; i < namaBersih.length; i += UKURAN_BATCH) {
    const batch = writeBatch(db);
    namaBersih.slice(i, i + UKURAN_BATCH).forEach((nama) => {
      const ref = doc(collection(db, "siswa"));
      batch.set(ref, { nama, kelas, barcode: "" });
    });
    await batch.commit();
  }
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

  const UKURAN_BATCH = 400;
  for (let i = 0; i < snap.docs.length; i += UKURAN_BATCH) {
    const batch = writeBatch(db);
    snap.docs.slice(i, i + UKURAN_BATCH).forEach((d) => {
      batch.update(d.ref, { barcode: buatKodeBarcode() });
    });
    await batch.commit();
  }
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

async function hapusBanyak(refs: DocumentReference[]): Promise<void> {
  const UKURAN_BATCH = 400;
  for (let i = 0; i < refs.length; i += UKURAN_BATCH) {
    const batch = writeBatch(db);
    refs.slice(i, i + UKURAN_BATCH).forEach((r) => batch.delete(r));
    await batch.commit();
  }
}

export async function hitungSiswaByKelas(kelas: string): Promise<number> {
  const q = query(collection(db, "siswa"), where("kelas", "==", kelas));
  const snap = await getDocs(q);
  return snap.size;
}

export async function hapusSiswaByKelas(kelas: string): Promise<number> {
  const q = query(collection(db, "siswa"), where("kelas", "==", kelas));
  const snap = await getDocs(q);
  await hapusBanyak(snap.docs.map((d) => d.ref));
  return snap.size;
}

/**
 * Siswa "yatim": kelasnya sudah tidak ada di daftar kelas (misal kelasnya
 * dihapus dari Pengaturan tapi siswanya tidak ikut terhapus).
 * Return ringkasan jumlah per nama kelas lama, untuk ditampilkan sebelum dihapus.
 */
export async function cariSiswaTanpaKelas(): Promise<{ perKelas: Record<string, number>; total: number }> {
  const kelasSnap = await getDocs(collection(db, "kelas"));
  const kelasValid = new Set(kelasSnap.docs.map((d) => String(d.data().nama)));

  const siswaSnap = await getDocs(collection(db, "siswa"));
  const perKelas: Record<string, number> = {};
  let total = 0;
  siswaSnap.docs.forEach((d) => {
    const k = String(d.data().kelas ?? "");
    if (!kelasValid.has(k)) {
      perKelas[k || "(tanpa kelas)"] = (perKelas[k || "(tanpa kelas)"] || 0) + 1;
      total++;
    }
  });
  return { perKelas, total };
}

export async function hapusSiswaTanpaKelas(): Promise<number> {
  const kelasSnap = await getDocs(collection(db, "kelas"));
  const kelasValid = new Set(kelasSnap.docs.map((d) => String(d.data().nama)));

  const siswaSnap = await getDocs(collection(db, "siswa"));
  const yatim = siswaSnap.docs.filter((d) => !kelasValid.has(String(d.data().kelas ?? "")));
  await hapusBanyak(yatim.map((d) => d.ref));

  const absenSnap = await getDocs(collection(db, "absenMasuk"));
  const absenYatim = absenSnap.docs.filter((d) => !kelasValid.has(String(d.data().kelas ?? "")));
  await hapusBanyak(absenYatim.map((d) => d.ref));

  return yatim.length;
}

// ---------- Edit & hapus satu siswa ----------
// Absensi, nilai, dan absen masuk terhubung ke siswa lewat NAMA (bukan ID),
// jadi saat nama diubah atau siswa dihapus, riwayatnya ikut diperbarui/dihapus.

const KOLEKSI_RIWAYAT = ["absensi", "nilai", "absenMasuk"] as const;

async function refRiwayatSiswa(kelas: string, nama: string): Promise<DocumentReference[]> {
  const hasil: DocumentReference[] = [];
  for (const koleksi of KOLEKSI_RIWAYAT) {
    const q = query(
      collection(db, koleksi),
      where("kelas", "==", kelas),
      where("namaSiswa", "==", nama)
    );
    const snap = await getDocs(q);
    snap.docs.forEach((d) => hasil.push(d.ref));
  }
  return hasil;
}

async function ubahBanyak(refs: DocumentReference[], data: Record<string, unknown>): Promise<void> {
  const UKURAN_BATCH = 400;
  for (let i = 0; i < refs.length; i += UKURAN_BATCH) {
    const batch = writeBatch(db);
    refs.slice(i, i + UKURAN_BATCH).forEach((r) => batch.update(r, data));
    await batch.commit();
  }
}

export async function updateSiswa(
  id: string,
  lama: { nama: string; kelas: string },
  baru: { nama: string; kelas: string }
): Promise<void> {
  const namaBaru = baru.nama.trim();
  if (!namaBaru) throw new Error("Nama siswa tidak boleh kosong.");
  if (!baru.kelas) throw new Error("Kelas harus dipilih.");

  const berubahNama = namaBaru !== lama.nama;
  const berubahKelas = baru.kelas !== lama.kelas;
  if (!berubahNama && !berubahKelas) return;

  const siswaDiKelasTujuan = await getSiswaByKelas(baru.kelas);
  const bentrok = siswaDiKelasTujuan.some(
    (s) => s.id !== id && s.nama.trim().toLowerCase() === namaBaru.toLowerCase()
  );
  if (bentrok) {
    throw new Error(`Sudah ada siswa bernama "${namaBaru}" di kelas ${baru.kelas}.`);
  }

  if (berubahNama) {
    const refs = await refRiwayatSiswa(lama.kelas, lama.nama);
    await ubahBanyak(refs, { namaSiswa: namaBaru });
  }

  await updateDoc(doc(db, "siswa", id), { nama: namaBaru, kelas: baru.kelas });
}

export async function hapusSiswa(id: string, kelas: string, nama: string): Promise<void> {
  const refs = await refRiwayatSiswa(kelas, nama);
  await hapusBanyak(refs);
  await hapusBanyak([doc(db, "siswa", id)]);
}
