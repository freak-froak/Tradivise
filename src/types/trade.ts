export interface Trade {
  id: string;
  date: string;
  symbol: string;
  volume: number;
  executions: number;
  pnl: number;
  time: string;
  closeDate?: string;
  closeTime?: string;
  side: 'Long' | 'Short';
  entryPrice: number;
  exitPrice?: number;
  status: 'open' | 'closed';
  commission?: number;
  pnlPercent?: number;
  position?: number;
  duration?: string;
  notes?: string;
  tags?: string[];
  multiplier?: number;
  strike?: number;
  expiry?: string;
  putCall?: 'P' | 'C' | '';
}
