import React from 'react';
import { fixed } from '@core/utils/format';
import { CashFlowItem } from '../domain/BondDetail';
import { Table, Column } from '@core/ui/components/Table';
import { Badge } from '@core/ui/components/Badge';
import { CheckCircle2, Clock, CalendarDays } from 'lucide-react';

export const CashFlowScheduleTable: React.FC<{ cashFlows: CashFlowItem[] }> = ({
  cashFlows,
}) => {
  const columns: Column<CashFlowItem>[] = [
    {
      header: 'Fecha de Pago',
      accessor: (item) => (
        <div className="flex items-center gap-2">
          {item.status === 'paid' ? (
            <CheckCircle2 size={14} className="text-up" />
          ) : item.status === 'upcoming' ? (
            <Clock size={14} className="text-brand" />
          ) : (
            <CalendarDays size={14} className="text-faint" />
          )}
          <span className="num font-semibold text-xs text-ink">
            {item.paymentDate}
          </span>
        </div>
      ),
      width: '20%',
    },
    {
      header: 'Estado',
      accessor: (item) => {
        if (item.status === 'paid') {
          return <Badge variant="up">Pagado</Badge>;
        }
        if (item.status === 'upcoming') {
          return <Badge variant="brand">Próximo</Badge>;
        }
        return <Badge variant="neutral">Futuro</Badge>;
      },
      width: '15%',
    },
    {
      header: 'Amortización (V.N. %)',
      accessor: (item) => (
        <span className="num text-xs text-ink">
          {item.amortizationPercent > 0 ? `${fixed(item.amortizationPercent, 1)}%` : '-'}
        </span>
      ),
      align: 'right',
      width: '18%',
    },
    {
      header: 'Renta / cupón',
      accessor: (item) => (
        <span className="num text-xs text-ink">
          US$ {fixed(item.interestAmountUsd, 3)}
        </span>
      ),
      align: 'right',
      width: '15%',
    },
    {
      header: 'Flujo total (x100 V.N.)',
      accessor: (item) => (
        <span className="num font-semibold text-xs text-ink">
          US$ {fixed(item.totalCashFlowUsd, 3)}
        </span>
      ),
      align: 'right',
      width: '18%',
    },
    {
      header: 'Residual %',
      accessor: (item) => (
        <span className="num text-xs text-faint">
          {fixed(item.remainingCapitalPercent, 1)}%
        </span>
      ),
      align: 'right',
      width: '14%',
    },
  ];

  return (
    <div className="space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3">
        <h3 className="font-semibold text-base text-ink">
          Cronograma de pagos y flujo de fondos (amortización + renta)
        </h3>
        <span className="text-muted text-xs">
          Valores calculados por cada 100 V.N.
        </span>
      </div>

      <Table
        columns={columns}
        data={cashFlows}
        keyExtractor={(item) => item.paymentDate}
      />
    </div>
  );
};
