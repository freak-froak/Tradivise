import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { Trade } from '@/types/trade'

export interface ImportSession {
  id: string
  fileName: string
  fileSize: number
  fileType: string
  fileHash: string
  importDate: string
  totalRecords: number
  importedRecords: number
  skippedRecords: number
  corruptedRecords: number
  errors: string[]
}

interface TradesStore {
  // Trades data
  trades: Trade[]
  filteredTrades: Trade[]
  
  // Import history
  importSessions: ImportSession[]
  
  // UI state
  isImporting: boolean
  importProgress: number
  
  // Actions
  setTrades: (trades: Trade[]) => void
  addTrades: (newTrades: Trade[]) => void
  updateTrade: (tradeId: string, updatedTrade: Partial<Trade>) => void
  deleteTrade: (tradeId: string) => void
  setFilteredTrades: (trades: Trade[]) => void
  
  // Import actions
  addImportSession: (session: ImportSession) => void
  setImporting: (isImporting: boolean) => void
  setImportProgress: (progress: number) => void
  
  // Utility actions
  clearAllTrades: () => void
  getTradesBySymbol: (symbol: string) => Trade[]
  getTotalPnL: () => number
}

export const useTradesStore = create<TradesStore>()(
  persist(
    (set, get) => ({
      // Initial state
      trades: [],
      filteredTrades: [],
      importSessions: [],
      isImporting: false,
      importProgress: 0,

      // Actions
      setTrades: (trades) => set({ trades, filteredTrades: trades }),
      
      addTrades: (newTrades) => {
        const { trades } = get()
        const existingIds = new Set(trades.map(t => t.id))
        const uniqueNewTrades = newTrades.filter(t => !existingIds.has(t.id))
        const updatedTrades = [...trades, ...uniqueNewTrades]
        set({ trades: updatedTrades, filteredTrades: updatedTrades })
      },
      
      updateTrade: (tradeId, updatedTrade) => {
        const { trades } = get()
        const updatedTrades = trades.map(trade =>
          trade.id === tradeId ? { ...trade, ...updatedTrade } : trade
        )
        set({ trades: updatedTrades, filteredTrades: updatedTrades })
      },
      
      deleteTrade: (tradeId) => {
        const { trades } = get()
        const updatedTrades = trades.filter(trade => trade.id !== tradeId)
        set({ trades: updatedTrades, filteredTrades: updatedTrades })
      },
      
      setFilteredTrades: (filteredTrades) => set({ filteredTrades }),
      
      // Import actions
      addImportSession: (session) => {
        const { importSessions } = get()
        set({ importSessions: [session, ...importSessions] })
      },
      
      setImporting: (isImporting) => set({ isImporting }),
      setImportProgress: (progress) => set({ importProgress: progress }),
      
      // Utility actions
      clearAllTrades: () => set({ trades: [], filteredTrades: [] }),
      
      getTradesBySymbol: (symbol) => {
        const { trades } = get()
        return trades.filter(trade => trade.symbol === symbol)
      },
      
      getTotalPnL: () => {
        const { trades } = get()
        return trades.reduce((total, trade) => total + (trade.pnl || 0), 0)
      }
    }),
    {
      name: 'trades-storage',
      partialize: (state) => ({
        trades: state.trades,
        importSessions: state.importSessions
      })
    }
  )
)