import { useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import { useAuth } from "../context/AuthContext";
import { getKelas } from "../services/kelasService";
import { getMapel } from "../services/mapelService";
import { getSiswaByKelas } from "../services/siswaService";
import { simpanNilai, getLegerDinamis, getNilaiJudul, hapusPenilaian } from "../services/nilaiService";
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
  const [judulLama, setJudulLama] = useState<string | null>(null);
  const kartuInputRef = useRef<HTMLDivElement>(null);

  const [lMapel, setLMapel] = useState("");
  const [lKelas, setLKelas] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [legerData, setLegerData] = useState<LegerRow[]>([]);
  const [showLeger, setShowLeger] = useState(false);
  const [legerKelas, setLegerKelas] = useState("");
  const [legerMapel, setLegerMapel] = useState("");
  const [loadingLeger, setLoadingLeger] = useState(false);

  const [loadedKelas, setLoadedKelas] = useState("");
  const [dataReady, setDataReady] = useState(false);

  const guruKelasAmpuan = curUser?.kelasAmpuan || [];
  const guruMapelAmpuan = Array.isArray(curUser?.mapelAmpuan) ? curUser.mapelAmpuan : [];
  const belumDiaturAmpuan =
    dataReady && curUser?.role === "Guru" && (kelasList.length === 0 || mapelList.length === 0);

  useEffect(() => {
    let aktif = true;
    const isGuru = curUser?.role === "Guru";
    const allowedKelas = curUser?.kelasAmpuan || [];
    const allowedMapel = Array.isArray(curUser?.mapelAmpuan) ? curUser.mapelAmpuan : [];
    Promise.all([getKelas(), getMapel()]).then(([kelasItems, mapelItems]) => {
      if (!aktif) return;
      setKelasList(isGuru ? kelasItems.filter((k) => allowedKelas.includes(k.nama)) : kelasItems);
      setMapelList(isGuru ? mapelItems.filter((m) => allowedMapel.includes(m.nama)) : mapelItems);
      setDataReady(true);
    });
    return () => {
      aktif = false;
    };
  }, [curUser?.role, curUser?.kelasAmpuan, curUser?.mapelAmpuan]);

  async function muatSiswa() {
    if (!nKelas) {
      Swal.fire("Error", "Pilih Kelas dulu", "error");
      return;
    }
    Swal.fire({ title: "Memuat...", didOpen: () => Swal.showLoading() });
    try {
      const siswa = await getSiswaByKelas(nKelas);
      Swal.close();
      if (siswa.length === 0) {
        setInputRows([]);
        setLoadedKelas("");
        Swal.fire("Kosong", `Belum ada data siswa di kelas ${nKelas}.`, "info");
        return;
      }
      setInputRows(siswa.map((s) => ({ nama: s.nama, nilai: "" })));
      setLoadedKelas(nKelas);
    } catch (err) {
      Swal.fire("Gagal", (err as Error).message, "error");
    }
  }

  function ubahNilai(nama: string, nilai: string) {
    setInputRows((rows) => rows.map((r) => (r.nama === nama ? { ...r, nilai } : r)));
  }

  async function ambilLeger(kelas: string, mapel: string, tampilkanPesan: boolean) {
    setLoadingLeger(true);
    try {
      const res = await getLegerDinamis(kelas, mapel);
      if (res.error || res.headers.length === 0) {
        if (tampilkanPesan) {
          Swal.fire(res.error ? "Info" : "Kosong", res.error || "Belum ada data nilai.", "info");
        }
        setShowLeger(false);
        return;
      }
      setHeaders(res.headers);
      setLegerData(res.data);
      setLegerKelas(kelas);
      setLegerMapel(mapel);
      setShowLeger(true);
    } finally {
      setLoadingLeger(false);
    }
  }

  async function tampilkanLeger() {
    if (!lKelas || !lMapel) {
      Swal.fire("Peringatan", "Pilih Kelas dan Mapel dulu!", "warning");
      return;
    }
    await ambilLeger(lKelas, lMapel, true);
  }

  async function simpan() {
    const judulBaru = judul.trim();
    if (!nMapel || !nKelas) {
      Swal.fire("Error", "Pilih Mapel dan Kelas dulu", "error");
      return;
    }
    if (curUser?.role === "Guru" && (!guruKelasAmpuan.includes(nKelas) || !guruMapelAmpuan.includes(nMapel))) {
      Swal.fire("Tidak diizinkan", "Anda hanya dapat memberi nilai pada kelas dan mapel yang ditugaskan.", "error");
      return;
    }
    if (!judulBaru) {
      Swal.fire("Error", "Isi Judul Penilaian", "error");
      return;
    }
    if (inputRows.length === 0 || loadedKelas !== nKelas) {
      Swal.fire("Error", "Klik tombol Muat terlebih dahulu untuk memuat daftar siswa kelas ini.", "error");
      return;
    }
    const terisi = inputRows.filter((r) => r.nilai.trim() !== "");
    if (terisi.length === 0) {
      Swal.fire("Error", "Isi minimal satu nilai siswa", "error");
      return;
    }
    const nilaiInvalid = terisi.find((r) => {
      const n = Number(r.nilai.trim().replace(",", "."));
      return !Number.isFinite(n) || n < 0 || n > 100;
    });
    if (nilaiInvalid) {
      Swal.fire("Nilai tidak valid", `Nilai untuk ${nilaiInvalid.nama} harus antara 0 sampai 100.`, "error");
      return;
    }

    const ganti = judulLama !== null && judulBaru !== judulLama;

    Swal.fire({ title: "Menyimpan...", didOpen: () => Swal.showLoading() });
    try {
      if (ganti) {
        const sudahAda = await getNilaiJudul(nKelas, nMapel, judulBaru);
        if (Object.keys(sudahAda).length > 0) {
          Swal.fire("Judul sudah dipakai", `Penilaian "${judulBaru}" sudah ada. Pakai judul lain.`, "error");
          return;
        }
      }

      await simpanNilai(judulBaru, nMapel, nKelas, curUser!.nama, inputRows);
      if (ganti) await hapusPenilaian(nKelas, nMapel, judulLama!);

      Swal.fire("Info", judulLama ? "Perubahan tersimpan!" : "Nilai Tersimpan!", "success");
      setJudulLama(null);
      setJudul(judulBaru);

      if (showLeger && legerKelas === nKelas && legerMapel === nMapel) {
        await ambilLeger(legerKelas, legerMapel, false);
      }
    } catch (err) {
      Swal.fire("Gagal", (err as Error).message, "error");
    }
  }

  async function mulaiEdit(judulTarget: string) {
    Swal.fire({ title: "Memuat nilai...", didOpen: () => Swal.showLoading() });
    try {
      const [siswa, nilaiLama] = await Promise.all([
        getSiswaByKelas(legerKelas),
        getNilaiJudul(legerKelas, legerMapel, judulTarget),
      ]);
      setNMapel(legerMapel);
      setNKelas(legerKelas);
      setJudul(judulTarget);
      setJudulLama(judulTarget);
      setLoadedKelas(legerKelas);
      setInputRows(siswa.map((s) => ({ nama: s.nama, nilai: nilaiLama[s.nama] ?? "" })));
      Swal.close();
      kartuInputRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
      Swal.fire("Gagal", (err as Error).message, "error");
    }
  }

  function batalEdit() {
    setJudulLama(null);
    setJudul("");
    setLoadedKelas("");
    setInputRows([]);
  }

  async function hapusJudul(judulTarget: string) {
    const hasil = await Swal.fire({
      title: `Hapus penilaian "${judulTarget}"?`,
      text: `Semua nilai siswa untuk ${judulTarget} di kelas ${legerKelas} (${legerMapel}) akan dihapus permanen.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Ya, hapus",
      cancelButtonText: "Batal",
    });
    if (!hasil.isConfirmed) return;

    Swal.fire({ title: "Menghapus...", didOpen: () => Swal.showLoading() });
    try {
      await hapusPenilaian(legerKelas, legerMapel, judulTarget);
      if (judulLama === judulTarget) batalEdit();
      await ambilLeger(legerKelas, legerMapel, false);
      Swal.fire("Terhapus", `Penilaian "${judulTarget}" dihapus.`, "success");
    } catch (err) {
      Swal.fire("Gagal", (err as Error).message, "error");
    }
  }

  return (
    <div>
      <div className="card-u" ref={kartuInputRef}>
        <div className="card-h">
          <i className="fas fa-pen-nib"></i> {judulLama ? "Edit Penilaian" : "Input Nilai"}
        </div>
        <div className="card-b">
          {judulLama && (
            <div className="alert alert-warning d-flex justify-content-between align-items-center small">
              <span>
                <i className="fas fa-pen me-1"></i> Mengedit <b>{judulLama}</b> ({nKelas} - {nMapel}).
                Judul boleh diganti.
              </span>
              <button onClick={batalEdit} className="btn btn-sm btn-outline-secondary">Batal</button>
            </div>
          )}
          {belumDiaturAmpuan && (
            <div className="alert alert-danger small mb-3" role="alert">
              <i className="fas fa-exclamation-triangle me-1"></i>{" "}
              Akun Anda belum memiliki penugasan{" "}
              <b>
                {kelasList.length === 0 && mapelList.length === 0
                  ? "kelas dan mapel ampuan"
                  : kelasList.length === 0
                    ? "kelas ampuan"
                    : "mapel ampuan"}
              </b>
              . Hubungi Admin melalui menu <b>Akun Guru</b> untuk mengatur kelas/mapel ampuan agar Anda bisa menginput nilai.
            </div>
          )}
          <div className="alert alert-light border small text-primary mb-3">
            <i className="fas fa-info-circle me-1"></i> Masukkan Judul (Contoh: UH 1, Tugas).
          </div>
          <div className="row g-2 mb-3">
            <div className="col-6 col-md-3">
              <label className="small fw-bold">Mapel</label>
              <select className="form-select" value={nMapel} disabled={judulLama !== null} onChange={(e) => setNMapel(e.target.value)}>
                <option value="">Pilih...</option>
                {mapelList.map((m) => (
                  <option key={m.id} value={m.nama}>{m.nama}</option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-3">
              <label className="small fw-bold">Kelas</label>
              <select
                className="form-select"
                value={nKelas}
                disabled={judulLama !== null}
                onChange={(e) => {
                  setNKelas(e.target.value);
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
            <div className="col-12 col-md-4">
              <label className="small fw-bold">Judul</label>
              <input className="form-control" placeholder="Judul Penilaian" value={judul} onChange={(e) => setJudul(e.target.value)} />
            </div>
            <div className="col-12 col-md-2">
              <label className="small fw-bold d-block">&nbsp;</label>
              <button onClick={muatSiswa} disabled={judulLama !== null} className="btn btn-primary w-100">Muat</button>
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
                        min={0}
                        max={100}
                        step="any"
                        className="form-control"
                        placeholder="0 - 100"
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
            {judulLama ? "SIMPAN PERUBAHAN" : "SIMPAN NILAI"}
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
              <h6 className="text-center fw-bold">LEGER NILAI KELAS {legerKelas} - {legerMapel}</h6>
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
            <div className="mt-3 no-print">
              <h6 className="fw-bold small mb-2">Kelola Penilaian</h6>
              <div className="d-flex flex-wrap gap-2">
                {headers.map((h) => (
                  <div key={h} className="border rounded px-2 py-1 bg-white small d-flex align-items-center gap-2">
                    <b>{h}</b>
                    <button onClick={() => mulaiEdit(h)} title="Edit nilai" className="btn btn-sm btn-outline-primary py-0">
                      <i className="fas fa-pen"></i>
                    </button>
                    <button onClick={() => hapusJudul(h)} title="Hapus penilaian" className="btn btn-sm btn-outline-danger py-0">
                      <i className="fas fa-trash"></i>
                    </button>
                  </div>
                ))}
              </div>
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
