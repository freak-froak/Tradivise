import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Trade } from '@/types/trade';
import { useTradesStore } from '@/store/tradesStore';
import { DateRangePicker } from './DateRangePicker';
import DarkRangePicker from './DarkRangePicker';
import './AdvancedTradesTable.css';
import { useNavigate } from 'react-router-dom';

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
  closeTime: 80,
  side: 85,
  entryPrice: 110,
  exitPrice: 100,
  commission: 90,
  pnlPercent: 90,
  position: 90,
  duration: 100,
  notes: 120,
  tags: 100,
  multiplier: 90,
  strike: 90,
  expiry: 100,
  putCall: 80,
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
  'commission',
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
  closeTime: false,
  side: true,
  entryPrice: true,
  exitPrice: true,
  commission: false,
  pnlPercent: false,
  position: false,
  duration: false,
  notes: false,
  tags: false,
  multiplier: false,
  strike: false,
  expiry: false,
  putCall: false,
};

const COLUMN_DISPLAY_NAMES = {
  checkbox: '',
  date: 'Date',
  symbol: 'Symbol',
  volume: 'Volume',
  executions: 'Executions',
  pnl: 'P&L',
  time: 'Open Time',
  closeDate: 'Close Date',
  closeTime: 'Close Time',
  side: 'Side',
  entryPrice: 'Entry Price',
  exitPrice: 'Exit Price',
  commission: 'Fees',
  pnlPercent: 'P&L %',
  position: 'Position',
  duration: 'Duration',
  notes: 'Notes',
  tags: 'Tags',
  multiplier: 'Multiplier',
  strike: 'Strike',
  expiry: 'Expiry',
  putCall: 'Put/Call',
};

interface ColumnState {
  widths: Record<string, number>;
  order: string[];
  visibility: Record<string, boolean>;
}

export function AdvancedTradesTable() {
  const navigate = useNavigate();
  const { trades, deleteTrade } = useTradesStore();
  const [selectedRows, setSelectedRows] = useState<boolean[]>([]);
  const [selectedAction, setSelectedAction] = useState('');
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: 'asc' | 'desc';
  }>({ key: 'date', direction: 'desc' });
  
  // Column management state
  const [columnState, setColumnState] = useState<ColumnState>({
    widths: { ...DEFAULT_COLUMN_WIDTHS },
    order: [...DEFAULT_COLUMN_ORDER],
    visibility: { ...DEFAULT_COLUMN_VISIBILITY },
  });
  
  // UI state
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [hoveredColumn, setHoveredColumn] = useState<string | null>(null);
  
  // Resize state
  const [isResizing, setIsResizing] = useState(false);
  const [resizeColumn, setResizeColumn] = useState<string | null>(null);
  const [startX, setStartX] = useState(0);
  const [startWidth, setStartWidth] = useState(0);
  
  // Drag and drop state
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartIndex, setDragStartIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [draggedColumnName, setDraggedColumnName] = useState<string | null>(null);
  const [floatingContainer, setFloatingContainer] = useState<HTMLElement | null>(null);
  const [originalCellsHidden, setOriginalCellsHidden] = useState<any[]>([]);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [dragFixedTop, setDragFixedTop] = useState<number | null>(null);
  const [placeholderElement, setPlaceholderElement] = useState<HTMLElement | null>(null);

  const tableRef = useRef<HTMLTableElement>(null);
  const selectAllCheckboxRef = useRef<HTMLInputElement>(null);

  // Load saved state from localStorage
  useEffect(() => {
    const savedWidths = localStorage.getItem('columnWidths');
    const savedOrder = localStorage.getItem('columnOrder');
    const savedVisibility = localStorage.getItem('columnVisibility');
    
    setColumnState(prev => ({
      widths: savedWidths ? JSON.parse(savedWidths) : prev.widths,
      order: savedOrder ? JSON.parse(savedOrder) : prev.order,
      visibility: savedVisibility ? JSON.parse(savedVisibility) : prev.visibility,
    }));
  }, []);

  // Computed values - sorted trades
  const sortedTrades = useMemo(() => {
    return [...trades].sort((a, b) => {
      const aValue = a[sortConfig.key as keyof Trade] || '';
      const bValue = b[sortConfig.key as keyof Trade] || '';
      
      if (sortConfig.key === 'date') {
        const aDate = new Date(a.date + ' ' + (a.time || '00:00'));
        const bDate = new Date(b.date + ' ' + (b.time || '00:00'));
        return sortConfig.direction === 'asc' ? aDate.getTime() - bDate.getTime() : bDate.getTime() - aDate.getTime();
      }
      
      if (sortConfig.key === 'symbol') {
        const aStr = String(aValue).toLowerCase();
        const bStr = String(bValue).toLowerCase();
        return sortConfig.direction === 'asc' 
          ? aStr.localeCompare(bStr)
          : bStr.localeCompare(aStr);
      }
      
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortConfig.direction === 'asc' ? aValue - bValue : bValue - aValue;
      }
      
      const aStr = String(aValue).toLowerCase();
      const bStr = String(bValue).toLowerCase();
      return sortConfig.direction === 'asc' 
        ? aStr.localeCompare(bStr)
        : bStr.localeCompare(aStr);
    });
  }, [trades, sortConfig]);

  // Initialize selected rows when trades change
  useEffect(() => {
    setSelectedRows(new Array(sortedTrades.length).fill(false));
  }, [sortedTrades.length]);

  const orderedColumns = useMemo(() => {
    return columnState.order.filter(column => columnState.visibility[column]);
  }, [columnState.order, columnState.visibility]);

  const selectedCount = useMemo(() => {
    return selectedRows.filter(Boolean).length;
  }, [selectedRows]);

  const allSelected = useMemo(() => {
    return selectedCount === sortedTrades.length && sortedTrades.length > 0;
  }, [selectedCount, sortedTrades.length]);

  const someSelected = useMemo(() => {
    return selectedCount > 0 && selectedCount < sortedTrades.length;
  }, [selectedCount, sortedTrades.length]);

  // Update checkbox indeterminate state
  useEffect(() => {
    if (selectAllCheckboxRef.current) {
      selectAllCheckboxRef.current.indeterminate = someSelected && !allSelected;
    }
  }, [someSelected, allSelected]);

  // Statistics calculations
  const totalStats = useMemo(() => {
    return sortedTrades.reduce(
      (acc, trade) => ({
        trades: acc.trades + 1,
        volume: acc.volume + (trade.volume || 0),
        executions: acc.executions + (trade.executions || 0),
        pnl: acc.pnl + (trade.pnl || 0),
        commission: acc.commission + (trade.commission || 0),
      }),
      { trades: 0, volume: 0, executions: 0, pnl: 0, commission: 0 }
    );
  }, [sortedTrades]);

  const averageStats = useMemo(() => {
    const count = totalStats.trades || 1;
    return {
      trades: 1,
      volume: Math.round(totalStats.volume / count),
      executions: Math.round(totalStats.executions / count),
      pnl: totalStats.pnl / count,
      commission: totalStats.commission / count,
    };
  }, [totalStats]);

  // Row selection handlers
  const handleRowClick = useCallback((index: number, event: React.MouseEvent) => {
    // Only navigate if not clicking on checkbox
    if (!(event.target as HTMLElement).closest('.checkbox-wrapper')) {
      const trade = sortedTrades[index];
      if (trade) {
        navigate(`/trades/${trade.id}`);
      }
    }
  }, [sortedTrades, navigate]);

  const toggleRowSelection = useCallback((index: number) => {
    setSelectedRows(prev => {
      const newSelection = [...prev];
      newSelection[index] = !newSelection[index];
      return newSelection;
    });
  }, []);

  const handleSelectAll = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const checked = event.target.checked;
    setSelectedRows(new Array(sortedTrades.length).fill(checked));
  }, [sortedTrades.length]);

  // Sorting handlers
  const handleSort = useCallback((column: string) => {
    setSortConfig(prev => ({
      key: column,
      direction: prev.key === column && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  }, []);

  const getSortIcon = useCallback((column: string) => {
    if (sortConfig.key !== column) return '';
    return sortConfig.direction === 'asc' ? ' ↑' : ' ↓';
  }, [sortConfig]);

  // Column resize handlers
  const handleResizeStart = useCallback((column: string, event: React.MouseEvent) => {
    setIsResizing(true);
    setResizeColumn(column);
    setStartX(event.clientX);
    setStartWidth(columnState.widths[column]);
    event.preventDefault();
  }, [columnState.widths]);

  const handleResizeMove = useCallback((event: MouseEvent) => {
    if (!isResizing || !resizeColumn) return;

    const width = startWidth + (event.clientX - startX);
    const minWidth = 50;
    const maxWidth = 500;

    if (width >= minWidth && width <= maxWidth) {
      setColumnState(prev => {
        const newState = {
          ...prev,
          widths: { ...prev.widths, [resizeColumn]: width }
        };
        localStorage.setItem('columnWidths', JSON.stringify(newState.widths));
        return newState;
      });
    }
  }, [isResizing, resizeColumn, startWidth, startX]);

  const handleResizeEnd = useCallback(() => {
    setIsResizing(false);
    setResizeColumn(null);
  }, []);

  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleResizeMove);
      document.addEventListener('mouseup', handleResizeEnd);
      return () => {
        document.removeEventListener('mousemove', handleResizeMove);
        document.removeEventListener('mouseup', handleResizeEnd);
      };
    }
  }, [isResizing, handleResizeMove, handleResizeEnd]);

  // Drag and drop handlers
  const createPlaceholder = useCallback((columnIndex: number) => {
    const table = tableRef.current;
    if (!table) return;

    const headerCell = table.querySelectorAll('thead tr th')[columnIndex];
    if (!headerCell) return;

    const headerRect = headerCell.getBoundingClientRect();
    const bodyRows = table.querySelectorAll('tbody tr');
    const footRows = table.querySelectorAll('tfoot tr');

    let bodyHeight = 0;
    bodyRows.forEach((row) => {
      bodyHeight += row.getBoundingClientRect().height;
    });
    let footHeight = 0;
    footRows.forEach((row) => {
      footHeight += row.getBoundingClientRect().height;
    });

    const width = headerRect.width;
    const tableRect = table.getBoundingClientRect();

    const placeholder = document.createElement('div');
    placeholder.className = 'drag-placeholder';
    placeholder.style.position = 'absolute';
    placeholder.style.pointerEvents = 'none';
    placeholder.style.backgroundColor = 'hsl(var(--muted))';
    placeholder.style.opacity = '0.8';
    placeholder.style.boxShadow = 'inset 0 0 5px rgba(0, 0, 0, 0.75)';
    placeholder.style.transition = 'background-color 0.2s ease';
    placeholder.style.zIndex = '9999';
    placeholder.style.left = headerRect.left - tableRect.left + 'px';
    placeholder.style.top = '0px';
    placeholder.style.width = width + 'px';
    placeholder.style.height = headerRect.height + bodyHeight + footHeight + 'px';

    const container = table.closest('.trades-table-card') as HTMLElement;
    if (container) {
      container.style.position = 'relative';
      container.appendChild(placeholder);
    }

    setPlaceholderElement(placeholder);
  }, []);

  const updatePlaceholder = useCallback((columnIndex: number) => {
    if (!placeholderElement) return;
    const table = tableRef.current;
    if (!table) return;

    const headerCell = table.querySelectorAll('thead tr th')[columnIndex];
    if (!headerCell) return;

    const headerRect = headerCell.getBoundingClientRect();
    const tableRect = table.getBoundingClientRect();

    placeholderElement.style.left = headerRect.left - tableRect.left + 'px';
    placeholderElement.style.width = headerRect.width + 'px';
  }, [placeholderElement]);

  const removePlaceholder = useCallback(() => {
    if (placeholderElement) {
      if (placeholderElement.parentNode) {
        placeholderElement.parentNode.removeChild(placeholderElement);
      }
      setPlaceholderElement(null);
    }
  }, [placeholderElement]);

  const handleDragStart = useCallback((column: string, event: React.DragEvent) => {
    if (column === 'checkbox' || column === 'date') {
      event.preventDefault();
      return;
    }

    const grip = (event.target as HTMLElement).closest('.drag-handle');
    if (!grip) {
      event.preventDefault();
      return;
    }

    const dragStartIdx = columnState.order.indexOf(column);
    setDraggedColumnName(column);
    setDragStartIndex(dragStartIdx);
    setIsDragging(true);

    if (dragStartIdx !== -1) {
      createPlaceholder(dragStartIdx);
    }

    // Create floating visual
    const floating = document.createElement('div');
    floating.className = 'floating-column-container';
    floating.style.position = 'fixed';
    floating.style.zIndex = '10000';
    floating.style.pointerEvents = 'none';
    floating.style.opacity = '0.8';
    floating.style.background = 'hsl(var(--muted))';
    floating.style.border = '1px solid hsl(var(--border))';
    floating.style.borderRadius = '4px';
    floating.style.padding = '8px 12px';
    floating.style.color = 'hsl(var(--foreground))';
    floating.style.fontSize = '12px';
    floating.textContent = COLUMN_DISPLAY_NAMES[column as keyof typeof COLUMN_DISPLAY_NAMES];

    document.body.appendChild(floating);
    setFloatingContainer(floating);

    // Position floating element
    const rect = (grip as HTMLElement).getBoundingClientRect();
    floating.style.left = rect.left + 'px';
    floating.style.top = rect.top + 'px';

    // Add mouse move listener
    const updatePosition = (e: DragEvent) => {
      if (floating) {
        floating.style.left = e.clientX - 40 + 'px';
        floating.style.top = e.clientY - 20 + 'px';
      }
    };
    document.addEventListener('dragover', updatePosition);

    // Store cleanup function
    (floating as any)._cleanup = () => {
      document.removeEventListener('dragover', updatePosition);
    };

    // Prevent default drag image
    const img = document.createElement('canvas');
    img.width = 1;
    img.height = 1;
    event.dataTransfer.setDragImage(img, 0, 0);
  }, [columnState.order, createPlaceholder]);

  const handleDragOver = useCallback((column: string, event: React.DragEvent) => {
    event.preventDefault();
    
    if (column === 'checkbox' || column === 'date') {
      setDragOverIndex(null);
      return;
    }

    const overIndex = columnState.order.indexOf(column);
    setDragOverIndex(overIndex);

    if (placeholderElement && overIndex !== -1) {
      updatePlaceholder(overIndex);
    }

    // Auto-swap on drag over
    if (draggedColumnName) {
      const currentIndex = columnState.order.indexOf(draggedColumnName);
      if (currentIndex !== -1 && overIndex !== -1 && currentIndex !== overIndex) {
        const newOrder = [...columnState.order];
        const [moved] = newOrder.splice(currentIndex, 1);
        newOrder.splice(overIndex, 0, moved);
        
        setColumnState(prev => ({ ...prev, order: newOrder }));
        localStorage.setItem('columnOrder', JSON.stringify(newOrder));
        
        setDragStartIndex(overIndex);
      }
    }
  }, [columnState.order, draggedColumnName, placeholderElement, updatePlaceholder]);

  const handleDragLeave = useCallback(() => {
    setDragOverIndex(null);
  }, []);

  const handleDrop = useCallback((column: string, event: React.DragEvent) => {
    event.preventDefault();
    
    // Cleanup floating container
    if (floatingContainer) {
      if ((floatingContainer as any)._cleanup) {
        (floatingContainer as any)._cleanup();
      }
      document.body.removeChild(floatingContainer);
    }

    removePlaceholder();
    
    setDragOverIndex(null);
    setIsDragging(false);
    setDragStartIndex(null);
    setDraggedColumnName(null);
    setFloatingContainer(null);
  }, [floatingContainer, removePlaceholder]);

  const handleDragEnd = useCallback(() => {
    // Cleanup floating container
    if (floatingContainer) {
      if ((floatingContainer as any)._cleanup) {
        (floatingContainer as any)._cleanup();
      }
      document.body.removeChild(floatingContainer);
    }

    removePlaceholder();
    
    setIsDragging(false);
    setDragStartIndex(null);
    setDraggedColumnName(null);
    setDragOverIndex(null);
    setFloatingContainer(null);
  }, [floatingContainer, removePlaceholder]);

  // Settings handlers
  const toggleSettingsMenu = useCallback(() => {
    setShowSettingsMenu(prev => !prev);
  }, []);

  const closeSettingsMenu = useCallback(() => {
    setShowSettingsMenu(false);
  }, []);

  const resetToDefaultSizes = useCallback(() => {
    setColumnState(prev => {
      const newState = { ...prev, widths: { ...DEFAULT_COLUMN_WIDTHS } };
      localStorage.setItem('columnWidths', JSON.stringify(newState.widths));
      return newState;
    });
  }, []);

  const resetToDefaultLayout = useCallback(() => {
    const newState = {
      widths: { ...DEFAULT_COLUMN_WIDTHS },
      order: [...DEFAULT_COLUMN_ORDER],
      visibility: { ...DEFAULT_COLUMN_VISIBILITY },
    };
    setColumnState(newState);
    localStorage.setItem('columnWidths', JSON.stringify(newState.widths));
    localStorage.setItem('columnOrder', JSON.stringify(newState.order));
    localStorage.setItem('columnVisibility', JSON.stringify(newState.visibility));
  }, []);

  const toggleColumnVisibility = useCallback((column: string) => {
    setColumnState(prev => {
      const newState = {
        ...prev,
        visibility: { ...prev.visibility, [column]: !prev.visibility[column] }
      };
      localStorage.setItem('columnVisibility', JSON.stringify(newState.visibility));
      return newState;
    });
  }, []);

  // Bulk actions
  const submitBulkAction = useCallback(() => {
    if (!selectedAction) return;

    const selectedIndices = selectedRows
      .map((selected, index) => (selected ? index : -1))
      .filter(index => index !== -1);

    switch (selectedAction) {
      case 'deleteTrade':
        // Delete in reverse order to maintain indices
        selectedIndices.reverse().forEach(index => {
          const trade = sortedTrades[index];
          if (trade) {
            deleteTrade(trade.id);
          }
        });
        setSelectedRows(new Array(sortedTrades.length - selectedIndices.length).fill(false));
        break;
      case 'addTag':
        console.log('Adding tags to trades:', selectedIndices);
        break;
      case 'deleteTag':
        console.log('Deleting tags from trades:', selectedIndices);
        break;
    }

    setSelectedAction('');
  }, [selectedAction, selectedRows, sortedTrades, deleteTrade]);

  // Cell content renderer
  const renderCellContent = useCallback((column: string, trade: Trade, index: number) => {
    const formatValue = (value: any, defaultText = '-') => {
      if (value === null || value === undefined || value === '' || value === 'N/A') {
        return defaultText;
      }
      return value;
    };

    switch (column) {
      case 'checkbox':
        return (
          <label className="checkbox-wrapper" onClick={(e) => e.stopPropagation()}>
            <input
              type="checkbox"
              checked={selectedRows[index] || false}
              onChange={() => toggleRowSelection(index)}
            />
            <span className="checkbox-custom"></span>
          </label>
        );
      case 'pnl':
        return (
          <div className="pnl-cell">
            {trade.status === 'open' && (
              <span className="open-badge">open</span>
            )}
            <span
              style={{
                color: trade.status === 'open' ? 'hsl(var(--muted-foreground))' :
                  trade.pnl > 0 ? 'hsl(var(--profit))' : 
                  trade.pnl < 0 ? 'hsl(var(--loss))' : 
                  'hsl(var(--muted-foreground))'
              }}
            >
              ${(trade.status === 'open' ? 0 : trade.pnl).toFixed(2)}
            </span>
          </div>
        );
      case 'side':
        return (
          <div
            className={`side-indicator ${
              trade.side === 'Long' ? 'side-buy' : 'side-sell'
            }`}
          >
            {trade.side}
          </div>
        );
      case 'date':
        return trade.date;
      case 'symbol':
        return trade.symbol;
      case 'volume':
        return trade.volume.toLocaleString();
      case 'executions':
        return trade.executions;
      case 'time':
        return trade.time;
      case 'closeDate':
        return formatValue(trade.closeDate);
      case 'closeTime':
        return formatValue(trade.closeTime);
      case 'entryPrice':
        return `$${trade.entryPrice.toFixed(2)}`;
      case 'exitPrice':
        return trade.exitPrice ? `$${trade.exitPrice.toFixed(2)}` : '-';
      case 'commission':
        return trade.commission ? `$${trade.commission.toFixed(2)}` : '-';
      case 'pnlPercent':
        if (trade.status === 'open' || !trade.exitPrice) return '-';
        const percent = ((trade.exitPrice - trade.entryPrice) / trade.entryPrice) * 100;
        return `${percent >= 0 ? '+' : ''}${percent.toFixed(2)}%`;
      case 'position':
        return formatValue(trade.position);
      case 'duration':
        return formatValue(trade.duration);
      case 'notes':
        return formatValue(trade.notes);
      case 'tags':
        return formatValue(trade.tags?.join(', '));
      case 'multiplier':
        return formatValue(trade.multiplier);
      case 'strike':
        return formatValue(trade.strike);
      case 'expiry':
        return formatValue(trade.expiry);
      case 'putCall':
        return formatValue(trade.putCall);
      default:
        return '';
    }
  }, [selectedRows, toggleRowSelection]);

  return (
    <div className="trades-page">
      {/* Filters Section */}
      <div className="filters-section">
        <div className="filters-row">
          <div className="filters-left">
            <div className="filter-item">
              <label>Symbol</label>
              <select className="filter-select">
                <option>Symbol</option>
              </select>
            </div>
            <div className="filter-item">
              <label>Tags</label>
              <select className="filter-select">
                <option>Select</option>
              </select>
            </div>
            <div className="filter-item">
              <label>Side</label>
              <select className="filter-select">
                <option>All</option>
              </select>
            </div>
            <div className="filter-item">
              <label>Duration</label>
              <select className="filter-select">
                <option>All</option>
              </select>
            </div>
          </div>
          <div className="filters-right">
            <div className="filter-item">
              <DarkRangePicker onChange={() => {}} />
            </div>
            <div className="filter-actions">
              <button className="advanced-btn">⚙️ Advanced</button>
              <button className="reset-btn">🗑️</button>
              <button className="submit-btn">✓</button>
            </div>
          </div>
        </div>
      </div>

      {/* Outer Card Wrapper */}
      <div className="outer-card">
        {/* Table Controls Row */}
        <div className="table-controls-row">
          <h2 className="table-title">Trades</h2>
          <div className="table-controls">
            {/* First card: Table/Charts buttons */}
            <div className="control-card">
              <button className="control-btn active">Table</button>
              <button className="control-btn">Charts (large)</button>
              <button className="control-btn">Charts (small)</button>
            </div>

            {/* Second card: Gross/Net buttons */}
            <div className="control-card">
              <button className="control-btn">Gross</button>
              <button className="control-btn active">Net</button>
            </div>

            {/* Third card: Gear button */}
            <div className="control-card">
              <div className="settings-container">
                <button className="gear-btn" onClick={toggleSettingsMenu}>⚙️</button>
                {showSettingsMenu && (
                  <div className="settings-menu">
                    <div className="settings-header">
                      <h3 className="settings-title">Customize Columns</h3>
                      <button className="close-btn" onClick={closeSettingsMenu}>×</button>
                    </div>
                    <div className="settings-subtitle">
                      Choose the columns to display in the Trades View:
                    </div>
                    <div className="columns-list">
                      {Object.entries(COLUMN_DISPLAY_NAMES).map(([column, displayName]) => (
                        column !== 'checkbox' && (
                          <div key={column} className="column-item">
                            <input
                              type="checkbox"
                              id={`col-${column}`}
                              checked={columnState.visibility[column]}
                              onChange={() => toggleColumnVisibility(column)}
                            />
                            <label htmlFor={`col-${column}`}>{displayName || column}</label>
                          </div>
                        )
                      ))}
                    </div>
                    <div className="settings-footer">
                      <button onClick={resetToDefaultSizes} className="menu-item reset-btn">
                        Reset column sizes
                      </button>
                      <button onClick={resetToDefaultLayout} className="menu-item reset-btn">
                        Reset to default layout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Table Card */}
        <div className="trades-table-card">
          <table ref={tableRef} className="trades-table">
            <thead>
              <tr>
                {orderedColumns.map((column) => (
                  <th
                    key={column}
                    className={`${column}-col ${
                      column !== 'checkbox' && column !== 'date' ? 'draggable-column' : ''
                    } ${isDragging && dragStartIndex === columnState.order.indexOf(column) ? 'dragging' : ''} ${dragOverIndex === columnState.order.indexOf(column) ? 'drag-over' : ''}`}
                    style={{ width: `${columnState.widths[column]}px` }}
                    data-col={column}
                    onMouseEnter={() => setHoveredColumn(column)}
                    onMouseLeave={() => setHoveredColumn(null)}
                    onDragOver={(e) => handleDragOver(column, e)}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(column, e)}
                  >
                    <div className="column-header">
                      {column === 'checkbox' ? (
                        <label className="checkbox-wrapper">
                          <input
                            type="checkbox"
                            onChange={handleSelectAll}
                            checked={allSelected}
                            ref={selectAllCheckboxRef}
                          />
                          <span className="checkbox-custom"></span>
                        </label>
                      ) : (
                        <div className="header-content">
                          {column !== 'date' && (
                            <span
                              className={`drag-handle ${hoveredColumn === column ? 'visible' : ''}`}
                              draggable="true"
                              onDragStart={(e) => handleDragStart(column, e)}
                              onDragEnd={handleDragEnd}
                            ></span>
                          )}
                          <span 
                            className="column-text"
                            onClick={() => handleSort(column)}
                            style={{ cursor: 'pointer' }}
                          >
                            {COLUMN_DISPLAY_NAMES[column as keyof typeof COLUMN_DISPLAY_NAMES]}{getSortIcon(column)}
                          </span>
                        </div>
                      )}
                      <div
                        className="resize-handle"
                        onMouseDown={(e) => handleResizeStart(column, e)}
                      />
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {selectedCount > 0 && (
                <tr>
                  <td colSpan={orderedColumns.length}>
                    <div className="selection-action-bar">
                      <div className="selection-info">{selectedCount} trade(s) selected</div>
                      <div className="selection-actions">
                        <select 
                          className="action-select" 
                          value={selectedAction}
                          onChange={(e) => setSelectedAction(e.target.value)}
                        >
                          <option value="" disabled>Select action</option>
                          <option value="addTag">Add tag</option>
                          <option value="deleteTag">Delete tag</option>
                          <option value="deleteTrade">Delete trade</option>
                        </select>
                        <button className="submit-action-btn" onClick={submitBulkAction}>
                          Submit
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
              
              {sortedTrades.map((trade, index) => (
                <tr 
                  key={trade.id} 
                  className={selectedRows[index] ? 'selected' : ''}
                  onClick={(e) => handleRowClick(index, e)}
                >
                  {orderedColumns.map((column) => (
                    <td key={column} className={column === 'checkbox' ? 'checkbox-cell' : ''}>
                      {renderCellContent(column, trade, index)}
                    </td>
                  ))}
                </tr>
              ))}
              
              {sortedTrades.length === 0 && (
                <tr>
                  <td colSpan={orderedColumns.length} className="empty-state">
                    <div className="empty-state-content">
                      No trades available. Import trades to view them here.
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                {orderedColumns.map((column) => (
                  <td key={column}>
                    {column === 'checkbox' ? '' :
                     column === 'date' ? 'TOTAL:' :
                     column === 'symbol' ? `${totalStats.trades} trades` :
                     column === 'volume' ? totalStats.volume.toLocaleString() :
                     column === 'executions' ? totalStats.executions :
                     column === 'pnl' ? (
                        <span style={{ color: totalStats.pnl > 0 ? 'hsl(var(--profit))' : totalStats.pnl < 0 ? 'hsl(var(--loss))' : 'hsl(var(--muted-foreground))' }}>
                          ${totalStats.pnl.toFixed(2)}
                        </span>
                      ) : column === 'commission' ? (
                        <span style={{ color: 'hsl(var(--muted-foreground))' }}>
                          ${totalStats.commission.toFixed(2)}
                        </span>
                      ) : ''}
                  </td>
                ))}
              </tr>
              <tr>
                {orderedColumns.map((column) => (
                  <td key={column}>
                    {column === 'checkbox' ? '' :
                     column === 'date' ? 'AVERAGE:' :
                     column === 'symbol' ? `${averageStats.trades} trades` :
                     column === 'volume' ? averageStats.volume.toLocaleString() :
                     column === 'executions' ? averageStats.executions :
                     column === 'pnl' ? (
                        <span style={{ color: averageStats.pnl > 0 ? 'hsl(var(--profit))' : averageStats.pnl < 0 ? 'hsl(var(--loss))' : 'hsl(var(--muted-foreground))' }}>
                          ${averageStats.pnl.toFixed(2)}
                        </span>
                      ) : column === 'commission' ? (
                        <span style={{ color: 'hsl(var(--muted-foreground))' }}>
                          ${averageStats.commission.toFixed(2)}
                        </span>
                      ) : ''}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
          {/* Table Footer */}
          <div className="table-footer">
            <button className="csv-btn">⬇️ Download CSV</button>
          </div>
        </div>
      </div>

      {/* Records Control */}
      <div className="records-control-wrapper">
        <div className="records-control">
          <label>Show Records:</label>
          <select>
            <option>10</option>
            <option>30</option>
            <option>50</option>
          </select>
        </div>
      </div>
    </div>
  );
}