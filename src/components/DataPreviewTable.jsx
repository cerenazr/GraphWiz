import React from 'react';

const DataPreviewTable = ({ data }) => {
    if (!data || data.length === 0) return null;

    const columns = Object.keys(data[0]);
    const previewData = data.slice(0, 5); // Show first 5 rows

    return (
        <div className="overflow-x-auto border border-slate-200 rounded-lg shadow-sm">
            <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                    <tr>
                        {columns.map((col) => (
                            <th key={col} className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                {col}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-200">
                    {previewData.map((row, idx) => (
                        <tr key={idx}>
                            {columns.map((col) => (
                                <td key={`${idx}-${col}`} className="px-6 py-4 whitespace-nowrap text-sm text-slate-700">
                                    {row[col] !== null && row[col] !== undefined ? row[col].toString() : ''}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
            <div className="px-6 py-3 bg-slate-50 text-xs text-slate-500 border-t border-slate-200">
                Showing first 5 rows of {data.length} entries
            </div>
        </div>
    );
};

export default DataPreviewTable;
