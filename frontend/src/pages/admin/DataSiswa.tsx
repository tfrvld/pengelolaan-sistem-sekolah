import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { QRCodeSVG } from "qrcode.react";
import { getKelas } from "../../services/kelasService";
import {
  importSiswaBulk,
  generateBarcodeMassal,
  getSiswaBarcode,
  getSiswaByKelas,
  updateNomorOrtu,
  cariSiswaTanpaKelas,
  hapusSiswaTanpaKelas,
  updateSiswa,
  hapusSiswa,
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

  const [kelolaKelas, setKelolaKelas] = useState("");
  const [kelolaList, setKelolaList] = useState<SiswaDoc[]>([]);

  const [targetKelasNomor, setTargetKelasNomor] = useState("");
  const [siswaNomorList, setSiswaNomorList] = useState<SiswaDoc[]>([]);
  const [editNomor, setEditNomor] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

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

  function escapeHtml(teks: string): string {
    return teks
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  async function handleMuatKelola(kelas = kelolaKelas) {
    if (!kelas) {
      Swal.fire("Info", "Pilih kelas dulu", "info");
      return;
    }
    Swal.fire({ title: "Memuat...", didOpen: () => Swal.showLoading() });
    setKelolaList(await getSiswaByKelas(kelas));
    Swal.close();
  }

  async function handleEditSiswa(s: SiswaDoc) {
    const opsiKelas = kelasList
      .map(
        (k) =>
          `<option value="${escapeHtml(k.nama)}" ${k.nama === s.kelas ? "selected" : ""}>${escapeHtml(k.nama)}</option>`
      )
      .join("");

    const hasil = await Swal.fire({
      title: "Edit Siswa",
      html: `
        <div class="text-start">
          <label class="small fw-bold">Nama</label>
          <input id="swal-nama" class="form-control mb-3" value="${escapeHtml(s.nama)}">
          <label class="small fw-bold">Kelas</label>
          <select id="swal-kelas" class="form-select">${opsiKelas}</select>
          <div class="small text-muted mt-2">
            Kalau nama diubah, riwayat absensi, nilai, dan absen masuknya ikut diperbarui.
            Kalau pindah kelas, riwayat lama tetap tercatat di kelas sebelumnya.
          </div>
        </div>`,
      showCancelButton: true,
      confirmButtonText: "Simpan",
      cancelButtonText: "Batal",
      focusConfirm: false,
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        const nama = (document.getElementById("swal-nama") as HTMLInputElement).value;
        const kelas = (document.getElementById("swal-kelas") as HTMLSelectElement).value;
        try {
          await updateSiswa(s.id, { nama: s.nama, kelas: s.kelas }, { nama, kelas });
          return true;
        } catch (err) {
          Swal.showValidationMessage((err as Error).message);
          return false;
        }
      },
    });

    if (hasil.isConfirmed) {
      setKelolaList(await getSiswaByKelas(kelolaKelas));
      Swal.fire({ toast: true, position: "top-end", icon: "success", title: "Siswa diperbarui", showConfirmButton: false, timer: 1500 });
    }
  }

  async function handleHapusSiswa(s: SiswaDoc) {
    const hasil = await Swal.fire({
      title: `Hapus ${s.nama}?`,
      html: `<div class="small">Riwayat <b>absensi, nilai, dan absen masuk</b> siswa ini juga ikut dihapus permanen.</div>`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Ya, hapus",
      cancelButtonText: "Batal",
    });
    if (!hasil.isConfirmed) return;

    Swal.fire({ title: "Menghapus...", didOpen: () => Swal.showLoading() });
    try {
      await hapusSiswa(s.id, s.kelas, s.nama);
      setKelolaList(await getSiswaByKelas(kelolaKelas));
      Swal.fire({ toast: true, position: "top-end", icon: "success", title: "Siswa dihapus", showConfirmButton: false, timer: 1500 });
    } catch (err) {
      Swal.fire("Gagal", (err as Error).message, "error");
    }
  }

  async function handleBersihkanYatim() {
    Swal.fire({ title: "Memeriksa data...", didOpen: () => Swal.showLoading() });
    const { perKelas, total } = await cariSiswaTanpaKelas();
    Swal.close();

    if (total === 0) {
      Swal.fire("Bersih", "Tidak ada siswa tanpa kelas.", "success");
      return;
    }

    const rincian = Object.entries(perKelas)
      .map(([k, n]) => `<li>${escapeHtml(k)}: <b>${n}</b> siswa</li>`)
      .join("");

    const hasil = await Swal.fire({
      title: `${total} siswa tanpa kelas`,
      html: `<div class="text-start small">Kelasnya sudah tidak ada di Pengaturan:<ul>${rincian}</ul>Siswa ini beserta catatan absen masuknya akan <b>dihapus permanen</b>.</div>`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Hapus semua",
      cancelButtonText: "Batal",
    });
    if (!hasil.isConfirmed) return;

    Swal.fire({ title: "Menghapus...", didOpen: () => Swal.showLoading() });
    try {
      const n = await hapusSiswaTanpaKelas();
      Swal.fire("Selesai", `${n} siswa dihapus.`, "success");
    } catch (err) {
      Swal.fire("Gagal", (err as Error).message, "error");
    }
  }

  async function handleMuatNomor() {
    if (!targetKelasNomor) {
      Swal.fire("Info", "Pilih kelas dulu", "info");
      return;
    }
    Swal.fire({ title: "Memuat...", didOpen: () => Swal.showLoading() });
    const list = await getSiswaByKelas(targetKelasNomor);
    Swal.close();
    setSiswaNomorList(list);
    const awal: Record<string, string> = {};
    list.forEach((s) => (awal[s.id] = s.nomorOrtu || ""));
    setEditNomor(awal);
  }

  async function handleSimpanNomor(siswaId: string) {
    setSavingId(siswaId);
    try {
      const normal = await updateNomorOrtu(siswaId, editNomor[siswaId] || "");
      setEditNomor((e) => ({ ...e, [siswaId]: normal }));
      setSiswaNomorList((list) =>
        list.map((s) => (s.id === siswaId ? { ...s, nomorOrtu: normal } : s))
      );
      Swal.fire({ toast: true, position: "top-end", icon: "success", title: "Nomor disimpan", showConfirmButton: false, timer: 1200 });
    } catch (err) {
      Swal.fire("Gagal", (err as Error).message, "error");
    } finally {
      setSavingId(null);
    }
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

      <div className="card-u">
        <div className="card-h">
          <i className="fas fa-user-edit text-primary"></i> Kelola Siswa
        </div>
        <div className="card-b">
          <div className="row g-2 mb-3">
            <div className="col-8">
              <select
                className="form-select"
                value={kelolaKelas}
                onChange={(e) => setKelolaKelas(e.target.value)}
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
              <button onClick={() => handleMuatKelola()} className="btn btn-primary w-100">
                Muat Siswa
              </button>
            </div>
          </div>

          {kelolaList.length > 0 && (
            <>
              <div className="small text-muted mb-2">{kelolaList.length} siswa</div>
              <div className="table-responsive border rounded bg-white" style={{ maxHeight: 450 }}>
                <table className="table table-hover table-sm mb-0 align-middle">
                  <thead className="table-light sticky-top">
                    <tr>
                      <th>Nama Siswa</th>
                      <th style={{ width: 110 }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {kelolaList.map((s) => (
                      <tr key={s.id}>
                        <td className="fw-bold text-dark">{s.nama}</td>
                        <td className="text-end">
                          <button
                            onClick={() => handleEditSiswa(s)}
                            title="Edit"
                            className="btn btn-sm btn-outline-primary me-1"
                          >
                            <i className="fas fa-pen"></i>
                          </button>
                          <button
                            onClick={() => handleHapusSiswa(s)}
                            title="Hapus"
                            className="btn btn-sm btn-outline-danger"
                          >
                            <i className="fas fa-trash"></i>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="card-u">
        <div className="card-h">
          <i className="fas fa-broom text-danger"></i> Pembersihan Data
        </div>
        <div className="card-b">
          <div className="alert alert-light border small mb-3">
            Hapus siswa yang kelasnya sudah dihapus dari Pengaturan. Siswa seperti ini
            masih terhitung di rekap dan masih bisa menerima notifikasi WhatsApp.
          </div>
          <button onClick={handleBersihkanYatim} className="btn btn-outline-danger w-100">
            <i className="fas fa-search me-1"></i> Cari &amp; Hapus Siswa Tanpa Kelas
          </button>
        </div>
      </div>

      <div className="card-u">
        <div className="card-h">
          <i className="fab fa-whatsapp text-success"></i> Nomor WhatsApp Orang Tua
        </div>
        <div className="card-b">
          <div className="alert alert-light border small text-primary mb-3">
            <i className="fas fa-info-circle me-1"></i> Nomor boleh diketik format apapun
            (08xx, +628xx, dst) — otomatis dirapikan saat disimpan. Dipakai untuk notifikasi
            absen masuk lewat WhatsApp.
          </div>
          <div className="row g-2 mb-3">
            <div className="col-8">
              <select
                className="form-select"
                value={targetKelasNomor}
                onChange={(e) => setTargetKelasNomor(e.target.value)}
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
              <button onClick={handleMuatNomor} className="btn btn-primary w-100">
                Muat Siswa
              </button>
            </div>
          </div>

          {siswaNomorList.length > 0 && (
            <div className="table-responsive border rounded bg-white" style={{ maxHeight: 450 }}>
              <table className="table table-hover table-sm mb-0 align-middle">
                <thead className="table-light sticky-top">
                  <tr>
                    <th>Nama Siswa</th>
                    <th style={{ width: "45%" }}>Nomor WhatsApp Orang Tua</th>
                    <th style={{ width: 90 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {siswaNomorList.map((s) => (
                    <tr key={s.id}>
                      <td className="fw-bold text-dark">{s.nama}</td>
                      <td>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Contoh: 081234567890"
                          value={editNomor[s.id] ?? ""}
                          onChange={(e) =>
                            setEditNomor((edit) => ({ ...edit, [s.id]: e.target.value }))
                          }
                          onKeyDown={(e) => e.key === "Enter" && handleSimpanNomor(s.id)}
                        />
                      </td>
                      <td>
                        <button
                          onClick={() => handleSimpanNomor(s.id)}
                          disabled={savingId === s.id}
                          className="btn btn-success btn-sm w-100"
                        >
                          {savingId === s.id ? "..." : "Simpan"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
