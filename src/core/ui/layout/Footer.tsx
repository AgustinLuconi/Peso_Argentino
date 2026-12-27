import React from 'react';
import { InstallApp } from '../../pwa/InstallApp';
import { NewsletterSubscriptionCard } from '../components/NewsletterSubscriptionCard';

export const Footer: React.FC<{ onShowSources: () => void }> = ({ onShowSources }) => (
  <footer className="mt-10 border-t border-line bg-card pb-20 lg:pb-0">
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
      <div id="newsletter-section" className="py-8 sm:py-10">
        <NewsletterSubscriptionCard />
      </div>
      <InstallApp />
      <div className="py-6 border-t border-line grid gap-4 md:grid-cols-2 text-[13px] leading-relaxed text-muted">
        <p className="max-w-[60ch]">
          Fuentes: DolarApi (dólar), ArgentinaDatos (riesgo país, tasas bancarias, Lecaps y votaciones del Congreso), Argly (IPC, UVA, ICL y CER), BCRA e
          INDEC (estadísticas oficiales), data912 y Yahoo Finance (mercados, con demora). Los titulares son de cada medio.{' '}
          <button type="button" onClick={onShowSources} className="font-medium text-brand hover:underline">
            Ver el estado de las fuentes
          </button>
        </p>
        <p className="max-w-[60ch] md:text-right md:ml-auto">
          Información con fines analíticos. No constituye asesoramiento de inversión.
          <br />© {new Date().getFullYear()} Peso Argentino
        </p>
      </div>
    </div>
  </footer>
);
