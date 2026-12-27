import { escapeHtml } from '../../core/middleware/AdminAuth';
import { ClosingReport, formatNumber, subjectOf, ReportSection, shortDay } from './closingReport';

// Los correos no admiten variables CSS: son los mismos colores que src/index.css
const C = {
  canvas: '#f0f4f8',
  card: '#ffffff',
  line: '#d9e1ea',
  ink: '#10213b',
  muted: '#465a75',
  brand: '#1a65a0',
  sol: '#d99a1c',
  up: '#117656',
  down: '#ba332e',
} as const;
const FONT = "font-family:Archivo,'Helvetica Neue',Helvetica,Arial,sans-serif;";
const NUM = 'font-variant-numeric:tabular-nums;white-space:nowrap;';

/** Escapa el texto y evita que el signo $ quede separado de su número al cortar la línea. */
const text = (value: string): string => escapeHtml(value).split('$ ').join('$&nbsp;');

const changeCell = (change: number | null): string => {
  if (change === null) return '';
  const isFlat = Math.abs(change) < 0.005;
  const color = isFlat ? C.muted : change > 0 ? C.up : C.down;
  const sign = isFlat ? '' : change > 0 ? '+' : '−';
  return `<span style="color:${color};">${sign}${formatNumber(Math.abs(change))}%</span>`;
};

const renderSection = (section: ReportSection): string => {
  const th = (label: string, align: 'left' | 'right') =>
    `<th align="${align}" style="padding:0 0 8px ${align === 'right' ? 8 : 0}px;font-size:12px;font-weight:400;color:${C.muted};">${escapeHtml(label)}</th>`;
  const hasChange = section.rows.some((r) => r.change != null);
  const rows = section.rows
    .map((row) => {
      const cells = [...row.cells.map(text), ...(hasChange ? [changeCell(row.change ?? null)] : [])];
      const note = row.note
        ? `<br><span style="font-size:12px;font-weight:400;color:${C.muted};">${escapeHtml(row.note)}</span>`
        : '';
      return `<tr>
<td style="padding:9px 0;border-top:1px solid ${C.line};font-size:14px;line-height:1.35;font-weight:600;color:${C.ink};">${escapeHtml(row.label)}${note}</td>
${cells.map((cell) => `<td align="right" valign="top" style="padding:9px 0 9px 8px;border-top:1px solid ${C.line};font-size:14px;line-height:1.35;color:${C.ink};${NUM}">${cell}</td>`).join('\n')}
</tr>`;
    })
    .join('\n');
  return `<tr><td style="padding:28px 16px 0;">
<h2 style="margin:0 0 10px;font-size:18px;line-height:1.3;color:${C.ink};">${escapeHtml(section.title)}</h2>
<table role="table" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
<tr>${th('', 'left')}${[...section.columns, ...(hasChange && section.changeTitle ? [section.changeTitle] : [])].map((c) => th(c, 'right')).join('')}</tr>
${rows}
</table>
<p style="margin:8px 0 0;font-size:12px;color:${C.muted};">Fuente: ${escapeHtml(section.source)}.</p>
</td></tr>`;
};

export const longDay = (day: string): string =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export const renderEmail = (report: ClosingReport, unsubscribeUrl: string | null): string => {
  const agenda = report.agenda.length
    ? `<tr><td style="padding:28px 16px 0;">
<h2 style="margin:0 0 10px;font-size:18px;line-height:1.3;color:${C.ink};">Próximas fechas</h2>
<table width="100%" cellpadding="0" cellspacing="0" border="0">
${report.agenda.map((a) => `<tr><td width="64" style="padding:6px 0;font-size:14px;font-weight:600;color:${C.ink};${NUM}">${shortDay(a.day)}</td><td style="padding:6px 0;font-size:14px;color:${C.muted};">${escapeHtml(a.event)}</td></tr>`).join('\n')}
</table></td></tr>`
    : '';
  const closed =
    report.marketOpened === false
      ? `<p style="margin:0 0 12px;font-size:14px;line-height:1.5;color:${C.muted};">Hoy no operó la bolsa argentina. Los precios son de la última rueda.</p>`
      : '';

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(subjectOf(report))}</title>
</head>
<body style="margin:0;padding:0;background:${C.canvas};${FONT}color:${C.ink};">
<div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(report.summary[0]?.text ?? '')}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.canvas};${FONT}">
<tr><td align="center" style="padding:16px 8px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:${C.card};">
<tr><td style="padding:20px 16px;background:${C.ink};border-bottom:3px solid ${C.sol};">
<p style="margin:0;font-size:18px;font-weight:700;color:#ffffff;">Peso Argentino</p>
</td></tr>
<tr><td style="padding:28px 16px 0;">
<h1 style="margin:0 0 4px;font-size:26px;line-height:1.2;color:${C.ink};">${escapeHtml(report.title)}</h1>
<p style="margin:0 0 16px;font-size:14px;color:${C.muted};">${escapeHtml(longDay(report.day))}</p>
${closed}${report.summary.map((s) => `<p style="margin:0 0 10px;font-size:16px;line-height:1.5;color:${C.ink};">${text(s.text)}</p>`).join('\n')}
</td></tr>
${report.sections.map(renderSection).join('\n')}
${agenda}
<tr><td style="padding:28px 16px 24px;">
<p style="margin:0;padding-top:16px;border-top:1px solid ${C.line};font-size:12px;line-height:1.5;color:${C.muted};">Los precios tienen demora. Es información general, no una recomendación de inversión.${
    unsubscribeUrl
      ? `<br><a href="${escapeHtml(unsubscribeUrl)}" style="color:${C.brand};">Darme de baja</a>`
      : ''
  }</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
};
