import { Trade } from "@/types/trade";

export const sampleTrades: Trade[] = [
  {
    id: "1",
    date: "23 Aug 2025",
    symbol: "NVDA",
    volume: 0,
    executions: 0,
    pnl: 0,
    time: "06:49:14",
    side: "Long",
    entryPrice: 0,
    status: "open"
  },
  {
    id: "2",
    date: "31 Jul 2025",
    symbol: "MSFT",
    volume: 300,
    executions: 1,
    pnl: 0,
    time: "11:05:18",
    side: "Long",
    entryPrice: 4.50,
    status: "open"
  },
  {
    id: "3",
    date: "29 Jul 2025",
    symbol: "TSLA",
    volume: 500,
    executions: 2,
    pnl: 62.50,
    time: "10:15:30",
    closeDate: "2025-07-30",
    side: "Short",
    entryPrice: 8.50,
    exitPrice: 8.25,
    status: "closed"
  },
  {
    id: "4",
    date: "29 Jul 2025",
    symbol: "AAPL",
    volume: 300,
    executions: 2,
    pnl: 37.50,
    time: "09:30:15",
    closeDate: "2025-07-30",
    side: "Long",
    entryPrice: 5.00,
    exitPrice: 5.25,
    status: "closed"
  }
];