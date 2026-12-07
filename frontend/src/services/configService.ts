import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import type { ConfigData } from "../types";

const DEFAULT_CONFIG: ConfigData = {
  namaSekolah: "",
  linkSpreadsheet: "",
  jamTepatWaktu: "07:15",
  jamBatasAlpa: "08:00",
  jamTepatWaktuSiang: "12:45",
  jamBatasAlpaSiang: "13:30",
};

export async function getConfig(): Promise<ConfigData> {
  const snap = await getDoc(doc(db, "config", "main"));
  if (!snap.exists()) return DEFAULT_CONFIG;
  return { ...DEFAULT_CONFIG, ...snap.data() } as ConfigData;
}

export async function updateConfig(partial: Partial<ConfigData>): Promise<void> {
  await setDoc(doc(db, "config", "main"), partial, { merge: true });
}
