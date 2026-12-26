import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { API_CONFIG } from '@core/config/api.config';
import { NewsletterPreview } from '@features/newsletter/domain/NewsletterTypes';
import { NewsletterApiClient } from '@features/newsletter/infrastructure/NewsletterApiClient';
import { Button } from './Button';
import { LoadError } from './LoadError';
import { Loader } from './Loader';
import { Modal } from './Modal';

/** Muestra el mismo correo que reciben los suscriptores, con los datos de hoy. */
export const NewsletterPreviewModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [preview, setPreview] = useState<NewsletterPreview | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(() => {
    setIsLoading(true);
    NewsletterApiClient.getPreview().then((result) => {
      setPreview(result);
      setIsLoading(false);
    });
  }, []);

  useEffect(() => {
    if (isOpen) load();
  }, [isOpen, load]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Así llega el correo" subtitle={preview?.subject} maxWidth="2xl">
      {isLoading ? (
        <Loader label="Armando el informe de hoy" />
      ) : preview ? (
        <>
          <iframe
            ref={frameRef}
            title={preview.subject}
            srcDoc={preview.html}
            sandbox="allow-same-origin allow-modals"
            className="block h-[60dvh] w-full rounded-lg border border-line bg-white"
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={<Download size={15} />}
              onClick={() => {
                window.location.href = API_CONFIG.getEndpoint('/api/v1/newsletter/download-html');
              }}
            >
              Descargar
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={<Printer size={15} />}
              onClick={() => frameRef.current?.contentWindow?.print()}
            >
              Imprimir
            </Button>
          </div>
        </>
      ) : (
        <LoadError
          title="No pudimos armar el informe"
          detail="Faltan datos del dólar o del mercado, y no completamos con cifras inventadas. Probá de nuevo en un minuto."
          onRetry={load}
        />
      )}
    </Modal>
  );
};
