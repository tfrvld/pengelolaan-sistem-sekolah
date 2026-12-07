const DOMAIN_SINTETIS = "sdn.106817";

export function buatEmailDariNama(nama: string): string {
  const slug = slugDariNama(nama);
  return `${slug}@${DOMAIN_SINTETIS}`;
}

export function slugDariNama(nama: string): string {
  return nama
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, "")
    .trim()
    .replace(/\s+/g, ".");
}
