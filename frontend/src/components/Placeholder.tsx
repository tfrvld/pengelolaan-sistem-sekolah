interface PlaceholderProps {
  title: string;
  icon: string;
  faseKeterangan: string;
}

export default function Placeholder({ title, icon, faseKeterangan }: PlaceholderProps) {
  return (
    <div className="card-u">
      <div className="card-b text-center py-5">
        <i className={`fas ${icon} mb-3 text-muted`} style={{ fontSize: "3rem", opacity: 0.4 }}></i>
        <h5 className="fw-bold text-muted">{title}</h5>
        <p className="text-muted small mb-0">{faseKeterangan}</p>
      </div>
    </div>
  );
}
