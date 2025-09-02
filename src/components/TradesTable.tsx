import { useState } from "react";
import { MoreHorizontal, Settings, Download, Filter, ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Trade, TradeFilters } from "@/types/trade";
import { sampleTrades } from "@/data/sampleTrades";
import { cn } from "@/lib/utils";

const viewModes = [
  { value: "table", label: "Table" },
  { value: "charts-large", label: "Charts (large)" },
  { value: "charts-small", label: "Charts (small)" },
  { value: "gross", label: "Gross" },
  { value: "net", label: "Net" },
];

export function TradesTable() {
  const [selectedTrades, setSelectedTrades] = useState<string[]>([]);
  const [filters, setFilters] = useState<TradeFilters>({});
  const [viewMode, setViewMode] = useState("table");
  const [showCustomFilters, setShowCustomFilters] = useState(false);

  const trades = sampleTrades; // In real app, this would come from props or context

  const handleTradeSelection = (tradeId: string, checked: boolean) => {
    if (checked) {
      setSelectedTrades([...selectedTrades, tradeId]);
    } else {
      setSelectedTrades(selectedTrades.filter(id => id !== tradeId));
    }
  };

  const formatPnL = (value: number) => {
    if (value === 0) return "$0.00";
    const formatted = value.toFixed(2);
    return value > 0 ? `$${formatted}` : `-$${Math.abs(value).toFixed(2)}`;
  };

  const getPnLClassName = (value: number) => {
    if (value === 0) return "text-neutral";
    return value > 0 ? "text-profit" : "text-loss";
  };

  const totalStats = trades.reduce(
    (acc, trade) => ({
      trades: acc.trades + 1,
      volume: acc.volume + trade.volume,
      executions: acc.executions + trade.executions,
      pnl: acc.pnl + trade.pnl,
    }),
    { trades: 0, volume: 0, executions: 0, pnl: 0 }
  );

  const averageStats = {
    volume: Math.round(totalStats.volume / totalStats.trades) || 0,
    executions: Math.round(totalStats.executions / totalStats.trades) || 0,
    pnl: totalStats.pnl / totalStats.trades || 0,
  };

  return (
    <div className="space-y-6">
      {/* Header with filters and controls */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-foreground">Trades</h1>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowCustomFilters(!showCustomFilters)}
            className="text-foreground"
          >
            Custom Filters
            <ChevronDown className="w-4 h-4 ml-1" />
          </Button>
        </div>

        {/* Filters Row */}
        <div className="flex items-center gap-4 p-4 bg-card rounded-lg border">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground">Symbol</label>
            <Input
              placeholder="Symbol"
              value={filters.symbol || ""}
              onChange={(e) => setFilters({ ...filters, symbol: e.target.value })}
              className="w-32"
            />
          </div>
          
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground">Tags</label>
            <Select>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground">Side</label>
            <Select>
              <SelectTrigger className="w-24">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="long">Long</SelectItem>
                <SelectItem value="short">Short</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground">Duration</label>
            <Select>
              <SelectTrigger className="w-24">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Input placeholder="From - To" className="w-40" />
          
          <Button variant="outline" size="sm">
            <Filter className="w-4 h-4 mr-2" />
            Advanced
          </Button>
          
          <Button variant="default" size="sm">
            ✓
          </Button>
        </div>

        {/* View Mode Tabs */}
        <div className="flex items-center justify-between">
          <div className="flex items-center bg-muted rounded-lg p-1">
            {viewModes.map((mode) => (
              <Button
                key={mode.value}
                variant={viewMode === mode.value ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode(mode.value)}
                className={cn(
                  "px-3 py-1.5 text-xs font-medium",
                  viewMode === mode.value && "bg-background shadow-sm"
                )}
              >
                {mode.label}
              </Button>
            ))}
          </div>
          
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm">
              <Settings className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm">
              <Download className="w-4 h-4 mr-2" />
              Download CSV
            </Button>
          </div>
        </div>
      </div>

      {/* Selection Actions */}
      {selectedTrades.length > 0 && (
        <div className="flex items-center gap-4 p-3 bg-muted rounded-lg">
          <span className="text-sm font-medium text-foreground">
            {selectedTrades.length} trade(s) selected
          </span>
          <Select>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Select action" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="delete">Delete</SelectItem>
              <SelectItem value="export">Export</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="default" size="sm">
            Submit
          </Button>
        </div>
      )}

      {/* Trades Table */}
      <div className="bg-card rounded-lg border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-border">
              <TableHead className="w-12">
                <Checkbox />
              </TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Symbol</TableHead>
              <TableHead>Volume</TableHead>
              <TableHead>Executions</TableHead>
              <TableHead>P&L</TableHead>
              <TableHead>Time</TableHead>
              <TableHead>Close Date</TableHead>
              <TableHead>Side</TableHead>
              <TableHead>Entry Price</TableHead>
              <TableHead>Exit Price</TableHead>
              <TableHead className="w-12"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {trades.map((trade) => (
              <TableRow key={trade.id} className="border-border">
                <TableCell>
                  <Checkbox
                    checked={selectedTrades.includes(trade.id)}
                    onCheckedChange={(checked) => 
                      handleTradeSelection(trade.id, checked as boolean)
                    }
                  />
                </TableCell>
                <TableCell className="font-medium">{trade.date}</TableCell>
                <TableCell>{trade.symbol}</TableCell>
                <TableCell>{trade.volume || "-"}</TableCell>
                <TableCell>{trade.executions || "-"}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {trade.status === "open" && (
                      <Badge variant="outline" className="text-xs">
                        open
                      </Badge>
                    )}
                    <span className={getPnLClassName(trade.pnl)}>
                      {formatPnL(trade.pnl)}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground">{trade.time}</TableCell>
                <TableCell className="text-muted-foreground">
                  {trade.closeDate || "-"}
                </TableCell>
                <TableCell>
                  <Badge 
                    variant="outline" 
                    className={cn(
                      "text-xs",
                      trade.side === "Long" ? "text-profit border-profit" : "text-loss border-loss"
                    )}
                  >
                    {trade.side}
                  </Badge>
                </TableCell>
                <TableCell>${trade.entryPrice?.toFixed(3) || "-"}</TableCell>
                <TableCell>${trade.exitPrice?.toFixed(3) || "-"}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreHorizontal className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem>View Details</DropdownMenuItem>
                      <DropdownMenuItem>Edit Trade</DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive">Delete</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {/* Summary Footer */}
        <div className="border-t border-border bg-muted/30">
          <div className="p-4 space-y-2">
            <div className="flex items-center justify-between text-sm font-medium">
              <span className="text-foreground">TOTAL:</span>
              <div className="flex items-center gap-8">
                <span>{totalStats.trades} trades</span>
                <span>{totalStats.volume}</span>
                <span>{totalStats.executions}</span>
                <span className={getPnLClassName(totalStats.pnl)}>
                  {formatPnL(totalStats.pnl)}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">AVERAGE:</span>
              <div className="flex items-center gap-8 text-muted-foreground">
                <span>{averageStats.volume}</span>
                <span>{averageStats.executions}</span>
                <span className={getPnLClassName(averageStats.pnl)}>
                  {formatPnL(averageStats.pnl)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>Show Records: 30</span>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" disabled>Previous</Button>
          <Button variant="outline" size="sm" disabled>Next</Button>
        </div>
      </div>
    </div>
  );
}