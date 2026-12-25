import React, { useState, useRef, useEffect } from 'react';
import { Send, X, RefreshCw } from 'lucide-react';
import { LlmApiClient } from '@features/news-intelligence/infrastructure/LlmApiClient';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export const FinancialAiModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hola, soy el copiloto de Peso Argentino. Puedo explicarte bonos como AL30 y GD30, la política del BCRA, el carry trade o el RIGI.

Escribí tu pregunta o elegí una de abajo.`,
      timestamp: new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [suggestions, setSuggestions] = useState<string[]>([
    '¿Qué diferencia hay entre AL30 y GD30?',
    '¿Conviene hacer carry trade con la tasa actual vs inflación?',
    '¿Cómo impacta la eliminación de pasivos del BCRA en el dólar?',
    '¿Cuáles son las principales inversiones del RIGI?',
  ]);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [messages, isOpen, onClose]);

  if (!isOpen) return null;

  const handleSend = async (userText?: string) => {
    const textToSend = userText || input.trim();
    if (!textToSend || isLoading) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: textToSend,
      timestamp: new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const history = [...messages, userMessage].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await LlmApiClient.askAssistant(history);

      if (res && res.reply) {
        const assistantMsg: Message = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          timestamp: new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, assistantMsg]);
        if (res.suggestions && res.suggestions.length > 0) {
          setSuggestions(res.suggestions as string[]);
        }
      } else {
        const fallbackMsg: Message = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: 'No se pudo conectar con el motor de IA en este momento. Por favor reintenta en unos instantes.',
          timestamp: new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, fallbackMsg]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6 bg-navy/60 animate-scrim duration-200">
      <div className="relative w-full max-w-3xl h-[85vh] max-h-[750px] bg-card border border-line rounded-3xl shadow-pop flex flex-col overflow-hidden animate-pop duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-line">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-base sm:text-lg text-ink">
                  Copiloto financiero IA
                </h3>
              </div>
              <p className="text-muted text-xs">
                Preguntá sobre dólar, bonos, tasas o política monetaria
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-muted hover:text-ink hover:bg-sunken rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Messages Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-canvas">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >

              <div
                className={`max-w-[85%] p-4 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-brand text-on-brand rounded-br-none'
                    : 'bg-card text-ink border border-line rounded-bl-none'
                }`}
              >
                <div className="whitespace-pre-wrap space-y-2">
                  {msg.content.split('\n').map((line, i) => {
                    if (line.startsWith('**') && line.endsWith('**')) {
                      return <strong key={i} className="block text-brand text-sm">{line.replace(/\*\*/g, '')}</strong>;
                    }
                    if (line.startsWith('* ') || line.startsWith('- ')) {
                      return <div key={i} className="pl-3 relative before:content-['•'] before:absolute before:left-0 before:text-brand">{line.substring(2)}</div>;
                    }
                    return <p key={i}>{line}</p>;
                  })}
                </div>
                <div
                  className={`text-[11px] mt-2 text-right ${
                    msg.role === 'user' ? 'text-on-brand/70' : 'text-faint'
                  }`}
                >
                  {msg.timestamp}
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-3 justify-start items-center">
              <div className="p-3.5 bg-card border border-line rounded-2xl text-xs text-ink flex items-center gap-2">
                <RefreshCw size={14} className="animate-spin text-brand" />
                <span>Analizando variables y elaborando respuesta institucional...</span>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Quick Prompts Suggestions */}
        {suggestions.length > 0 && (
          <div className="px-4 py-2 bg-sunken border-t border-line flex items-center gap-2 overflow-x-auto text-xs">
            <span className="label text-faint shrink-0">Sugerencias:</span>
            {suggestions.map((sug, i) => (
              <button
                key={i}
                onClick={() => handleSend(sug)}
                disabled={isLoading}
                className="px-3 py-1.5 bg-card hover:bg-brand/10 hover:border-brand/30 text-ink border border-line rounded-xl shrink-0 text-xs transition-colors"
              >
                {sug}
              </button>
            ))}
          </div>
        )}

        {/* Input Bar */}
        <div className="p-4 bg-card border-t border-line">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pregunta sobre carry trade, AL30/GD30, inflación, dólar MEP o RIGI..."
              disabled={isLoading}
              className="flex-1 px-4 py-3 bg-sunken text-ink placeholder:text-faint border border-line rounded-2xl text-xs sm:text-sm focus:outline-none focus:border-brand transition-all"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="p-3 bg-brand text-on-brand hover:bg-brand/90 disabled:opacity-50 disabled:cursor-not-allowed rounded-2xl transition-all shrink-0"
              title="Enviar consulta"
            >
              <Send size={18} />
            </button>
          </form>
          <p className="mt-2 text-xs text-faint">Puede equivocarse. Verificá los datos antes de operar.</p>
        </div>
      </div>
    </div>
  );
};
