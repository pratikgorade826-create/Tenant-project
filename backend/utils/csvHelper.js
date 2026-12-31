const FORMULA_TRIGGER = /^[=+\-@\t\r]|^\s+[=+\-@]/;

/**
 * Neutralizes spreadsheet formula injection and applies RFC 4180 CSV escaping.
 */
const escapeCsvCell = (value) => {
    if (value === null || value === undefined) {
        return '';
    }

    let str = typeof value === 'string' ? value : String(value);

    if (FORMULA_TRIGGER.test(str)) {
        str = `'${str}`;
    }

    if (/[",\r\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }

    return str;
};

const serializeCsvRow = (values) => {
    return values.map(escapeCsvCell).join(',');
};

const buildCsvDocument = (headers, rows) => {
    const lines = [serializeCsvRow(headers), ...rows.map(serializeCsvRow)];
    return `${lines.join('\r\n')}\r\n`;
};

module.exports = {
    escapeCsvCell,
    serializeCsvRow,
    buildCsvDocument
};