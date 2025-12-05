import React, { useState } from 'react';
import {
    BarChart2, PieChart, TrendingUp, Activity, AlertTriangle, Box, GitMerge, Map, Grid,
    Circle, Disc, Hexagon, Type, Columns, Network, Sun, Layers, ChevronDown, ChevronUp
} from 'lucide-react';

const SuggestionList = ({ suggestions, onSelect, selectedSuggestion }) => {
    const [expandedCategories, setExpandedCategories] = useState({});

    if (!suggestions || suggestions.length === 0) return null;

    const toggleCategory = (type) => {
        setExpandedCategories(prev => ({
            ...prev,
            [type]: !prev[type]
        }));
    };

    const getIcon = (type) => {
        switch (type) {
            case 'bar_chart': return <BarChart2 className="w-6 h-6" />;
            case 'stacked_bar_chart': return <Layers className="w-6 h-6" />;
            case 'circular_barplot': return <BarChart2 className="w-6 h-6 rounded-full" />;
            case 'lollipop_chart': return <GitMerge className="w-6 h-6 rotate-90" />;
            case 'pie_chart': return <PieChart className="w-6 h-6" />;
            case 'donut_chart': return <Disc className="w-6 h-6" />;
            case 'line_chart': return <TrendingUp className="w-6 h-6" />;
            case 'area_chart': return <Activity className="w-6 h-6" />;
            case 'streamgraph': return <Activity className="w-6 h-6" />;
            case 'scatter_plot': return <Grid className="w-6 h-6" />;
            case 'bubble_chart': return <Circle className="w-6 h-6" />;
            case 'density_plot_2d': return <Grid className="w-6 h-6 opacity-50" />;
            case 'treemap': return <Box className="w-6 h-6" />;
            case 'sunburst': return <Sun className="w-6 h-6" />;
            case 'dendrogram': return <Network className="w-6 h-6" />;
            case 'histogram': return <BarChart2 className="w-6 h-6" />;
            case 'density_plot': return <Activity className="w-6 h-6" />;
            case 'boxplot': return <Box className="w-6 h-6" />;
            case 'violin_plot': return <Activity className="w-6 h-6" />;
            case 'ridgeline_plot': return <Activity className="w-6 h-6" />;
            case 'radar_chart': return <Hexagon className="w-6 h-6" />;
            case 'parallel_coordinates': return <Columns className="w-6 h-6" />;
            case 'heatmap': return <Grid className="w-6 h-6" />;
            case 'pair_plot': return <Grid className="w-6 h-6" />;
            case 'wordcloud': return <Type className="w-6 h-6" />;
            case 'bubble_map': return <Map className="w-6 h-6" />;
            default: return <BarChart2 className="w-6 h-6" />;
        }
    };

    // Group suggestions by type
    const groupedSuggestions = suggestions.reduce((acc, suggestion) => {
        const type = suggestion.type;
        if (!acc[type]) acc[type] = [];
        acc[type].push(suggestion);
        return acc;
    }, {});

    return (
        <div className="space-y-4">
            {Object.entries(groupedSuggestions).map(([type, items]) => (
                <div key={type} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div
                        onClick={() => toggleCategory(type)}
                        className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50 transition-colors select-none"
                    >
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                                {getIcon(type)}
                            </div>
                            <h3 className="text-lg font-bold text-slate-800 capitalize">
                                {type.replace(/_/g, ' ')}
                            </h3>
                            <span className="text-xs font-medium px-2 py-1 bg-slate-100 rounded-full text-slate-500">
                                {items.length} options
                            </span>
                        </div>
                        {expandedCategories[type] ? (
                            <ChevronUp className="w-5 h-5 text-slate-400" />
                        ) : (
                            <ChevronDown className="w-5 h-5 text-slate-400" />
                        )}
                    </div>

                    {expandedCategories[type] && (
                        <div className="p-4 border-t border-slate-100 bg-slate-50/30">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {items.map((suggestion, idx) => (
                                    <div
                                        key={idx}
                                        onClick={() => onSelect(suggestion)}
                                        className={`p-4 rounded-lg border cursor-pointer transition-all hover:shadow-md flex flex-col h-full bg-white
                                        ${selectedSuggestion === suggestion
                                                ? 'border-blue-500 ring-1 ring-blue-500'
                                                : 'border-slate-200 hover:border-blue-300'}`}
                                    >
                                        <h4 className="font-semibold text-slate-800 mb-1 text-sm">{suggestion.title}</h4>
                                        <p className="text-xs text-slate-600 mb-3 line-clamp-2">{suggestion.description}</p>

                                        <div className="mt-auto">
                                            <div className="text-[10px] text-slate-500 bg-slate-50 p-1.5 rounded border border-slate-100 mb-1">
                                                <strong>Why?</strong> {suggestion.rationale}
                                            </div>

                                            {suggestion.warnings && suggestion.warnings.length > 0 && (
                                                <div className="flex items-start gap-1 text-[10px] text-amber-600 bg-amber-50 p-1.5 rounded border border-amber-100">
                                                    <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                                                    <span>{suggestion.warnings[0]}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
};

export default SuggestionList;
