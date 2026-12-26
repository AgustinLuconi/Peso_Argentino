import React from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from './Button';

/** Cuando no hay datos reales se dice, y se ofrece reintentar. */
export const LoadError: React.FC<{ title: string; detail: string; onRetry: () => void }> = ({ title, detail, onRetry }) => (
  <div role="alert" className="flex flex-col items-center justify-center gap-3 min-h-[50vh] text-center">
    <h2>{title}</h2>
    <p className="max-w-[46ch] text-sm text-muted">{detail}</p>
    <Button size="sm" icon={<RefreshCw size={15} />} onClick={onRetry} className="mt-1">
      Reintentar
    </Button>
  </div>
);
