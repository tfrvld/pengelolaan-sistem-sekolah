import { addDoc, collection, doc, getDocs, query, where, writeBatch } from "firebase/firestore";
import { db } from "../firebase";
import { getConfig } from "./configService";
import { getSiswaByKelas } from "./siswaService";
import { kirimNotifikasiWA, buatPesanAbsenMasuk } from "./notifikasiWaService";
import type { AbsenMasukRekap, HasilScan, SiswaDoc } from "../types";

function formatTanggal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatJam(d: Date): string {
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  const s = String(d.getSeconds()).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function formatJamMenit(d: Date): string {
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

async function cariSiswaByBarcode(kode: string): Promise<SiswaDoc | null> {
  const q = query(collection(db, "siswa"), where("barcode", "==", kode));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return {
    id: d.id,
    nama: d.data().nama,
    kelas: d.data().kelas,
    barcode: d.data().barcode,
    nomorOrtu: d.data().nomorOrtu || "",
  };
}

export async function prosesAbsenMasuk(kode: string): Promise<HasilScan> {
  const siswa = await cariSiswaByBarcode(kode);
  if (!siswa) return { status: "error", pesan: "Barcode tidak dikenali" };

  const now = new Date();
  const tanggalHariIni = formatTanggal(now);

  const dupQ = query(
    collection(db, "absenMasuk"),
    where("tanggal", "==", tanggalHariIni),
    where("namaSiswa", "==", siswa.nama)
  );
  const dupSnap = await getDocs(dupQ);
  if (!dupSnap.empty) {
    const existing = dupSnap.docs[0].data();
    return { status: "duplikat", pesan: `${siswa.nama} sudah absen hari ini`, jam: existing.waktu };
  }

  const config = await getConfig();
  const jamSekarang = formatJamMenit(now);
  const statusAbsen: "Tepat Waktu" | "Terlambat" =
    jamSekarang <= config.jamTepatWaktu ? "Tepat Waktu" : "Terlambat";

  const jamTercatat = formatJam(now);
  await addDoc(collection(db, "absenMasuk"), {
    tanggal: tanggalHariIni,
    waktu: jamTercatat,
    namaSiswa: siswa.nama,
    kelas: siswa.kelas,
    status: statusAbsen,
    barcode: kode,
  });

  if (siswa.nomorOrtu) {
    const pesan = buatPesanAbsenMasuk(siswa.nama, statusAbsen, jamTercatat, config.namaSekolah);
    kirimNotifikasiWA(siswa.nomorOrtu, pesan);
  }

  return { status: "sukses", nama: siswa.nama, kelas: siswa.kelas, statusAbsen, jam: jamTercatat };
}

async function finalisasiAbsenOtomatis(tanggal: string): Promise<void> {
  const snap = await getDocs(collection(db, "siswa"));
  const siswaList = snap.docs.map((d) => ({
    nama: d.data().nama as string,
    kelas: d.data().kelas as string,
    nomorOrtu: (d.data().nomorOrtu as string) || "",
  }));
  if (siswaList.length === 0) return;

  const recQ = query(collection(db, "absenMasuk"), where("tanggal", "==", tanggal));
  const recSnap = await getDocs(recQ);
  const sudahAbsen = new Set(recSnap.docs.map((d) => d.data().namaSiswa));

  const belumAbsen = siswaList.filter((s) => !sudahAbsen.has(s.nama));
  if (belumAbsen.length === 0) return;

  const batch = writeBatch(db);
  belumAbsen.forEach((s) => {
    const ref = doc(collection(db, "absenMasuk"));
    batch.set(ref, {
      tanggal,
      waktu: "-",
      namaSiswa: s.nama,
      kelas: s.kelas,
      status: "Tidak Hadir",
      barcode: "",
    });
  });
  await batch.commit();

  const config = await getConfig();
  belumAbsen.forEach((s) => {
    if (!s.nomorOrtu) return;
    const pesan = buatPesanAbsenMasuk(s.nama, "Tidak Hadir", "-", config.namaSekolah);
    kirimNotifikasiWA(s.nomorOrtu, pesan);
  });
}

export async function getRekapAbsenMasuk(tanggal: string, kelas: string): Promise<AbsenMasukRekap[]> {
  const now = new Date();
  const todayStr = formatTanggal(now);
  const config = await getConfig();

  const sudahLewatBatasHariIni = tanggal === todayStr && formatJamMenit(now) >= config.jamBatasAlpa;
  const tanggalSudahLewat = tanggal < todayStr;

  if (tanggalSudahLewat || sudahLewatBatasHariIni) {
    await finalisasiAbsenOtomatis(tanggal);
  }

  let siswaList: SiswaDoc[];
  if (kelas) {
    siswaList = await getSiswaByKelas(kelas);
  } else {
    const snap = await getDocs(collection(db, "siswa"));
    siswaList = snap.docs.map((d) => ({
      id: d.id,
      nama: d.data().nama,
      kelas: d.data().kelas,
      barcode: d.data().barcode || "",
    }));
  }

  const recQ = query(collection(db, "absenMasuk"), where("tanggal", "==", tanggal));
  const recSnap = await getDocs(recQ);
  const records = recSnap.docs.map((d) => d.data());

  return siswaList
    .map((s) => {
      const found = records.find((r) => r.namaSiswa === s.nama);
      if (found) {
        return { nama: s.nama, kelas: s.kelas, jam: found.waktu, status: found.status };
      }
      return { nama: s.nama, kelas: s.kelas, jam: "-", status: "Belum Absen" as const };
    })
    .sort((a, b) => a.nama.localeCompare(b.nama));
}

export function tanggalHariIni(): string {
  return formatTanggal(new Date());
}
