import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { getKelas } from "../../services/kelasService";
import { getMapel } from "../../services/mapelService";
import { getUsersAktif, tambahGuru, perbaruiGuru, resetPasswordGuru } from "../../services/userService";
import type { KelasDoc, MapelDoc, UserAkun } from "../../types";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export default function AkunGuru() {
  const [kelas, setKelas] = useState<KelasDoc[]>([]);
  const [mapel, setMapel] = useState<MapelDoc[]>([]);
  const [guru, setGuru] = useState<UserAkun[]>([]);
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [mapelAmpuan, setMapelAmpuan] = useState("");
  const [kelasAmpuan, setKelasAmpuan] = useState<string[]>([]);

  async function muatGuru() { setGuru((await getUsersAktif()).filter(u => u.role === "Guru")); }
  useEffect(() => { getKelas().then(setKelas); getMapel().then(setMapel); void muatGuru(); }, []);

  async function buatAkun() {
    if (!nama.trim() || !email.trim() || !mapelAmpuan || kelasAmpuan.length === 0) {
      await Swal.fire("Data belum lengkap", "Isi nama, email, mapel, dan minimal satu kelas.", "warning"); return;
    }
    try {
      await tambahGuru(nama.trim(), email.trim(), mapelAmpuan, kelasAmpuan);
      setNama(""); setEmail(""); setMapelAmpuan(""); setKelasAmpuan([]);
      await muatGuru();
      await Swal.fire("Akun dibuat", "Akun guru siap digunakan dengan password awal.", "success");
    } catch (err) {
      const kode = (err as { code?: string }).code;
      await Swal.fire("Gagal membuat akun", kode === "auth/email-already-in-use" ? "Email sudah digunakan akun lain." : (err as Error).message, "error");
    }
  }

  async function kelolaAkun(user: UserAkun) {
    const html = `<p class="small text-muted">Email login: ${escapeHtml(user.email || "Belum tercatat")}</p>
      <label class="form-label text-start w-100">Mapel ampuan</label><select id="guru-mapel" class="swal2-select">${mapel.map(m => `<option value="${escapeHtml(m.nama)}" ${user.mapelAmpuan === m.nama ? "selected" : ""}>${escapeHtml(m.nama)}</option>`).join("")}</select>
      <label class="form-label text-start w-100">Kelas ampuan</label><select id="guru-kelas" class="swal2-select" multiple style="height:140px">${kelas.map(k => `<option value="${escapeHtml(k.nama)}" ${(user.kelasAmpuan || []).includes(k.nama) ? "selected" : ""}>${escapeHtml(k.nama)}</option>`).join("")}</select>
      <label class="form-label text-start w-100 mt-2">Status akun</label><select id="guru-status" class="swal2-select"><option value="Aktif" ${user.status === "Aktif" ? "selected" : ""}>Aktif</option><option value="Nonaktif" ${user.status === "Nonaktif" ? "selected" : ""}>Nonaktif</option></select>`;
    const result = await Swal.fire({ title: `Kelola ${user.nama}`, html, showCancelButton: true, confirmButtonText: "Simpan", cancelButtonText: "Batal", preConfirm: () => {
      const selectedKelas = Array.from((document.getElementById("guru-kelas") as HTMLSelectElement).selectedOptions, o => o.value);
      const selectedMapel = (document.getElementById("guru-mapel") as HTMLSelectElement).value;
      if (!selectedMapel || selectedKelas.length === 0) { Swal.showValidationMessage("Pilih mapel dan minimal satu kelas."); return; }
      return { mapelAmpuan: selectedMapel, kelasAmpuan: selectedKelas, status: (document.getElementById("guru-status") as HTMLSelectElement).value as "Aktif" | "Nonaktif" };
    }});
    if (!result.isConfirmed || !result.value) return;
    try { await perbaruiGuru(user.id, result.value); await muatGuru(); await Swal.fire("Tersimpan", "Data akun guru diperbarui.", "success"); }
    catch (err) { await Swal.fire("Gagal", (err as Error).message, "error"); }
  }

  async function resetPassword(user: UserAkun) {
    if (!user.email) { await Swal.fire("Email tidak tersedia", "Akun ini belum memiliki email untuk menerima tautan reset.", "warning"); return; }
    const ok = await Swal.fire({ title: "Kirim tautan reset password?", text: `Tautan dikirim ke ${user.email}.`, icon: "question", showCancelButton: true, confirmButtonText: "Kirim" });
    if (!ok.isConfirmed) return;
    try { await resetPasswordGuru(user.email); await Swal.fire("Terkirim", "Tautan reset password sudah dikirim.", "success"); }
    catch (err) { await Swal.fire("Gagal", (err as Error).message, "error"); }
  }

  return <div>
    <div className="card-u"><div className="card-h"><i className="fas fa-user-plus me-2" />Buat Akun Guru</div><div className="card-b">
      <div className="row g-2 align-items-end">
        <div className="col-md-3"><label className="small fw-bold">Nama</label><input className="form-control" value={nama} onChange={e => setNama(e.target.value)} /></div>
        <div className="col-md-3"><label className="small fw-bold">Email login</label><input type="email" className="form-control" value={email} onChange={e => setEmail(e.target.value)} /></div>
        <div className="col-md-2"><label className="small fw-bold">Mapel ampuan</label><select className="form-select" value={mapelAmpuan} onChange={e => setMapelAmpuan(e.target.value)}><option value="">Pilih mapel</option>{mapel.map(m => <option key={m.id} value={m.nama}>{m.nama}</option>)}</select></div>
        <div className="col-md-3"><label className="small fw-bold">Kelas ampuan (pilih beberapa)</label><select multiple className="form-select" style={{ minHeight: 90 }} value={kelasAmpuan} onChange={e => setKelasAmpuan(Array.from(e.target.selectedOptions, o => o.value))}>{kelas.map(k => <option key={k.id} value={k.nama}>{k.nama}</option>)}</select></div>
        <div className="col-md-1"><button onClick={buatAkun} className="btn btn-warning text-white w-100"><i className="fas fa-plus" /></button></div>
      </div><small className="text-muted d-block mt-2">Password awal akun baru: sekolah123. Guru diminta menggantinya saat login pertama.</small>
    </div></div>
    <div className="card-u"><div className="card-h"><i className="fas fa-users-cog me-2" />Daftar Akun Guru</div><div className="card-b"><div className="table-responsive"><table className="table table-hover align-middle"><thead><tr><th>Nama</th><th>Email login</th><th>Mapel</th><th>Kelas</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
      {guru.map(user => <tr key={user.id}><td>{user.nama}</td><td>{user.email || "—"}</td><td>{user.mapelAmpuan || "—"}</td><td>{(user.kelasAmpuan || []).join(", ") || "Belum diatur"}</td><td><span className={`badge ${user.status === "Aktif" ? "bg-success" : "bg-secondary"}`}>{user.status}</span></td><td><div className="d-flex gap-2"><button title="Reset password" onClick={() => resetPassword(user)} className="btn btn-sm btn-outline-primary"><i className="fas fa-key" /></button><button title="Kelola akun" onClick={() => kelolaAkun(user)} className="btn btn-sm btn-outline-secondary"><i className="fas fa-edit" /></button></div></td></tr>)}
      {guru.length === 0 && <tr><td colSpan={6} className="text-center text-muted">Belum ada akun guru.</td></tr>}
    </tbody></table></div></div></div>
  </div>;
}
