import React, { useState, useEffect, useRef, useCallback } from "react";
import { 
  Plus, 
  Trash2, 
  Copy, 
  CheckCircle2, 
  AlertCircle, 
  Globe, 
  User, 
  Calendar, 
  ShieldCheck, 
  Settings, 
  FileText,
  Check,
  X,
  Minus,
  Image as ImageIcon,
  Download,
  ClipboardPaste
} from "lucide-react";
import { toPng } from "html-to-image";
import { UpdateReport, UpdateItem, TestItem, UpdateStatus } from "./types";

const INITIAL_REPORT: UpdateReport = {
  website: "example.com",
  date: new Date().toISOString().split('T')[0],
  operator: "Somchai",
  backup: "Completed",
  maintenanceMode: "Enabled",
  updates: [
    { id: "1", name: "WordPress", oldVersion: "6.3", newVersion: "6.4" },
    { id: "2", name: "Elementor", oldVersion: "3.18", newVersion: "3.19" },
    { id: "3", name: "WooCommerce", oldVersion: "8.1", newVersion: "8.3" },
    { id: "4", name: "Astra Theme", oldVersion: "4.5", newVersion: "4.6" },
  ],
  tests: [
    { id: "1", testCase: "Homepage", result: "OK" },
    { id: "2", testCase: "Login", result: "OK" },
    { id: "3", testCase: "Checkout", result: "OK" },
    { id: "4", testCase: "Contact Form", result: "OK" },
  ],
  issues: "None",
  status: UpdateStatus.COMPLETED,
};

export default function App() {
  const [report, setReport] = useState<UpdateReport>(INITIAL_REPORT);
  const [copySuccess, setCopySuccess] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState("");
  const previewRef = useRef<HTMLDivElement>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setReport(prev => ({ ...prev, [name]: value }));
  };

  const addUpdateItem = () => {
    const newItem: UpdateItem = { id: Date.now().toString(), name: "", oldVersion: "", newVersion: "" };
    setReport(prev => ({ ...prev, updates: [...prev.updates, newItem] }));
  };

  const removeUpdateItem = (id: string) => {
    setReport(prev => ({ ...prev, updates: prev.updates.filter(item => item.id !== id) }));
  };

  const updateUpdateItem = (id: string, field: keyof UpdateItem, value: string) => {
    setReport(prev => ({
      ...prev,
      updates: prev.updates.map(item => item.id === id ? { ...item, [field]: value } : item)
    }));
  };

  const addTestItem = () => {
    const newItem: TestItem = { id: Date.now().toString(), testCase: "", result: "OK" };
    setReport(prev => ({ ...prev, tests: [...prev.tests, newItem] }));
  };

  const removeTestItem = (id: string) => {
    setReport(prev => ({ ...prev, tests: prev.tests.filter(item => item.id !== id) }));
  };

  const updateTestItem = (id: string, field: keyof TestItem, value: string) => {
    setReport(prev => ({
      ...prev,
      tests: prev.tests.map(item => item.id === id ? { ...item, [field]: value } : item)
    }));
  };

  const handleImport = () => {
    const lines = importText.split('\n').map(l => l.trim()).filter(l => l);
    const newUpdates: UpdateItem[] = [];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // Check for WordPress multi-line format:
      // "You have version 2.4.20 installed. Update to 2.4.27."
      const wpMatch = line.match(/version\s+([\d\.]+)\s+installed\.\s*Update\s+to\s+([\d\.]+)/i);
      
      if (wpMatch) {
        const oldV = wpMatch[1];
        const newV = wpMatch[2];
        
        // The name should be the previous line
        let name = "Unknown Plugin";
        if (i > 0) {
          name = lines[i - 1];
        }
        
        newUpdates.push({
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          name: name,
          oldVersion: oldV,
          newVersion: newV
        });
        
        continue; // Skip single-line parsing for this line
      }

      // Skip noise lines that might accidentally match the single-line parser
      if (line.toLowerCase().startsWith('compatibility with')) continue;
      if (line.toLowerCase().includes('view version')) continue;

      // Fallback: Single-line format (e.g., "WordPress 6.3 -> 6.4")
      const versionRegex = /\b\d+(?:\.\d+)*\b/g;
      const matches = Array.from(line.matchAll(versionRegex)) as RegExpMatchArray[];
      
      if (matches.length >= 2) {
        const oldMatch = matches[matches.length - 2];
        const newMatch = matches[matches.length - 1];
        
        const oldV = oldMatch[0];
        const newV = newMatch[0];
        
        let name = line.substring(0, oldMatch.index as number).trim();
        name = name.replace(/(v|version|updated from|from|:|to|→|->|=>|-|\s)+$/i, '').trim();
        
        if (name && name.toLowerCase() !== 'update' && name.toLowerCase() !== 'version') {
          newUpdates.push({
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            name: name,
            oldVersion: oldV,
            newVersion: newV
          });
        }
      }
    }

    if (newUpdates.length > 0) {
      setReport(prev => ({ ...prev, updates: [...prev.updates, ...newUpdates] }));
      setImportText("");
      setShowImport(false);
    } else {
      alert("No valid updates found. Please ensure your text contains names and version numbers.");
    }
  };

  const generatePlainTextReport = () => {
    let text = `Website : ${report.website}\n`;
    text += `Date : ${report.date}\n`;
    text += `Operator : ${report.operator}\n`;
    text += `Backup : ${report.backup}\n`;
    text += `Maintenance Mode : ${report.maintenanceMode}\n\n`;
    
    text += `Updates\n`;
    report.updates.forEach(item => {
      text += `${item.name} ${item.oldVersion} → ${item.newVersion}\n`;
    });
    
    text += `\nPost Update Testing\n`;
    report.tests.forEach(item => {
      text += `${item.testCase} : ${item.result}\n`;
    });
    
    text += `\nIssues\n${report.issues}\n\n`;
    text += `Status\n${report.status}`;
    
    return text;
  };

  const copyToClipboard = async () => {
    const text = generatePlainTextReport();
    try {
      await navigator.clipboard.writeText(text);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      console.error("Failed to copy!", err);
    }
  };

  const exportAsImage = useCallback(async () => {
    if (previewRef.current === null) {
      return;
    }

    setIsExporting(true);
    try {
      const dataUrl = await toPng(previewRef.current, { 
        cacheBust: true,
        backgroundColor: '#f5f5f4', // matching stone-50
        style: {
          borderRadius: '0' // ensure no weird clipping on export
        }
      });
      const link = document.createElement('a');
      link.download = `update-report-${report.website}-${report.date}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Failed to export image!", err);
    } finally {
      setIsExporting(false);
    }
  }, [report.website, report.date]);

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 font-sans p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <header className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-stone-900 flex items-center gap-2">
              <ShieldCheck className="w-8 h-8 text-emerald-600" />
              Website Update Reporter
            </h1>
            <p className="text-stone-500 mt-1 italic">Generate professional maintenance reports in seconds.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button 
              onClick={copyToClipboard}
              className="flex items-center gap-2 bg-stone-200 text-stone-700 px-6 py-3 rounded-xl hover:bg-stone-300 transition-all shadow-sm active:scale-95 font-medium"
            >
              {copySuccess ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copySuccess ? "Copied!" : "Copy Text"}
            </button>
            <button 
              onClick={exportAsImage}
              disabled={isExporting}
              className="flex items-center gap-2 bg-stone-900 text-white px-6 py-3 rounded-xl hover:bg-stone-800 transition-all shadow-md active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              {isExporting ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <ImageIcon className="w-4 h-4" />
              )}
              {isExporting ? "Exporting..." : "Export Image"}
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Form Section */}
          <div className="space-y-6">
            <section className="bg-white p-6 rounded-2xl shadow-sm border border-stone-200">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 border-b border-stone-100 pb-2">
                <Settings className="w-5 h-5 text-stone-400" />
                General Information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-stone-400">Website URL</label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                    <input 
                      type="text" 
                      name="website"
                      value={report.website}
                      onChange={handleInputChange}
                      className="w-full pl-10 pr-4 py-2 bg-stone-50 border border-stone-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                      placeholder="example.com"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-stone-400">Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                    <input 
                      type="date" 
                      name="date"
                      value={report.date}
                      onChange={handleInputChange}
                      className="w-full pl-10 pr-4 py-2 bg-stone-50 border border-stone-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-stone-400">Operator</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                    <input 
                      type="text" 
                      name="operator"
                      value={report.operator}
                      onChange={handleInputChange}
                      className="w-full pl-10 pr-4 py-2 bg-stone-50 border border-stone-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                      placeholder="Operator Name"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-stone-400">Backup Status</label>
                  <select 
                    name="backup"
                    value={report.backup}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                  >
                    <option value="Completed">Completed</option>
                    <option value="Pending">Pending</option>
                    <option value="N/A">N/A</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-stone-400">Maintenance Mode</label>
                  <select 
                    name="maintenanceMode"
                    value={report.maintenanceMode}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                  >
                    <option value="Enabled">Enabled</option>
                    <option value="Disabled">Disabled</option>
                    <option value="N/A">N/A</option>
                  </select>
                </div>
              </div>
            </section>

            <section className="bg-white p-6 rounded-2xl shadow-sm border border-stone-200">
              <div className="flex items-center justify-between mb-4 border-b border-stone-100 pb-2">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <Plus className="w-5 h-5 text-stone-400" />
                  Updates
                </h2>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setShowImport(!showImport)}
                    className="text-xs font-bold uppercase tracking-wider text-stone-500 hover:text-stone-700 flex items-center gap-1"
                  >
                    <ClipboardPaste className="w-3 h-3" /> Import
                  </button>
                  <button 
                    onClick={addUpdateItem}
                    className="text-xs font-bold uppercase tracking-wider text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add Item
                  </button>
                </div>
              </div>

              {showImport && (
                <div className="mb-4 p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-3 animate-in fade-in slide-in-from-top-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-stone-500">Paste Update Log</label>
                  <textarea
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    placeholder="Example:&#10;WordPress 6.3 -> 6.4&#10;Elementor 3.18 to 3.19"
                    className="w-full px-3 py-2 bg-white border border-stone-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none resize-y min-h-[100px] text-sm"
                  />
                  <div className="flex justify-end gap-2">
                    <button 
                      onClick={() => setShowImport(false)}
                      className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-stone-500 hover:bg-stone-200 rounded-lg transition-colors"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={handleImport}
                      className="px-4 py-2 text-xs font-bold uppercase tracking-wider bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg transition-colors"
                    >
                      Process Import
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                {report.updates.map((item) => (
                  <div key={item.id} className="flex items-end gap-2 group">
                    <div className="flex-1 space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Item Name</label>
                      <input 
                        type="text" 
                        value={item.name}
                        onChange={(e) => updateUpdateItem(item.id, "name", e.target.value)}
                        className="w-full px-3 py-1.5 bg-stone-50 border border-stone-200 rounded focus:ring-2 focus:ring-emerald-500 outline-none"
                        placeholder="e.g. WordPress"
                      />
                    </div>
                    <div className="w-20 space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Old</label>
                      <input 
                        type="text" 
                        value={item.oldVersion}
                        onChange={(e) => updateUpdateItem(item.id, "oldVersion", e.target.value)}
                        className="w-full px-3 py-1.5 bg-stone-50 border border-stone-200 rounded focus:ring-2 focus:ring-emerald-500 outline-none"
                        placeholder="6.3"
                      />
                    </div>
                    <div className="w-20 space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-stone-400">New</label>
                      <input 
                        type="text" 
                        value={item.newVersion}
                        onChange={(e) => updateUpdateItem(item.id, "newVersion", e.target.value)}
                        className="w-full px-3 py-1.5 bg-stone-50 border border-stone-200 rounded focus:ring-2 focus:ring-emerald-500 outline-none"
                        placeholder="6.4"
                      />
                    </div>
                    <button 
                      onClick={() => removeUpdateItem(item.id)}
                      className="p-2 text-stone-300 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white p-6 rounded-2xl shadow-sm border border-stone-200">
              <div className="flex items-center justify-between mb-4 border-b border-stone-100 pb-2">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-stone-400" />
                  Post Update Testing
                </h2>
                <button 
                  onClick={addTestItem}
                  className="text-xs font-bold uppercase tracking-wider text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Add Test
                </button>
              </div>
              <div className="space-y-3">
                {report.tests.map((item) => (
                  <div key={item.id} className="flex items-end gap-2">
                    <div className="flex-1 space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Test Case</label>
                      <input 
                        type="text" 
                        value={item.testCase}
                        onChange={(e) => updateTestItem(item.id, "testCase", e.target.value)}
                        className="w-full px-3 py-1.5 bg-stone-50 border border-stone-200 rounded focus:ring-2 focus:ring-emerald-500 outline-none"
                        placeholder="e.g. Homepage"
                      />
                    </div>
                    <div className="w-28 space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Result</label>
                      <select 
                        value={item.result}
                        onChange={(e) => updateTestItem(item.id, "result", e.target.value as any)}
                        className="w-full px-3 py-1.5 bg-stone-50 border border-stone-200 rounded focus:ring-2 focus:ring-emerald-500 outline-none"
                      >
                        <option value="OK">OK</option>
                        <option value="FAILED">FAILED</option>
                        <option value="N/A">N/A</option>
                      </select>
                    </div>
                    <button 
                      onClick={() => removeTestItem(item.id)}
                      className="p-2 text-stone-300 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white p-6 rounded-2xl shadow-sm border border-stone-200">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 border-b border-stone-100 pb-2">
                <AlertCircle className="w-5 h-5 text-stone-400" />
                Issues & Final Status
              </h2>
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-stone-400">Issues Found</label>
                  <textarea 
                    name="issues"
                    value={report.issues}
                    onChange={handleInputChange}
                    rows={2}
                    className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all resize-none"
                    placeholder="Describe any issues encountered..."
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-stone-400">Final Status</label>
                  <select 
                    name="status"
                    value={report.status}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 bg-stone-50 border border-stone-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                  >
                    {Object.values(UpdateStatus).map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
            </section>
          </div>

          {/* Preview Section */}
          <div className="lg:sticky lg:top-8 h-fit">
            <div ref={previewRef} className="bg-white rounded-3xl shadow-xl overflow-hidden border border-stone-200">
              <div className="bg-stone-900 p-6 text-white flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-[0.2em] opacity-60">Update Report</h3>
                  <p className="text-xl font-serif italic">{report.website}</p>
                </div>
                <FileText className="w-8 h-8 opacity-20" />
              </div>
              
              <div className="p-8 space-y-8">
                <div className="grid grid-cols-2 gap-y-4 text-sm">
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-stone-400">Date</span>
                    <span className="font-medium">{report.date}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-stone-400">Operator</span>
                    <span className="font-medium">{report.operator}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-stone-400">Backup</span>
                    <span className={`font-bold ${report.backup === 'Completed' ? 'text-emerald-600' : 'text-amber-500'}`}>
                      {report.backup}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-stone-400">Maintenance</span>
                    <span className={`font-bold ${report.maintenanceMode === 'Enabled' ? 'text-emerald-600' : 'text-stone-400'}`}>
                      {report.maintenanceMode}
                    </span>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-stone-400 border-b border-stone-100 pb-1">Updates</h4>
                  <div className="space-y-2">
                    {report.updates.map((item) => (
                      <div key={item.id} className="flex items-center justify-between text-sm py-1 border-b border-stone-50 last:border-0">
                        <span className="font-medium text-stone-700">{item.name || "Unnamed Item"}</span>
                        <div className="flex items-center gap-2 text-stone-400">
                          <span className="font-mono text-xs">{item.oldVersion || "0.0"}</span>
                          <span className="text-stone-300">→</span>
                          <span className="font-mono text-xs font-bold text-stone-900">{item.newVersion || "0.0"}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-stone-400 border-b border-stone-100 pb-1">Post Update Testing</h4>
                  <div className="grid grid-cols-1 gap-2">
                    {report.tests.map((item) => (
                      <div key={item.id} className="flex items-center justify-between text-sm bg-stone-50 px-3 py-2 rounded-lg">
                        <span className="text-stone-600">{item.testCase || "Unnamed Test"}</span>
                        <span className={`flex items-center gap-1 font-bold text-xs ${
                          item.result === 'OK' ? 'text-emerald-600' : 
                          item.result === 'FAILED' ? 'text-red-600' : 'text-stone-400'
                        }`}>
                          {item.result === 'OK' && <Check className="w-3 h-3" />}
                          {item.result === 'FAILED' && <X className="w-3 h-3" />}
                          {item.result}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-stone-400">Issues</h4>
                  <p className="text-sm text-stone-600 italic bg-stone-50 p-3 rounded-lg border border-stone-100 min-h-[3rem]">
                    {report.issues || "None reported."}
                  </p>
                </div>

                <div className="pt-4 border-t border-stone-100">
                  <div className={`p-4 rounded-2xl text-center ${
                    report.status === UpdateStatus.COMPLETED ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                    report.status === UpdateStatus.FAILED ? 'bg-red-50 text-red-700 border border-red-100' :
                    'bg-amber-50 text-amber-700 border border-amber-100'
                  }`}>
                    <span className="text-[10px] font-bold uppercase tracking-widest block mb-1 opacity-60">Final Status</span>
                    <span className="text-lg font-bold">{report.status}</span>
                  </div>
                </div>
              </div>
              
              <div className="bg-stone-50 p-4 text-center">
                <p className="text-[10px] text-stone-400 uppercase tracking-widest">
                  Generated by Website Update Reporter
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
