const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;

if (!BASE) {
  // Will fail fast in dev if missing
  console.warn('EXPO_PUBLIC_BACKEND_URL is not set');
}

const API = `${BASE}/api`;

export type Shift = {
  id: string;
  date: string;
  shift_type: 'denna' | 'nocna';
  officers: string[];
  created_at: string;
};

export type VehicleRecord = {
  id: string;
  place_id: string;
  ecv: string;
  vehicle_type: string;
  driver_first_name: string;
  driver_last_name: string;
  scope: string;
  result: string;
  start_time: string;
  end_time: string;
  stopped_by: string;
  controlled_by: string;
  created_at: string;
};

export type Place = {
  id: string;
  shift_id: string;
  name: string;
  created_at: string;
  records: VehicleRecord[];
};

export type ShiftFull = Shift & { places: Place[] };

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  createShift: (payload: { date: string; shift_type: string; officers: string[] }) =>
    fetch(`${API}/shifts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then(handle<Shift>),

  getShift: (id: string) =>
    fetch(`${API}/shifts/${id}`).then(handle<ShiftFull>),

  listShifts: () => fetch(`${API}/shifts`).then(handle<Shift[]>),

  deleteShift: (id: string) =>
    fetch(`${API}/shifts/${id}`, { method: 'DELETE' }).then(handle<{ ok: boolean }>),

  addPlace: (shiftId: string, name: string) =>
    fetch(`${API}/shifts/${shiftId}/places`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    }).then(handle<{ id: string; shift_id: string; name: string; created_at: string }>),

  getPlace: (id: string) =>
    fetch(`${API}/places/${id}`).then(handle<Place>),

  deletePlace: (id: string) =>
    fetch(`${API}/places/${id}`, { method: 'DELETE' }).then(handle<{ ok: boolean }>),

  addRecord: (placeId: string, payload: Omit<VehicleRecord, 'id' | 'place_id' | 'created_at'>) =>
    fetch(`${API}/places/${placeId}/records`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then(handle<VehicleRecord>),

  deleteRecord: (id: string) =>
    fetch(`${API}/records/${id}`, { method: 'DELETE' }).then(handle<{ ok: boolean }>),
};
