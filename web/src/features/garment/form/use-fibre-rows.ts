import { useEffect, useRef, useState } from 'react';
import type { Fibre } from '../../../../../shared/types.ts';

/** A fibre that is still being typed. */
export interface FibreRow {
  fibre: string;
  pct?: number;
}

const EMPTY_ROW: FibreRow = { fibre: '' };

const isFinished = (row: FibreRow): row is Fibre =>
  !!row.fibre.trim() && row.pct !== undefined && row.pct > 0 && row.pct <= 100;

const toRows = (fibres: Fibre[]): FibreRow[] => (fibres.length ? fibres : [EMPTY_ROW]);

/** The rows being typed live here. Only finished ones are passed on. */
export function useFibreRows(value: Fibre[], onChange: (fibres: Fibre[]) => void) {
  const [rows, setRows] = useState(() => toRows(value));
  const lastSent = useRef(JSON.stringify(value));
  // what comes back from outside is our own change, unless it is something else than was sent
  useEffect(() => {
    const incoming = JSON.stringify(value);
    if (incoming !== lastSent.current) {
      lastSent.current = incoming;
      setRows(toRows(value));
    }
  }, [value]);

  const change = (next: FibreRow[]) => {
    setRows(next);
    const finished = next
      .filter(isFinished)
      .map(({ fibre, pct }) => ({ fibre: fibre.trim().toLowerCase(), pct }));
    lastSent.current = JSON.stringify(finished);
    onChange(finished);
  };
  const total = rows.reduce((sum, row) => sum + (row.fibre ? (row.pct ?? 0) : 0), 0);
  const changeRow = (index: number, patch: Partial<FibreRow>) =>
    change(rows.map((row, other) => (other === index ? { ...row, ...patch } : row)));

  return {
    rows,
    total,
    /** A new fibre starts with what is missing to 100. */
    nameFibre: (index: number, fibre: string) => {
      const rest = fibre ? Math.max(0, 100 - total) || undefined : undefined;
      changeRow(index, { fibre, pct: rows[index].pct ?? rest });
    },
    setShare: (index: number, pct: number | undefined) => changeRow(index, { pct }),
    remove: (index: number) =>
      change(rows.length > 1 ? rows.filter((_, other) => other !== index) : [EMPTY_ROW]),
    add: () => {
      const rest = total && total < 100 ? 100 - total : undefined;
      setRows([...rows, { fibre: '', pct: rest }]);
    },
  };
}
