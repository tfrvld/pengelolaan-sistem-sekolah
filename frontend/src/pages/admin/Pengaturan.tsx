import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { getConfig, updateConfig } from "../../services/configService";
import type { ConfigData, Shift } from "../../types";

const DEFAULT_CONFIG: ConfigData = { namaSekolah: "", linkSpreadsheet: "", jamTepatWaktu: "07:15", jamBatasAlpa: "08:00", jamTepatWaktuSiang: "12:45", jamBatasAlpaSiang: "13:30" };

export default function Pengaturan() {
  const [config, setConfig] = useState<ConfigData>(DEFAULT_CONFIG);
  useEffect(() => { getConfig().then(setConfig); }, []);

  async function simpan(data: Partial<ConfigData>, label: string) {
    if (data.linkSpreadsheet !== undefined) {
      const url = data.linkSpreadsheet.trim();
      if (url !== "") {
        try {
          const parsed = new URL(url);
          if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
            await Swal.fire("URL tidak valid", "Link spreadsheet harus diawali https:// atau http://.", "warning");
            return;
          }
        } catch {
          await Swal.fire("URL tidak valid", "Format URL spreadsheet tidak valid.", "warning");
          return;
        }
      }
      data = { ...data, linkSpreadsheet: url };
    }
    try { await updateConfig(data); setConfig(current => ({ ...current, ...data })); await Swal.fire("Tersimpan", `${label} berhasil disimpan.`, "success"); }
    catch (err) { await Swal.fire("Gagal", (err as Error).message, "error"); }
  }
  function formJadwal(shift: Shift, tepatKey: "jamTepatWaktu" | "jamTepatWaktuSiang", alpaKey: "jamBatasAlpa" | "jamBatasAlpaSiang") {
    return <div className="col-md-6"><div className="card-u h-100"><div className="card-h">Jadwal Absen Masuk — Shift {shift}</div><div className="card-b"><div className="row g-2 mb-3"><div className="col-6"><label className="small fw-bold">Batas tepat waktu</label><input type="time" className="form-control" value={config[tepatKey]} onChange={e => setConfig({ ...config, [tepatKey]: e.target.value })} /></div><div className="col-6"><label className="small fw-bold">Batas alpa</label><input type="time" className="form-control" value={config[alpaKey]} onChange={e => setConfig({ ...config, [alpaKey]: e.target.value })} /></div></div><button onClick={() => simpan({ [tepatKey]: config[tepatKey], [alpaKey]: config[alpaKey] }, `Jadwal shift ${shift}`)} className="btn btn-primary w-100 btn-sm">Simpan Jadwal {shift}</button></div></div></div>;
  }

  return <div className="row g-3">
    <div className="col-md-6"><div className="card-u h-100"><div className="card-h">Profil Sekolah</div><div className="card-b"><label className="small fw-bold">Nama sekolah</label><input className="form-control mb-2" value={config.namaSekolah} onChange={e => setConfig({ ...config, namaSekolah: e.target.value })} /><button onClick={() => simpan({ namaSekolah: config.namaSekolah }, "Profil sekolah")} className="btn btn-primary btn-sm w-100">Simpan</button></div></div></div>
    <div className="col-md-6"><div className="card-u h-100"><div className="card-h">Link Spreadsheet Lama (opsional)</div><div className="card-b"><label className="small fw-bold">URL spreadsheet</label><input className="form-control mb-2" placeholder="https://docs.google.com..." value={config.linkSpreadsheet} onChange={e => setConfig({ ...config, linkSpreadsheet: e.target.value })} /><button onClick={() => simpan({ linkSpreadsheet: config.linkSpreadsheet }, "Link spreadsheet")} className="btn btn-success btn-sm w-100 text-white">Simpan</button></div></div></div>
    {formJadwal("Pagi", "jamTepatWaktu", "jamBatasAlpa")}
    {formJadwal("Siang", "jamTepatWaktuSiang", "jamBatasAlpaSiang")}
  </div>;
}
