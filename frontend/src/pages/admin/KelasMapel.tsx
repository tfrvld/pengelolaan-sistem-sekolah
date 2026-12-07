import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { getKelas, tambahKelas, hapusKelas, ubahShiftKelas } from "../../services/kelasService";
import { getMapel, tambahMapel, hapusMapel } from "../../services/mapelService";
import { hitungSiswaByKelas, hapusSiswaByKelas } from "../../services/siswaService";
import type { KelasDoc, MapelDoc, Shift } from "../../types";

export default function KelasMapel() {
  const [kelas, setKelas] = useState<KelasDoc[]>([]);
  const [mapel, setMapel] = useState<MapelDoc[]>([]);
  const [namaKelas, setNamaKelas] = useState("");
  const [shift, setShift] = useState<Shift>("Pagi");
  const [namaMapel, setNamaMapel] = useState("");
  async function muat() { const [k, m] = await Promise.all([getKelas(), getMapel()]); setKelas(k); setMapel(m); }
  useEffect(() => { void muat(); }, []);

  async function tambahKelasBaru() {
    if (!namaKelas.trim()) return;
    try { await tambahKelas(namaKelas.trim(), shift); setNamaKelas(""); setKelas(await getKelas()); }
    catch (err) { await Swal.fire("Gagal", (err as Error).message, "error"); }
  }
  async function hapusKelasTerpilih(item: KelasDoc) {
    const jumlah = await hitungSiswaByKelas(item.nama);
    if (!jumlah) {
      if (!(await Swal.fire({ title: `Hapus kelas ${item.nama}?`, icon: "warning", showCancelButton: true, confirmButtonText: "Hapus" })).isConfirmed) return;
      await hapusKelas(item.id); setKelas(await getKelas()); return;
    }
    const result = await Swal.fire({ title: `Kelas ${item.nama} memiliki ${jumlah} siswa`, text: "Pilih untuk menghapus kelas saja atau sekaligus siswanya.", icon: "warning", showDenyButton: true, showCancelButton: true, confirmButtonText: "Hapus kelas + siswa", denyButtonText: "Hapus kelas saja", cancelButtonText: "Batal" });
    if (result.isDismissed) return;
    if (result.isConfirmed) await hapusSiswaByKelas(item.nama);
    await hapusKelas(item.id); setKelas(await getKelas());
  }
  async function tambahMapelBaru() {
    if (!namaMapel.trim()) return;
    try { await tambahMapel(namaMapel.trim()); setNamaMapel(""); setMapel(await getMapel()); }
    catch (err) { await Swal.fire("Gagal", (err as Error).message, "error"); }
  }
  async function hapusMapelTerpilih(item: MapelDoc) {
    if (!window.confirm(`Hapus mapel ${item.nama}?`)) return;
    await hapusMapel(item.id); setMapel(await getMapel());
  }

  return <div className="row g-3">
    <div className="col-lg-6"><div className="card-u h-100"><div className="card-h"><i className="fas fa-chalkboard me-2" />Kelas</div><div className="card-b">
      <div className="input-group mb-3"><input className="form-control" placeholder="Nama kelas" value={namaKelas} onChange={e => setNamaKelas(e.target.value)} onKeyDown={e => e.key === "Enter" && tambahKelasBaru()} /><select className="form-select" style={{ maxWidth: 120 }} value={shift} onChange={e => setShift(e.target.value as Shift)}><option>Pagi</option><option>Siang</option></select><button onClick={tambahKelasBaru} className="btn btn-primary"><i className="fas fa-plus" /></button></div>
      <ul className="list-group">{kelas.map(item => <li key={item.id} className="list-group-item d-flex justify-content-between align-items-center"><span>{item.nama}<button title="Ubah shift" onClick={async () => { await ubahShiftKelas(item.id, item.shift === "Pagi" ? "Siang" : "Pagi"); setKelas(await getKelas()); }} className={`badge ms-2 border-0 ${item.shift === "Siang" ? "bg-warning text-dark" : "bg-info text-dark"}`}>{item.shift}</button></span><button onClick={() => hapusKelasTerpilih(item)} className="btn btn-sm btn-outline-danger"><i className="fas fa-trash" /></button></li>)}{kelas.length === 0 && <li className="list-group-item text-muted">Belum ada kelas.</li>}</ul>
    </div></div></div>
    <div className="col-lg-6"><div className="card-u h-100"><div className="card-h"><i className="fas fa-book me-2" />Mata Pelajaran</div><div className="card-b">
      <div className="input-group mb-3"><input className="form-control" placeholder="Nama mata pelajaran" value={namaMapel} onChange={e => setNamaMapel(e.target.value)} onKeyDown={e => e.key === "Enter" && tambahMapelBaru()} /><button onClick={tambahMapelBaru} className="btn btn-success"><i className="fas fa-plus" /></button></div>
      <ul className="list-group">{mapel.map(item => <li key={item.id} className="list-group-item d-flex justify-content-between align-items-center">{item.nama}<button onClick={() => hapusMapelTerpilih(item)} className="btn btn-sm btn-outline-danger"><i className="fas fa-trash" /></button></li>)}{mapel.length === 0 && <li className="list-group-item text-muted">Belum ada mata pelajaran.</li>}</ul>
    </div></div></div>
  </div>;
}
