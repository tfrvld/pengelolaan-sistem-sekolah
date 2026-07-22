import { collection, getDocs, query, where, writeBatch, doc } from "firebase/firestore";
import { db } from "../firebase";
import { getSiswaByKelas } from "./siswaService";
import type { AbsensiInputRow, AbsensiRekapRow, LaporanAbsensiResult } from "../types";

function formatJamMenit(d: Date): string {
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

export async function simpanAbsensi(
  kelas: string,
  mapel: string,
  pertemuanKe: string,
  tanggal: string,
  namaGuru: string,
  data: AbsensiInputRow[]
): Promise<void> {
  if (data.length === 0) return;

  const now = new Date();
  const tglObj = new Date(tanggal);
  const bulan = tglObj.getMonth() + 1;
  const tahun = tglObj.getFullYear();
  const waktu = formatJamMenit(now);

  // Hapus dulu data lama untuk kombinasi kelas+mapel+pertemuan+tanggal yang sama,
  // supaya menyimpan ulang tidak menumpuk data (upsert, bukan selalu tambah baru).
  const existingQ = query(
    collection(db, "absensi"),
    where("kelas", "==", kelas),
    where("mapel", "==", mapel),
    where("pertemuanKe", "==", pertemuanKe),
    where("tanggal", "==", tanggal)
  );
  const existingSnap = await getDocs(existingQ);

  const batch = writeBatch(db);
  existingSnap.docs.forEach((d) => batch.delete(d.ref));
  data.forEach((row) => {
    const ref = doc(collection(db, "absensi"));
    batch.set(ref, {
      waktu,
      kelas,
      mapel,
      pertemuanKe,
      tanggal,
      namaSiswa: row.nama,
      status: row.status,
      namaGuru,
      bulan,
      tahun,
    });
  });
  await batch.commit();
}

export async function getLaporanAbsensi(
  kelas: string,
  mapel: string,
  bulan: number,
  tahun: number
): Promise<LaporanAbsensiResult> {
  const siswaList = await getSiswaByKelas(kelas);
  if (siswaList.length === 0) {
    return { rekap: [], cols: [], error: "Belum ada siswa di kelas ini" };
  }

  const q = query(
    collection(db, "absensi"),
    where("kelas", "==", kelas),
    where("mapel", "==", mapel),
    where("bulan", "==", bulan),
    where("tahun", "==", tahun)
  );
  const snap = await getDocs(q);
  const records = snap.docs.map((d) => d.data());

  const meetings: Record<string, { tgl: string; jam: string }> = {};
  records.forEach((r) => {
    const p = r.pertemuanKe as string;
    const d = new Date(r.tanggal);
    const dtStr = `${d.getDate()}/${d.getMonth() + 1}`;
    meetings[p] = { tgl: dtStr, jam: r.waktu || "" };
  });

  const sortedKeys = Object.keys(meetings).sort((a, b) => parseInt(a) - parseInt(b));

  const rekap: AbsensiRekapRow[] = siswaList.map((s, idx) => {
    const stats = { S: 0, I: 0, A: 0, H: 0 };
    const detail: Record<string, string> = {};
    sortedKeys.forEach((k) => (detail[k] = "-"));

    const myLogs = records.filter((r) => r.namaSiswa === s.nama);

    const statusPerPertemuan: Record<string, string> = {};
    myLogs.forEach((r) => {
      statusPerPertemuan[r.pertemuanKe as string] = r.status as string;
    });

    Object.entries(statusPerPertemuan).forEach(([p, st]) => {
      let code: string;
      if (st === "Sakit") {
        stats.S++;
        code = "S";
      } else if (st === "Izin") {
        stats.I++;
        code = "I";
      } else if (st === "Alpa") {
        stats.A++;
        code = "A";
      } else {
        stats.H++;
        code = "H";
      }
      detail[p] = code;
    });

    const totalP = sortedKeys.length;
    const persen = totalP > 0 ? Math.round((stats.H / totalP) * 100) : 0;

    return {
      no: idx + 1,
      nama: s.nama,
      s: stats.S,
      i: stats.I,
      a: stats.A,
      h: stats.H,
      persen,
      detail,
    };
  });

  return {
    rekap,
    cols: sortedKeys.map((k) => ({ p: k, tgl: meetings[k].tgl, jam: meetings[k].jam })),
  };
}
