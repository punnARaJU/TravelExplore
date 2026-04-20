import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Download, Loader2 } from "lucide-react";
import { format } from "date-fns";

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  try { return format(new Date(dateStr), 'EEE, MMM d yyyy, h:mm a'); } catch { return dateStr; }
}

function formatDateShort(dateStr) {
  if (!dateStr) return 'N/A';
  try { return format(new Date(dateStr), 'MMM d, yyyy'); } catch { return dateStr; }
}

function buildOfflineHTML(journey, stops, accommodations) {
  const sortedStops = [...(stops || [])].sort((a, b) => (a.order || 0) - (b.order || 0));

  const stopsHTML = sortedStops.length
    ? sortedStops.map((s, i) => `
      <div class="stop-card">
        <div class="stop-num">${i + 1}</div>
        <div class="stop-info">
          <h3>${s.location_name}</h3>
          ${s.purpose ? `<p class="purpose">${s.purpose}</p>` : ''}
          <div class="times">
            ${s.arrival_time ? `<span>🕐 Arrive: ${formatDate(s.arrival_time)}</span>` : ''}
            ${s.departure_time ? `<span>🕑 Depart: ${formatDate(s.departure_time)}</span>` : ''}
          </div>
        </div>
      </div>`).join('')
    : '<p class="empty">No stops added.</p>';

  const accHTML = accommodations?.length
    ? accommodations.map(a => `
      <div class="acc-card">
        <div class="acc-icon">🏨</div>
        <div class="acc-info">
          <h3>${a.property_name}</h3>
          <p class="location">📍 ${a.location}</p>
          <div class="times">
            <span>Check-in: ${formatDateShort(a.check_in)}</span>
            <span>Check-out: ${formatDateShort(a.check_out)}</span>
          </div>
          ${a.booking_reference ? `<p class="ref">Ref: <strong>${a.booking_reference}</strong></p>` : ''}
          ${a.contact_phone ? `<p class="ref">📞 ${a.contact_phone}</p>` : ''}
          ${a.status ? `<span class="badge ${a.status}">${a.status.replace('_', ' ')}</span>` : ''}
        </div>
      </div>`).join('')
    : '<p class="empty">No accommodations added.</p>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>${journey.title} – Offline Route</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f8fafc; color: #1e293b; padding: 0; }
    .header { background: linear-gradient(135deg, #10b981, #0ea5e9); color: white; padding: 28px 24px 32px; }
    .header h1 { font-size: 24px; font-weight: 700; margin-bottom: 6px; }
    .header .subtitle { font-size: 13px; opacity: 0.85; margin-bottom: 16px; }
    .route-line { display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 500; }
    .route-line .dot { width: 10px; height: 10px; border-radius: 50%; background: white; flex-shrink: 0; }
    .route-line .line { flex: 1; height: 2px; background: rgba(255,255,255,0.4); }
    .route-line .arrow { font-size: 18px; }
    .meta { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; }
    .meta-pill { background: rgba(255,255,255,0.2); border-radius: 20px; padding: 4px 12px; font-size: 12px; }
    .content { padding: 20px 16px; max-width: 700px; margin: 0 auto; }
    .section { margin-bottom: 28px; }
    .section-title { font-size: 16px; font-weight: 700; color: #334155; margin-bottom: 12px; display: flex; align-items: center; gap-6px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0; }
    .stop-card { display: flex; gap: 14px; background: white; border-radius: 12px; padding: 14px; margin-bottom: 10px; box-shadow: 0 1px 4px rgba(0,0,0,0.07); }
    .stop-num { width: 32px; height: 32px; border-radius: 50%; background: #10b981; color: white; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 14px; flex-shrink: 0; }
    .stop-info h3 { font-size: 15px; font-weight: 600; color: #1e293b; }
    .stop-info .purpose { font-size: 12px; color: #64748b; margin-top: 3px; }
    .times { display: flex; flex-direction: column; gap: 3px; margin-top: 6px; font-size: 12px; color: #475569; }
    .acc-card { display: flex; gap: 14px; background: white; border-radius: 12px; padding: 14px; margin-bottom: 10px; box-shadow: 0 1px 4px rgba(0,0,0,0.07); }
    .acc-icon { font-size: 28px; flex-shrink: 0; }
    .acc-info h3 { font-size: 15px; font-weight: 600; color: #1e293b; }
    .acc-info .location { font-size: 12px; color: #64748b; margin-top: 3px; }
    .acc-info .ref { font-size: 12px; color: #475569; margin-top: 4px; }
    .badge { display: inline-block; margin-top: 6px; padding: 2px 10px; border-radius: 20px; font-size: 11px; font-weight: 600; text-transform: capitalize; background: #e2e8f0; color: #475569; }
    .badge.confirmed { background: #dcfce7; color: #15803d; }
    .badge.checked_in { background: #dbeafe; color: #1d4ed8; }
    .badge.cancelled { background: #fee2e2; color: #dc2626; }
    .notes-box { background: white; border-radius: 12px; padding: 14px; font-size: 13px; color: #475569; line-height: 1.6; box-shadow: 0 1px 4px rgba(0,0,0,0.07); }
    .empty { color: #94a3b8; font-size: 13px; font-style: italic; padding: 8px 0; }
    .footer { text-align: center; font-size: 11px; color: #94a3b8; padding: 20px; border-top: 1px solid #e2e8f0; }
    @media print { body { background: white; } .header { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
  <div class="header">
    <div class="subtitle">✈️ TravelTrack – Offline Journey Guide</div>
    <h1>${journey.title}</h1>
    <div class="route-line">
      <div class="dot"></div>
      <span>${journey.starting_point}</span>
      <div class="line"></div>
      <span class="arrow">→</span>
      <div class="line"></div>
      <span>${journey.destination}</span>
      <div class="dot"></div>
    </div>
    <div class="meta">
      ${journey.starting_date ? `<div class="meta-pill">📅 Departs ${formatDate(journey.starting_date)}</div>` : ''}
      ${journey.transport_mode ? `<div class="meta-pill">🚗 ${journey.transport_mode.charAt(0).toUpperCase() + journey.transport_mode.slice(1)}</div>` : ''}
      ${journey.status ? `<div class="meta-pill">📌 ${journey.status.replace('_', ' ')}</div>` : ''}
      ${journey.budget ? `<div class="meta-pill">💰 Budget: ${journey.budget_currency || 'USD'} ${journey.budget.toLocaleString()}</div>` : ''}
    </div>
  </div>

  <div class="content">
    <div class="section">
      <div class="section-title">🗺️ Route &amp; Stops (${sortedStops.length} stop${sortedStops.length !== 1 ? 's' : ''})</div>
      ${stopsHTML}
    </div>

    <div class="section">
      <div class="section-title">🏨 Accommodations (${accommodations?.length || 0})</div>
      ${accHTML}
    </div>

    ${journey.notes ? `
    <div class="section">
      <div class="section-title">📝 Notes</div>
      <div class="notes-box">${journey.notes}</div>
    </div>` : ''}
  </div>

  <div class="footer">
    Downloaded on ${format(new Date(), 'MMMM d, yyyy')} &bull; TravelTrack Offline Guide &bull; For offline navigation use only
  </div>
</body>
</html>`;
}

export default function DownloadJourney({ journey, stops, accommodations }) {
  const [loading, setLoading] = useState(false);

  const handleDownload = () => {
    setLoading(true);
    const html = buildOfflineHTML(journey, stops, accommodations);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${journey.title.replace(/\s+/g, '_')}_offline_route.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setLoading(false);
  };

  return (
    <div className="flex items-center justify-between flex-wrap gap-3">
      <div>
        <h3 className="text-sm font-semibold text-slate-700 dark:text-white flex items-center gap-2">
          <Download className="h-4 w-4 text-emerald-500" />
          Offline Route Guide
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Download your route, stops &amp; hotels as a self-contained HTML file — no internet needed.
        </p>
      </div>
      <Button
        onClick={handleDownload}
        disabled={loading}
        className="bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
        size="sm"
      >
        {loading ? (
          <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" />Generating…</>
        ) : (
          <><Download className="h-4 w-4 mr-1.5" />Download Offline Guide</>
        )}
      </Button>
    </div>
  );
}