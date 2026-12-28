import { useCallback, useEffect, useState } from "react";
import Swal from "sweetalert2";
import { useAuth } from "../context/AuthContext";
import { getKelas } from "../services/kelasService";
import { getMapel } from "../services/mapelService";
import { tambahAgenda, getAgenda } from "../services/agendaService";
import { printLaporanPDF } from "../utils/printPdf";
import { useNamaSekolah } from "../hooks/useNamaSekolah";
import type { AgendaInput, AgendaRow, KelasDoc, MapelDoc } from "../types";

const KOSONG: AgendaInput = {
  tanggal: "",
  kelas: "",
  mapel: "",
  materi: "",
  status: "Terlaksana",
  ketuntasan: "Tuntas",
  jmlHadir: "",
  jmlTdkHadir: "",
  pertemuanKe: "1",
};

export default function Agenda() {
  const { curUser } = useAuth();
  const namaSekolah = useNamaSekolah();
  const [kelasList, setKelasList] = useState<KelasDoc[]>([]);
  const [mapelList, setMapelList] = useState<MapelDoc[]>([]);
  const [form, setForm] = useState<AgendaInput>(KOSONG);

  const [filterMapel, setFilterMapel] = useState("");
  const [daftar, setDaftar] = useState<AgendaRow[]>([]);

  const muatDaftar = useCallback(async () => {
    if (!curUser) return;
    const data = await getAgenda(curUser.nama);
    setDaftar(data);
  }, [curUser]);

  useEffect(() => {
    getKelas().then(setKelasList);
    getMapel().then(setMapelList);
    void muatDaftar();
  }, [muatDaftar]);

  function updateForm<K extends keyof AgendaInput>(key: K, value: AgendaInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function simpan() {
    if (!form.tanggal || !form.kelas || !form.mapel) {
      Swal.fire("Error", "Lengkapi Tanggal, Kelas, dan Mapel", "error");
      return;
    }
    Swal.fire({ title: "Menyimpan...", didOpen: () => Swal.showLoading() });
    try {
      await tambahAgenda(form, curUser!.nama);
      Swal.fire("Sukses", "Jurnal Disimpan", "success");
      setForm(KOSONG);
      muatDaftar();
    } catch (err) {
      Swal.fire("Gagal", (err as Error).message, "error");
    }
  }

  const daftarTerfilter = filterMapel ? daftar.filter((d) => d.mapel === filterMapel) : daftar;

  return (
    <div>
      <div className="card-u">
        <div className="card-h">
          <i className="fas fa-book"></i> Jurnal Mengajar
        </div>
        <div className="card-b">
          <div className="row g-2">
            <div className="col-6 col-md-3">
              <label className="small fw-bold">Tgl</label>
              <input type="date" className="form-control" value={form.tanggal} onChange={(e) => updateForm("tanggal", e.target.value)} />
            </div>
            <div className="col-6 col-md-3">
              <label className="small fw-bold">Kls</label>
              <select className="form-select" value={form.kelas} onChange={(e) => updateForm("kelas", e.target.value)}>
                <option value="">Pilih...</option>
                {kelasList.map((k) => <option key={k.id} value={k.nama}>{k.nama}</option>)}
              </select>
            </div>
            <div className="col-6 col-md-3">
              <label className="small fw-bold">Mapel</label>
              <select className="form-select" value={form.mapel} onChange={(e) => updateForm("mapel", e.target.value)}>
                <option value="">Pilih...</option>
                {mapelList.map((m) => <option key={m.id} value={m.nama}>{m.nama}</option>)}
              </select>
            </div>
            <div className="col-6 col-md-3">
              <label className="small fw-bold">Pertemuan</label>
              <input type="number" className="form-control" value={form.pertemuanKe} onChange={(e) => updateForm("pertemuanKe", e.target.value)} />
            </div>
            <div className="col-6 col-md-3">
              <label className="small fw-bold">Hadir</label>
              <input type="number" className="form-control" placeholder="0" value={form.jmlHadir} onChange={(e) => updateForm("jmlHadir", e.target.value)} />
            </div>
            <div className="col-6 col-md-3">
              <label className="small fw-bold">Tdk Hadir</label>
              <input type="number" className="form-control" placeholder="0" value={form.jmlTdkHadir} onChange={(e) => updateForm("jmlTdkHadir", e.target.value)} />
            </div>
            <div className="col-6 col-md-3">
              <label className="small fw-bold">Status</label>
              <select className="form-select" value={form.status} onChange={(e) => updateForm("status", e.target.value as AgendaInput["status"])}>
                <option>Terlaksana</option>
                <option>Tunda</option>
              </select>
            </div>
            <div className="col-6 col-md-3">
              <label className="small fw-bold">Ketuntasan</label>
              <select className="form-select" value={form.ketuntasan} onChange={(e) => updateForm("ketuntasan", e.target.value as AgendaInput["ketuntasan"])}>
                <option>Tuntas</option>
                <option>Belum</option>
              </select>
            </div>
            <div className="col-12">
              <label className="small fw-bold">Materi / Kegiatan</label>
              <textarea className="form-control" rows={2} value={form.materi} onChange={(e) => updateForm("materi", e.target.value)}></textarea>
            </div>
            <div className="col-12">
              <button onClick={simpan} className="btn btn-primary w-100 mt-2">Simpan Jurnal</button>
            </div>
          </div>

          <hr />

          <div className="row no-print mb-2 align-items-center">
            <div className="col-8">
              <select className="form-select" value={filterMapel} onChange={(e) => setFilterMapel(e.target.value)}>
                <option value="">Semua Mapel</option>
                {mapelList.map((m) => <option key={m.id} value={m.nama}>{m.nama}</option>)}
              </select>
            </div>
            <div className="col-4">
              <button onClick={muatDaftar} className="btn btn-secondary w-100">Filter</button>
            </div>
          </div>

          <div className="table-responsive" id="area-agenda">
            <h6 className="text-center fw-bold">JURNAL MENGAJAR {filterMapel || "SEMUA"}</h6>
            <table className="table table-bordered table-sm">
              <thead className="table-dark">
                <tr>
                  <th>Tgl</th><th>Kls</th><th>Mapel</th><th>Materi</th>
                  <th>Sts</th><th>Tuntas</th><th>H</th><th>TH</th>
                </tr>
              </thead>
              <tbody>
                {daftarTerfilter.map((r) => (
                  <tr key={r.id}>
                    <td>{r.tanggal}</td>
                    <td>{r.kelas}</td>
                    <td>{r.mapel}</td>
                    <td>{r.materi}</td>
                    <td>{r.status}</td>
                    <td>{r.ketuntasan}</td>
                    <td>{r.jmlHadir}</td>
                    <td>{r.jmlTdkHadir}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            onClick={() => printLaporanPDF("area-agenda", "Laporan_Agenda", namaSekolah, "l")}
            className="btn btn-danger mt-2 btn-sm no-print"
          >
            <i className="fas fa-file-pdf"></i> Cetak PDF
          </button>
        </div>
      </div>
    </div>
  );
}
