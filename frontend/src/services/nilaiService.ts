import { collection, getDocs, query, where, writeBatch, doc, addDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebase";
import { getSiswaByKelas } from "./siswaService";
import type { LegerDinamisResult, LegerRow, NilaiInputRow } from "../types";

export async function simpanNilai(
  judul: string,
  mapel: string,
  kelas: string,
  namaGuru: string,
  dataNilai: NilaiInputRow[]
): Promise<void> {
  const terisi = dataNilai.filter((d) => d.nilai.trim() !== "");
  if (terisi.length === 0) return;

  const nilaiTervalidasi = terisi.map((row) => {
    const angka = Number(row.nilai.trim().replace(",", "."));
    if (!Number.isFinite(angka) || angka < 0 || angka > 100) {
      throw new Error(`Nilai untuk ${row.nama} tidak valid (harus angka 0–100).`);
    }
    return { nama: row.nama, nilai: angka };
  });

  const now = new Date();

  // Upsert: hapus dulu nilai lama untuk judul penilaian yang sama di kelas+mapel ini,
  // supaya menyimpan ulang menimpa nilai lama, bukan menumpuk data (sama seperti fix di Absensi).
  const existingQ = query(
    collection(db, "nilai"),
    where("mapel", "==", mapel),
    where("kelas", "==", kelas),
    where("judulPenilaian", "==", judul)
  );
  const existingSnap = await getDocs(existingQ);

  const UKURAN_BATCH = 400;
  for (let i = 0; i < existingSnap.docs.length; i += UKURAN_BATCH) {
    const delBatch = writeBatch(db);
    existingSnap.docs.slice(i, i + UKURAN_BATCH).forEach((d) => delBatch.delete(d.ref));
    await delBatch.commit();
  }
  for (let i = 0; i < nilaiTervalidasi.length; i += UKURAN_BATCH) {
    const setBatch = writeBatch(db);
    nilaiTervalidasi.slice(i, i + UKURAN_BATCH).forEach((row) => {
      const ref = doc(collection(db, "nilai"));
      setBatch.set(ref, {
        waktu: now,
        judulPenilaian: judul,
        mapel,
        kelas,
        namaSiswa: row.nama,
        nilai: row.nilai,
        namaGuru,
      });
    });
    await setBatch.commit();
  }
  if (auth.currentUser) await addDoc(collection(db, "auditLogs"), {
    aksi: "nilai_disimpan", actorUid: auth.currentUser.uid, actorEmail: auth.currentUser.email || "",
    waktu: serverTimestamp(), detail: { kelas, mapel, judulPenilaian: judul, jumlahSiswa: nilaiTervalidasi.length },
  });
}

export async function getLegerDinamis(kelas: string, mapel: string): Promise<LegerDinamisResult> {
  const siswaList = await getSiswaByKelas(kelas);
  if (siswaList.length === 0) {
    return { headers: [], data: [], error: "Tidak ada siswa di kelas ini." };
  }

  const q = query(collection(db, "nilai"), where("kelas", "==", kelas), where("mapel", "==", mapel));
  const snap = await getDocs(q);
  const records = snap.docs.map((d) => d.data());

  const headers = [...new Set(records.map((r) => String(r.judulPenilaian).trim()).filter(Boolean))].sort();

  const data: LegerRow[] = siswaList.map((s, idx) => {
    const nilaiPerJudul: Record<string, number> = {};
    let total = 0;

    headers.forEach((h) => {
      const entries = records.filter((r) => r.namaSiswa === s.nama && String(r.judulPenilaian).trim() === h);
      const val = entries.length > 0 ? Number(entries[entries.length - 1].nilai) || 0 : 0;
      nilaiPerJudul[h] = val;
      total += val;
    });

    const rata = headers.length > 0 ? (total / headers.length).toFixed(1) : "0.0";

    return { no: idx + 1, nama: s.nama, nilaiPerJudul, total, rata };
  });

  return { headers, data };
}

/** Nilai yang sudah tersimpan untuk satu judul penilaian: { namaSiswa: "85" } */
export async function getNilaiJudul(
  kelas: string,
  mapel: string,
  judul: string
): Promise<Record<string, string>> {
  const q = query(
    collection(db, "nilai"),
    where("kelas", "==", kelas),
    where("mapel", "==", mapel),
    where("judulPenilaian", "==", judul)
  );
  const snap = await getDocs(q);
  const hasil: Record<string, string> = {};
  snap.docs.forEach((d) => {
    hasil[d.data().namaSiswa as string] = String(d.data().nilai);
  });
  return hasil;
}

/** Hapus satu penilaian (semua nilai siswa untuk judul itu di kelas + mapel tersebut). */
export async function hapusPenilaian(kelas: string, mapel: string, judul: string): Promise<number> {
  const q = query(
    collection(db, "nilai"),
    where("kelas", "==", kelas),
    where("mapel", "==", mapel),
    where("judulPenilaian", "==", judul)
  );
  const snap = await getDocs(q);
  const UKURAN_BATCH = 400;
  for (let i = 0; i < snap.docs.length; i += UKURAN_BATCH) {
    const batch = writeBatch(db);
    snap.docs.slice(i, i + UKURAN_BATCH).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
  if (auth.currentUser) await addDoc(collection(db, "auditLogs"), {
    aksi: "penilaian_dihapus", actorUid: auth.currentUser.uid, actorEmail: auth.currentUser.email || "",
    waktu: serverTimestamp(), detail: { kelas, mapel, judulPenilaian: judul, jumlahNilai: snap.docs.length },
  });
  return snap.docs.length;
}
