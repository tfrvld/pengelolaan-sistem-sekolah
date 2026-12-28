import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { useAuth } from "../context/AuthContext";
import { getKelas } from "../services/kelasService";
import { getMapel } from "../services/mapelService";
import { getSiswaByKelas } from "../services/siswaService";
import { simpanAbsensi, getLaporanAbsensi } from "../services/absensiService";
import { printLaporanPDF } from "../utils/printPdf";
import { useNamaSekolah } from "../hooks/useNamaSekolah";
import type {
  AbsensiInputRow,
  AbsensiRekapRow,
  AbsensiKolomPertemuan,
  KelasDoc,
  MapelDoc,
  StatusAbsensiMapel,
} from "../types";

const BULAN_LIST = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

export default function Absensi() {
  const { curUser } = useAuth();
  const namaSekolah = useNamaSekolah();
  const [kelasList, setKelasList] = useState<KelasDoc[]>([]);
  const [mapelList, setMapelList] = useState<MapelDoc[]>([]);

  const [inputKelas, setInputKelas] = useState("");
  const [inputMapel, setInputMapel] = useState("");
  const [pertemuan, setPertemuan] = useState("1");
  const [tanggal, setTanggal] = useState("");
  const [inputRows, setInputRows] = useState<AbsensiInputRow[]>([]);
  const [loadedKelas, setLoadedKelas] = useState("");

  const [rKelas, setRKelas] = useState("");
  const [rMapel, setRMapel] = useState("");
  const [rBulan, setRBulan] = useState(String(new Date().getMonth() + 1));
  const [rTahun, setRTahun] = useState(String(new Date().getFullYear()));
  const [rekap, setRekap] = useState<AbsensiRekapRow[]>([]);
  const [cols, setCols] = useState<AbsensiKolomPertemuan[]>([]);
  const [showRekap, setShowRekap] = useState(false);
  const [loadingRekap, setLoadingRekap] = useState(false);

  useEffect(() => {
    let aktif = true;
    const isGuru = curUser?.role === "Guru";
    const allowedKelas = curUser?.kelasAmpuan || [];
    const allowedMapel = Array.isArray(curUser?.mapelAmpuan) ? curUser.mapelAmpuan : [];
    Promise.all([getKelas(), getMapel()]).then(([kelasItems, mapelItems]) => {
      if (!aktif) return;
      setKelasList(isGuru ? kelasItems.filter((k) => allowedKelas.includes(k.nama)) : kelasItems);
      setMapelList(isGuru ? mapelItems.filter((m) => allowedMapel.includes(m.nama)) : mapelItems);
    });
    return () => {
      aktif = false;
    };
  }, [curUser?.role, curUser?.kelasAmpuan, curUser?.mapelAmpuan]);

  async function muatSiswa() {
    if (!inputKelas) {
      Swal.fire("Error", "Pilih Kelas dulu", "error");
      return;
    }
    Swal.fire({ title: "Memuat...", didOpen: () => Swal.showLoading() });
    try {
      const siswa = await getSiswaByKelas(inputKelas);
      Swal.close();
      if (siswa.length === 0) {
        setInputRows([]);
        setLoadedKelas("");
        Swal.fire("Kosong", `Belum ada data siswa di kelas ${inputKelas}.`, "info");
        return;
      }
      setInputRows(siswa.map((s) => ({ nama: s.nama, status: "Hadir" as StatusAbsensiMapel })));
      setLoadedKelas(inputKelas);
    } catch (err) {
      Swal.fire("Gagal", (err as Error).message, "error");
    }
  }

  function setAllStatus(status: StatusAbsensiMapel) {
    setInputRows((rows) => rows.map((r) => ({ ...r, status })));
  }

  function ubahStatus(nama: string, status: StatusAbsensiMapel) {
    setInputRows((rows) => rows.map((r) => (r.nama === nama ? { ...r, status } : r)));
  }

  async function simpan() {
    if (!inputMapel || !inputKelas) {
      Swal.fire("Error", "Pilih Mapel dan Kelas dulu", "error");
      return;
    }
    if (!tanggal) {
      Swal.fire("Error", "Isi Tanggal", "error");
      return;
    }
    const noPertemuan = parseInt(pertemuan, 10);
    if (!Number.isFinite(noPertemuan) || noPertemuan < 1) {
      Swal.fire("Error", "Nomor pertemuan harus angka minimal 1", "error");
      return;
    }
    if (inputRows.length === 0 || loadedKelas !== inputKelas) {
      Swal.fire("Error", "Klik tombol Muat terlebih dahulu untuk memuat daftar siswa kelas ini.", "error");
      return;
    }
    Swal.fire({ title: "Menyimpan...", didOpen: () => Swal.showLoading() });
    try {
      await simpanAbsensi(inputKelas, inputMapel, String(noPertemuan), tanggal, curUser!.nama, inputRows);
      Swal.fire("Sukses", "Absensi Tersimpan!", "success");
      setPertemuan(String(noPertemuan + 1));
    } catch (err) {
      Swal.fire("Gagal", (err as Error).message, "error");
    }
  }

  async function tampilkanRekap() {
    if (!rKelas || !rMapel) {
      Swal.fire("Peringatan", "Pilih Kelas dan Mapel dulu!", "warning");
      return;
    }
    setLoadingRekap(true);
    try {
      const res = await getLaporanAbsensi(rKelas, rMapel, parseInt(rBulan), parseInt(rTahun));
      if (res.error) {
        Swal.fire("Info", res.error, "info");
        setShowRekap(false);
        return;
      }
      setRekap(res.rekap);
      setCols(res.cols);
      setShowRekap(true);
    } finally {
      setLoadingRekap(false);
    }
  }

  return (
    <div>
      <div className="card-u">
        <div className="card-h">
          <i className="fas fa-calendar-alt"></i> Input Absensi
        </div>
        <div className="card-b">
          <div className="row g-2 mb-3">
            <div className="col-6 col-md-3">
              <label className="small fw-bold">Mapel</label>
              <select className="form-select" value={inputMapel} onChange={(e) => setInputMapel(e.target.value)}>
                <option value="">Pilih...</option>
                {mapelList.map((m) => (
                  <option key={m.id} value={m.nama}>{m.nama}</option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-2">
              <label className="small fw-bold">Kelas</label>
              <select
                className="form-select"
                value={inputKelas}
                onChange={(e) => {
                  setInputKelas(e.target.value);
                  setInputRows([]);
                  setLoadedKelas("");
                }}
              >
                <option value="">Pilih...</option>
                {kelasList.map((k) => (
                  <option key={k.id} value={k.nama}>{k.nama}</option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-2">
              <label className="small fw-bold">Pertemuan</label>
              <input type="number" className="form-control" value={pertemuan} onChange={(e) => setPertemuan(e.target.value)} />
            </div>
            <div className="col-6 col-md-3">
              <label className="small fw-bold">Tanggal</label>
              <input type="date" className="form-control" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
            </div>
            <div className="col-12 col-md-2 d-flex align-items-end">
              <button onClick={muatSiswa} className="btn btn-primary w-100">Muat</button>
            </div>
          </div>

          <div className="d-flex justify-content-between mb-2">
            <button onClick={() => setAllStatus("Hadir")} className="btn btn-outline-success btn-sm rounded-pill px-3">
              <i className="fas fa-check-double me-1"></i> Semua Hadir
            </button>
            <span className="small text-muted fst-italic mt-1">*Pastikan klik Simpan</span>
          </div>

          <div className="table-responsive border rounded mb-3 bg-white" style={{ maxHeight: 400 }}>
            <table className="table table-hover table-sm mb-0 align-middle">
              <thead className="table-light sticky-top">
                <tr><th>Nama Siswa</th><th style={{ width: 140 }}>Status</th></tr>
              </thead>
              <tbody>
                {inputRows.map((r) => (
                  <tr key={r.nama}>
                    <td className="fw-bold text-dark">{r.nama}</td>
                    <td>
                      <select
                        className="form-select form-select-sm"
                        value={r.status}
                        onChange={(e) => ubahStatus(r.nama, e.target.value as StatusAbsensiMapel)}
                      >
                        <option>Hadir</option>
                        <option>Sakit</option>
                        <option>Izin</option>
                        <option>Alpa</option>
                        <option>Telat</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button onClick={simpan} className="btn btn-warning w-100 fw-bold text-white shadow-sm">
            SIMPAN ABSENSI
          </button>
        </div>
      </div>

      <div className="card-u">
        <div className="card-h">
          <i className="fas fa-file-invoice"></i> Laporan Absensi
        </div>
        <div className="card-b">
          <div className="row g-2 no-print align-items-end">
            <div className="col-6 col-md-3">
              <label className="small fw-bold">Mapel</label>
              <select className="form-select" value={rMapel} onChange={(e) => setRMapel(e.target.value)}>
                <option value="">Pilih...</option>
                {mapelList.map((m) => (
                  <option key={m.id} value={m.nama}>{m.nama}</option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-3">
              <label className="small fw-bold">Kelas</label>
              <select className="form-select" value={rKelas} onChange={(e) => setRKelas(e.target.value)}>
                <option value="">Pilih...</option>
                {kelasList.map((k) => (
                  <option key={k.id} value={k.nama}>{k.nama}</option>
                ))}
              </select>
            </div>
            <div className="col-4 col-md-2">
              <label className="small fw-bold">Bulan</label>
              <select className="form-select" value={rBulan} onChange={(e) => setRBulan(e.target.value)}>
                {BULAN_LIST.map((b, i) => (
                  <option key={i} value={i + 1}>{b}</option>
                ))}
              </select>
            </div>
            <div className="col-4 col-md-2">
              <label className="small fw-bold">Tahun</label>
              <input className="form-control" value={rTahun} onChange={(e) => setRTahun(e.target.value)} />
            </div>
            <div className="col-4 col-md-2">
              <button onClick={tampilkanRekap} className="btn btn-info text-white w-100" disabled={loadingRekap}>
                {loadingRekap ? "..." : "Tampil"}
              </button>
            </div>
          </div>

          {showRekap && (
            <>
              <div className="mt-3" id="area-rekap-absensi">
                <div className="table-responsive">
                  <table className="table table-bordered table-sm table-striped">
                    <thead className="table-dark">
                      <tr><th>No</th><th>Nama</th><th>S</th><th>I</th><th>A</th><th>H</th><th>%</th></tr>
                    </thead>
                    <tbody>
                      {rekap.map((r) => (
                        <tr key={r.no}>
                          <td>{r.no}</td>
                          <td>{r.nama}</td>
                          <td>{r.s}</td>
                          <td>{r.i}</td>
                          <td>{r.a}</td>
                          <td>{r.h}</td>
                          <td><span className="badge bg-primary">{r.persen}%</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="mt-3" id="area-harian-absensi">
                <div className="table-responsive">
                  <table className="table table-bordered table-sm text-center">
                    <thead>
                      <tr>
                        <th>Nama</th>
                        {cols.map((c) => (
                          <th key={c.p}>P{c.p}<br /><small>{c.tgl}</small></th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rekap.map((r) => (
                        <tr key={r.no}>
                          <td>{r.nama}</td>
                          {cols.map((c) => (
                            <td key={c.p}>{r.detail[c.p]}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="d-flex gap-2 mt-3 no-print">
                <button
                  onClick={() => printLaporanPDF("area-rekap-absensi", "Rekap_Absensi", namaSekolah, "l")}
                  className="btn btn-danger flex-fill btn-sm"
                >
                  <i className="fas fa-print me-1"></i> Cetak Rekap
                </button>
                <button
                  onClick={() => printLaporanPDF("area-harian-absensi", "Absensi_Harian", namaSekolah, "l")}
                  className="btn btn-success flex-fill btn-sm"
                >
                  <i className="fas fa-print me-1"></i> Cetak Harian
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
