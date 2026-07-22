import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { QRCodeSVG } from "qrcode.react";
import { getKelas } from "../../services/kelasService";
import {
  importSiswaBulk,
  generateBarcodeMassal,
  getSiswaBarcode,
} from "../../services/siswaService";
import { useNamaSekolah } from "../../hooks/useNamaSekolah";
import type { KelasDoc, SiswaDoc } from "../../types";

export default function DataSiswa() {
  const [kelasList, setKelasList] = useState<KelasDoc[]>([]);
  const namaSekolah = useNamaSekolah();

  const [targetKelasImport, setTargetKelasImport] = useState("");
  const [bulkText, setBulkText] = useState("");

  const [targetKelasCetak, setTargetKelasCetak] = useState("");
  const [kartuList, setKartuList] = useState<SiswaDoc[]>([]);

  useEffect(() => {
    getKelas().then(setKelasList);
  }, []);

  async function handleImport() {
    if (!targetKelasImport) {
      Swal.fire("Error", "Pilih Kelas", "error");
      return;
    }
    if (!bulkText.trim()) return;

    Swal.fire({ title: "Menyimpan...", didOpen: () => Swal.showLoading() });
    try {
      const count = await importSiswaBulk(bulkText.split("\n"), targetKelasImport);
      Swal.fire("Info", `${count} Siswa Berhasil Disimpan`, "success");
      setBulkText("");
    } catch (err) {
      Swal.fire("Gagal", (err as Error).message, "error");
    }
  }

  async function handleGenerateBarcode() {
    Swal.fire({ title: "Membuat barcode...", didOpen: () => Swal.showLoading() });
    try {
      const count = await generateBarcodeMassal();
      Swal.fire("Sukses", `${count} Barcode Baru Dibuat`, "success");
    } catch (err) {
      Swal.fire("Gagal", (err as Error).message, "error");
    }
  }

  async function handleSiapkanKartu() {
    if (!targetKelasCetak) {
      Swal.fire("Info", "Pilih kelas dulu", "info");
      return;
    }
    Swal.fire({ title: "Memuat...", didOpen: () => Swal.showLoading() });
    const list = await getSiswaBarcode(targetKelasCetak);
    Swal.close();
    if (list.length === 0) {
      Swal.fire(
        "Info",
        "Belum ada siswa dengan barcode di kelas ini. Klik Generate Barcode dulu.",
        "info"
      );
      setKartuList([]);
      return;
    }
    setKartuList(list);
  }

  return (
    <div>
      <div className="card-u">
        <div className="card-h">Import Siswa</div>
        <div className="card-b">
          <div className="alert alert-info small py-2">
            Copy nama siswa dari Excel dan paste di bawah ini (1 baris = 1 siswa).
          </div>
          <textarea
            className="form-control mb-3"
            rows={8}
            placeholder={"Nama Siswa 1\nNama Siswa 2"}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
          ></textarea>
          <div className="row g-2">
            <div className="col-8">
              <select
                className="form-select"
                value={targetKelasImport}
                onChange={(e) => setTargetKelasImport(e.target.value)}
              >
                <option value="">Pilih Kelas...</option>
                {kelasList.map((k) => (
                  <option key={k.id} value={k.nama}>
                    {k.nama}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-4">
              <button onClick={handleImport} className="btn btn-success w-100 fw-bold">
                SIMPAN
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card-u">
        <div className="card-h">
          <i className="fas fa-id-card"></i> Kartu Barcode Siswa
        </div>
        <div className="card-b">
          <div className="alert alert-light border small text-primary mb-3 no-print">
            <i className="fas fa-info-circle me-1"></i> Generate barcode untuk siswa yang
            belum punya, lalu pilih kelas untuk siapkan kartu cetak.
          </div>
          <div className="row g-2 mb-3 no-print">
            <div className="col-12 col-md-6">
              <button
                onClick={handleGenerateBarcode}
                className="btn btn-warning w-100 text-white fw-bold"
              >
                <i className="fas fa-qrcode me-1"></i> Generate Barcode Siswa Baru
              </button>
            </div>
            <div className="col-6 col-md-3">
              <select
                className="form-select"
                value={targetKelasCetak}
                onChange={(e) => setTargetKelasCetak(e.target.value)}
              >
                <option value="">Pilih Kelas...</option>
                {kelasList.map((k) => (
                  <option key={k.id} value={k.nama}>
                    {k.nama}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-3">
              <button onClick={handleSiapkanKartu} className="btn btn-primary w-100">
                Siapkan Kartu
              </button>
            </div>
          </div>

          <div className="row g-2">
            {kartuList.map((s) => (
              <div key={s.id} className="col-6 col-md-3">
                <div className="border rounded p-2 text-center bg-white" style={{ fontSize: "0.7rem" }}>
                  <div className="fw-bold mb-1">{namaSekolah || "SEKOLAH DASAR"}</div>
                  <div className="d-flex justify-content-center mb-1">
                    <QRCodeSVG value={s.barcode} size={90} />
                  </div>
                  <div className="fw-bold">{s.nama}</div>
                  <div>{s.kelas}</div>
                </div>
              </div>
            ))}
          </div>

          {kartuList.length > 0 && (
            <button
              onClick={() => window.print()}
              className="btn btn-danger w-100 mt-3 no-print"
            >
              <i className="fas fa-print me-1"></i> Cetak Kartu
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
