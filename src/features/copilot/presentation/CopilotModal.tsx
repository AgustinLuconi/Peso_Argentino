import React, { useEffect, useRef, useState } from 'react';
import { SendHorizontal, X } from 'lucide-react';
import { clsx } from 'clsx';
import { askCopilot, CopilotAnswer, TooManyQuestionsError } from '../infrastructure/CopilotApiClient';
import { RichText } from './RichText';

interface Message {
  readonly role: 'user' | 'assistant';
  readonly content: string;
  readonly answer?: Pick<CopilotAnswer, 'usedAi' | 'asOf'>;
}

const QUESTIONS = [
  '¿A cuánto está el dólar hoy?',
  '¿Qué diferencia hay entre el AL30 y el GD30?',
  '¿Cuánto rinde un plazo fijo?',
  '¿Qué es el carry trade?',
] as const;

const WHEN = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  day: 'numeric',
  month: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export const CopilotModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<readonly Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // En pantallas táctiles el teclado taparía la conversación: el foco queda en el panel
  const focusChat = () => (window.matchMedia('(pointer: fine)').matches ? inputRef : dialogRef).current?.focus();

  useEffect(() => {
    if (!isOpen) return;
    const returnTo = document.activeElement as HTMLElement | null;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    focusChat();
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
      returnTo?.focus?.();
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, isLoading, isOpen]);

  if (!isOpen) return null;

  const request = async (history: readonly Message[]) => {
    setError(null);
    setIsLoading(true);
    try {
      const { reply, usedAi, asOf } = await askCopilot(history.map(({ role, content }) => ({ role, content })));
      setMessages([...history, { role: 'assistant', content: reply, answer: { usedAi, asOf } }]);
    } catch (e) {
      setError(
        e instanceof TooManyQuestionsError
          ? 'Hiciste muchas preguntas seguidas. Esperá un minuto.'
          : 'No pudimos responder. Revisá tu conexión.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const send = (text: string) => {
    const content = text.trim();
    if (!content || isLoading) return;
    const history: readonly Message[] = [...messages, { role: 'user', content }];
    setMessages(history);
    setInput('');
    focusChat();
    void request(history);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4">
      <div className="fixed inset-0 bg-navy/60 animate-scrim" onClick={onClose} />
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="copilot-title"
        className="relative w-full sm:max-w-2xl h-[92dvh] sm:h-[80dvh] sm:max-h-[720px] flex flex-col bg-card border border-line rounded-t-2xl sm:rounded-2xl shadow-pop animate-pop outline-none"
      >
        <div className="flex items-start justify-between gap-4 p-4 sm:px-6 sm:py-5 border-b border-line">
          <div>
            <h3 id="copilot-title" className="text-lg">
              Copiloto
            </h3>
            <p className="mt-0.5 text-[13px] text-muted">Responde con los valores que muestra la app.</p>
          </div>
          <button onClick={onClose} aria-label="Cerrar" className="p-2 -m-1 rounded-lg text-muted hover:text-ink hover:bg-sunken">
            <X size={18} />
          </button>
        </div>

        <div role="log" aria-live="polite" className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-[15px] leading-relaxed">
          {messages.length === 0 && (
            <div>
              <p className="text-muted">Preguntá sobre el dólar, los bonos, las tasas, la inflación o el Banco Central.</p>
              <ul className="mt-4 border-t border-line">
                {QUESTIONS.map((q) => (
                  <li key={q} className="border-b border-line">
                    <button type="button" onClick={() => send(q)} className="w-full py-3 text-left font-medium text-ink hover:text-brand">
                      {q}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={clsx(m.role === 'user' && 'flex justify-end')}>
              {m.role === 'user' ? (
                <p className="max-w-[85%] rounded-2xl rounded-br px-4 py-2.5 bg-brand text-on-brand break-words">{m.content}</p>
              ) : (
                <div className="text-ink break-words">
                  <RichText text={m.content} />
                  {m.answer && (
                    <p className="mt-2 text-[13px] text-muted">
                      Datos consultados el {WHEN.format(new Date(m.answer.asOf)).replace(',', ' a las')}.
                      {!m.answer.usedAi && ' Respuesta automática, sin IA.'}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
          {isLoading && <p className="text-muted animate-pulse">Buscando los valores de hoy…</p>}
          {error && (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-muted">
              {error}
              <button type="button" onClick={() => void request(messages)} className="font-medium text-brand hover:underline">
                Reintentar
              </button>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="p-4 sm:px-6 border-t border-line"
        >
          <div className="flex items-center gap-2">
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={2000}
              aria-label="Tu pregunta"
              placeholder="Escribí tu pregunta"
              className="app-input-control flex-1 min-w-0 h-11 px-3 text-base sm:text-[15px]"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              aria-label="Enviar"
              className="grid place-items-center h-11 w-11 shrink-0 rounded-lg bg-brand text-on-brand disabled:opacity-50"
            >
              <SendHorizontal size={18} />
            </button>
          </div>
          <p className="mt-2 text-xs text-muted">Puede equivocarse. Verificá los datos antes de operar.</p>
        </form>
      </div>
    </div>
  );
};
