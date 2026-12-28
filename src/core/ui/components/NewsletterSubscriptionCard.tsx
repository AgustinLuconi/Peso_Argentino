import React, { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { clsx } from 'clsx';
import {
  NewsletterFrequency,
  LOCAL_TOPICS,
  INTERNATIONAL_TOPICS,
  ALL_NEWSLETTER_TOPICS,
} from '@features/newsletter/domain/NewsletterTypes';
import { NewsletterApiClient } from '@features/newsletter/infrastructure/NewsletterApiClient';
import { NewsletterPreviewModal } from './NewsletterPreviewModal';
import { Button } from './Button';
import { Segmented } from './Segmented';

const FREQUENCIES = [
  { id: 'daily', label: 'Diario' },
  { id: 'weekly', label: 'Semanal' },
  { id: 'monthly', label: 'Mensual' },
] as const satisfies readonly { id: NewsletterFrequency; label: string }[];

const FREQUENCY_NOTE: Record<NewsletterFrequency, string> = {
  daily: 'De lunes a viernes, a las 17:30.',
  weekly: 'Los sábados a las 10, con los cambios de la semana.',
  monthly: 'El último día hábil del mes, a las 17:30.',
};

const TOPIC_GROUPS = [
  { title: 'Argentina', topics: LOCAL_TOPICS },
  { title: 'Internacional', topics: INTERNATIONAL_TOPICS },
] as const;

/** Suscripción al informe: el correo a la vista; frecuencia y temas, a pedido. */
export const NewsletterSubscriptionCard: React.FC = () => {
  const [email, setEmail] = useState('');
  const [frequency, setFrequency] = useState<NewsletterFrequency>('daily');
  const [selectedTopics, setSelectedTopics] = useState<string[]>(ALL_NEWSLETTER_TOPICS.map((t) => t.id));
  const [showOptions, setShowOptions] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // Siempre queda al menos un tema elegido
  const toggleTopic = (id: string) =>
    setSelectedTopics((prev) =>
      !prev.includes(id) ? [...prev, id] : prev.length > 1 ? prev.filter((t) => t !== id) : prev
    );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanEmail = email.trim();
    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setErrorMessage('Revisá el correo: falta el @ o el dominio.');
      return;
    }

    setLoading(true);
    const result = await NewsletterApiClient.subscribe({
      email: cleanEmail,
      frequency,
      includeBreakingAlerts: false,
      topics: selectedTopics,
      source: 'web_portal_footer',
    });
    setLoading(false);

    if (result.success) setIsSuccess(true);
    else setErrorMessage(result.message);
  };

  const allTopics = selectedTopics.length === ALL_NEWSLETTER_TOPICS.length;
  const frequencyLabel = FREQUENCIES.find((f) => f.id === frequency)?.label;

  return (
    <section aria-labelledby="newsletter-title" className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12">
      <div>
        <h2 id="newsletter-title">El cierre del mercado en tu correo</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Un informe gratuito.{' '}
          <button
            type="button"
            onClick={() => setIsPreviewOpen(true)}
            className="font-medium text-brand underline underline-offset-4 decoration-brand/40 hover:decoration-brand"
          >
            Ver un ejemplo
          </button>
        </p>
      </div>

      {isSuccess ? (
        <div role="status" className="flex items-start gap-3 rounded-xl bg-up/10 p-4 animate-pop">
          <Check size={20} className="text-up shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Suscripción confirmada</p>
            <p className="mt-1 text-sm text-muted">
              Te escribimos a {email}. {FREQUENCY_NOTE[frequency]}
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <div className="flex gap-2">
            <input
              id="newsletter-email"
              type="email"
              autoComplete="email"
              aria-label="Correo electrónico"
              aria-invalid={!!errorMessage}
              aria-describedby={errorMessage ? 'newsletter-error' : undefined}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nombre@correo.com"
              disabled={loading}
              className="app-input-control h-10 min-w-0"
            />
            <Button type="submit" loading={loading} className="shrink-0">
              Suscribirme
            </Button>
          </div>
          {errorMessage && (
            <p id="newsletter-error" role="alert" className="mt-2 text-sm text-down">
              {errorMessage}
            </p>
          )}

          <button
            type="button"
            aria-expanded={showOptions}
            onClick={() => setShowOptions((v) => !v)}
            className="mt-2 inline-flex items-center gap-1.5 py-1 text-[13px] text-muted hover:text-ink"
          >
            <span>
              {frequencyLabel}, {allTopics ? 'todos los temas' : `${selectedTopics.length} de ${ALL_NEWSLETTER_TOPICS.length} temas`}.{' '}
              <span className="font-medium text-brand">Cambiar</span>
            </span>
            <ChevronDown size={15} className={clsx('transition-transform duration-300', showOptions && 'rotate-180')} />
          </button>

          <div className={clsx('accordion-content-wrapper', showOptions && 'is-open')}>
            <div className="accordion-content-inner">
              {/* Cerrado no se puede recorrer con el teclado */}
              <div className={clsx('pt-3 space-y-4', !showOptions && 'invisible')}>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <Segmented options={FREQUENCIES} value={frequency} onChange={setFrequency} label="Frecuencia" />
                  <span className="text-[13px] text-muted">{FREQUENCY_NOTE[frequency]}</span>
                </div>
                {TOPIC_GROUPS.map((group) => (
                  <fieldset key={group.title}>
                    <legend className="label mb-2">{group.title}</legend>
                    <div className="flex flex-wrap gap-2">
                      {group.topics.map((topic) => {
                        const selected = selectedTopics.includes(topic.id);
                        return (
                          <button
                            key={topic.id}
                            type="button"
                            aria-pressed={selected}
                            title={topic.description}
                            onClick={() => toggleTopic(topic.id)}
                            className={clsx(
                              'app-pill-btn',
                              selected
                                ? 'bg-brand/10 border-brand/30 text-brand'
                                : 'border-line text-muted hover:border-faint hover:text-ink'
                            )}
                          >
                            {selected && <Check size={13} />}
                            {topic.badge}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                ))}
                <p className="text-xs text-faint">Si ya estás suscripto, dejá el mismo correo para guardar los cambios.</p>
              </div>
            </div>
          </div>
        </form>
      )}

      <NewsletterPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        frequency={frequency}
        topics={selectedTopics}
      />
    </section>
  );
};
