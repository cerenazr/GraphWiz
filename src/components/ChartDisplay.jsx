import React, { useMemo } from 'react';
import {
    BarChart, Bar, LineChart, Line, AreaChart, Area, ScatterChart, Scatter, PieChart, Pie,
    XAxis, YAxis, ZAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell, Treemap, ComposedChart,
    Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#a4de6c', '#d0ed57'];

// Custom shape for Lollipop chart
const LollipopShape = (props) => {
    const { x, y, width, height, fill } = props;
    const radius = 6;
    return (
        <g>
            <line x1={x + width / 2} y1={y + height} x2={x + width / 2} y2={y + radius} stroke={fill} strokeWidth={2} />
            <circle cx={x + width / 2} cy={y + radius} r={radius} fill={fill} />
        </g>
    );
};

// KDE Helpers
const mean = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
const stdDev = (arr) => {
    const m = mean(arr);
    return Math.sqrt(arr.reduce((a, b) => a + Math.pow(b - m, 2), 0) / arr.length);
};
const kernel = (u) => Math.exp(-0.5 * u * u) / Math.sqrt(2 * Math.PI);
const kde = (values, x, bandwidth) => {
    let sum = 0;
    for (let v of values) {
        sum += kernel((x - v) / bandwidth);
    }
    return sum / (values.length * bandwidth);
};

// Helper to calculate quartiles for Boxplot
const calculateBoxPlotData = (data, catCol, numCol) => {
    const groups = {};
    data.forEach(d => {
        const cat = d[catCol];
        const val = parseFloat(d[numCol]);
        if (!isNaN(val)) {
            if (!groups[cat]) groups[cat] = [];
            groups[cat].push(val);
        }
    });

    return Object.keys(groups).map(cat => {
        const values = groups[cat].sort((a, b) => a - b);
        const min = values[0];
        const max = values[values.length - 1];
        const q1 = values[Math.floor(values.length * 0.25)];
        const median = values[Math.floor(values.length * 0.5)];
        const q3 = values[Math.floor(values.length * 0.75)];
        return {
            name: cat,
            min,
            max,
            q1,
            median,
            q3,
            boxRange: [q1, q3],
            whiskerMin: [min, q1],
            whiskerMax: [q3, max]
        };
    });
};

// Correlation Helper
const calculateCorrelation = (x, y) => {
    const n = x.length;
    if (n === 0) return 0;
    const meanX = mean(x);
    const meanY = mean(y);
    const num = x.reduce((acc, xi, i) => acc + (xi - meanX) * (y[i] - meanY), 0);
    const den = Math.sqrt(x.reduce((acc, xi) => acc + Math.pow(xi - meanX, 2), 0) * y.reduce((acc, yi) => acc + Math.pow(yi - meanY, 2), 0));
    return den === 0 ? 0 : num / den;
};

// Hierarchy Helper
const buildHierarchy = (data, levels, valueCol) => {
    const root = { name: 'root', children: [], size: 0 };

    data.forEach(row => {
        let currentLevel = root;
        levels.forEach((level, idx) => {
            const name = row[level];
            let node = currentLevel.children.find(c => c.name === name);
            if (!node) {
                node = { name, children: [], size: 0 };
                currentLevel.children.push(node);
            }
            if (idx === levels.length - 1) {
                node.size += parseFloat(row[valueCol]) || 0;
            }
            currentLevel = node;
        });
    });

    // Propagate values up
    const calculateValues = (node) => {
        if (node.children.length === 0) return node.size;
        node.size = node.children.reduce((acc, c) => acc + calculateValues(c), 0);
        return node.size;
    };
    calculateValues(root);

    return root;
};

// Color Helper Functions for Heatmap
const hexToRgb = (hex) => {
    const bigint = parseInt(hex.slice(1), 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return [r, g, b];
};

const rgbToHex = (r, g, b) => {
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
};

const interpolateColor = (color1, color2, factor) => {
    const c1 = hexToRgb(color1);
    const c2 = hexToRgb(color2);
    const r = Math.round(c1[0] + factor * (c2[0] - c1[0]));
    const g = Math.round(c1[1] + factor * (c2[1] - c1[1]));
    const b = Math.round(c1[2] + factor * (c2[2] - c1[2]));
    return rgbToHex(r, g, b);
};

const ChartDisplay = ({ data, suggestion }) => {
    if (!data || !suggestion) return <div className="text-center text-slate-400 py-10">Select a suggestion to view chart</div>;

    const { type, columns } = suggestion;

    const chartData = useMemo(() => {
        if (type === 'histogram' || type === 'density_plot') {
            const col = columns[0];
            const values = data.map(d => parseFloat(d[col])).filter(v => !isNaN(v));
            const min = Math.min(...values);
            const max = Math.max(...values);
            const binCount = 15;
            const step = (max - min) / binCount;
            const bins = Array.from({ length: binCount }, (_, i) => ({
                range: `${(min + i * step).toFixed(1)}`,
                min: min + i * step,
                max: min + (i + 1) * step,
                count: 0
            }));

            values.forEach(v => {
                const binIndex = Math.min(Math.floor((v - min) / step), binCount - 1);
                bins[binIndex].count++;
            });
            return bins;
        } else if (type === 'pie_chart' || type === 'donut_chart' || type === 'wordcloud' || (type === 'bar_chart' && columns.length === 1)) {
            const col = columns[0];
            const counts = {};
            data.forEach(row => {
                const val = row[col];
                counts[val] = (counts[val] || 0) + 1;
            });
            return Object.entries(counts).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 50);
        } else if (type === 'stacked_bar_chart') {
            const catCol = columns[0];
            const subCatCol = columns[1];
            const numCol = columns[2];

            const groups = {};
            const subCats = new Set();

            data.forEach(row => {
                const cat = row[catCol];
                const sub = row[subCatCol];
                const val = parseFloat(row[numCol]) || 0;

                if (!groups[cat]) groups[cat] = { name: cat };
                groups[cat][sub] = (groups[cat][sub] || 0) + val;
                subCats.add(sub);
            });

            return { data: Object.values(groups), keys: Array.from(subCats) };
        } else if (type === 'treemap') {
            const catCol = columns[0];
            const numCol = columns[columns.length - 1];
            if (columns.length >= 3) {
                const hierarchy = buildHierarchy(data, [columns[0], columns[1]], numCol);
                return hierarchy.children;
            }
            const counts = {};
            data.forEach(row => {
                const cat = row[catCol];
                const val = parseFloat(row[numCol]) || 0;
                counts[cat] = (counts[cat] || 0) + val;
            });
            return Object.entries(counts).map(([name, size]) => ({ name, size }));
        } else if (type === 'sunburst') {
            const catCol = columns[0];
            const subCatCol = columns[1];
            const numCol = columns[columns.length - 1];

            if (!subCatCol || catCol === numCol) {
                const counts = {};
                data.forEach(row => {
                    const cat = row[catCol];
                    const val = parseFloat(row[numCol]) || 0;
                    counts[cat] = (counts[cat] || 0) + val;
                });
                return { inner: Object.entries(counts).map(([name, value]) => ({ name, value })) };
            }

            const innerCounts = {};
            const outerCounts = {};

            data.forEach(row => {
                const cat = row[catCol];
                const sub = row[subCatCol];
                const val = parseFloat(row[numCol]) || 0;

                innerCounts[cat] = (innerCounts[cat] || 0) + val;
                const outerKey = `${cat} > ${sub}`;
                outerCounts[outerKey] = (outerCounts[outerKey] || 0) + val;
            });

            return {
                inner: Object.entries(innerCounts).map(([name, value]) => ({ name, value })),
                outer: Object.entries(outerCounts).map(([name, value]) => ({ name: name.split(' > ')[1], value }))
            };
        } else if (type === 'heatmap') {
            const isCorrelation = columns.every(c => {
                if (data.length === 0) return false;
                return !isNaN(parseFloat(data[0][c]));
            });

            if (isCorrelation && columns.length > 2) {
                const numericCols = columns;
                const matrix = [];
                numericCols.forEach((col1, i) => {
                    numericCols.forEach((col2, j) => {
                        const val1 = data.map(d => parseFloat(d[col1])).filter(v => !isNaN(v));
                        const val2 = data.map(d => parseFloat(d[col2])).filter(v => !isNaN(v));
                        const len = Math.min(val1.length, val2.length);
                        const corr = calculateCorrelation(val1.slice(0, len), val2.slice(0, len));
                        matrix.push({ x: col1, y: col2, value: corr });
                    });
                });
                return { type: 'correlation', data: matrix };
            } else {
                const rowKey = columns[0];
                const colKey = columns[1];
                const valKey = columns[2];

                const pivot = {};
                const xSet = new Set();
                const ySet = new Set();

                data.forEach(d => {
                    const r = d[rowKey];
                    const c = d[colKey];
                    const v = parseFloat(d[valKey]);

                    if (!r || !c || isNaN(v)) return;

                    xSet.add(c);
                    ySet.add(r);

                    const key = `${r}::${c}`;
                    if (!pivot[key]) pivot[key] = { sum: 0, count: 0 };
                    pivot[key].sum += v;
                    pivot[key].count += 1;
                });

                const xValues = Array.from(xSet).sort();
                const yValues = Array.from(ySet).sort();

                const matrix = [];
                yValues.forEach(y => {
                    xValues.forEach(x => {
                        const key = `${y}::${x}`;
                        const val = pivot[key] ? pivot[key].sum : 0;
                        matrix.push({ x, y, value: val });
                    });
                });

                return { type: 'categorical', data: matrix, xValues, yValues };
            }
        } else if (type === 'dendrogram') {
            const catCol1 = columns[0];
            const catCol2 = columns[1];
            const tree = { name: 'All Data', children: [] };
            const processedData = data.slice(0, 200);

            const groups = {};
            processedData.forEach(row => {
                const g1 = row[catCol1];
                const g2 = catCol2 ? row[catCol2] : null;
                if (!g1) return;
                if (!groups[g1]) groups[g1] = new Set();
                if (g2) groups[g1].add(g2);
            });

            Object.entries(groups).forEach(([parent, children]) => {
                const childNodes = Array.from(children)
                    .filter(c => c)
                    .map(c => ({ name: c, children: [] }));

                tree.children.push({
                    name: parent,
                    children: childNodes
                });
            });
            return tree;
        } else if (type === 'boxplot') {
            return calculateBoxPlotData(data, columns[0], columns[1]);
        } else if (type === 'violin_plot' || type === 'ridgeline_plot') {
            const catCol = columns[0];
            const numCol = columns[1];
            if (!catCol || !numCol) return [];

            let processedData = data;
            let categories = ['All'];

            if (columns.length > 1) {
                categories = [...new Set(data.map(d => d[catCol]))];
            } else {
                processedData = data.map(d => ({ ...d, 'All': 'All' }));
            }

            const result = [];
            categories.forEach((cat, catIndex) => {
                const values = processedData
                    .filter(d => (columns.length > 1 ? d[catCol] === cat : true))
                    .map(d => parseFloat(d[numCol]))
                    .filter(v => !isNaN(v))
                    .sort((a, b) => a - b);

                if (values.length < 2) return;

                const sd = stdDev(values);
                const bandwidth = 1.06 * sd * Math.pow(values.length, -0.2) || 1;
                const minVal = values[0];
                const maxVal = values[values.length - 1];
                const range = maxVal - minVal;
                const numPoints = 50;

                // Calculate KDE for smooth density curve
                const densityPoints = [];
                for (let i = 0; i <= numPoints; i++) {
                    const y = minVal + (i / numPoints) * range;
                    const density = kde(values, y, bandwidth);
                    densityPoints.push({ y, density });
                }

                // Normalize densities
                const maxDensity = Math.max(...densityPoints.map(p => p.density));

                // Create violin shape (left half)
                densityPoints.forEach(point => {
                    const normalizedDensity = (point.density / maxDensity) * 0.35;
                    result.push({
                        category: cat,
                        x: catIndex + 1 - normalizedDensity,
                        y: point.y,
                        side: 'left'
                    });
                });

                // Create violin shape (right half - mirror)
                densityPoints.reverse().forEach(point => {
                    const normalizedDensity = (point.density / maxDensity) * 0.35;
                    result.push({
                        category: cat,
                        x: catIndex + 1 + normalizedDensity,
                        y: point.y,
                        side: 'right'
                    });
                });
            });
            return result;
        } else if (type === 'radar_chart') {
            const catCol = columns[0];
            const numCols = columns.slice(1);
            const groups = {};
            data.forEach(row => {
                const cat = row[catCol];
                if (!groups[cat]) groups[cat] = { count: 0 };
                groups[cat].count++;
                numCols.forEach(num => {
                    if (!groups[cat][num]) groups[cat][num] = 0;
                    groups[cat][num] += parseFloat(row[num]) || 0;
                });
            });
            Object.keys(groups).forEach(cat => {
                numCols.forEach(num => {
                    groups[cat][num] = groups[cat][num] / groups[cat].count;
                });
            });
            return numCols.map(num => {
                const item = { subject: num };
                Object.keys(groups).forEach(cat => {
                    item[cat] = groups[cat][num];
                });
                return item;
            });
        } else if (type === 'parallel_coordinates') {
            const subset = data.slice(0, 50);
            const ranges = {};
            columns.forEach(col => {
                const vals = data.map(d => parseFloat(d[col])).filter(v => !isNaN(v));
                ranges[col] = { min: Math.min(...vals), max: Math.max(...vals) };
            });
            return columns.map(col => {
                const item = { name: col };
                subset.forEach((row, i) => {
                    const val = parseFloat(row[col]);
                    const range = ranges[col];
                    item[`line${i}`] = (val - range.min) / (range.max - range.min);
                });
                return item;
            });
        } else if (type === 'density_plot_2d' || type === 'bubble_chart') {
            return data.slice(0, 1000);
        }
        return data.slice(0, 200);
    }, [data, type, columns]);

    const renderChart = () => {
        switch (type) {
            case 'bar_chart':
            case 'circular_barplot':
                if (columns.length === 1) {
                    return (
                        <BarChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="value" fill="#8884d8" name="Count" />
                        </BarChart>
                    );
                }
                return (
                    <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey={columns[0]} />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey={columns[1]} fill="#8884d8" />
                    </BarChart>
                );
            case 'stacked_bar_chart':
                return (
                    <BarChart data={chartData.data}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        {chartData.keys.map((key, i) => (
                            <Bar key={key} dataKey={key} stackId="a" fill={COLORS[i % COLORS.length]} />
                        ))}
                    </BarChart>
                );
            case 'lollipop_chart':
                return (
                    <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey={columns[0]} />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey={columns[1]} fill="#8884d8" shape={<LollipopShape />} />
                    </BarChart>
                );
            case 'line_chart':
                return (
                    <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey={columns[0]} />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Line type="monotone" dataKey={columns[1]} stroke="#8884d8" dot={false} />
                    </LineChart>
                );
            case 'area_chart':
                return (
                    <AreaChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey={columns[0]} />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Area type="monotone" dataKey={columns[1]} stroke="#8884d8" fill="#8884d8" />
                    </AreaChart>
                );
            case 'scatter_plot':
            case 'density_plot_2d':
                return (
                    <ScatterChart>
                        <CartesianGrid />
                        <XAxis type="number" dataKey={columns[0]} name={columns[0]} />
                        <YAxis type="number" dataKey={columns[1]} name={columns[1]} />
                        <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                        <Legend />
                        <Scatter name="Data" data={chartData} fill="#8884d8" opacity={type === 'density_plot_2d' ? 0.2 : 1} />
                    </ScatterChart>
                );
            case 'bubble_chart':
                return (
                    <ResponsiveContainer width="100%" height="100%">
                        <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.5} />
                            <XAxis type="number" dataKey={columns[0]} name={columns[0]} unit="" label={{ value: columns[0], position: 'bottom', offset: 0 }} />
                            <YAxis type="number" dataKey={columns[1]} name={columns[1]} unit="" label={{ value: columns[1], angle: -90, position: 'left' }} />
                            <ZAxis type="number" dataKey={columns[2]} range={[100, 1000]} name={columns[2]} unit="" />
                            <Tooltip cursor={{ strokeDasharray: '3 3' }} content={({ active, payload }) => {
                                if (active && payload && payload.length) {
                                    const data = payload[0].payload;
                                    return (
                                        <div className="bg-white p-3 border border-slate-200 shadow-lg rounded-lg text-sm">
                                            <p className="font-bold text-slate-700 mb-1">Item Details</p>
                                            <p><span className="text-slate-500">{columns[0]}:</span> {data[columns[0]]}</p>
                                            <p><span className="text-slate-500">{columns[1]}:</span> {data[columns[1]]}</p>
                                            <p><span className="text-slate-500">{columns[2]}:</span> {data[columns[2]]}</p>
                                        </div>
                                    );
                                }
                                return null;
                            }} />
                            <Legend />
                            <Scatter name="Data" data={chartData} shape="circle">
                                {chartData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} fillOpacity={0.6} stroke={COLORS[index % COLORS.length]} />
                                ))}
                            </Scatter>
                        </ScatterChart>
                    </ResponsiveContainer>
                );
            case 'pie_chart':
            case 'donut_chart':
                return (
                    <PieChart>
                        <Pie
                            data={chartData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                            outerRadius={80}
                            innerRadius={type === 'donut_chart' ? 50 : 0}
                            fill="#8884d8"
                            dataKey="value"
                        >
                            {chartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                    </PieChart>
                );
            case 'radar_chart':
                return (
                    <RadarChart cx="50%" cy="50%" outerRadius="80%" data={chartData}>
                        <PolarGrid />
                        <PolarAngleAxis dataKey="subject" />
                        <PolarRadiusAxis />
                        {Object.keys(chartData[0] || {}).filter(k => k !== 'subject').map((cat, i) => (
                            <Radar key={cat} name={cat} dataKey={cat} stroke={COLORS[i % COLORS.length]} fill={COLORS[i % COLORS.length]} fillOpacity={0.6} />
                        ))}
                        <Legend />
                        <Tooltip />
                    </RadarChart>
                );
            case 'parallel_coordinates':
                return (
                    <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis domain={[0, 1]} />
                        <Tooltip />
                        {Object.keys(chartData[0] || {}).filter(k => k.startsWith('line')).map((lineKey, i) => (
                            <Line key={lineKey} type="monotone" dataKey={lineKey} stroke={COLORS[i % COLORS.length]} strokeOpacity={0.5} dot={false} strokeWidth={1} />
                        ))}
                    </LineChart>
                );
            case 'wordcloud':
                // Check if data is suitable for Word Cloud
                if (!chartData || chartData.length < 5) {
                    return (
                        <div className="flex flex-col items-center justify-center h-full text-center p-8 bg-slate-50/50 rounded-lg border border-dashed border-slate-300">
                            <div className="text-4xl mb-4 text-slate-300">⚠️</div>
                            <h3 className="text-lg font-bold text-slate-600 mb-2">Veri Seti Uygun Değil</h3>
                            <p className="text-slate-500 text-sm max-w-sm mb-4">
                                Bu veri setinde Kelime Bulutu oluşturmak için yeterli çeşitlilik bulunmuyor ({chartData ? chartData.length : 0} benzersiz değer).
                            </p>
                            <div className="text-xs text-slate-400 bg-white px-3 py-1 rounded shadow-sm">
                                Öneri: Bar Grafiği veya Pasta Grafik deneyin.
                            </div>
                        </div>
                    );
                }

                // Center-weighted distribution for better aesthetics
                const sortedWordData = [...chartData].sort((a, b) => b.value - a.value);
                const cloudData = [];
                let addToStart = true;
                sortedWordData.forEach(item => {
                    if (addToStart) cloudData.unshift(item);
                    else cloudData.push(item);
                    addToStart = !addToStart;
                });

                const cloudColors = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#e57373', '#64b5f6', '#4db6ac', '#ba68c8'];

                return (
                    <div className="flex flex-wrap gap-x-3 gap-y-2 justify-center items-center absolute inset-0 overflow-auto p-6 bg-slate-50/50 rounded-lg custom-scrollbar">
                        {cloudData.map((d, i) => {
                            const maxVal = sortedWordData[0]?.value || 1;
                            const ratio = d.value / maxVal;

                            // Reduced font sizes and length-aware scaling
                            const baseMaxFont = 60;
                            const lengthPenalty = Math.max(0, (d.name.length - 8) * 2); // Penalize long words slightly
                            const maxFontSize = Math.max(20, baseMaxFont - lengthPenalty);

                            const minFontSize = 12;
                            const size = minFontSize + ratio * (maxFontSize - minFontSize);

                            const color = cloudColors[i % cloudColors.length];

                            return (
                                <span
                                    key={i}
                                    style={{
                                        fontSize: `${size}px`,
                                        color: color,
                                        fontWeight: ratio > 0.6 ? '800' : '600',
                                        opacity: 0.8 + ratio * 0.2,
                                        fontFamily: '"Nunito", "Segoe UI", sans-serif',
                                        lineHeight: '1.1',
                                        padding: '2px 4px'
                                    }}
                                    title={`${d.name}: ${d.value}`}
                                    className="transition-all duration-300 hover:scale-105 hover:brightness-110 cursor-pointer select-none drop-shadow-sm text-center break-words max-w-full"
                                >
                                    {d.name}
                                </span>
                            );
                        })}
                    </div>
                );
            case 'histogram':
            case 'density_plot':
                return (
                    <BarChart data={chartData} barCategoryGap={0}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="range" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="count" fill="#82ca9d" name="Frequency" />
                        {type === 'density_plot' && <div className="absolute top-2 right-2 text-xs bg-white p-1">Smoothed (Simulated)</div>}
                    </BarChart>
                );
            case 'treemap':
                return (
                    <ResponsiveContainer width="100%" height="100%">
                        <Treemap
                            data={chartData}
                            dataKey="size"
                            content={undefined}
                            aspectRatio={4 / 3}
                            stroke="#fff"
                            fill="#8884d8"
                        >
                            <Tooltip />
                        </Treemap>
                    </ResponsiveContainer>
                );
            case 'sunburst':
                return (
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={chartData.inner}
                                dataKey="value"
                                cx="50%"
                                cy="50%"
                                outerRadius="40%"
                                fill="#8884d8"
                            >
                                {chartData.inner?.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Pie
                                data={chartData.outer}
                                dataKey="value"
                                cx="50%"
                                cy="50%"
                                innerRadius="45%"
                                outerRadius="80%"
                                fill="#82ca9d"
                                label={({ name, percent }) => percent > 0.05 ? `${name.substring(0, 10)}` : ''}
                            >
                                {chartData.outer?.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} opacity={0.8} />
                                ))}
                            </Pie>
                            <Tooltip />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                );
            case 'heatmap':
                const isCorrelation = chartData.type === 'correlation';
                const matrixData = chartData.data;
                const uniqueX = isCorrelation ? [...new Set(matrixData.map(d => d.x))] : chartData.xValues;
                const uniqueY = isCorrelation ? [...new Set(matrixData.map(d => d.y))] : chartData.yValues;

                if (!matrixData || matrixData.length === 0) return <div className="flex items-center justify-center text-slate-400 h-full">Veri yok</div>;

                const allValues = matrixData.map(d => d.value);
                const maxValue = Math.max(...allValues);
                const minValue = Math.min(...allValues);

                // Color Palettes
                const CORR_NEG_COLOR = '#d73027'; // Red
                const CORR_ZERO_COLOR = '#ffffff'; // White
                const CORR_POS_COLOR = '#4575b4'; // Blue

                const SEQ_MIN_COLOR = '#f7fbff';
                const SEQ_MAX_COLOR = '#08519c';

                return (
                    <div className="flex flex-row absolute inset-0 overflow-hidden font-sans bg-white text-xs">
                        <div className="flex-1 overflow-auto relative custom-scrollbar">
                            <table className="border-collapse w-max min-w-full">
                                <thead>
                                    <tr>
                                        <th className="sticky top-0 left-0 z-30 bg-white p-2 border border-slate-200 font-bold text-slate-400 shadow-sm">Y \ X</th>
                                        {uniqueX.map(x => (
                                            <th key={x} className="sticky top-0 z-20 bg-white p-2 border border-slate-200 font-medium text-slate-600 shadow-sm min-w-[60px]">
                                                <div className="truncate w-full text-center" title={x}>{x}</div>
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {uniqueY.map(y => (
                                        <tr key={y}>
                                            <th className="sticky left-0 z-20 bg-white p-2 border border-slate-200 font-medium text-slate-600 text-right whitespace-nowrap shadow-sm max-w-[150px] truncate" title={y}>{y}</th>
                                            {uniqueX.map(x => {
                                                const cell = matrixData.find(d => d.x === x && d.y === y);
                                                const val = cell ? cell.value : (isCorrelation ? 0 : 0);
                                                let color, textColor = 'black';

                                                if (isCorrelation) {
                                                    if (val < 0) {
                                                        const factor = 1 + val;
                                                        color = interpolateColor(CORR_NEG_COLOR, CORR_ZERO_COLOR, factor);
                                                    } else {
                                                        color = interpolateColor(CORR_ZERO_COLOR, CORR_POS_COLOR, val);
                                                    }
                                                    textColor = Math.abs(val) > 0.5 ? 'white' : 'black';
                                                } else {
                                                    const ratio = (maxValue - minValue) === 0 ? 0 : (val - minValue) / (maxValue - minValue);
                                                    color = interpolateColor(SEQ_MIN_COLOR, SEQ_MAX_COLOR, ratio);
                                                    textColor = ratio > 0.5 ? 'white' : 'black';
                                                }
                                                const formattedVal = isCorrelation ? val.toFixed(2) : (Number.isInteger(val) ? val : val.toFixed(1));

                                                return (
                                                    <td key={`${x}-${y}`} className="p-0 border border-slate-200 relative group hover:z-50" style={{ backgroundColor: color }}>
                                                        <div className="flex items-center justify-center w-full h-10 min-w-[40px] cursor-default transition-all group-hover:ring-2 group-hover:ring-slate-500" style={{ color: textColor }}>
                                                            {uniqueX.length < 15 && <span>{formattedVal}</span>}
                                                            <div className="absolute opacity-0 group-hover:opacity-100 bottom-full left-1/2 -translate-x-1/2 mb-2 bg-slate-800 text-white rounded px-2 py-1 shadow-lg pointer-events-none whitespace-nowrap z-50">
                                                                <div className="font-semibold">{x} x {y}</div>
                                                                <div>{formattedVal}</div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {/* Legend */}
                        <div className="w-16 border-l border-slate-200 bg-slate-50 flex flex-col items-center py-8 z-10 shadow-[-4px_0_10px_-5px_rgba(0,0,0,0.1)]">
                            <div className="font-bold text-slate-500 mb-2 rotate-90 whitespace-nowrap origin-center translate-y-2">Ölçek</div>
                            <div className="flex-1 w-4 rounded-full overflow-hidden border border-slate-300 mx-auto"
                                style={{
                                    background: isCorrelation
                                        ? `linear-gradient(to top, ${CORR_NEG_COLOR}, ${CORR_ZERO_COLOR} 50%, ${CORR_POS_COLOR})`
                                        : `linear-gradient(to top, ${SEQ_MIN_COLOR}, ${SEQ_MAX_COLOR})`
                                }}></div>
                            <div className="mt-2 font-medium text-slate-600 flex flex-col items-center gap-1 w-full text-center px-1">
                                <span className="truncate w-full" title={maxValue}>{isCorrelation ? '1.0' : (maxValue % 1 === 0 ? maxValue : maxValue.toFixed(1))}</span>
                                {isCorrelation && <span>0.0</span>}
                                <span className="truncate w-full" title={minValue}>{isCorrelation ? '-1.0' : (minValue % 1 === 0 ? minValue : minValue.toFixed(1))}</span>
                            </div>
                        </div>
                    </div>
                );
            case 'dendrogram':
                if (!chartData || !chartData.children) return <div>No data available for Dendrogram</div>;
                const renderSimpleTree = (root) => {
                    const nodes = [];
                    const links = [];
                    let globalIndex = 0;
                    let maxDepth = 0;
                    const processCentered = (node, depth) => {
                        maxDepth = Math.max(maxDepth, depth);
                        if (!node.children || node.children.length === 0) {
                            const x = depth * 120 + 50;
                            const y = globalIndex * 40 + 30;
                            globalIndex++;
                            const n = { x, y, name: node.name };
                            nodes.push(n);
                            return n;
                        }
                        const childNodes = node.children.map(c => processCentered(c, depth + 1));
                        const minY = childNodes[0].y;
                        const maxY = childNodes[childNodes.length - 1].y;
                        const y = (minY + maxY) / 2;
                        const x = depth * 120 + 50;
                        const n = { x, y, name: node.name };
                        nodes.push(n);
                        childNodes.forEach(c => {
                            links.push({ d: `M${x},${y} C${(x + c.x) / 2},${y} ${(x + c.x) / 2},${c.y} ${c.x},${c.y}`, key: `${n.name}-${c.name}` });
                        });
                        return n;
                    };
                    processCentered(root, 0);
                    return { nodes, links, maxDepth };
                };
                const treeData = renderSimpleTree(chartData);
                return (
                    <div className="absolute inset-0 overflow-auto bg-slate-50 rounded border border-slate-100">
                        <svg width={Math.max(600, treeData.maxDepth * 150 + 200)} height={Math.max(400, treeData.nodes.length * 40 + 60)}>
                            {treeData.links.map((l, i) => <path key={l.key || i} d={l.d} fill="none" stroke="#ccc" strokeWidth={2} />)}
                            {treeData.nodes.map((n, i) => (
                                <g key={`${n.name}-${i}`}>
                                    <circle cx={n.x} cy={n.y} r={5} fill="#8884d8" />
                                    <text x={n.x - 10} y={n.y + 4} fontSize="12" fill="#475569" textAnchor="end">{n.name}</text>
                                </g>
                            ))}
                        </svg>
                    </div>
                );
            case 'boxplot':
                return (
                    <ComposedChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="boxRange" fill="#8884d8" barSize={40} />
                        <Scatter dataKey="min" shape="cross" fill="red" name="Min" />
                        <Scatter dataKey="max" shape="cross" fill="red" name="Max" />
                        <Scatter dataKey="median" shape="diamond" fill="black" name="Median" />
                    </ComposedChart>
                );
            case 'violin_plot':
            case 'ridgeline_plot':
                // Group data by category for multiple violins
                const violinsByCategory = {};
                chartData.forEach(point => {
                    if (!violinsByCategory[point.category]) {
                        violinsByCategory[point.category] = [];
                    }
                    violinsByCategory[point.category].push(point);
                });

                return (
                    <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" dataKey="x" name="Category" domain={['dataMin - 0.5', 'dataMax + 0.5']} />
                        <YAxis type="number" dataKey="y" name="Value" />
                        <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                        <Legend />
                        {Object.entries(violinsByCategory).map(([cat, points], idx) => (
                            <Scatter
                                key={cat}
                                name={cat}
                                data={points}
                                fill={COLORS[idx % COLORS.length]}
                                line={{ stroke: COLORS[idx % COLORS.length], strokeWidth: 2 }}
                                lineType="joint"
                                shape="circle"
                                isAnimationActive={false}
                            />
                        ))}
                    </ScatterChart>
                );
            default:
                return <div>Unsupported chart type: {type}</div>;
        }
    };

    return (
        <div className="w-full h-[500px] bg-white p-4 rounded-xl border border-slate-200 shadow-sm relative">
            <ResponsiveContainer width="100%" height="100%">
                {renderChart()}
            </ResponsiveContainer>
        </div>
    );
};

export default ChartDisplay;
