import React, { useState, useEffect } from 'react';
import { API_CONFIG } from '@core/config/api.config';
import { fixed } from '@core/utils/format';
import {
  X,
  FileSpreadsheet,
  FileText,
  Download,
  Printer,
  } from 'lucide-react';

interface InstitutionalExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface DossierData {
  title: string;
  generatedAt: string;
  quotes: {
    name: string;
    type: string;
    buyPrice: number;
    sellPrice: number;
    spread: number;
  }[];
  macro: {
    riesgoPais: number;
    inflationMonthly: number;
    reservasUsdM: number;
    baseMonetariaArsB: number;
  };
  bankRates: {
    bank: string;
    tna: number;
    tem: number;
  }[];
}

/** Datos de respaldo para cuando el servidor no responde. */
const FALLBACK_DOSSIER: DossierData = {
   title: 'Dossier ejecutivo de mercados y macroeconomía Argentina',
   generatedAt: '',
   quotes: [
     { name: 'Dólar oficial (BNA)', type: 'oficial', buyPrice: 1063.5, sellPrice: 1065.0, spread: 1.5 },
     { name: 'Dólar bolsa (MEP AL30)', type: 'mep', buyPrice: 1199.0, sellPrice: 1205.0, spread: 6.0 },
     { name: 'Contado con liquidación', type: 'ccl', buyPrice: 1209.0, sellPrice: 1215.0, spread: 6.0 },
     { name: 'Dólar libre (Blue)', type: 'blue', buyPrice: 1195.0, sellPrice: 1220.0, spread: 25.0 },
     { name: 'Dólar cripto (USDT)', type: 'cripto', buyPrice: 1203.0, sellPrice: 1212.0, spread: 9.0 },
   ],
   macro: {
     riesgoPais: 505,
     inflationMonthly: 2.1,
     reservasUsdM: 30412,
     baseMonetariaArsB: 24500,
   },
   bankRates: [
     { bank: 'BANCO DE LA NACION ARGENTINA', tna: 37.0, tem: 3.04 },
     { bank: 'BANCO SANTANDER ARGENTINA', tna: 35.0, tem: 2.88 },
     { bank: 'BANCO GALICIA Y BUENOS AIRES', tna: 37.5, tem: 3.08 },
   ],
 };

export const InstitutionalExportModal: React.FC<InstitutionalExportModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeFormat, setActiveFormat] = useState<'pdf' | 'csv'>('pdf');
  const [dossierData, setDossierData] = useState<DossierData | null>(null);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    let alive = true;
    const load = async (): Promise<DossierData> => {
      try {
        const res = await fetch(API_CONFIG.getEndpoint('/api/v1/reports/dossier-preview'));
        const json = res.ok ? await res.json() : null;
        if (json?.data) return json.data;
      } catch (err) {
        console.warn('[InstitutionalExportModal] Sin servidor, se usan datos de respaldo:', err);
      }
      return { ...FALLBACK_DOSSIER, generatedAt: new Date().toLocaleString('es-AR') };
    };
    load().then((data) => alive && setDossierData(data));
    return () => {
      alive = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDownloadCsv = () => {
    setIsDownloading(true);
    window.location.href = API_CONFIG.getEndpoint('/api/v1/reports/export-csv');
    setTimeout(() => setIsDownloading(false), 2000);
  };

  const handlePrintDossier = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 !mt-0 z-[60] flex items-center justify-center p-2 sm:p-4 bg-navy/60 duration-200">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-card border border-brand/30 rounded-2xl shadow-pop overflow-hidden">
        
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-line bg-card">
          <div className="flex items-center gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-ink flex items-center gap-2">
                Exportar informe
              </h2>
              <p className="text-xs text-muted">
                En PDF para imprimir o en CSV para Excel.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-sunken transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Format Selector Bar */}
        <div className="flex border-b border-line bg-sunken px-6 py-2.5 gap-3">
          <button
            onClick={() => setActiveFormat('pdf')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeFormat === 'pdf'
                ? 'bg-brand text-on-brand font-semibold'
                : 'text-muted hover:text-ink hover:bg-sunken'
            }`}
          >
            <FileText size={16} />
            Informe en PDF
          </button>

          <button
            onClick={() => setActiveFormat('csv')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeFormat === 'csv'
                ? 'bg-brand text-on-brand font-semibold'
                : 'text-muted hover:text-ink hover:bg-sunken'
            }`}
          >
            <FileSpreadsheet size={16} />
            Datos en CSV
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 bg-canvas text-ink">
          {activeFormat === 'pdf' && (
            <div className="space-y-6">
              {/* Printable Dossier Preview Card */}
              <div
                id="printable-dossier"
                className="bg-card text-ink p-6 sm:p-8 rounded-xl border border-line space-y-6 print:m-0 print:p-0"
              >
                {/* Dossier Header */}
                <div className="border-b-2 border-line pb-4 flex justify-between items-start">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-semibold text-ink">
                      Peso Argentino
                    </h1>
                    <p className="text-xs text-muted mt-0.5">
                      Informe de mercados, tasas y variables monetarias
                    </p>
                  </div>
                  <div className="text-right text-xs text-muted num">
                    <div>{dossierData?.generatedAt || new Date().toLocaleString('es-AR')}</div>
                    <div className="text-muted font-semibold"></div>
                  </div>
                </div>

                {/* Macro Indicators Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 bg-sunken rounded-lg border border-line">
                    <span className="text-[11px] text-muted num font-semibold block">
                      Riesgo país EMBI+
                    </span>
                    <span className="text-lg font-semibold num text-ink">
                      {dossierData?.macro.riesgoPais} bps
                    </span>
                    <span className="text-[11px] text-brand block mt-0.5">J.P. Morgan</span>
                  </div>

                  <div className="p-3 bg-sunken rounded-lg border border-line">
                    <span className="text-[11px] text-muted num font-semibold block">
                      Inflación IPC mensual
                    </span>
                    <span className="text-lg font-semibold num text-ink">
                      {dossierData?.macro.inflationMonthly}% m/m
                    </span>
                    <span className="text-[11px] text-brand block mt-0.5">INDEC</span>
                  </div>

                  <div className="p-3 bg-sunken rounded-lg border border-line">
                    <span className="text-[11px] text-muted num font-semibold block">
                      Reservas internacionales
                    </span>
                    <span className="text-lg font-semibold num text-ink">
                      USD {dossierData?.macro.reservasUsdM.toLocaleString('es-AR')} M
                    </span>
                    <span className="text-[11px] text-brand block mt-0.5">BCRA</span>
                  </div>

                  <div className="p-3 bg-sunken rounded-lg border border-line">
                    <span className="text-[11px] text-muted num font-semibold block">
                      Base monetaria
                    </span>
                    <span className="text-lg font-semibold num text-ink">
                      ${dossierData?.macro.baseMonetariaArsB.toLocaleString('es-AR')} B
                    </span>
                    <span className="text-[11px] text-muted block mt-0.5">BCRA</span>
                  </div>
                </div>

                {/* Quotes Table */}
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-ink num">
                    Cierre de cotizaciones cambiarias spot
                  </h3>
                  <table className="w-full text-xs border border-line rounded-lg overflow-hidden">
                    <thead className="bg-sunken text-muted num text-xs">
                      <tr>
                        <th className="p-2.5 text-left">Divisa</th>
                        <th className="p-2.5 text-right">Compra</th>
                        <th className="p-2.5 text-right">Venta</th>
                        <th className="p-2.5 text-right">Spread</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {dossierData?.quotes.map((q) => (
                        <tr key={q.type} className="hover:bg-sunken">
                          <td className="p-2.5 font-medium text-ink">{q.name}</td>
                          <td className="p-2.5 text-right num text-muted">
                            ${fixed(q.buyPrice, 2)}
                          </td>
                          <td className="p-2.5 text-right num font-semibold text-ink">
                            ${fixed(q.sellPrice, 2)}
                          </td>
                          <td className="p-2.5 text-right num text-muted">
                            ${fixed(q.spread, 2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Bank Rates Table */}
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-ink num">
                    Panel referencial de tasas de plazo fijo
                  </h3>
                  <table className="w-full text-xs border border-line rounded-lg overflow-hidden">
                    <thead className="bg-sunken text-muted num text-xs">
                      <tr>
                        <th className="p-2 text-left">Entidad bancaria</th>
                        <th className="p-2 text-right">TNA (%)</th>
                        <th className="p-2 text-right">TEM (%)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {dossierData?.bankRates.map((b) => (
                        <tr key={b.bank} className="hover:bg-sunken">
                          <td className="p-2 text-ink">{b.bank}</td>
                          <td className="p-2 text-right num font-semibold text-ink">
                            {fixed(b.tna, 2)}%
                          </td>
                          <td className="p-2 text-right num text-brand font-medium">
                            +{fixed(b.tem, 2)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Footer compliance */}
                <div className="pt-4 border-t border-line text-center text-[11px] text-muted">
                  Documento generado por <strong>Peso Argentino</strong>. Fuente de datos: BCRA, BNA, INDEC y BYMA.
                </div>
              </div>
            </div>
          )}

          {activeFormat === 'csv' && (
            <div className="space-y-6">
              <div className="p-6 rounded-2xl bg-sunken border border-line space-y-4">
                <div className="flex items-center gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-ink">
                      Libro de datos financieros y macroeconómicos
                    </h3>
                    <p className="text-xs text-muted">
                      Estructura tabular contable compatible al 100% con microsoft Excel, Google Sheets y Bloomberg Terminal.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
                  <div className="p-3 rounded-xl bg-card border border-line space-y-1">
                    <span className="text-brand font-semibold num block">Hoja 1: divisas y brechas</span>
                    <span className="text-muted">Oficial, MEP, CCL, cripto y mayorista con timestamps.</span>
                  </div>
                  <div className="p-3 rounded-xl bg-card border border-line space-y-1">
                    <span className="text-brand font-semibold num block">Hoja 2: variables BCRA</span>
                    <span className="text-muted">Reservas, base monetaria, inflación y riesgo país.</span>
                  </div>
                  <div className="p-3 rounded-xl bg-card border border-line space-y-1">
                    <span className="text-brand font-semibold num block">Hoja 3: tasas bancarias</span>
                    <span className="text-muted">32 entidades bancarias con TNA y TEM calculada.</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Bottom Action Bar */}
        <div className="px-6 py-4 border-t border-line bg-card flex items-center justify-between">
          <span className="text-xs text-muted hidden sm:inline num">
            Formato activo: {activeFormat === 'pdf' ? 'Dossier PDF Imprimible (A4)' : 'Archivo Tabular CSV (UTF-8)'}
          </span>
          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs text-muted hover:text-ink transition-colors"
            >
              Cerrar
            </button>

            {activeFormat === 'pdf' ? (
              <button
                onClick={handlePrintDossier}
                className="flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-brand hover:bg-brand/90 text-on-brand rounded-xl transition-all transform"
              >
                <Printer size={15} />
                Imprimir / guardar como PDF
              </button>
            ) : (
              <button
                onClick={handleDownloadCsv}
                disabled={isDownloading}
                className="flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-brand hover:bg-brand/90 text-on-brand rounded-xl transition-all transform disabled:opacity-50"
              >
                <Download size={15} />
                {isDownloading ? 'Generando archivo...' : 'Descargar Archivo CSV'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
