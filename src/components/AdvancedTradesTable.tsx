import React from 'react';
import { AdvancedTradesTable as AdvancedTradesTableComplete } from './AdvancedTradesTableComplete';

// Column configuration
const DEFAULT_COLUMN_WIDTHS = {
  checkbox: 60,
  date: 100,
  symbol: 100,
  volume: 90,
  executions: 110,
  pnl: 100,
  time: 80,
  closeDate: 110,
  side: 85,
  entryPrice: 110,
  exitPrice: 100,
};

const DEFAULT_COLUMN_ORDER = [
  'checkbox',
  'date',
  'symbol',
  'volume',
  'executions',
  'pnl',
  'time',
  'closeDate',
  'side',
  'entryPrice',
  'exitPrice',
];

const DEFAULT_COLUMN_VISIBILITY = {
  checkbox: true,
  date: true,
  symbol: true,
  volume: true,
  executions: true,
  pnl: true,
  time: true,
  closeDate: true,
  side: true,
  entryPrice: true,
  exitPrice: true,
};

const COLUMN_DISPLAY_NAMES = {
  checkbox: '',
  date: 'Date ↓',
  symbol: 'Symbol',
  volume: 'Volume',
  executions: 'Executions',
  pnl: 'P&L',
  time: 'Time',
  closeDate: 'Close Date',
  side: 'Side',
  entryPrice: 'Entry Price',
  exitPrice: 'Exit Price',
};

interface ColumnState {
  widths: Record<string, number>;
  order: string[];
  visibility: Record<string, boolean>;
}

export function AdvancedTradesTable() {
  return <AdvancedTradesTableComplete />;
}