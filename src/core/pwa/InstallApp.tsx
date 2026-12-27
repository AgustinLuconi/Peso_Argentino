import React, { useState, useSyncExternalStore } from 'react';
import { Download, Share } from 'lucide-react';
import { Button } from '../ui/components/Button';
import { getInstallMode, promptInstall, subscribeInstall } from './install';

/** Ofrece instalar la app donde se puede. Si ya está instalada o el navegador no lo permite, no aparece. */
export const InstallApp: React.FC = () => {
  const mode = useSyncExternalStore(subscribeInstall, getInstallMode);
  const [showSteps, setShowSteps] = useState(false);
  if (mode === 'none') return null;

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 py-6 border-t border-line">
      <img src="/favicon.svg" alt="" width={44} height={44} />
      <div className="flex-1 min-w-[12rem]">
        <h2 className="text-base">Llevá Peso Argentino en tu pantalla de inicio</h2>
        {showSteps ? (
          <ol className="mt-1 list-decimal pl-5 text-sm leading-relaxed text-muted" aria-live="polite">
            <li>
              Tocá Compartir <Share size={14} className="inline -mt-1" aria-hidden /> en el navegador.
            </li>
            <li>Elegí «Agregar a inicio».</li>
            <li>Confirmá con «Agregar».</li>
          </ol>
        ) : (
          <p className="mt-0.5 text-sm text-muted">Se abre a pantalla completa, como cualquier app.</p>
        )}
      </div>
      {!showSteps && (
        <Button
          variant="outline"
          icon={<Download size={16} />}
          onClick={() => (mode === 'prompt' ? void promptInstall() : setShowSteps(true))}
        >
          {mode === 'prompt' ? 'Instalar la app' : 'Ver cómo instalarla'}
        </Button>
      )}
    </div>
  );
};
