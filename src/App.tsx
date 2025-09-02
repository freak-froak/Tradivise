import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { TradingSidebar } from "@/components/TradingSidebar";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import Trades from "./pages/Trades";
import ImportTrades from "./pages/ImportTrades";
import TradeDetail from "./pages/TradeDetail";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <div className="dark">
        <BrowserRouter>
          <div className="flex h-screen w-full bg-background">
            <TradingSidebar />
            <main className="flex-1 overflow-auto">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/trades" element={<Trades />} />
                <Route path="/trades/:id" element={<TradeDetail />} />
                <Route path="/calendar" element={<div className="p-6"><h1 className="text-2xl font-bold text-foreground">Calendar</h1><p className="text-muted-foreground">Calendar view coming soon...</p></div>} />
                <Route path="/reports" element={<div className="p-6"><h1 className="text-2xl font-bold text-foreground">Reports</h1><p className="text-muted-foreground">Performance reports coming soon...</p></div>} />
                <Route path="/journal" element={<div className="p-6"><h1 className="text-2xl font-bold text-foreground">Journal</h1><p className="text-muted-foreground">Trading journal coming soon...</p></div>} />
                <Route path="/new-trade" element={<div className="p-6"><h1 className="text-2xl font-bold text-foreground">New Trade</h1><p className="text-muted-foreground">Add new trade coming soon...</p></div>} />
                <Route path="/import-trades" element={<ImportTrades />} />
                <Route path="/community" element={<div className="p-6"><h1 className="text-2xl font-bold text-foreground">Community</h1><p className="text-muted-foreground">Community features coming soon...</p></div>} />
                <Route path="/search" element={<div className="p-6"><h1 className="text-2xl font-bold text-foreground">Search</h1><p className="text-muted-foreground">Search functionality coming soon...</p></div>} />
                <Route path="/settings" element={<div className="p-6"><h1 className="text-2xl font-bold text-foreground">Settings</h1><p className="text-muted-foreground">User settings coming soon...</p></div>} />
                <Route path="/help" element={<div className="p-6"><h1 className="text-2xl font-bold text-foreground">Help</h1><p className="text-muted-foreground">Help documentation coming soon...</p></div>} />
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
          </div>
        </BrowserRouter>
      </div>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
