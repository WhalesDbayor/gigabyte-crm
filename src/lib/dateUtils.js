/**
 * Date filtering and grouping utilities for Gigabyte CRM
 */

export function parseDate(val) {
  if (!val) return null;
  const str = String(val).trim();
  if (!str) return null;
  const d = new Date(str);
  return isNaN(d.getTime()) ? null : d;
}

// Format a date to standard YYYY-MM-DD
export function toISODateString(date) {
  if (!date) return '';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
}

// Start & End of Today
export function getTodayRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

// Start & End of Current Week (Monday to Sunday)
export function getThisWeekRange() {
  const now = new Date();
  const day = now.getDay(); // 0 is Sun, 1 is Mon...
  const diffToMon = (day === 0 ? -6 : 1) - day;
  const start = new Date(now);
  start.setDate(now.getDate() + diffToMon);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

// Start & End of Current Month
export function getThisMonthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  return { start, end };
}

// Start & End of Last Month
export function getLastMonthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
  return { start, end };
}

// Start & End of Current Year
export function getThisYearRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
  const end = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
  return { start, end };
}

/**
 * Filter an array of items based on a date period ('ALL', 'TODAY', 'WEEK', 'MONTH', 'LAST_MONTH', 'YEAR')
 * @param {Array} items
 * @param {string} period - 'ALL' | 'TODAY' | 'WEEK' | 'MONTH' | 'LAST_MONTH' | 'YEAR'
 * @param {string|Function} dateKeyOrFn - field name (e.g. 'created_at') or accessor function
 */
export function filterByPeriod(items, period, dateKeyOrFn) {
  if (!period || period === 'ALL') return items;

  let range;
  if (period === 'TODAY') range = getTodayRange();
  else if (period === 'WEEK') range = getThisWeekRange();
  else if (period === 'MONTH') range = getThisMonthRange();
  else if (period === 'LAST_MONTH') range = getLastMonthRange();
  else if (period === 'YEAR') range = getThisYearRange();
  else return items;

  const { start, end } = range;

  return items.filter(item => {
    let rawDate;
    if (typeof dateKeyOrFn === 'function') {
      rawDate = dateKeyOrFn(item);
    } else {
      rawDate = item[dateKeyOrFn];
    }
    const d = parseDate(rawDate);
    if (!d) return false;
    return d >= start && d <= end;
  });
}

/**
 * Group an array of items by readable month (e.g. "October 2026", "September 2026")
 * @param {Array} items
 * @param {string|Function} dateKeyOrFn
 */
export function groupByMonth(items, dateKeyOrFn) {
  const groups = {};

  items.forEach(item => {
    let rawDate = typeof dateKeyOrFn === 'function' ? dateKeyOrFn(item) : item[dateKeyOrFn];
    const d = parseDate(rawDate);
    const key = d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` : 'Undated';
    const label = d ? d.toLocaleString('default', { month: 'long', year: 'numeric' }) : 'Undated / Earlier';

    if (!groups[key]) {
      groups[key] = {
        key,
        label,
        items: []
      };
    }
    groups[key].items.push(item);
  });

  // Sort descending by month key (latest month first)
  return Object.values(groups).sort((a, b) => {
    if (a.key === 'Undated') return 1;
    if (b.key === 'Undated') return -1;
    return b.key.localeCompare(a.key);
  });
}
