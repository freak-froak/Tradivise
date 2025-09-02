import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTradesStore } from '@/store/tradesStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, ArrowRight, Calendar, Clock, DollarSign, TrendingUp, TrendingDown, Share, ChevronLeft, ChevronRight } from 'lucide-react';

const TradeDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { trades, updateTrade } = useTradesStore();
  const [notes, setNotes] = useState('');
  
  const trade = trades.find(t => t.id === id);
  const currentIndex = trades.findIndex(t => t.id === id);
  const symbolTrades = trades.filter(t => t.symbol === trade?.symbol);
  
  const previousTrade = currentIndex > 0 ? trades[currentIndex - 1] : null;
  const nextTrade = currentIndex < trades.length - 1 ? trades[currentIndex + 1] : null;
  
  if (!trade) {
    return (
      <div className="p-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => navigate('/trades')}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Trades
            </Button>
          </div>
          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <h2 className="text-xl font-semibold text-foreground mb-2">Trade Not Found</h2>
                <p className="text-muted-foreground">The trade you're looking for doesn't exist.</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const isProfitable = trade.pnl > 0;
  const isLoss = trade.pnl < 0;
  const currentPosition = trade.position || 0;

  const handleSaveNotes = () => {
    updateTrade(trade.id, { notes });
  };

  const navigateToTrade = (tradeId: string) => {
    navigate(`/trades/${tradeId}`);
  };

  return (
    <div className="p-6 bg-background min-h-screen">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => navigate('/trades')}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Trades
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-foreground">{trade.symbol} Trade Detail</h1>
              <p className="text-muted-foreground">Trade ID: {trade.id}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => previousTrade && navigateToTrade(previousTrade.id)}
              disabled={!previousTrade}
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Previous Trade
            </Button>
            <Button
              variant="outline" 
              size="sm"
              onClick={() => nextTrade && navigateToTrade(nextTrade.id)}
              disabled={!nextTrade}
            >
              Next Trade
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
            <Button variant="outline" size="sm">
              <Share className="h-4 w-4 mr-2" />
              Share
            </Button>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Left Column - Main Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Trade Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Trade Overview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Symbol</p>
                    <p className="font-semibold text-foreground">{trade.symbol}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Side</p>
                    <Badge 
                      variant={trade.side === 'Long' ? 'default' : 'secondary'}
                      className={
                        trade.side === 'Long' 
                          ? 'bg-profit/20 text-profit border-profit/30' 
                          : 'bg-loss/20 text-loss border-loss/30'
                      }
                    >
                      {trade.side}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Status</p>
                    <Badge 
                      variant={trade.status === 'open' ? 'outline' : 'default'}
                      className={trade.status === 'open' ? 'border-primary text-primary' : ''}
                    >
                      {trade.status}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Volume</p>
                    <p className="font-semibold text-foreground">{trade.volume.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Position</p>
                    <p className="font-semibold text-foreground">{currentPosition}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Duration</p>
                    <p className="font-semibold text-foreground">{trade.duration || '-'}</p>
                  </div>
                  {trade.multiplier && (
                    <div>
                      <p className="text-sm text-muted-foreground">Multiplier</p>
                      <p className="font-semibold text-foreground">{trade.multiplier}</p>
                    </div>
                  )}
                  {trade.strike && (
                    <div>
                      <p className="text-sm text-muted-foreground">Strike</p>
                      <p className="font-semibold text-foreground">${trade.strike}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Price Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Price Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Entry Price</p>
                    <p className="font-semibold text-foreground">${trade.entryPrice.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Exit Price</p>
                    <p className="font-semibold text-foreground">
                      {trade.exitPrice ? `$${trade.exitPrice.toFixed(2)}` : '-'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Price Change</p>
                    <p className={`font-semibold ${
                      trade.exitPrice && trade.exitPrice > trade.entryPrice 
                        ? 'text-profit' 
                        : trade.exitPrice && trade.exitPrice < trade.entryPrice 
                        ? 'text-loss' 
                        : 'text-muted-foreground'
                    }`}>
                      {trade.exitPrice 
                        ? `${trade.exitPrice > trade.entryPrice ? '+' : ''}${(trade.exitPrice - trade.entryPrice).toFixed(2)}`
                        : '-'
                      }
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Timing Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Timing Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Entry Date</p>
                    <p className="font-semibold text-foreground">{trade.date}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Entry Time</p>
                    <p className="font-semibold text-foreground">{trade.time}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Close Date</p>
                    <p className="font-semibold text-foreground">
                      {trade.closeDate || '-'}
                    </p>
                  </div>
                  {trade.closeTime && (
                    <div>
                      <p className="text-sm text-muted-foreground">Close Time</p>
                      <p className="font-semibold text-foreground">{trade.closeTime}</p>
                    </div>
                  )}
                  {trade.expiry && (
                    <div>
                      <p className="text-sm text-muted-foreground">Expiry</p>
                      <p className="font-semibold text-foreground">{trade.expiry}</p>
                    </div>
                  )}
                  {trade.putCall && (
                    <div>
                      <p className="text-sm text-muted-foreground">Put/Call</p>
                      <p className="font-semibold text-foreground">{trade.putCall === 'P' ? 'Put' : 'Call'}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - P&L and Stats */}
          <div className="space-y-6">
            {/* P&L Card */}
            <Card className={`border-2 ${
              isProfitable ? 'border-profit/30 bg-profit/5' : 
              isLoss ? 'border-loss/30 bg-loss/5' : 
              'border-muted'
            }`}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {isProfitable ? (
                    <TrendingUp className="h-5 w-5 text-profit" />
                  ) : isLoss ? (
                    <TrendingDown className="h-5 w-5 text-loss" />
                  ) : (
                    <DollarSign className="h-5 w-5" />
                  )}
                  P&L
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center">
                  <p className={`text-3xl font-bold ${
                    isProfitable ? 'text-profit' : 
                    isLoss ? 'text-loss' : 
                    'text-muted-foreground'
                  }`}>
                    {trade.pnl >= 0 ? '+' : ''}${trade.pnl.toFixed(2)}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {trade.exitPrice && trade.entryPrice 
                      ? `${(((trade.exitPrice - trade.entryPrice) / trade.entryPrice) * 100).toFixed(2)}%`
                      : 'Return N/A'
                    }
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Trade Stats */}
            <Card>
              <CardHeader>
                <CardTitle>Trade Statistics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Executions</span>
                  <span className="font-semibold">{trade.executions}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Volume</span>
                  <span className="font-semibold">{trade.volume.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Avg Price</span>
                  <span className="font-semibold">${trade.entryPrice.toFixed(2)}</span>
                </div>
                {trade.exitPrice && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Exit Avg</span>
                    <span className="font-semibold">${trade.exitPrice.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Fees</span>
                  <span className="font-semibold">${(trade.commission || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Position</span>
                  <span className="font-semibold">{currentPosition}</span>
                </div>
              </CardContent>
            </Card>

            {/* Notes */}
            <Card>
              <CardHeader>
                <CardTitle>Notes</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  placeholder="Click here to start typing your notes..."
                  value={notes || trade.notes || ''}
                  onChange={(e) => setNotes(e.target.value)}
                  className="min-h-[100px] resize-none"
                />
                <Button 
                  onClick={handleSaveNotes}
                  size="sm"
                  className="w-full"
                >
                  Save Notes
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Symbol Trades Table */}
        <Card>
          <CardHeader>
            <CardTitle>All {trade.symbol} Trades</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3">Date</th>
                    <th className="text-left p-3">Time</th>
                    <th className="text-left p-3">Side</th>
                    <th className="text-left p-3">Volume</th>
                    <th className="text-left p-3">Entry Price</th>
                    <th className="text-left p-3">Exit Price</th>
                    <th className="text-left p-3">P&L</th>
                    <th className="text-left p-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {symbolTrades.map((symTrade) => (
                    <tr 
                      key={symTrade.id} 
                      className={`border-b hover:bg-muted/50 cursor-pointer ${
                        symTrade.id === trade.id ? 'bg-primary/10' : ''
                      }`}
                      onClick={() => navigateToTrade(symTrade.id)}
                    >
                      <td className="p-3">{symTrade.date}</td>
                      <td className="p-3">{symTrade.time}</td>
                      <td className="p-3">
                        <Badge variant={symTrade.side === 'Long' ? 'default' : 'secondary'}>
                          {symTrade.side}
                        </Badge>
                      </td>
                      <td className="p-3">{symTrade.volume.toLocaleString()}</td>
                      <td className="p-3">${symTrade.entryPrice.toFixed(2)}</td>
                      <td className="p-3">{symTrade.exitPrice ? `$${symTrade.exitPrice.toFixed(2)}` : '-'}</td>
                      <td className={`p-3 ${
                        symTrade.pnl > 0 ? 'text-profit' : 
                        symTrade.pnl < 0 ? 'text-loss' : 
                        'text-muted-foreground'
                      }`}>
                        {symTrade.pnl >= 0 ? '+' : ''}${symTrade.pnl.toFixed(2)}
                      </td>
                      <td className="p-3">
                        <Badge variant={symTrade.status === 'open' ? 'outline' : 'default'}>
                          {symTrade.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Stats Report */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-sm text-muted-foreground">Shares Traded</p>
              <p className="text-2xl font-bold">{symbolTrades.reduce((sum, t) => sum + t.volume, 0).toLocaleString()}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-sm text-muted-foreground">Options Traded</p>
              <p className="text-2xl font-bold">{symbolTrades.filter(t => t.multiplier).length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-sm text-muted-foreground">Closed P&L</p>
              <p className={`text-2xl font-bold ${
                symbolTrades.filter(t => t.status === 'closed').reduce((sum, t) => sum + t.pnl, 0) >= 0 
                  ? 'text-profit' 
                  : 'text-loss'
              }`}>
                ${symbolTrades.filter(t => t.status === 'closed').reduce((sum, t) => sum + t.pnl, 0).toFixed(2)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-sm text-muted-foreground">Best Exit P&L</p>
              <p className="text-2xl font-bold text-profit">
                ${Math.max(...symbolTrades.map(t => t.pnl), 0).toFixed(2)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-sm text-muted-foreground">Position MFE</p>
              <p className="text-2xl font-bold">-</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-sm text-muted-foreground">Position MAE</p>
              <p className="text-2xl font-bold">-</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-sm text-muted-foreground">Price MFE</p>
              <p className="text-2xl font-bold">-</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-sm text-muted-foreground">Exit Efficiency</p>
              <p className="text-2xl font-bold">-</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default TradeDetail;