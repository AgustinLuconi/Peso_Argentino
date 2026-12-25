import React, { useLayoutEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';

export interface TabItem {
  id: string;
  label: string;
  count?: number | string;
  icon?: React.ReactNode;
}

export interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (tabId: string) => void;
  className?: string;
}

/** Pestañas con subrayado que se desliza. En pantallas angostas se desplazan en horizontal. */
export const Tabs: React.FC<TabsProps> = ({ tabs, activeTab, onChange, className }) => {
  const listRef = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const el = list.querySelector<HTMLElement>('[aria-selected="true"]');
      if (el) setBar({ left: el.offsetLeft, width: el.offsetWidth });
    };
    measure();
    const el = list.querySelector<HTMLElement>('[aria-selected="true"]');
    if (el) list.scrollTo({ left: el.offsetLeft - 48, behavior: 'smooth' });
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    return () => ro.disconnect();
  }, [activeTab, tabs.length]);

  return (
    <div
      ref={listRef}
      role="tablist"
      className={clsx('relative flex gap-5 overflow-x-auto no-scrollbar border-b border-line', className)}
    >
      {tabs.map((tab) => {
        const active = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={clsx(
              'inline-flex items-center gap-1.5 py-2.5 text-sm font-medium whitespace-nowrap shrink-0',
              active ? 'text-brand' : 'text-muted hover:text-ink'
            )}
          >
            {tab.icon}
            {tab.label}
            {tab.count !== undefined && <span className="num text-xs text-faint">{tab.count}</span>}
          </button>
        );
      })}
      {bar && (
        <span
          aria-hidden
          className="absolute bottom-0 left-0 h-0.5 bg-brand transition-[transform,width] duration-300 ease-out"
          style={{ width: bar.width, transform: `translateX(${bar.left}px)` }}
        />
      )}
    </div>
  );
};
