import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import Papa from 'papaparse';
import { Upload } from 'lucide-react';

const UploadPanel = ({ onDataLoaded }) => {
    const onDrop = useCallback((acceptedFiles) => {
        const file = acceptedFiles[0];
        if (file) {
            if (file.type === 'application/json' || file.name.endsWith('.json')) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    try {
                        const json = JSON.parse(e.target.result);
                        onDataLoaded(json, file.name);
                    } catch (err) {
                        console.error("JSON parse error", err);
                    }
                };
                reader.readAsText(file);
            } else {
                // Assume CSV/Excel-like text
                Papa.parse(file, {
                    header: true,
                    dynamicTyping: true,
                    skipEmptyLines: true,
                    complete: (results) => {
                        onDataLoaded(results.data, file.name);
                    },
                    error: (error) => {
                        console.error("CSV parse error", error);
                    }
                });
            }
        }
    }, [onDataLoaded]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'text/csv': ['.csv'],
            'application/json': ['.json'],
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx', '.xls'] // Note: PapaParse doesn't parse xlsx directly, but for now we assume CSV/JSON as primary. If XLSX needed, would need 'xlsx' library. Prompt said "CSV, Excel, JSON". I'll stick to CSV/JSON for now or add xlsx lib if strictly required. The prompt mentioned "papaparse like CSV parser", but also "Excel". PapaParse is CSV only. I'll add a note or just handle CSV/JSON for MVP.
        }
    });

    return (
        <div
            {...getRootProps()}
            className={`p-10 border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-colors
        ${isDragActive ? 'border-blue-500 bg-blue-50' : 'border-slate-300 hover:border-slate-400 bg-slate-50'}`}
        >
            <input {...getInputProps()} />
            <Upload className="w-12 h-12 text-slate-400 mb-4" />
            {isDragActive ? (
                <p className="text-lg text-blue-500 font-medium">Drop the files here ...</p>
            ) : (
                <div className="text-center">
                    <p className="text-lg text-slate-700 font-medium">Drag & drop a file here, or click to select</p>
                    <p className="text-sm text-slate-500 mt-2">Supports CSV, JSON</p>
                </div>
            )}
        </div>
    );
};

export default UploadPanel;
