import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { getKelas } from "../services/kelasService";
import { prosesAbsenMasuk, getRekapAbsenMasuk, tanggalHariIni } from "../services/absenMasukService";
import { printLaporanPDF } from "../utils/printPdf";
import { useNamaSekolah } from "../hooks/useNamaSekolah";
import type { AbsenMasukRekap, HasilScan, KelasDoc } from "../types";

export default function AbsenMasuk() {
  const namaSekolah = useNamaSekolah();
  const [scanning, setScanning] = useState(false);
  const [hasilScan, setHasilScan] = useState<HasilScan | null>(null);
  const cooldownRef = useRef(false);
  const qrRef = useRef<Html5Qrcode | null>(null);

  const [kelasList, setKelasList] = useState<KelasDoc[]>([]);
  const [tanggal, setTanggal] = useState(tanggalHariIni());
  const [kelasFilter, setKelasFilter] = useState("");
  const [rekap, setRekap] = useState<AbsenMasukRekap[]>([]);
  const [loadingRekap, setLoadingRekap] = useState(false);

  useEffect(() => {
    getKelas().then(setKelasList);
    return () => {
      if (qrRef.current) {
        qrRef.current.stop().catch(() => {});
      }
    };
  }, []);

  async function mulaiScan() {
    setHasilScan(null);
    setScanning(true);
    const instance = new Html5Qrcode("qr-reader");
    qrRef.current = instance;
    try {
      await instance.start(
        { facingMode: "user" },
        { fps: 10, qrbox: 250 },
        onScanSuccess,
        undefined
      );
    } catch (err) {
      setScanning(false);
      alert("Tidak bisa mengakses kamera: " + (err as Error).message);
    }
  }

  async function hentikanScan() {
    if (qrRef.current) {
      try {
        await qrRef.current.stop();
        qrRef.current.clear();
      } catch {
        // kamera mungkin sudah berhenti sendiri, aman diabaikan
      }
      qrRef.current = null;
    }
    setScanning(false);
  }

  function onScanSuccess(kode: string) {
    if (cooldownRef.current) return;
    cooldownRef.current = true;
    prosesAbsenMasuk(kode)
      .then((res) => {
        setHasilScan(res);
        setTimeout(() => {
          cooldownRef.current = false;
        }, 2500);
      })
      .catch((err) => {
        cooldownRef.current = false;
        setHasilScan({ status: "error", pesan: err.message });
      });
  }

  async function muatRekap() {
    setLoadingRekap(true);
    try {
      const data = await getRekapAbsenMasuk(tanggal, kelasFilter);
      setRekap(data);
    } finally {
      setLoadingRekap(false);
    }
  }

  function cetakPdf() {
    printLaporanPDF("area-absenmasuk", "Rekap_Absen_Masuk", namaSekolah, "p");
  }

  function badgeClass(status: string) {
    if (status === "Tepat Waktu") return "bg-success";
    if (status === "Terlambat") return "bg-warning";
    if (status === "Tidak Hadir") return "bg-danger";
    return "bg-secondary";
  }

  return (
    <div>
      <div className="card-u">
        <div className="card-h">
          <i className="fas fa-camera"></i> Scan Absen Masuk (Webcam)
        </div>
        <div className="card-b text-center">
          <div id="qr-reader" style={{ width: "100%", maxWidth: 400, margin: "0 auto" }}></div>
          <div className="d-flex gap-2 justify-content-center mt-3">
            {!scanning && (
              <button onClick={mulaiScan} className="btn btn-primary">
                <i className="fas fa-video me-1"></i> Mulai Scan
              </button>
            )}
            {scanning && (
              <button onClick={hentikanScan} className="btn btn-danger">
                <i className="fas fa-stop me-1"></i> Hentikan Scan
              </button>
            )}
          </div>
          <div className="mt-3">
            {hasilScan?.status === "sukses" && (
              <div className={`alert ${hasilScan.statusAbsen === "Tepat Waktu" ? "alert-success" : "alert-warning"} fw-bold mb-0`}>
                <i className="fas fa-check-circle me-1"></i> {hasilScan.nama} ({hasilScan.kelas}) -{" "}
                {hasilScan.statusAbsen} pukul {hasilScan.jam}
              </div>
            )}
            {hasilScan?.status === "duplikat" && (
              <div className="alert alert-secondary fw-bold mb-0">
                {hasilScan.pesan} (pukul {hasilScan.jam})
              </div>
            )}
            {hasilScan?.status === "error" && (
              <div className="alert alert-danger fw-bold mb-0">
                <i className="fas fa-times-circle me-1"></i> {hasilScan.pesan}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card-u">
        <div className="card-h">
          <i className="fas fa-list-check"></i> Rekap Absen Masuk
        </div>
        <div className="card-b">
          <div className="row g-2 mb-3 no-print align-items-end">
            <div className="col-6 col-md-3">
              <label className="small fw-bold">Tanggal</label>
              <input
                type="date"
                className="form-control"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
              />
            </div>
            <div className="col-6 col-md-3">
              <label className="small fw-bold">Kelas</label>
              <select
                className="form-select"
                value={kelasFilter}
                onChange={(e) => setKelasFilter(e.target.value)}
              >
                <option value="">Semua Kelas</option>
                {kelasList.map((k) => (
                  <option key={k.id} value={k.nama}>
                    {k.nama}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-12 col-md-3">
              <button onClick={muatRekap} className="btn btn-info text-white w-100" disabled={loadingRekap}>
                {loadingRekap ? "Memuat..." : "Tampilkan"}
              </button>
            </div>
          </div>

          <div id="area-absenmasuk">
            <h6 className="text-center fw-bold">
              REKAP ABSEN MASUK {tanggal} {kelasFilter ? `- ${kelasFilter}` : ""}
            </h6>
            <div className="table-responsive">
              <table className="table table-bordered table-sm table-striped">
                <thead className="table-dark">
                  <tr>
                    <th>Nama</th>
                    <th>Kelas</th>
                    <th>Shift</th>
                    <th>Jam</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rekap.map((r, i) => (
                    <tr key={i}>
                      <td>{r.nama}</td>
                      <td>{r.kelas}</td>
                      <td>{r.shift}</td>
                      <td>{r.jam}</td>
                      <td>
                        <span className={`badge ${badgeClass(r.status)}`}>{r.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <button onClick={cetakPdf} className="btn btn-danger btn-sm mt-2 no-print">
            <i className="fas fa-file-pdf me-1"></i> Cetak
          </button>
        </div>
      </div>
    </div>
  );
}
