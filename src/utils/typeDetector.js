import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(customParseFormat);

export const detectColumnTypes = (data) => {
    if (!data || data.length === 0) return [];

    const columns = Object.keys(data[0]);
    const columnTypes = columns.map((col) => {
        const values = data.map((row) => row[col]).filter((v) => v !== null && v !== undefined && v !== '');

        if (values.length === 0) return { name: col, type: 'unknown', uniqueCount: 0, isUnique: false };

        const uniqueValues = new Set(values);
        const uniqueCount = uniqueValues.size;
        const isUnique = uniqueCount === values.length;

        // Check for Numeric
        const isNumeric = values.every((v) => !isNaN(parseFloat(v)) && isFinite(v));
        if (isNumeric) {
            return { name: col, type: 'numeric', uniqueCount, isUnique };
        }

        // Check for Date
        // Stricter date check: must be string, not just a number, and parseable
        const isDate = values.every((v) => {
            if (typeof v === 'number') return false; // Avoid numbers being treated as dates
            return dayjs(v).isValid();
        });
        if (isDate) {
            return { name: col, type: 'date', uniqueCount, isUnique };
        }

        // Check for Geographic keywords
        const lowerCol = col.toLowerCase();
        if (['country', 'city', 'state', 'region', 'lat', 'lon', 'latitude', 'longitude'].some(k => lowerCol.includes(k))) {
            return { name: col, type: 'geographic', uniqueCount, isUnique };
        }

        // Check for Categorical
        // If it's text and has relatively few unique values compared to total rows, or is explicitly text
        // We treat most text as categorical unless it's unique IDs
        if (uniqueCount <= 50 || uniqueCount < values.length * 0.9) {
            return { name: col, type: 'categorical', uniqueCount, isUnique };
        }

        return { name: col, type: 'text', uniqueCount, isUnique }; // High cardinality text (e.g. IDs, descriptions)
    });

    return columnTypes;
};
