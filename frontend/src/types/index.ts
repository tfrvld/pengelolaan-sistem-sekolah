export type Role = "Admin" | "Guru";

export type ViewId =
  | "home"
  | "absenmasuk"
  | "absen"
  | "nilai"
  | "agenda"
  | "wali"
  | "rpp"
  | "siswa"
  | "admin"
  | "audit"
  | "akun-guru"
  | "kelas-mapel";

export interface UserAkun {
  id: string;
  nama: string;
  role: Role;
  mapelAmpuan: string[];
  kelasAmpuan?: string[];
  status: "Aktif" | "Nonaktif";
  uid?: string;
  email?: string;
  wajibGantiPassword?: boolean;
}

export type Shift = "Pagi" | "Siang";

export interface KelasDoc {
  id: string;
  nama: string;
  shift: Shift;
}

export interface MapelDoc {
  id: string;
  nama: string;
}

export interface ConfigData {
  namaSekolah: string;
  linkSpreadsheet: string;
  jamTepatWaktu: string;
  jamBatasAlpa: string;
  jamTepatWaktuSiang: string;
  jamBatasAlpaSiang: string;
}

export interface SiswaDoc {
  id: string;
  nama: string;
  kelas: string;
  barcode: string;
  nomorOrtu?: string;
}

export type StatusAbsenMasuk = "Tepat Waktu" | "Terlambat" | "Tidak Hadir" | "Belum Absen";

export interface AbsenMasukRekap {
  nama: string;
  kelas: string;
  shift: Shift;
  jam: string;
  status: StatusAbsenMasuk;
}

export type HasilScan =
  | { status: "sukses"; nama: string; kelas: string; statusAbsen: "Tepat Waktu" | "Terlambat"; jam: string }
  | { status: "duplikat"; pesan: string; jam: string }
  | { status: "error"; pesan: string };

export type StatusAbsensiMapel = "Hadir" | "Sakit" | "Izin" | "Alpa" | "Telat";

export interface AbsensiInputRow {
  nama: string;
  status: StatusAbsensiMapel;
}

export interface AbsensiRekapRow {
  no: number;
  nama: string;
  s: number;
  i: number;
  a: number;
  h: number;
  persen: number;
  detail: Record<string, string>;
}

export interface AbsensiKolomPertemuan {
  p: string;
  tgl: string;
  jam: string;
}

export interface LaporanAbsensiResult {
  rekap: AbsensiRekapRow[];
  cols: AbsensiKolomPertemuan[];
  error?: string;
}

export interface NilaiInputRow {
  nama: string;
  nilai: string;
}

export interface LegerRow {
  no: number;
  nama: string;
  nilaiPerJudul: Record<string, number>;
  total: number;
  rata: string;
}

export interface LegerDinamisResult {
  headers: string[];
  data: LegerRow[];
  error?: string;
}

export interface AgendaInput {
  tanggal: string;
  kelas: string;
  mapel: string;
  materi: string;
  status: "Terlaksana" | "Tunda";
  ketuntasan: "Tuntas" | "Belum";
  jmlHadir: string;
  jmlTdkHadir: string;
  pertemuanKe: string;
}

export interface AgendaRow extends AgendaInput {
  id: string;
  jam: string;
  namaGuru: string;
}

export interface SiswaBimbinganDoc {
  id: string;
  namaSiswa: string;
  kelas: string;
}

export interface CatatanBimbinganInput {
  tanggal: string;
  namaSiswa: string;
  kelas: string;
  jenis: "Akademik" | "Pribadi" | "Sosial" | "Karier";
  topik: string;
  hasil: string;
}

export interface CatatanBimbinganRow extends CatatanBimbinganInput {
  id: string;
  guruWali: string;
}
