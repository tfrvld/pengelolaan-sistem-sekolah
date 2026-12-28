import { useCallback, useEffect, useState } from "react";
import Swal from "sweetalert2";
import { useAuth } from "../context/AuthContext";
import {
  simpanSiswaBimbingan,
  getSiswaBimbingan,
  simpanCatatanBimbingan,
  getRiwayatBimbingan,
} from "../services/waliService";
import { printLaporanPDF } from "../utils/printPdf";
import { useNamaSekolah } from "../hooks/useNamaSekolah";
import type { CatatanBimbinganInput, CatatanBimbinganRow, SiswaBimbinganDoc } from "../types";

const CATATAN_KOSONG: CatatanBimbinganInput = {
  tanggal: "",
  namaSiswa: "",
  kelas: "",
  jenis: "Akademik",
  topik: "",
  hasil: "",
};

export default function Wali() {
  const { curUser } = useAuth();
  const namaSekolah = useNamaSekolah();

  const [namaBaru, setNamaBaru] = useState("");
  const [kelasBaru, setKelasBaru] = useState("");

  const [siswaBimbingan, setSiswaBimbingan] = useState<SiswaBimbinganDoc[]>([]);
  const [riwayat, setRiwayat] = useState<CatatanBimbinganRow[]>([]);
  const [catatan, setCatatan] = useState<CatatanBimbinganInput>(CATATAN_KOSONG);

  const muatSemua = useCallback(async () => {
    if (!curUser) return;
    const [s, r] = await Promise.all([
      getSiswaBimbingan(curUser.nama),
      getRiwayatBimbingan(curUser.nama),
    ]);
    setSiswaBimbingan(s);
    setRiwayat(r);
  }, [curUser]);

  useEffect(() => {
    void muatSemua();
  }, [muatSemua]);

  async function simpanSiswaBaru() {
    if (!namaBaru.trim() || !kelasBaru.trim()) {
      Swal.fire("Error", "Isi Nama dan Kelas", "error");
      return;
    }
    try {
      await simpanSiswaBimbingan(namaBaru.trim(), kelasBaru.trim(), curUser!.nama);
      Swal.fire("Sukses", "Disimpan", "success");
      setNamaBaru("");
      setKelasBaru("");
      muatSemua();
    } catch (err) {
      Swal.fire("Gagal", (err as Error).message, "error");
    }
  }

  function pilihSiswa(namaSiswa: string) {
    const s = siswaBimbingan.find((x) => x.namaSiswa === namaSiswa);
    setCatatan((c) => ({ ...c, namaSiswa, kelas: s?.kelas || "" }));
  }

  async function simpanCatatan() {
    if (!catatan.tanggal || !catatan.namaSiswa) {
      Swal.fire("Error", "Lengkapi Tanggal dan Siswa", "error");
      return;
    }
    try {
      await simpanCatatanBimbingan(catatan, curUser!.nama);
      Swal.fire("Sukses", "Disimpan", "success");
      setCatatan(CATATAN_KOSONG);
      muatSemua();
    } catch (err) {
      Swal.fire("Gagal", (err as Error).message, "error");
    }
  }

  return (
    <div className="row g-3">
      <div className="col-lg-4 col-12">
        <div className="card-u h-100">
          <div className="card-h bg-light">
            <i className="fas fa-user-plus"></i> Input Siswa
          </div>
          <div className="card-b">
            <div className="mb-3">
              <label className="small fw-bold">Nama Siswa</label>
              <input className="form-control" placeholder="Nama Lengkap" value={namaBaru} onChange={(e) => setNamaBaru(e.target.value)} />
            </div>
            <div className="mb-3">
              <label className="small fw-bold">Kelas</label>
              <input className="form-control" placeholder="Contoh: 7A" value={kelasBaru} onChange={(e) => setKelasBaru(e.target.value)} />
            </div>
            <button onClick={simpanSiswaBaru} className="btn btn-success w-100 fw-bold">
              <i className="fas fa-save me-1"></i> Simpan Data
            </button>
          </div>
        </div>
      </div>

      <div className="col-lg-8 col-12">
        <div className="card-u h-100">
          <div className="card-h">
            <i className="fas fa-comments"></i> Catatan Bimbingan
          </div>
          <div className="card-b">
            <div className="row g-2 mb-3">
              <div className="col-6 col-md-3">
                <label className="small fw-bold">Tgl</label>
                <input type="date" className="form-control" value={catatan.tanggal} onChange={(e) => setCatatan((c) => ({ ...c, tanggal: e.target.value }))} />
              </div>
              <div className="col-6 col-md-4">
                <label className="small fw-bold">Siswa</label>
                <select className="form-select" value={catatan.namaSiswa} onChange={(e) => pilihSiswa(e.target.value)}>
                  <option value="">Pilih...</option>
                  {siswaBimbingan.map((s) => (
                    <option key={s.id} value={s.namaSiswa}>{s.namaSiswa}</option>
                  ))}
                </select>
              </div>
              <div className="col-6 col-md-2">
                <label className="small fw-bold">Kelas</label>
                <input className="form-control" readOnly value={catatan.kelas} />
              </div>
              <div className="col-6 col-md-3">
                <label className="small fw-bold">Jenis</label>
                <select className="form-select" value={catatan.jenis} onChange={(e) => setCatatan((c) => ({ ...c, jenis: e.target.value as CatatanBimbinganInput["jenis"] }))}>
                  <option>Akademik</option>
                  <option>Pribadi</option>
                  <option>Sosial</option>
                  <option>Karier</option>
                </select>
              </div>
              <div className="col-12">
                <input className="form-control" placeholder="Masalah / Topik Bimbingan" value={catatan.topik} onChange={(e) => setCatatan((c) => ({ ...c, topik: e.target.value }))} />
              </div>
              <div className="col-12">
                <input className="form-control" placeholder="Solusi / Hasil / Tindak Lanjut" value={catatan.hasil} onChange={(e) => setCatatan((c) => ({ ...c, hasil: e.target.value }))} />
              </div>
              <div className="col-12">
                <button onClick={simpanCatatan} className="btn btn-primary w-100">Simpan Catatan</button>
              </div>
            </div>

            <hr />

            <div className="table-responsive" id="area-bk">
              <h6 className="text-center fw-bold small">RIWAYAT BIMBINGAN</h6>
              <table className="table table-bordered table-sm table-hover">
                <thead className="table-light">
                  <tr><th>Tgl</th><th>Siswa</th><th>Masalah</th><th>Solusi</th></tr>
                </thead>
                <tbody>
                  {riwayat.map((r) => (
                    <tr key={r.id}>
                      <td>{r.tanggal}</td>
                      <td>{r.namaSiswa}</td>
                      <td>{r.topik}</td>
                      <td>{r.hasil}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button
              onClick={() => printLaporanPDF("area-bk", "Laporan_Bimbingan_Wali", namaSekolah, "l")}
              className="btn btn-danger mt-2 btn-sm no-print"
            >
              <i className="fas fa-file-pdf me-1"></i> Cetak
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
