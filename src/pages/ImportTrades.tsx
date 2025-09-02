import React, { useState, useCallback, useRef } from 'react';
import { useTradesStore } from '@/store/tradesStore';
import { parseCSV, parseTLG, calculateFileHash, createImportSession } from '@/utils/importParser';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ArrowLeft, Upload, FileText, Copy } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const ImportTrades: React.FC = () => {
  const navigate = useNavigate();
  const { addTrades, addImportSession, setImporting, setImportProgress, isImporting, importProgress } = useTradesStore();
  
  const [selectedBroker, setSelectedBroker] = useState('Interactive Brokers');
  const [accountTag, setAccountTag] = useState('Default');
  const [tags, setTags] = useState<string[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [pasteData, setPasteData] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle file upload
  const handleFileUpload = useCallback((files: FileList | null) => {
    if (!files) return;
    
    const fileArray = Array.from(files);
    setUploadedFiles(fileArray);
  }, []);

  // Handle drag and drop
  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files);
    }
  }, [handleFileUpload]);

  // Process files
  const processFiles = async (files: File[]) => {
    setImporting(true);
    setImportProgress(0);
    setErrors([]);

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      try {
        const text = await file.text();
        const fileHash = await calculateFileHash(file);
        const fileType = file.name.toLowerCase().endsWith('.csv') ? 'CSV' : 'TLG';
        
        let parsedData;
        if (fileType === 'CSV') {
          parsedData = parseCSV(text);
        } else {
          parsedData = parseTLG(text);
        }

        // Add trades to store
        addTrades(parsedData.trades);
        
        // Create import session
        const session = createImportSession(file.name, file.size, fileType, fileHash, parsedData);
        addImportSession(session);
        
        // Update progress
        setImportProgress(((i + 1) / files.length) * 100);
        
        if (parsedData.errors.length > 0) {
          setErrors(prev => [...prev, ...parsedData.errors]);
        }
        
      } catch (error) {
        setErrors(prev => [...prev, `Error processing ${file.name}: ${error instanceof Error ? error.message : 'Unknown error'}`]);
      }
    }

    setImporting(false);
    setUploadedFiles([]);
  };

  // Process paste data
  const processPasteData = async () => {
    if (!pasteData.trim()) {
      setErrors(['Please paste some data first']);
      return;
    }

    setImporting(true);
    setErrors([]);

    try {
      // Detect format and parse
      let parsedData;
      if (pasteData.includes('STK_TRD|') || pasteData.includes('OPT_TRD|')) {
        parsedData = parseTLG(pasteData);
      } else if (pasteData.includes(',')) {
        // Check if it looks like CSV data
        parsedData = parseCSV(pasteData);
      } else {
        throw new Error('Unrecognized data format. Please paste CSV or TLG data.');
      }

      if (parsedData.trades.length === 0 && parsedData.errors.length === 0) {
        throw new Error('No valid trades found in pasted data');
      }

      // Add trades to store
      addTrades(parsedData.trades);
      
      // Create import session for paste
      const session = createImportSession(
        'Pasted Data', 
        pasteData.length, 
        pasteData.includes('STK_TRD|') ? 'TLG' : 'CSV', 
        await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pasteData)).then(
          buffer => Array.from(new Uint8Array(buffer)).map(b => b.toString(16).padStart(2, '0')).join('')
        ), 
        parsedData
      );
      addImportSession(session);
      
      if (parsedData.errors.length > 0) {
        setErrors(parsedData.errors);
      } else {
        setPasteData('');
      }
      
    } catch (error) {
      setErrors([`Error processing pasted data: ${error instanceof Error ? error.message : 'Unknown error'}`]);
    }

    setImporting(false);
  };

  const handleImportTrades = async () => {
    if (uploadedFiles.length > 0) {
      await processFiles(uploadedFiles);
    } else if (pasteData.trim()) {
      await processPasteData();
    }
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/trades')}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-2xl font-bold text-foreground">Import trades</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Panel - Import Form */}
          <div className="lg:col-span-2">
            <Tabs defaultValue="standard-import" className="space-y-6">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="broker-sync">Broker Sync</TabsTrigger>
                <TabsTrigger value="standard-import">Standard Import</TabsTrigger>
              </TabsList>

              <TabsContent value="broker-sync" className="space-y-6">
                {/* Broker Selection */}
                <Card className="p-6">
                  <h3 className="text-lg font-semibold mb-4 text-foreground">Select broker / trading</h3>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm text-muted-foreground mb-2">Interactive Brokers</label>
                      <Select value={selectedBroker} onValueChange={setSelectedBroker}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select broker" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Interactive Brokers">Interactive Brokers</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="block text-sm text-muted-foreground mb-2">
                        Account Tag: (what's this?) 🔒
                      </label>
                      <Select value={accountTag} onValueChange={setAccountTag}>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Default">Default</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground mt-1">
                        ✓ Always require me to select a Trading Account
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm text-muted-foreground mb-2">Tags</label>
                      <Button variant="outline" size="sm" className="text-primary">
                        Add tags +
                      </Button>
                    </div>
                  </div>
                </Card>
              </TabsContent>

              <TabsContent value="standard-import" className="space-y-6">
                {/* File Upload Options */}
                <Card className="p-6">
                  <div className="space-y-6">
                    {/* Option 1: Import from File */}
                    <div>
                      <h3 className="text-lg font-semibold mb-4 text-foreground">Option 1: Import from a File</h3>
                      
                      <div
                        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                          dragActive 
                            ? 'border-primary bg-primary/5' 
                            : 'border-muted-foreground/30 hover:border-muted-foreground/50'
                        }`}
                        onDragEnter={handleDrag}
                        onDragLeave={handleDrag}
                        onDragOver={handleDrag}
                        onDrop={handleDrop}
                      >
                        <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                        <h4 className="text-lg font-medium mb-2 text-foreground">Upload file</h4>
                        <p className="text-muted-foreground mb-4">
                          Drag and drop the .csv file here or{' '}
                          <button 
                            className="text-primary underline"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            click to upload
                          </button>
                        </p>
                        <input
                          ref={fileInputRef}
                          type="file"
                          multiple
                          accept=".csv,.tlg"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e.target.files)}
                        />
                        {uploadedFiles.length > 0 && (
                          <div className="mt-4 space-y-2">
                            {uploadedFiles.map((file, index) => (
                              <div key={index} className="flex items-center justify-center gap-2 text-sm text-foreground">
                                <FileText className="h-4 w-4" />
                                {file.name} ({Math.round(file.size / 1024)}KB)
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Option 2: Paste Data */}
                    <div>
                      <h3 className="text-lg font-semibold mb-4 text-foreground">Option 2: Paste Data Here</h3>
                      <div className="space-y-4">
                        <Textarea
                          placeholder="Paste data"
                          value={pasteData}
                          onChange={(e) => setPasteData(e.target.value)}
                          className="min-h-[200px] font-mono text-sm"
                        />
                        {pasteData && (
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Copy className="h-4 w-4" />
                            {pasteData.split('\n').length} lines detected
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              </TabsContent>
            </Tabs>

            {/* Import Progress */}
            {isImporting && (
              <Card className="p-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-foreground">Importing trades...</span>
                    <span className="text-muted-foreground">{Math.round(importProgress)}%</span>
                  </div>
                  <Progress value={importProgress} className="w-full" />
                </div>
              </Card>
            )}

            {/* Errors */}
            {errors.length > 0 && (
              <Alert variant="destructive">
                <AlertDescription>
                  <div className="space-y-1">
                    <p className="font-medium">Import errors:</p>
                    {errors.slice(0, 5).map((error, index) => (
                      <p key={index} className="text-sm">• {error}</p>
                    ))}
                    {errors.length > 5 && (
                      <p className="text-sm">... and {errors.length - 5} more errors</p>
                    )}
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {/* Import Button */}
            <Button 
              onClick={handleImportTrades}
              disabled={isImporting || (!uploadedFiles.length && !pasteData.trim())}
              className="w-full bg-primary hover:bg-primary/90"
            >
              {isImporting ? 'Importing...' : 'Import trades'}
            </Button>
          </div>

          {/* Right Panel - Broker Info */}
          <div className="space-y-6">
            <Card className="p-6">
              <div className="flex items-center justify-center mb-4">
                <div className="w-16 h-16 bg-white rounded-lg flex items-center justify-center">
                  <div className="w-8 h-8 bg-red-500 rounded transform rotate-45"></div>
                </div>
              </div>
              
              <h3 className="text-lg font-semibold mb-2 text-foreground">Supported Asset Types:</h3>
              <div className="flex flex-wrap gap-2 mb-6">
                {['Stocks', 'Futures', 'Options', 'Forex'].map((type) => (
                  <span key={type} className="px-2 py-1 bg-muted rounded text-sm text-foreground">
                    {type}
                  </span>
                ))}
              </div>

              <div className="space-y-4 text-sm text-muted-foreground">
                <p><strong>To import data from Interactive Brokers, follow these steps:</strong></p>
                <ol className="space-y-2 list-decimal list-inside">
                  <li>Open your Interactive Brokers account web site, go to Reports, then click Statements.</li>
                  <li>If you have multiple IB accounts, the Account Selector opens. Search for and select an account.</li>
                  <li>In the "Run a Statement" panel, select Third-Party Downloads as the statement type.</li>
                  <li>Choose the TradeLog format from the Format drop-down.</li>
                  <li>Select the period and date using the drop-downs provided.</li>
                  <li>Click Run Statement to create the TradeLog report.</li>
                  <li>Download the .tlg file to your desktop (or anywhere else - just remember where you put it). Note - you do not need to open the file; just download it to your desktop.</li>
                  <li>Here on the import page, click "Choose file", choose the file you created above, and click "Upload".</li>
                </ol>
                <p className="mt-4">
                  <strong>NOTE:</strong> if you are importing forex transactions, there may be adjustments imported that you will need to remove. See{' '}
                  <span className="text-primary underline cursor-pointer">help article</span> for details.
                </p>
                <p className="mt-4">
                  <strong>Alternate import methods:</strong>
                </p>
                <p>
                  If you are using the IB simulator (TradeLog reports are not always available for the simulator), or you need the TradeLog reports sooner (the TradeLog reports are not available until late in the day), there are two other ways to import. You can use flex queries, or import from the TWS desktop. Please{' '}
                  <span className="text-primary underline cursor-pointer">contact us</span> for specific instructions.
                </p>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImportTrades;