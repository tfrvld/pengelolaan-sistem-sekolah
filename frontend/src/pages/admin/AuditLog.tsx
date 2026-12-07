import { useEffect, useState } from "react";
import { collection, getDocs, limit, orderBy, query } from "firebase/firestore";
import { db } from "../../firebase";

interface AuditRow { id: string; aksi: string; actorEmail: string; waktu?: { toDate: () => Date }; detail?: Record<string, unknown> }

export default function AuditLog() {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    getDocs(query(collection(db, "auditLogs"), orderBy("waktu", "desc"), limit(200)))
      .then(snap => setRows(snap.docs.map(d => ({ id: d.id, ...d.data() } as AuditRow))))
      .finally(() => setLoading(false));
  }, []);
  return <div className="card-u"><div className="card-h"><i className="fas fa-clipboard-list me-2" />Audit Log</div><div className="card-b">
    <p className="small text-muted">Menampilkan maksimal 200 aktivitas terbaru.</p>
    {loading ? <div className="text-center p-4"><span className="spinner-border" /></div> : rows.length === 0 ? <p>Belum ada aktivitas tercatat.</p> :
      <div className="table-responsive"><table className="table table-sm table-striped"><thead><tr><th>Waktu</th><th>Aktor</th><th>Aktivitas</th><th>Detail</th></tr></thead><tbody>
        {rows.map(row => <tr key={row.id}><td>{row.waktu?.toDate().toLocaleString("id-ID") || "—"}</td><td>{row.actorEmail || "—"}</td><td>{row.aksi}</td><td className="small">{Object.entries(row.detail || {}).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : String(v)}`).join(" · ")}</td></tr>)}
      </tbody></table></div>}
  </div></div>;
}
