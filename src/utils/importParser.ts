import { Trade } from '@/types/trade';
import { ImportSession } from '@/store/tradesStore';

export interface ParsedData {
  trades: Trade[]
  errors: string[]
  totalRecords: number
}

// Generate unique trade ID based on trade data
export const generateTradeId = (trade: Partial<Trade>): string => {
  const key = `${trade.symbol}-${trade.date}-${trade.time}-${trade.volume}-${trade.entryPrice}`;
  return btoa(key).replace(/[+/=]/g, '').substring(0, 16);
};

// Parse CSV data (Interactive Brokers format)
export const parseCSV = (csvData: string): ParsedData => {
  const lines = csvData.split('\n').filter(line => line.trim());
  const trades: Trade[] = [];
  const errors: string[] = [];
  
  if (lines.length < 2) {
    return { trades: [], errors: ['File appears to be empty or invalid'], totalRecords: 0 };
  }

  // Parse header - handle the complex double quotes
  const headerLine = lines[0];
  const rawHeaders = parseIBCSVLine(headerLine);
  const clean = (s: string) => s.replace(/^"+|"+$/g, '').replace(/""/g, '"').trim();
  const headers = rawHeaders.map(h => clean(h).toLowerCase());
  
  // Find required column indices with exact matching
  const symbolIndex = headers.findIndex(h => h === 'symbol');
  const dateTimeIndex = headers.findIndex(h => h === 'date/time');
  const tradeDateIndex = headers.findIndex(h => h === 'tradedate' || h === 'trade date');
  const buySellIndex = headers.findIndex(h => h === 'buy/sell');
  const quantityIndex = headers.findIndex(h => h === 'quantity');
  const priceIndex = headers.findIndex(h => h === 'price');
  const amountIndex = headers.findIndex(h => h === 'amount');
  const proceedsIndex = headers.findIndex(h => h === 'proceeds');
  const netCashIndex = headers.findIndex(h => h === 'netcash' || h === 'net cash');
  const commissionIndex = headers.findIndex(h => h === 'commission');
  const tradeIdIndex = headers.findIndex(h => h === 'tradeid' || h === 'trade id');

  if (symbolIndex === -1 || buySellIndex === -1 || quantityIndex === -1 || priceIndex === -1) {
    return { trades: [], errors: ['Required columns not found in CSV file'], totalRecords: 0 };
  }

  // Group trades by symbol and ID for proper pairing
  const tradeGroups = new Map<string, any[]>();

  // Process data lines
  for (let i = 1; i < lines.length; i++) {
    try {
      const line = lines[i].trim();
      if (!line) continue;

      const fields = parseIBCSVLine(line);
      
      if (fields.length < 10) {
        errors.push(`Line ${i + 1}: Insufficient data fields`);
        continue;
      }

      const symbol = fields[symbolIndex]?.trim() || '';
      const dateTimeStr = fields[dateTimeIndex]?.trim() || '';
      const tradeDateStr = fields[tradeDateIndex]?.trim() || '';
      const buySell = fields[buySellIndex]?.trim() || '';
      const quantity = parseFloat(fields[quantityIndex]?.trim() || '0');
      const price = parseFloat(fields[priceIndex]?.trim() || '0');
      const amount = parseFloat(fields[amountIndex]?.trim() || '0');
      const proceeds = parseFloat(fields[proceedsIndex]?.trim() || '0');
      const netCash = parseFloat(fields[netCashIndex]?.trim() || '0');
      const commission = parseFloat(fields[commissionIndex]?.trim() || '0');
      const tradeId = fields[tradeIdIndex]?.trim() || '';

      if (!symbol) {
        errors.push(`Line ${i + 1}: Missing symbol`);
        continue;
      }

      // Parse date and time - handle the ; separator and quotes
      let date = '';
      let time = '';
      
      if (dateTimeStr.includes(';')) {
        // Format: "20250725";"080406"
        const parts = dateTimeStr.split(';');
        const dateStr = parts[0]?.replace(/"/g, '').trim();
        const timeStr = parts[1]?.replace(/"/g, '').trim();
        date = formatDate(dateStr);
        time = formatTime(timeStr);
      } else if (tradeDateStr) {
        date = formatDate(tradeDateStr);
        time = '09:00';
      } else {
        date = formatDate(dateTimeStr);
        time = '09:00';
      }

      // Create execution record
      const execution = {
        tradeId,
        symbol,
        date,
        time,
        buySell: buySell.toUpperCase(),
        quantity: Math.abs(quantity),
        price: Math.abs(price),
        amount: Math.abs(amount),
        proceeds: Math.abs(proceeds),
        netCash,
        commission: Math.abs(commission),
        lineNumber: i + 1
      };

      // Group by symbol and trade ID for proper pairing
      const groupKey = `${symbol}-${tradeId || date}`;
      if (!tradeGroups.has(groupKey)) {
        tradeGroups.set(groupKey, []);
      }
      tradeGroups.get(groupKey)!.push(execution);

    } catch (error) {
      errors.push(`Line ${i + 1}: ${error instanceof Error ? error.message : 'Parse error'}`);
    }
  }

  // Process grouped trades to create paired trades
  for (const [symbol, executions] of tradeGroups) {
    // Sort by date and time
    executions.sort((a, b) => {
      const dateA = new Date(a.date + ' ' + a.time);
      const dateB = new Date(b.date + ' ' + b.time);
      return dateA.getTime() - dateB.getTime();
    });

    let openPositions: any[] = [];

    for (const execution of executions) {
      if (execution.buySell === 'BUY') {
        // This is an opening position
        openPositions.push(execution);
      } else if (execution.buySell === 'SELL') {
        // This is a closing position - match with oldest open position
        if (openPositions.length > 0) {
          const openExec = openPositions.shift()!;
          
          // Create a complete trade from open + close
          const totalPnL = execution.netCash + openExec.netCash;
          const totalCommission = execution.commission + openExec.commission;
          const netPnL = totalPnL - totalCommission;

          const trade: Trade = {
            id: openExec.tradeId || generateTradeId({ 
              symbol, 
              date: openExec.date, 
              time: openExec.time, 
              volume: openExec.quantity, 
              entryPrice: openExec.price 
            }),
            date: openExec.date,
            symbol,
            volume: openExec.quantity + execution.quantity, // Total volume = buy + sell
            executions: 2,
            pnl: netPnL,
            time: openExec.time,
            closeDate: execution.date,
            side: 'Long' as const,
            entryPrice: openExec.price,
            exitPrice: execution.price,
            status: 'closed' as const
          };

          trades.push(trade);
        } else {
          // Orphaned sell order - create as short position
          const netPnL = execution.netCash - execution.commission;
          
          const trade: Trade = {
            id: execution.tradeId || generateTradeId({ 
              symbol, 
              date: execution.date, 
              time: execution.time, 
              volume: execution.quantity, 
              entryPrice: execution.price 
            }),
            date: execution.date,
            symbol,
            volume: execution.quantity,
            executions: 1,
            pnl: netPnL,
            time: execution.time,
            side: 'Short' as const,
            entryPrice: execution.price,
            status: 'open' as const
          };

          trades.push(trade);
        }
      }
    }

    // Handle remaining open positions
    for (const openExec of openPositions) {
      const netPnL = openExec.netCash - openExec.commission;
      
      const trade: Trade = {
        id: openExec.tradeId || generateTradeId({ 
          symbol, 
          date: openExec.date, 
          time: openExec.time, 
          volume: openExec.quantity, 
          entryPrice: openExec.price 
        }),
        date: openExec.date,
        symbol,
        volume: openExec.quantity,
        executions: 1,
        pnl: netPnL,
        time: openExec.time,
        side: 'Long' as const,
        entryPrice: openExec.price,
        status: 'open' as const
      };

      trades.push(trade);
    }
  }

  return {
    trades,
    errors,
    totalRecords: lines.length - 1
  };
};

// Parse TLG format
export const parseTLG = (tlgData: string): ParsedData => {
  const lines = tlgData.split('\n').filter(line => line.trim());
  const trades: Trade[] = [];
  const errors: string[] = [];

  // Group executions by symbol to pair opens and closes
  const executionGroups = new Map<string, any[]>();

  for (let i = 0; i < lines.length; i++) {
    try {
      const line = lines[i].trim();
      if (!line || line.startsWith('STOCK_TRANSACTIONS') || line.startsWith('OPTION_TRANSACTIONS')) continue;

      const fields = line.split('|');
      
      if (fields.length < 16) {
        errors.push(`Line ${i + 1}: Insufficient TLG fields`);
        continue;
      }

      const [
        type, tradeId, symbol, description, exchange, action, openClose, 
        dateStr, timeStr, currency, quantityStr, multiplier, priceStr, 
        amountStr, commissionStr
      ] = fields;

      const quantity = Math.abs(parseFloat(quantityStr));
      const price = Math.abs(parseFloat(priceStr));
      const amount = parseFloat(amountStr);
      const commission = Math.abs(parseFloat(commissionStr));

      const date = formatDate(dateStr);
      const time = formatTime(timeStr);

      // Create execution record
      const execution = {
        tradeId,
        symbol,
        date,
        time,
        action,
        openClose,
        quantity,
        price,
        amount,
        commission,
        lineNumber: i + 1
      };

      // Group by symbol
      if (!executionGroups.has(symbol)) {
        executionGroups.set(symbol, []);
      }
      executionGroups.get(symbol)!.push(execution);

    } catch (error) {
      errors.push(`Line ${i + 1}: ${error instanceof Error ? error.message : 'TLG parse error'}`);
    }
  }

  // Process grouped executions to create paired trades
  for (const [symbol, executions] of executionGroups) {
    // Sort by date and time
    executions.sort((a, b) => {
      const dateA = new Date(a.date + ' ' + a.time);
      const dateB = new Date(b.date + ' ' + b.time);
      return dateA.getTime() - dateB.getTime();
    });

    let openPositions: any[] = [];

    for (const execution of executions) {
      if (execution.openClose === 'O') {
        // This is an opening position
        openPositions.push(execution);
      } else if (execution.openClose === 'C') {
        // This is a closing position - match with oldest open position
        if (openPositions.length > 0) {
          const openExec = openPositions.shift()!;
          
          // Calculate P&L: (exit_price - entry_price) * quantity - total_commission
          let pnl = 0;
          if (openExec.action.includes('BUY')) {
            // Long position: profit when selling higher
            pnl = (execution.price - openExec.price) * openExec.quantity - (openExec.commission + execution.commission);
          } else {
            // Short position: profit when buying back lower
            pnl = (openExec.price - execution.price) * openExec.quantity - (openExec.commission + execution.commission);
          }

          const side = openExec.action.includes('BUY') ? 'Long' : 'Short';

          const trade: Trade = {
            id: openExec.tradeId || generateTradeId({ 
              symbol, 
              date: openExec.date, 
              time: openExec.time, 
              volume: openExec.quantity, 
              entryPrice: openExec.price 
            }),
            date: openExec.date,
            symbol,
            volume: openExec.quantity + execution.quantity, // Total volume = buy + sell
            executions: 2,
            pnl,
            time: openExec.time,
            closeDate: execution.date,
            side: side as 'Long' | 'Short',
            entryPrice: openExec.price,
            exitPrice: execution.price,
            status: 'closed' as const
          };

          trades.push(trade);
        } else {
          // Orphaned close order - create as single execution trade
          const side = execution.action.includes('SELL') ? 'Short' : 'Long';
          const pnl = execution.amount - execution.commission;
          
          const trade: Trade = {
            id: execution.tradeId || generateTradeId({ 
              symbol, 
              date: execution.date, 
              time: execution.time, 
              volume: execution.quantity, 
              entryPrice: execution.price 
            }),
            date: execution.date,
            symbol,
            volume: execution.quantity,
            executions: 1,
            pnl,
            time: execution.time,
            side: side as 'Long' | 'Short',
            entryPrice: execution.price,
            status: 'open' as const
          };

          trades.push(trade);
        }
      }
    }

    // Handle remaining open positions
    for (const openExec of openPositions) {
      const side = openExec.action.includes('BUY') ? 'Long' : 'Short';
      const pnl = openExec.amount - openExec.commission;
      
      const trade: Trade = {
        id: openExec.tradeId || generateTradeId({ 
          symbol, 
          date: openExec.date, 
          time: openExec.time, 
          volume: openExec.quantity, 
          entryPrice: openExec.price 
        }),
        date: openExec.date,
        symbol,
        volume: openExec.quantity,
        executions: 1,
        pnl,
        time: openExec.time,
        side: side as 'Long' | 'Short',
        entryPrice: openExec.price,
        status: 'open' as const
      };

      trades.push(trade);
    }
  }

  return {
    trades,
    errors,
    totalRecords: lines.length
  };
};

// Helper function to parse CSV line with proper quote handling
function parseCSVLine(line: string): string[] {
  const fields: string[] = [];
  let field = '';
  let inQuotes = false;
  let i = 0;

  while (i < line.length) {
    const char = line[i];
    const nextChar = line[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        // Double quote escape
        field += '"';
        i += 2;
        continue;
      } else {
        // Toggle quote state
        inQuotes = !inQuotes;
        i++;
        continue;
      }
    }

    if (!inQuotes && char === ',') {
      fields.push(field);
      field = '';
      i++;
      continue;
    }

    field += char;
    i++;
  }

  fields.push(field); // Add last field
  return fields;
}

// Enhanced CSV parser specifically for Interactive Brokers format
function parseIBCSVLine(line: string): string[] {
  // Normalize Interactive Brokers CSV peculiarities where the entire row is wrapped
  // in a single pair of quotes and ends with semicolons (e.g., ...""";;;)
  let raw = line.trim();

  // Remove trailing semicolons commonly present at end of IB rows
  raw = raw.replace(/;+\s*$/g, '');

  // If the whole line is wrapped in a single outer quote, unwrap it
  if (raw.startsWith('"') && raw.endsWith('"')) {
    raw = raw.slice(1, -1);
  } else if (raw.startsWith('"') && !raw.includes('",')) {
    // Fallback: remove only the first quote if closing quote isn't last char
    raw = raw.slice(1);
  }

  // Unescape doubled quotes to single quotes
  raw = raw.replace(/""/g, '"');

  // Now parse as a regular CSV line (commas separate fields; semicolons can exist inside fields)
  return parseCSVLine(raw);
}


// Format date from YYYYMMDD to YYYY-MM-DD
function formatDate(dateStr: string): string {
  const cleaned = dateStr.replace(/[^0-9]/g, '');
  if (cleaned.length === 8) {
    return `${cleaned.substring(0, 4)}-${cleaned.substring(4, 6)}-${cleaned.substring(6, 8)}`;
  }
  return new Date().toISOString().split('T')[0];
}

// Format time from HHMMSS to HH:MM:SS or HH:MM
function formatTime(timeStr: string): string {
  const cleaned = timeStr.replace(/[^0-9]/g, '');
  if (cleaned.length >= 6) {
    return `${cleaned.substring(0, 2)}:${cleaned.substring(2, 4)}:${cleaned.substring(4, 6)}`;
  } else if (cleaned.length >= 4) {
    return `${cleaned.substring(0, 2)}:${cleaned.substring(2, 4)}`;
  }
  return '09:00';
}

// Calculate file hash for duplicate detection
export const calculateFileHash = async (file: File): Promise<string> => {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

// Create import session
export const createImportSession = (
  fileName: string,
  fileSize: number,
  fileType: string,
  fileHash: string,
  parsedData: ParsedData
): ImportSession => {
  return {
    id: crypto.randomUUID(),
    fileName,
    fileSize,
    fileType,
    fileHash,
    importDate: new Date().toISOString(),
    totalRecords: parsedData.totalRecords,
    importedRecords: parsedData.trades.length,
    skippedRecords: parsedData.totalRecords - parsedData.trades.length,
    corruptedRecords: parsedData.errors.length,
    errors: parsedData.errors
  };
};