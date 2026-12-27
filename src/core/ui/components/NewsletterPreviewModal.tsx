import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { NewsletterFrequency, NewsletterPreview } from '@features/newsletter/domain/NewsletterTypes';
import { NewsletterApiClient } from '@features/newsletter/infrastructure/NewsletterApiClient';
import { Button } from './Button';
import { LoadError } from './LoadError';
import { Loader } from './Loader';
import { Modal } from './Modal';

export interface NewsletterPreviewModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly frequency: NewsletterFrequency;
  readonly topics: readonly string[];
}

/** Muestra el mismo correo que recibiría la persona con la frecuencia y los temas que eligió. */
export const NewsletterPreviewModal: React.FC<NewsletterPreviewModalProps> = ({ isOpen, onClose, frequency, topics }) => {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [preview, setPreview] = useState<NewsletterPreview | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(() => {
    setIsLoading(true);
    NewsletterApiClient.getPreview(frequency, topics).then((result) => {
      setPreview(result);
      setIsLoading(false);
    });
  }, [frequency, topics]);

  useEffect(() => {
    if (isOpen) load();
  }, [isOpen, load]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Así llega el correo" subtitle={preview?.subject} maxWidth="2xl">
      {isLoading ? (
        <Loader label="Armando el informe" />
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
                window.location.href = NewsletterApiClient.previewUrl('download-html', frequency, topics);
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
