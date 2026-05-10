import { ShiftFull } from './api';
import { vehicleTypeLabel, resultLabel } from './theme';

function escapeHtml(unsafe: string): string {
  return (unsafe ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatDateSk(iso: string): string {
  // iso like "2026-02-15"
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}.${m}.${y}`;
}

export function buildShiftHtml(shift: ShiftFull): string {
  const shiftLabel = shift.shift_type === 'denna' ? 'Denná zmena' : 'Nočná zmena';
  const officers = shift.officers.filter((o) => o.trim().length > 0);

  let rowIndex = 0;
  const rows: string[] = [];
  for (const place of shift.places) {
    if (place.records.length === 0) continue;
    rows.push(`
      <tr class="place-row">
        <td colspan="9">MIESTO KONTROLY: ${escapeHtml(place.name)}</td>
      </tr>
    `);
    for (const r of place.records) {
      rowIndex += 1;
      rows.push(`
        <tr>
          <td>${rowIndex}</td>
          <td><strong>${escapeHtml(r.ecv)}</strong></td>
          <td>${escapeHtml(vehicleTypeLabel(r.vehicle_type))}</td>
          <td>${escapeHtml(r.driver_first_name)} ${escapeHtml(r.driver_last_name)}</td>
          <td>${escapeHtml(r.scope)}</td>
          <td>${escapeHtml(resultLabel(r.result))}</td>
          <td>${escapeHtml(r.start_time)} – ${escapeHtml(r.end_time)}</td>
          <td>${escapeHtml(r.stopped_by)}</td>
          <td>${escapeHtml(r.controlled_by)}</td>
        </tr>
      `);
    }
  }

  const tableBody = rows.length > 0
    ? rows.join('')
    : `<tr><td colspan="9" style="text-align:center; padding: 24px; font-style: italic;">Žiadne záznamy</td></tr>`;

  const signatures = officers
    .map(
      (o) => `
        <div class="sig">
          <div class="sig-line"></div>
          <div class="sig-name">${escapeHtml(o)}</div>
          <div class="sig-stamp">podpis a pečiatka</div>
        </div>
      `,
    )
    .join('');

  return `<!doctype html>
<html lang="sk">
<head>
<meta charset="utf-8" />
<title>Evidencia MDP – ${formatDateSk(shift.date)}</title>
<style>
  @page { size: A4 landscape; margin: 14mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #0F172A; margin: 0; padding: 0; }
  h1 { font-size: 22px; margin: 0 0 4px 0; letter-spacing: 1px; text-transform: uppercase; }
  .subtitle { font-size: 12px; color: #475569; margin-bottom: 16px; letter-spacing: 2px; text-transform: uppercase; }
  .header { border: 2px solid #0F172A; padding: 12px 16px; margin-bottom: 16px; }
  .header-row { display: flex; flex-wrap: wrap; gap: 24px; margin-top: 8px; }
  .header-item { flex: 1 1 auto; min-width: 180px; }
  .header-label { font-size: 10px; color: #64748B; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 2px; }
  .header-value { font-size: 14px; font-weight: 700; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th, td { border: 1px solid #0F172A; padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background: #0F172A; color: #fff; text-transform: uppercase; font-size: 10px; letter-spacing: 1px; }
  tr.place-row td { background: #E2E8F0; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; font-size: 11px; }
  .footer { margin-top: 32px; display: flex; gap: 32px; justify-content: space-between; }
  .sig { flex: 1; min-width: 200px; }
  .sig-line { border-top: 1.5px solid #0F172A; margin-top: 56px; }
  .sig-name { font-weight: 700; font-size: 12px; margin-top: 4px; }
  .sig-stamp { font-size: 10px; color: #64748B; text-transform: uppercase; letter-spacing: 1.5px; }
</style>
</head>
<body>
  <h1>Evidencia kontroly dopravných prostriedkov</h1>
  <div class="subtitle">Výkaz služby</div>

  <div class="header">
    <div class="header-row">
      <div class="header-item">
        <div class="header-label">Dátum</div>
        <div class="header-value">${formatDateSk(shift.date)}</div>
      </div>
      <div class="header-item">
        <div class="header-label">Zmena</div>
        <div class="header-value">${shiftLabel}</div>
      </div>
      <div class="header-item">
        <div class="header-label">Príslušníci</div>
        <div class="header-value">${officers.map(escapeHtml).join(', ') || '—'}</div>
      </div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width: 32px;">#</th>
        <th>EČV</th>
        <th>Typ MDP</th>
        <th>Vodič</th>
        <th>Rozsah kontroly</th>
        <th>Výsledok</th>
        <th>Čas</th>
        <th>Zastavil</th>
        <th>Kontroloval</th>
      </tr>
    </thead>
    <tbody>
      ${tableBody}
    </tbody>
  </table>

  <div class="footer">
    ${signatures || '<div class="sig"><div class="sig-line"></div><div class="sig-name">—</div></div>'}
  </div>
</body>
</html>`;
}
