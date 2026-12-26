import React from 'react';
import { Modal } from './Modal';

export interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const GROUPS = [
  {
    title: 'General',
    shortcuts: [
      { keys: ['Ctrl', 'K'], desc: 'Buscar o calcular' },
      { keys: ['Ctrl', 'J'], desc: 'Abrir el copiloto con IA' },
      { keys: ['Ctrl', 'U'], desc: 'Cambiar entre pesos y dólares' },
      { keys: ['?'], desc: 'Ver los atajos' },
      { keys: ['Esc'], desc: 'Cerrar la ventana abierta' },
    ],
  },
  {
    title: 'Ir a una sección',
    shortcuts: [
      { keys: ['1'], desc: 'Dólar y brecha' },
      { keys: ['2'], desc: 'Acciones y bonos' },
      { keys: ['3'], desc: 'Lecaps y Boncaps' },
      { keys: ['4'], desc: 'Calculadora de bonos' },
      { keys: ['5'], desc: 'Banco Central' },
      { keys: ['6'], desc: 'Política y leyes' },
      { keys: ['7'], desc: 'Noticias' },
      { keys: ['8'], desc: 'Calculadoras' },
    ],
  },
] as const;

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({ isOpen, onClose }) => (
  <Modal isOpen={isOpen} onClose={onClose} title="Atajos de teclado" subtitle="En mac, usá ⌘ en lugar de ctrl" maxWidth="lg">
    <div className="space-y-6">
      {GROUPS.map((group) => (
        <section key={group.title}>
          <h4 className="label mb-1">{group.title}</h4>
          <dl className="divide-y divide-line">
            {group.shortcuts.map((s) => (
              <div key={s.desc} className="flex items-center justify-between py-2 text-sm">
                <dt>{s.desc}</dt>
                <dd className="flex gap-1">
                  {s.keys.map((k) => (
                    <kbd key={k} className="min-w-7 px-2 py-0.5 text-center text-xs font-sans rounded border border-line bg-sunken">
                      {k}
                    </kbd>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  </Modal>
);
