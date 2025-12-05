import React, { useState, useEffect, useCallback, useRef } from 'react';
import UploadPanel from './components/UploadPanel';
import DataPreviewTable from './components/DataPreviewTable';
import SuggestionList from './components/SuggestionList';
import ChartDisplay from './components/ChartDisplay';
import { detectColumnTypes } from './utils/typeDetector';
import { suggestCharts } from './utils/chartSuggester';
import { BarChart2, FileText, RefreshCw } from 'lucide-react';
import ImageAnalyzer from './components/ImageAnalyzer';

function App() {
  const [data, setData] = useState([]);
  const [fileName, setFileName] = useState('');
  const [columnTypes, setColumnTypes] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [selectedSuggestion, setSelectedSuggestion] = useState(null);

  const chartSectionRef = useRef(null);

  const handleDataLoaded = (loadedData, name) => {
    setData(loadedData);
    setFileName(name);
    setSelectedSuggestion(null);
  };

  const handleSuggestionSelect = (suggestion) => {
    setSelectedSuggestion(suggestion);
    if (chartSectionRef.current) {
      chartSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleImageAnalysis = useCallback((type) => {
    // Find a suggestion that matches the detected type
    const match = suggestions.find(s => s.type === type);
    if (match) {
      handleSuggestionSelect(match); // Use the new handler to scroll
      alert(`Detected ${type} from image! Applied to your data.`);
    } else {
      alert(`Detected ${type}, but your current data doesn't support this chart type (or no suitable columns found).`);
    }
  }, [suggestions]);

  useEffect(() => {
    if (data.length > 0) {
      const types = detectColumnTypes(data);
      setColumnTypes(types);
      const newSuggestions = suggestCharts(types, data.length);
      setSuggestions(newSuggestions);
      if (newSuggestions.length > 0) {
        setSelectedSuggestion(newSuggestions[0]);
      }
    } else {
      setColumnTypes([]);
      setSuggestions([]);
    }
  }, [data]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-2 rounded-lg text-white">
              <BarChart2 className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              GraphWiz
            </h1>
          </div>
          <div className="text-sm text-slate-500">
            AI-Powered Visualization Assistant
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* Left Sidebar: Upload & Data Info */}
          <div className="lg:col-span-4 space-y-6">
            <section className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-slate-400" />
                Data Source
              </h2>
              <UploadPanel onDataLoaded={handleDataLoaded} />

              {fileName && (
                <div className="mt-4 p-3 bg-slate-50 rounded-lg border border-slate-100 flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-700 truncate">{fileName}</span>
                  <span className="text-xs text-slate-500">{data.length} rows</span>
                </div>
              )}
            </section>

            <ImageAnalyzer onTypeDetected={handleImageAnalysis} />

            {data.length > 0 && (
              <section className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h2 className="text-lg font-semibold mb-4">Data Preview</h2>
                <DataPreviewTable data={data} />

                <div className="mt-4">
                  <h3 className="text-sm font-medium text-slate-700 mb-2">Detected Types</h3>
                  <div className="flex flex-wrap gap-2">
                    {columnTypes.map((col) => (
                      <span key={col.name} className="px-2 py-1 bg-slate-100 text-slate-600 text-xs rounded-md border border-slate-200">
                        {col.name}: <span className="font-semibold text-blue-600">{col.type}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </section>
            )}
          </div>

          {/* Right Content: Suggestions & Chart */}
          <div className="lg:col-span-8 space-y-6">
            {data.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-white rounded-xl border border-dashed border-slate-300">
                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                  <BarChart2 className="w-8 h-8 text-slate-300" />
                </div>
                <h3 className="text-lg font-medium text-slate-900">No Data Loaded</h3>
                <p className="text-slate-500 mt-1">Upload a CSV or JSON file to get started.</p>
              </div>
            ) : (
              <>
                <section
                  ref={chartSectionRef}
                  className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 mb-8 scroll-mt-24"
                >
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h2 className="text-xl font-bold text-slate-800">
                        {selectedSuggestion ? selectedSuggestion.title : 'Chart Preview'}
                      </h2>
                      <p className="text-sm text-slate-500">
                        {selectedSuggestion ? selectedSuggestion.description : 'Select a chart to view'}
                      </p>
                    </div>
                    {selectedSuggestion && (
                      <button className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-lg transition-colors">
                        Export
                      </button>
                    )}
                  </div>

                  <ChartDisplay data={data} suggestion={selectedSuggestion} />
                </section>

                <section>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-bold text-slate-800">Recommended Visualizations</h2>
                    <span className="text-sm text-slate-500">{suggestions.length} suggestions found</span>
                  </div>
                  <SuggestionList
                    suggestions={suggestions}
                    onSelect={handleSuggestionSelect}
                    selectedSuggestion={selectedSuggestion}
                  />
                </section>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
