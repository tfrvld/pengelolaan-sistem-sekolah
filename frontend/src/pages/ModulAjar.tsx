export default function ModulAjar() {
  return (
    <div
      className="card-u border-0 overflow-hidden"
      style={{ background: "linear-gradient(135deg, #0f172a, #334155)", color: "white" }}
    >
      <div className="card-b text-center p-5">
        <i className="fas fa-robot mb-3 text-warning" style={{ fontSize: "3.5rem" }}></i>
        <h3 className="fw-bold mb-3">AI Generator & Modul Ajar</h3>
        <p
          className="mb-4 text-white-50 small mx-auto"
          style={{ maxWidth: 500 }}
        >
          Buat perangkat ajar otomatis menggunakan AI atau akses database modul yang tersedia.
        </p>
        <div className="d-flex justify-content-center gap-3 flex-wrap">
          <a
            href="https://gemini.google.com/share/c7ba53b1ada4"
            target="_blank"
            rel="noreferrer"
            className="btn btn-warning fw-bold shadow rounded-pill px-4"
          >
            <i className="fas fa-magic me-2"></i> Generator AI
          </a>
          <a
            href="https://www.yefriharyanto.id/2025/10/perangkat-ajar-deep-learning-.html"
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline-light fw-bold rounded-pill px-4"
          >
            <i className="fas fa-folder-open me-2"></i> Bank Modul
          </a>
        </div>
      </div>
    </div>
  );
}
