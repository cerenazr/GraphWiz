import React, { useMemo, useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Image, Loader, CheckCircle, AlertCircle } from 'lucide-react';

const ImageAnalyzer = ({ onTypeDetected }) => {
    const [analyzing, setAnalyzing] = useState(false);
    const [detectedType, setDetectedType] = useState(null);
    const [manualOverride, setManualOverride] = useState(false);

    // Real image analysis using Canvas API
    const analyzeImageContent = (file) => {
        return new Promise((resolve) => {
            const img = new window.Image();
            img.src = URL.createObjectURL(file);
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');

                // Resize for performance
                const width = 200;
                const height = 200;
                canvas.width = width;
                canvas.height = height;

                // Draw image
                ctx.drawImage(img, 0, 0, width, height);
                const imageData = ctx.getImageData(0, 0, width, height);
                const data = imageData.data;

                let coloredPixels = 0;
                let totalRunLength = 0;
                let runCount = 0;

                // Edge detection vars
                let verticalEdges = 0;
                let horizontalEdges = 0;
                let diagonalEdges = 0;
                let totalEdges = 0;

                // 1. Run-Length Analysis (Horizontal) to detect "Shapes" vs "Points"
                // Scatter plots have short runs (dots). Violin plots have long runs (bodies).
                for (let y = 0; y < height; y += 2) {
                    let currentRun = 0;
                    for (let x = 0; x < width; x++) {
                        const i = (y * width + x) * 4;
                        const r = data[i];
                        const g = data[i + 1];
                        const b = data[i + 2];

                        // Check if pixel is "colored" (darker than background or saturated)
                        // Assuming white/light background
                        const isColored = (r < 240 || g < 240 || b < 240) && (Math.abs(r - g) > 15 || Math.abs(r - b) > 15 || Math.abs(g - b) > 15 || (r + g + b) / 3 < 200);

                        if (isColored) {
                            coloredPixels++;
                            currentRun++;
                        } else {
                            if (currentRun > 0) {
                                totalRunLength += currentRun;
                                runCount++;
                                currentRun = 0;
                            }
                        }
                    }
                    if (currentRun > 0) {
                        totalRunLength += currentRun;
                        runCount++;
                    }
                }

                const avgRunLength = runCount > 0 ? totalRunLength / runCount : 0;
                const colorRatio = coloredPixels / (width * height);

                // 2. Edge Detection (Sobel-like) for Orientation
                for (let y = 1; y < height - 1; y += 2) {
                    for (let x = 1; x < width - 1; x += 2) {
                        const i = (y * width + x) * 4;

                        // Neighbor intensities
                        const getIntensity = (idx) => (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
                        const top = getIntensity(((y - 1) * width + x) * 4);
                        const bottom = getIntensity(((y + 1) * width + x) * 4);
                        const left = getIntensity((y * width + (x - 1)) * 4);
                        const right = getIntensity((y * width + (x + 1)) * 4);

                        const dy = Math.abs(top - bottom);
                        const dx = Math.abs(left - right);

                        if (dx > 20 || dy > 20) {
                            totalEdges++;
                            if (dx > dy * 2) verticalEdges++;
                            else if (dy > dx * 2) horizontalEdges++;
                            else diagonalEdges++;
                        }
                    }
                }

                const orthogonalRatio = totalEdges > 0 ? (verticalEdges + horizontalEdges) / totalEdges : 0;

                console.log("Analysis:", { avgRunLength, colorRatio, orthogonalRatio, totalEdges });

                // --- DECISION LOGIC ---

                // 1. Check for "Points" vs "Shapes" using Run Length
                // Scatter points are small (e.g., 3-5px). Shapes are wide (>10px).
                if (avgRunLength < 6) {
                    // Short runs -> Likely text, lines, scatter points, or dendrogram

                    // Distinguish Dendrogram (Orthogonal) vs Line Chart (Diagonal) vs Scatter (Dots)

                    // Dendrograms are characterized by vertical and horizontal lines (Tree structure).
                    // Line Charts (Time Series) typically have sloped/diagonal lines connecting points.

                    if (orthogonalRatio > 0.85) {
                        // High orthogonality + Thin lines -> Dendrogram (Hierarchical Tree)
                        resolve('dendrogram');
                    } else if (colorRatio < 0.05) {
                        // Low color + Diagonal edges -> Line Chart
                        resolve('line_chart');
                    } else {
                        // Higher color density or mixed edges -> Scatter Plot
                        resolve('scatter_plot');
                    }
                    return;
                }

                // 2. It's a Solid Shape (Bar, Violin, Pie, Box)

                // Check Orthogonality (Straight lines vs Curves)
                if (orthogonalRatio > 0.85) {
                    // Mostly straight -> Bar or Box
                    resolve('bar_chart');
                    return;
                }

                // 3. Curved/Diagonal Shapes -> Violin, Pie
                // Violin plots have "wavy" edges (diagonal/curved).
                // Pie charts are circular.

                // Heuristic: Violin plots often have multiple disconnected shapes (groups).
                // Pie charts are usually one big shape.
                // But counting blobs is hard here.

                // If we are here: High Run Length (Solid), Low Orthogonality (Curved).
                // This is the definition of a Violin Plot (or Pie).
                // Given the user's context, Violin is a strong candidate.

                resolve('violin_plot');
            };
        });
    };

    const onDrop = useCallback(async (acceptedFiles) => {
        const file = acceptedFiles[0];
        if (file) {
            setAnalyzing(true);
            setDetectedType(null);
            setManualOverride(false);

            try {
                // 1. Try filename keywords first (High confidence)
                const name = file.name.toLowerCase();
                let type = null;
                if (name.includes('violin')) type = 'violin_plot';
                else if (name.includes('pie')) type = 'pie_chart';
                else if (name.includes('box')) type = 'boxplot';
                else if (name.includes('scatter')) type = 'scatter_plot';

                if (!type) {
                    // 2. Fallback to Image Analysis
                    type = await analyzeImageContent(file);
                }

                setDetectedType(type);
                onTypeDetected(type);
            } catch (err) {
                console.error("Analysis failed", err);
                setDetectedType('bar_chart');
                onTypeDetected('bar_chart');
            } finally {
                setAnalyzing(false);
            }
        }
    }, [onTypeDetected]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'image/*': ['.png', '.jpg', '.jpeg', '.svg']
        }
    });

    const handleManualChange = (e) => {
        const newType = e.target.value;
        setDetectedType(newType);
        onTypeDetected(newType);
    };

    return (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 mt-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Image className="w-5 h-5 text-slate-400" />
                Image to Chart
            </h2>

            <div
                {...getRootProps()}
                className={`p-6 border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-colors
          ${isDragActive ? 'border-purple-500 bg-purple-50' : 'border-slate-300 hover:border-slate-400 bg-slate-50'}`}
            >
                <input {...getInputProps()} />
                {analyzing ? (
                    <div className="flex flex-col items-center text-purple-600">
                        <Loader className="w-8 h-8 animate-spin mb-2" />
                        <span className="text-sm font-medium">Analyzing image...</span>
                    </div>
                ) : (
                    <>
                        <Image className="w-8 h-8 text-slate-400 mb-2" />
                        <p className="text-sm text-center text-slate-600">
                            Upload a chart image to detect its type
                        </p>
                    </>
                )}
            </div>

            {detectedType && !analyzing && (
                <div className="mt-4 p-3 bg-purple-50 border border-purple-100 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 text-purple-600" />
                            <span className="text-xs text-purple-600 uppercase font-semibold">Detected Type</span>
                        </div>
                        <button
                            onClick={(e) => { e.stopPropagation(); setManualOverride(!manualOverride); }}
                            className="text-xs text-purple-500 underline hover:text-purple-700"
                        >
                            Wrong type?
                        </button>
                    </div>

                    {manualOverride ? (
                        <select
                            value={detectedType}
                            onChange={handleManualChange}
                            className="w-full p-2 text-sm border border-purple-200 rounded bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        >
                            <option value="bar_chart">Bar Chart</option>
                            <option value="line_chart">Line Chart</option>
                            <option value="pie_chart">Pie Chart</option>
                            <option value="scatter_plot">Scatter Plot</option>
                            <option value="histogram">Histogram</option>
                            <option value="boxplot">Boxplot</option>
                            <option value="violin_plot">Violin Plot</option>
                            <option value="treemap">Treemap</option>
                            <option value="dendrogram">Dendrogram</option>
                        </select>
                    ) : (
                        <p className="text-lg font-bold text-purple-800 capitalize">{detectedType.replace('_', ' ')}</p>
                    )}
                </div>
            )}
        </div>
    );
};

export default ImageAnalyzer;
