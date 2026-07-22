import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { useAuth } from "../context/AuthContext";
import { getKelas } from "../services/kelasService";
import { getMapel } from "../services/mapelService";
import { getSiswaByKelas } from "../services/siswaService";
import { simpanNilai, getLegerDinamis } from "../services/nilaiService";
import { printLaporanPDF } from "../utils/printPdf";
import { useNamaSekolah } from "../hooks/useNamaSekolah";
import type { KelasDoc, MapelDoc, NilaiInputRow, LegerRow } from "../types";

export default function Nilai() {
  const { curUser } = useAuth();
  const namaSekolah = useNamaSekolah();
  const [kelasList, setKelasList] = useState<KelasDoc[]>([]);
  const [mapelList, setMapelList] = useState<MapelDoc[]>([]);

  const [nMapel, setNMapel] = useState("");
  const [nKelas, setNKelas] = useState("");
  const [judul, setJudul] = useState("");
  const [inputRows, setInputRows] = useState<NilaiInputRow[]>([]);

  const [lMapel, setLMapel] = useState("");
  const [lKelas, setLKelas] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [legerData, setLegerData] = useState<LegerRow[]>([]);
  const [showLeger, setShowLeger] = useState(false);
  const [loadingLeger, setLoadingLeger] = useState(false);

  useEffect(() => {
    getKelas().then(setKelasList);
    getMapel().then(setMapelList);
  }, []);

  async function muatSiswa() {
    if (!nKelas) {
      Swal.fire("Error", "Pilih Kelas dulu", "error");
      return;
    }
    Swal.fire({ title: "Memuat...", didOpen: () => Swal.showLoading() });
    const siswa = await getSiswaByKelas(nKelas);
    Swal.close();
    setInputRows(siswa.map((s) => ({ nama: s.nama, nilai: "" })));
  }

  function ubahNilai(nama: string, nilai: string) {
    setInputRows((rows) => rows.map((r) => (r.nama === nama ? { ...r, nilai } : r)));
  }

  async function simpan() {
    if (!judul.trim()) {
      Swal.fire("Error", "Isi Judul Penilaian", "error");
      return;
    }
    Swal.fire({ title: "Menyimpan...", didOpen: () => Swal.showLoading() });
    try {
      await simpanNilai(judul.trim(), nMapel, nKelas, curUser!.nama, inputRows);
      Swal.fire("Info", "Nilai Tersimpan!", "success");
    } catch (err) {
      Swal.fire("Gagal", (err as Error).message, "error");
    }
  }

  async function tampilkanLeger() {
    if (!lKelas || !lMapel) {
      Swal.fire("Peringatan", "Pilih Kelas dan Mapel dulu!", "warning");
      return;
    }
    setLoadingLeger(true);
    try {
      const res = await getLegerDinamis(lKelas, lMapel);
      if (res.error) {
        Swal.fire("Info", res.error, "info");
        setShowLeger(false);
        return;
      }
      if (res.headers.length === 0) {
        Swal.fire("Kosong", "Belum ada data nilai.", "info");
        setShowLeger(false);
        return;
      }
      setHeaders(res.headers);
      setLegerData(res.data);
      setShowLeger(true);
    } finally {
      setLoadingLeger(false);
    }
  }

  return (
    <div>
      <div className="card-u">
        <div className="card-h">
          <i className="fas fa-pen-nib"></i> Input Nilai
        </div>
        <div className="card-b">
          <div className="alert alert-light border small text-primary mb-3">
            <i className="fas fa-info-circle me-1"></i> Masukkan Judul (Contoh: UH 1, Tugas).
          </div>
          <div className="row g-2 mb-3">
            <div className="col-6 col-md-3">
              <label className="small fw-bold">Mapel</label>
              <select className="form-select" value={nMapel} onChange={(e) => setNMapel(e.target.value)}>
                <option value="">Pilih...</option>
                {mapelList.map((m) => (
                  <option key={m.id} value={m.nama}>{m.nama}</option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-3">
              <label className="small fw-bold">Kelas</label>
              <select className="form-select" value={nKelas} onChange={(e) => setNKelas(e.target.value)}>
                <option value="">Pilih...</option>
                {kelasList.map((k) => (
                  <option key={k.id} value={k.nama}>{k.nama}</option>
                ))}
              </select>
            </div>
            <div className="col-12 col-md-4">
              <label className="small fw-bold">Judul</label>
              <input className="form-control" placeholder="Judul Penilaian" value={judul} onChange={(e) => setJudul(e.target.value)} />
            </div>
            <div className="col-12 col-md-2">
              <label className="small fw-bold d-block">&nbsp;</label>
              <button onClick={muatSiswa} className="btn btn-primary w-100">Muat</button>
            </div>
          </div>

          <div className="table-responsive border rounded bg-white" style={{ maxHeight: 400 }}>
            <table className="table table-hover table-sm mb-0">
              <tbody>
                {inputRows.map((r) => (
                  <tr key={r.nama}>
                    <td>{r.nama}</td>
                    <td>
                      <input
                        type="number"
                        className="form-control"
                        placeholder="0"
                        value={r.nilai}
                        onChange={(e) => ubahNilai(r.nama, e.target.value)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button onClick={simpan} className="btn btn-success w-100 mt-3 fw-bold">
            SIMPAN NILAI
          </button>
        </div>
      </div>

      <div className="card-u">
        <div className="card-h">
          <i className="fas fa-table"></i> Leger Nilai
        </div>
        <div className="card-b">
          <div className="row g-2 no-print align-items-end">
            <div className="col-6 col-md-4">
              <label className="small fw-bold">Mapel</label>
              <select className="form-select" value={lMapel} onChange={(e) => setLMapel(e.target.value)}>
                <option value="">Pilih...</option>
                {mapelList.map((m) => (
                  <option key={m.id} value={m.nama}>{m.nama}</option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-4">
              <label className="small fw-bold">Kelas</label>
              <select className="form-select" value={lKelas} onChange={(e) => setLKelas(e.target.value)}>
                <option value="">Pilih...</option>
                {kelasList.map((k) => (
                  <option key={k.id} value={k.nama}>{k.nama}</option>
                ))}
              </select>
            </div>
            <div className="col-12 col-md-4">
              <button onClick={tampilkanLeger} className="btn btn-warning text-white w-100" disabled={loadingLeger}>
                {loadingLeger ? "Memuat..." : "Tampilkan"}
              </button>
            </div>
          </div>

          {showLeger && (
            <div className="table-responsive mt-3" id="area-leger">
              <h6 className="text-center fw-bold">LEGER NILAI KELAS {lKelas} - {lMapel}</h6>
              <table className="table table-bordered table-sm table-striped">
                <thead className="table-dark">
                  <tr>
                    <th className="text-center" style={{ width: "5%" }}>No</th>
                    <th>Nama Siswa</th>
                    {headers.map((h) => (
                      <th key={h} className="text-center">{h}</th>
                    ))}
                    <th className="text-center bg-light">JML</th>
                    <th className="text-center bg-warning">RATA</th>
                  </tr>
                </thead>
                <tbody>
                  {legerData.map((r) => (
                    <tr key={r.no}>
                      <td className="text-center">{r.no}</td>
                      <td>{r.nama}</td>
                      {headers.map((h) => {
                        const val = r.nilaiPerJudul[h];
                        const merah = val < 75 && val > 0;
                        return (
                          <td key={h} className={`text-center ${merah ? "text-danger fw-bold" : ""}`}>
                            {val}
                          </td>
                        );
                      })}
                      <td className="text-center fw-bold">{r.total}</td>
                      <td className="text-center fw-bold bg-light">{r.rata}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {showLeger && (
            <button
              onClick={() => printLaporanPDF("area-leger", "Laporan_Nilai", namaSekolah, "l")}
              className="btn btn-danger mt-3 btn-sm no-print"
            >
              <i className="fas fa-file-pdf me-1"></i> Cetak Leger
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
