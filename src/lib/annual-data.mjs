export const taiwanFirstYear = 2013;
export const taiwanLastYear = 2025;

// Imported spreadsheet dates use the Excel 1900 date system.
export function launchYear(value) {
  const text = String(value ?? '').trim();
  if (!text) return null;
  const start = text.match(/^(20\d{2})(?:\s*[-/.年]|$)/);
  if (start) return Number(start[1]);
  if (/^\d+(?:\.\d+)?$/.test(text)) {
    const serial = Number(text);
    if (serial >= 30000 && serial <= 80000) {
      return new Date(Date.UTC(1899, 11, 30) + Math.floor(serial) * 86400000).getUTCFullYear();
    }
  }
  return null;
}

export function taiwanAnnualRows(projects) {
  const rows = Array.from({ length: taiwanLastYear - taiwanFirstYear + 1 }, (_, index) => ({
    year: taiwanFirstYear + index, count: 0, completed: 0, failed: 0, amount: 0, backers: 0,
  }));
  for (const project of projects) {
    if (!['completed', 'failed'].includes(project.status)) continue;
    const year = launchYear(project.launch_date);
    if (year === null || year < taiwanFirstYear || year > taiwanLastYear) continue;
    const row = rows[year - taiwanFirstYear];
    row.count++;
    row[project.status]++;
    if (project.status === 'completed') {
      row.amount += Number(project.amount) || 0;
      row.backers += Number(project.backers) || 0;
    }
  }
  return rows;
}

// Same historical series as the existing Kickstarter chart, not live market data.
export const kickstarterAnnualRows = [38, 48, 20, 41.5, 17, 17, 15, 16.3, 22.9, 21.8, 20, 20.4, 26.1]
  .map((amount, index) => ({ year: String(2012 + index), amount }));