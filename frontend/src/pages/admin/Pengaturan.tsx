import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { getConfig, updateConfig } from "../../services/configService";
import { getKelas, tambahKelas, hapusKelas, ubahShiftKelas } from "../../services/kelasService";
import { getMapel, tambahMapel, hapusMapel } from "../../services/mapelService";
import { getUsersAktif, tambahGuru, hapusUser } from "../../services/userService";
import { hitungSiswaByKelas, hapusSiswaByKelas } from "../../services/siswaService";
import type { ConfigData, KelasDoc, MapelDoc, Shift, UserAkun } from "../../types";

export default function Pengaturan() {
  const [config, setConfig] = useState<ConfigData>({
    namaSekolah: "",
    linkSpreadsheet: "",
    jamTepatWaktu: "07:15",
    jamBatasAlpa: "08:00",
    jamTepatWaktuSiang: "12:45",
    jamBatasAlpaSiang: "13:30",
  });
  const [kelasList, setKelasList] = useState<KelasDoc[]>([]);
  const [mapelList, setMapelList] = useState<MapelDoc[]>([]);
  const [guruList, setGuruList] = useState<UserAkun[]>([]);

  const [newKelas, setNewKelas] = useState("");
  const [newKelasShift, setNewKelasShift] = useState<Shift>("Pagi");
  const [newMapel, setNewMapel] = useState("");
  const [newGuruNama, setNewGuruNama] = useState("");
  const [newGuruMapel, setNewGuruMapel] = useState("");

  useEffect(() => {
    loadAll();
  }, []);

  async function loadAll() {
    const [c, k, m, u] = await Promise.all([
      getConfig(),
      getKelas(),
      getMapel(),
      getUsersAktif(),
    ]);
    setConfig(c);
    setKelasList(k);
    setMapelList(m);
    setGuruList(u.filter((g) => g.role === "Guru"));
  }

  async function handleSaveConfig(field: keyof ConfigData) {
    Swal.fire({ title: "Menyimpan...", didOpen: () => Swal.showLoading() });
    try {
      await updateConfig({ [field]: config[field] });
      Swal.fire("Sukses", "Pengaturan tersimpan", "success");
    } catch (err) {
      Swal.fire("Gagal", (err as Error).message, "error");
    }
  }

  async function handleSaveJadwal(shift: Shift) {
    Swal.fire({ title: "Menyimpan...", didOpen: () => Swal.showLoading() });
    try {
      await updateConfig(
        shift === "Pagi"
          ? { jamTepatWaktu: config.jamTepatWaktu, jamBatasAlpa: config.jamBatasAlpa }
          : { jamTepatWaktuSiang: config.jamTepatWaktuSiang, jamBatasAlpaSiang: config.jamBatasAlpaSiang }
      );
      Swal.fire("Sukses", `Jadwal shift ${shift} tersimpan`, "success");
    } catch (err) {
      Swal.fire("Gagal", (err as Error).message, "error");
    }
  }

  async function handleToggleShift(k: KelasDoc) {
    const baru: Shift = k.shift === "Pagi" ? "Siang" : "Pagi";
    await ubahShiftKelas(k.id, baru);
    setKelasList(await getKelas());
  }

  async function handleAddKelas() {
    if (!newKelas.trim()) return;
    try {
      await tambahKelas(newKelas.trim(), newKelasShift);
      setNewKelas("");
      const k = await getKelas();
      setKelasList(k);
    } catch (err) {
      Swal.fire("Gagal", (err as Error).message, "error");
    }
  }

  async function handleDeleteKelas(id: string) {
    const kelas = kelasList.find((k) => k.id === id);
    if (!kelas) return;

    const jumlahSiswa = await hitungSiswaByKelas(kelas.nama);

    if (jumlahSiswa === 0) {
      if (!confirm(`Hapus kelas ${kelas.nama}?`)) return;
      await hapusKelas(id);
      setKelasList(await getKelas());
      return;
    }

    const hasil = await Swal.fire({
      title: `Kelas ${kelas.nama} masih punya ${jumlahSiswa} siswa`,
      text: "Siswa yang tidak ikut dihapus akan tetap ada di database tanpa kelas.",
      icon: "warning",
      showDenyButton: true,
      showCancelButton: true,
      confirmButtonText: "Hapus kelas + siswanya",
      denyButtonText: "Hapus kelas saja",
      cancelButtonText: "Batal",
    });

    if (hasil.isDismissed) return;
    if (hasil.isConfirmed) await hapusSiswaByKelas(kelas.nama);
    await hapusKelas(id);
    setKelasList(await getKelas());
  }

  async function handleAddMapel() {
    if (!newMapel.trim()) return;
    try {
      await tambahMapel(newMapel.trim());
      setNewMapel("");
      setMapelList(await getMapel());
    } catch (err) {
      Swal.fire("Gagal", (err as Error).message, "error");
    }
  }

  async function handleDeleteMapel(id: string) {
    if (!confirm("Hapus mapel ini?")) return;
    await hapusMapel(id);
    setMapelList(await getMapel());
  }

  async function handleAddGuru() {
    if (!newGuruNama.trim()) return;
    try {
      await tambahGuru(newGuruNama.trim(), newGuruMapel.trim());
      setNewGuruNama("");
      setNewGuruMapel("");
      const u = await getUsersAktif();
      setGuruList(u.filter((g) => g.role === "Guru"));
    } catch (err) {
      const kode = (err as { code?: string }).code;
      const pesan =
        kode === "auth/email-already-in-use"
          ? "Ada guru lain dengan nama yang sama persis. Tambahkan nama tengah/belakang untuk membedakan."
          : (err as Error).message;
      Swal.fire("Gagal", pesan, "error");
    }
  }

  async function handleDeleteGuru(id: string) {
    if (!confirm("Hapus guru ini?")) return;
    await hapusUser(id);
    const u = await getUsersAktif();
    setGuruList(u.filter((g) => g.role === "Guru"));
  }

  return (
    <div>
      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <div className="card-u h-100">
            <div className="card-h">Profil Sekolah</div>
            <div className="card-b">
              <input
                className="form-control mb-2"
                placeholder="Nama Sekolah"
                value={config.namaSekolah}
                onChange={(e) => setConfig({ ...config, namaSekolah: e.target.value })}
              />
              <button
                onClick={() => handleSaveConfig("namaSekolah")}
                className="btn btn-primary w-100 btn-sm"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card-u h-100">
            <div className="card-h">Link Spreadsheet Lama (opsional)</div>
            <div className="card-b">
              <input
                className="form-control mb-2"
                placeholder="https://docs.google.com..."
                value={config.linkSpreadsheet}
                onChange={(e) => setConfig({ ...config, linkSpreadsheet: e.target.value })}
              />
              <button
                onClick={() => handleSaveConfig("linkSpreadsheet")}
                className="btn btn-success w-100 btn-sm text-white"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card-u h-100">
            <div className="card-h">
              <i className="fas fa-qrcode"></i> Jadwal Absen Masuk
            </div>
            <div className="card-b">
              <h6 className="fw-bold text-primary mb-2"><i className="fas fa-sun me-1"></i> Shift Pagi</h6>
              <div className="row g-2 mb-2">
                <div className="col-6">
                  <label className="small fw-bold">Batas Tepat Waktu</label>
                  <input
                    type="time"
                    className="form-control"
                    value={config.jamTepatWaktu}
                    onChange={(e) => setConfig({ ...config, jamTepatWaktu: e.target.value })}
                  />
                </div>
                <div className="col-6">
                  <label className="small fw-bold">Batas Alpa</label>
                  <input
                    type="time"
                    className="form-control"
                    value={config.jamBatasAlpa}
                    onChange={(e) => setConfig({ ...config, jamBatasAlpa: e.target.value })}
                  />
                </div>
              </div>
              <button onClick={() => handleSaveJadwal("Pagi")} className="btn btn-primary w-100 btn-sm mb-3">
                Simpan Jadwal Pagi
              </button>

              <h6 className="fw-bold text-warning mb-2"><i className="fas fa-cloud-sun me-1"></i> Shift Siang</h6>
              <div className="row g-2 mb-2">
                <div className="col-6">
                  <label className="small fw-bold">Batas Tepat Waktu</label>
                  <input
                    type="time"
                    className="form-control"
                    value={config.jamTepatWaktuSiang}
                    onChange={(e) => setConfig({ ...config, jamTepatWaktuSiang: e.target.value })}
                  />
                </div>
                <div className="col-6">
                  <label className="small fw-bold">Batas Alpa</label>
                  <input
                    type="time"
                    className="form-control"
                    value={config.jamBatasAlpaSiang}
                    onChange={(e) => setConfig({ ...config, jamBatasAlpaSiang: e.target.value })}
                  />
                </div>
              </div>
              <button onClick={() => handleSaveJadwal("Siang")} className="btn btn-warning w-100 btn-sm text-white">
                Simpan Jadwal Siang
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card-u">
        <div className="card-h">Master Data</div>
        <div className="card-b row g-3">
          <div className="col-md-4">
            <div className="bg-light p-3 rounded h-100 border">
              <h6 className="fw-bold text-primary mb-2">Kelas</h6>
              <div className="input-group mb-2">
                <input
                  className="form-control form-control-sm"
                  value={newKelas}
                  onChange={(e) => setNewKelas(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddKelas()}
                />
                <select
                  className="form-select form-select-sm"
                  style={{ maxWidth: 80 }}
                  value={newKelasShift}
                  onChange={(e) => setNewKelasShift(e.target.value as Shift)}
                >
                  <option value="Pagi">Pagi</option>
                  <option value="Siang">Siang</option>
                </select>
                <button onClick={handleAddKelas} className="btn btn-primary btn-sm">+</button>
              </div>
              <ul className="list-group" style={{ height: 150, overflow: "auto" }}>
                {kelasList.map((k) => (
                  <li
                    key={k.id}
                    className="list-group-item d-flex justify-content-between align-items-center py-1 border-0 mb-1 rounded bg-white small shadow-sm"
                  >
                    <span>
                      {k.nama}{" "}
                      <span
                        role="button"
                        title="Klik untuk ganti shift"
                        onClick={() => handleToggleShift(k)}
                        className={`badge ms-1 ${k.shift === "Siang" ? "bg-warning text-dark" : "bg-info text-dark"}`}
                        style={{ cursor: "pointer" }}
                      >
                        {k.shift}
                      </span>
                    </span>
                    <button onClick={() => handleDeleteKelas(k.id)} className="btn btn-sm text-danger p-0">
                      <i className="fas fa-times"></i>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="col-md-4">
            <div className="bg-light p-3 rounded h-100 border">
              <h6 className="fw-bold text-success mb-2">Mapel</h6>
              <div className="input-group mb-2">
                <input
                  className="form-control form-control-sm"
                  value={newMapel}
                  onChange={(e) => setNewMapel(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddMapel()}
                />
                <button onClick={handleAddMapel} className="btn btn-success btn-sm text-white">+</button>
              </div>
              <ul className="list-group" style={{ height: 150, overflow: "auto" }}>
                {mapelList.map((m) => (
                  <li
                    key={m.id}
                    className="list-group-item d-flex justify-content-between align-items-center py-1 border-0 mb-1 rounded bg-white small shadow-sm"
                  >
                    {m.nama}
                    <button onClick={() => handleDeleteMapel(m.id)} className="btn btn-sm text-danger p-0">
                      <i className="fas fa-times"></i>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="col-md-4">
            <div className="bg-light p-3 rounded h-100 border">
              <h6 className="fw-bold text-warning mb-2">Guru</h6>
              <input
                className="form-control form-control-sm mb-1"
                placeholder="Nama"
                value={newGuruNama}
                onChange={(e) => setNewGuruNama(e.target.value)}
              />
              <div className="input-group mb-2">
                <input
                  className="form-control form-control-sm"
                  placeholder="Mapel"
                  value={newGuruMapel}
                  onChange={(e) => setNewGuruMapel(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddGuru()}
                />
                <button onClick={handleAddGuru} className="btn btn-warning btn-sm text-white">+</button>
              </div>
              <ul className="list-group" style={{ height: 150, overflow: "auto" }}>
                {guruList.map((g) => (
                  <li
                    key={g.id}
                    className="list-group-item d-flex justify-content-between align-items-center py-1 border-0 mb-1 rounded bg-white small shadow-sm"
                  >
                    <div>
                      <strong className="d-block text-dark">{g.nama}</strong>
                      <small className="text-muted" style={{ fontSize: "0.7rem" }}>{g.mapelAmpuan}</small>
                    </div>
                    <button onClick={() => handleDeleteGuru(g.id)} className="btn btn-sm text-danger p-0">
                      <i className="fas fa-times"></i>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
