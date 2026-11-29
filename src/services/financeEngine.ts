import {
  FinanceBudget,
  FinanceBudgetGroup,
  FinanceCategory,
  FinanceHubData,
  FinanceRecurringBill,
  FinanceRecurringFrequency,
  FinanceTransaction,
  FinanceWallet,
  FinanceWalletType,
} from '../types/models';

export const WALLET_TYPE_META: Record<
  FinanceWalletType,
  { label: string; shortLabel: string; icon: string; defaultColor: string; isCredit?: boolean }
> = {
  CASH: { label: 'Tiền Mặt', shortLabel: 'Tiền mặt', icon: '💵', defaultColor: '#5BAE93' },
  BANK: { label: 'Tài Khoản Ngân Hàng', shortLabel: 'Ngân hàng', icon: '🏦', defaultColor: '#4da6ff' },
  EWALLET: { label: 'Ví Điện Tử (MoMo/ZaloPay)', shortLabel: 'Ví điện tử', icon: '📱', defaultColor: '#d966a8' },
  CREDIT_CARD: {
    label: 'Thẻ Tín Dụng',
    shortLabel: 'Tín dụng',
    icon: '💳',
    defaultColor: '#e57373',
    isCredit: true,
  },
  SAVINGS: { label: 'Sổ Tiết Kiệm / Gửi NH', shortLabel: 'Tiết kiệm', icon: '🐷', defaultColor: '#f0c878' },
  INVESTMENT: { label: 'Đầu Tư (CP / Vàng / Crypto)', shortLabel: 'Đầu tư', icon: '📈', defaultColor: '#9575cd' },
};

export const BUDGET_GROUP_META: Record<
  FinanceBudgetGroup,
  { label: string; desc: string; color: string; icon: string }
> = {
  NEEDS: {
    label: 'Thiết yếu (Needs)',
    desc: 'Ăn uống, nhà ở, điện nước, di chuyển, y tế',
    color: '#5BAE93',
    icon: '🏠',
  },
  WANTS: {
    label: 'Mong muốn (Wants)',
    desc: 'Mua sắm, giải trí, cà phê, du lịch, đăng ký dịch vụ',
    color: '#f0c878',
    icon: '✨',
  },
  SAVINGS: {
    label: 'Tiết kiệm & Phát triển (Savings)',
    desc: 'Học tập, sách, tiết kiệm, đầu tư, trả nợ',
    color: '#64b5f6',
    icon: '🚀',
  },
};

export const RECURRING_FREQ_META: Record<
  FinanceRecurringFrequency,
  { label: string; monthlyMultiplier: number }
> = {
  DAILY: { label: 'Hàng ngày', monthlyMultiplier: 30 },
  WEEKLY: { label: 'Hàng tuần', monthlyMultiplier: 4.33 },
  MONTHLY: { label: 'Hàng tháng', monthlyMultiplier: 1 },
  YEARLY: { label: 'Hàng năm', monthlyMultiplier: 1 / 12 },
};

export function createDefaultFinanceWallets(nowMs: number = Date.now()): FinanceWallet[] {
  return [
    {
      id: 'w-cash',
      name: 'Tiền Mặt',
      type: 'CASH',
      initialBalance: 0,
      color: '#5BAE93',
      icon: '💵',
      note: 'Tiền mặt trong ví hằng ngày',
      includeInNetWorth: true,
      createdAt: nowMs,
    },
    {
      id: 'w-bank',
      name: 'Ngân Hàng Chính',
      type: 'BANK',
      initialBalance: 0,
      color: '#4da6ff',
      icon: '🏦',
      note: 'Tài khoản nhận lương & chuyển khoản',
      includeInNetWorth: true,
      createdAt: nowMs + 1,
    },
    {
      id: 'w-ewallet',
      name: 'Ví Điện Tử',
      type: 'EWALLET',
      initialBalance: 0,
      color: '#d966a8',
      icon: '📱',
      note: 'MoMo / ZaloPay / VNPay',
      includeInNetWorth: true,
      createdAt: nowMs + 2,
    },
    {
      id: 'w-savings',
      name: 'Quỹ Tiết Kiệm & Dự Phòng',
      type: 'SAVINGS',
      initialBalance: 0,
      color: '#f0c878',
      icon: '🐷',
      note: 'Tiết kiệm dài hạn & Quỹ khẩn cấp',
      includeInNetWorth: true,
      createdAt: nowMs + 3,
    },
  ];
}

export function createDefaultFinanceCategories(): FinanceCategory[] {
  return [
    // EXPENSE — NEEDS (Thiết yếu)
    { id: 'cat-food', name: 'Ăn uống', type: 'EXPENSE', icon: '🍜', color: '#ff8a65', budgetGroup: 'NEEDS', isSystem: true },
    { id: 'cat-groceries', name: 'Đi chợ & Siêu thị', type: 'EXPENSE', icon: '🛒', color: '#81c784', budgetGroup: 'NEEDS', isSystem: true },
    { id: 'cat-housing', name: 'Nhà ở & Điện nước', type: 'EXPENSE', icon: '🏠', color: '#4fc3f7', budgetGroup: 'NEEDS', isSystem: true },
    { id: 'cat-transport', name: 'Di chuyển & Xăng xe', type: 'EXPENSE', icon: '🛵', color: '#ffb74d', budgetGroup: 'NEEDS', isSystem: true },
    { id: 'cat-health', name: 'Sức khỏe & Y tế', type: 'EXPENSE', icon: '🩺', color: '#e57373', budgetGroup: 'NEEDS', isSystem: true },
    { id: 'cat-family', name: 'Gia đình & Hiếu hỉ', type: 'EXPENSE', icon: '👨‍👩‍👧', color: '#f06292', budgetGroup: 'NEEDS', isSystem: true },
    // EXPENSE — WANTS (Mong muốn)
    { id: 'cat-coffee', name: 'Cà phê & Giao lưu', type: 'EXPENSE', icon: '☕', color: '#d4a373', budgetGroup: 'WANTS', isSystem: true },
    { id: 'cat-shopping', name: 'Mua sắm & Quần áo', type: 'EXPENSE', icon: '🛍️', color: '#ba68c8', budgetGroup: 'WANTS', isSystem: true },
    { id: 'cat-entertainment', name: 'Giải trí & Du lịch', type: 'EXPENSE', icon: '🎬', color: '#7986cb', budgetGroup: 'WANTS', isSystem: true },
    { id: 'cat-subs', name: 'Đăng ký & Phần mềm', type: 'EXPENSE', icon: '☁️', color: '#4dd0e1', budgetGroup: 'WANTS', isSystem: true },
    { id: 'cat-sport', name: 'Thể thao & Gym', type: 'EXPENSE', icon: '🏋️', color: '#aed581', budgetGroup: 'WANTS', isSystem: true },
    // EXPENSE — SAVINGS / GROWTH
    { id: 'cat-education', name: 'Học tập & Sách', type: 'EXPENSE', icon: '📚', color: '#5BAE93', budgetGroup: 'SAVINGS', isSystem: true },
    { id: 'cat-invest-out', name: 'Tiết kiệm & Đầu tư', type: 'EXPENSE', icon: '💎', color: '#f0c878', budgetGroup: 'SAVINGS', isSystem: true },
    { id: 'cat-other-exp', name: 'Chi tiêu khác', type: 'EXPENSE', icon: '📦', color: '#90a4ae', budgetGroup: 'WANTS', isSystem: true },

    // INCOME
    { id: 'cat-salary', name: 'Lương chính', type: 'INCOME', icon: '💼', color: '#5BAE93', isSystem: true },
    { id: 'cat-bonus', name: 'Thưởng & Tăng ca', type: 'INCOME', icon: '🎁', color: '#f0c878', isSystem: true },
    { id: 'cat-freelance', name: 'Freelance & Làm thêm', type: 'INCOME', icon: '💻', color: '#4dd0e1', isSystem: true },
    { id: 'cat-invest-in', name: 'Lãi tiết kiệm / Đầu tư', type: 'INCOME', icon: '📈', color: '#81c784', isSystem: true },
    { id: 'cat-other-inc', name: 'Thu nhập khác', type: 'INCOME', icon: '💰', color: '#b39ddb', isSystem: true },
  ];
}

export function createDefaultFinanceHubData(nowMs: number = Date.now()): FinanceHubData {
  return {
    currency: 'VND',
    privacyMode: false,
    rule503020: { needsPct: 50, wantsPct: 30, savingsPct: 20 },
    wallets: createDefaultFinanceWallets(nowMs),
    categories: createDefaultFinanceCategories(),
    transactions: [],
    budgets: [],
    savingsGoals: [],
    recurringBills: [],
    debts: [],
  };
}

export function normalizeFinanceHubData(raw?: Partial<FinanceHubData> | null): FinanceHubData {
  const defaults = createDefaultFinanceHubData();
  if (!raw || typeof raw !== 'object') return defaults;
  const wallets =
    Array.isArray(raw.wallets) && raw.wallets.length > 0 ? raw.wallets : defaults.wallets;
  const categories =
    Array.isArray(raw.categories) && raw.categories.length > 0
      ? raw.categories
      : defaults.categories;
  const r50 = raw.rule503020;
  return {
    currency: typeof raw.currency === 'string' && raw.currency.trim() ? raw.currency : 'VND',
    privacyMode: Boolean(raw.privacyMode),
    rule503020:
      r50 &&
      typeof r50.needsPct === 'number' &&
      typeof r50.wantsPct === 'number' &&
      typeof r50.savingsPct === 'number'
        ? r50
        : defaults.rule503020,
    wallets,
    categories,
    transactions: Array.isArray(raw.transactions) ? raw.transactions : [],
    budgets: Array.isArray(raw.budgets) ? raw.budgets : [],
    savingsGoals: Array.isArray(raw.savingsGoals) ? raw.savingsGoals : [],
    recurringBills: Array.isArray(raw.recurringBills) ? raw.recurringBills : [],
    debts: Array.isArray(raw.debts) ? raw.debts : [],
  };
}

/* =============================================================================
   FORMATTING & DATE HELPERS
   ============================================================================= */

export function formatVnd(amount: number, privacyMode: boolean = false): string {
  if (privacyMode) return '•••••• ₫';
  const rounded = Math.round(Number(amount) || 0);
  const absFormatted = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${rounded < 0 ? '-' : ''}${absFormatted} ₫`;
}

export function formatSignedVnd(amount: number, privacyMode: boolean = false): string {
  if (privacyMode) return '•••••• ₫';
  const rounded = Math.round(Number(amount) || 0);
  if (rounded === 0) return '0 ₫';
  const sign = rounded > 0 ? '+' : '-';
  const absFormatted = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}${absFormatted} ₫`;
}

export function formatCompactVnd(amount: number, privacyMode: boolean = false): string {
  if (privacyMode) return '•••• ₫';
  const val = Number(amount) || 0;
  const sign = val < 0 ? '-' : '';
  const abs = Math.abs(val);
  if (abs >= 1_000_000_000) {
    return `${sign}${(abs / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '')} tỷ`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')} tr`;
  }
  if (abs >= 1_000) {
    return `${sign}${Math.round(abs / 1_000)}k`;
  }
  return `${sign}${Math.round(abs)} ₫`;
}

export function shiftMonthStr(monthStr: string, deltaMonths: number): string {
  const [y, m] = monthStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1 + deltaMonths, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabelVi(monthStr: string): string {
  const [y, m] = monthStr.split('-');
  return `Tháng ${Number(m)}/${y}`;
}

export function getDaysInMonth(monthStr: string): number {
  const [y, m] = monthStr.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

export function advanceRecurringDate(
  dateStr: string,
  frequency: FinanceRecurringFrequency
): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1, 12);
  if (frequency === 'DAILY') {
    dt.setDate(dt.getDate() + 1);
  } else if (frequency === 'WEEKLY') {
    dt.setDate(dt.getDate() + 7);
  } else if (frequency === 'MONTHLY') {
    const targetMonth = dt.getMonth() + 1;
    dt.setMonth(targetMonth);
    // Clamp month-end overflow (e.g. Jan 31 -> Feb 28)
    if (dt.getMonth() !== targetMonth % 12) {
      dt.setDate(0);
    }
  } else if (frequency === 'YEARLY') {
    const origMonth = dt.getMonth();
    dt.setFullYear(dt.getFullYear() + 1);
    // Clamp leap-day overflow (e.g. 2024-02-29 -> 2025-02-28)
    if (dt.getMonth() !== origMonth) {
      dt.setDate(0);
    }
  }
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

function diffCalendarDays(fromDateStr: string, toDateStr: string): number {
  const [y1, m1, d1] = fromDateStr.split('-').map(Number);
  const [y2, m2, d2] = toDateStr.split('-').map(Number);
  const ms1 = Date.UTC(y1, (m1 || 1) - 1, d1 || 1);
  const ms2 = Date.UTC(y2, (m2 || 1) - 1, d2 || 1);
  return Math.round((ms2 - ms1) / 86400000);
}

/* =============================================================================
   CORE CALCULATIONS: WALLET BALANCES & NET WORTH
   ============================================================================= */

export function computeWalletBalances(data: FinanceHubData): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const w of data.wallets || []) {
    balances[w.id] = Number(w.initialBalance) || 0;
  }
  for (const tx of data.transactions || []) {
    const amt = Math.max(0, Number(tx.amount) || 0);
    if (amt <= 0) continue;
    if (tx.type === 'INCOME') {
      if (tx.walletId in balances) balances[tx.walletId] += amt;
    } else if (tx.type === 'EXPENSE') {
      if (tx.walletId in balances) balances[tx.walletId] -= amt;
    } else if (tx.type === 'TRANSFER') {
      if (tx.walletId in balances) balances[tx.walletId] -= amt;
      if (tx.toWalletId && tx.toWalletId in balances) balances[tx.toWalletId] += amt;
    }
  }
  return balances;
}

export interface NetWorthSummary {
  netWorth: number;
  totalAssets: number;
  totalLiquid: number;
  totalSavingsInvest: number;
  totalCreditDebt: number;
  totalIOwe: number;
  totalOwedToMe: number;
  totalLiabilities: number;
  walletBalances: Record<string, number>;
}

export function computeNetWorthSummary(data: FinanceHubData): NetWorthSummary {
  const walletBalances = computeWalletBalances(data);
  let totalLiquid = 0;
  let totalSavingsInvest = 0;
  let totalCreditDebt = 0;

  for (const w of data.wallets || []) {
    if (w.archived || !w.includeInNetWorth) continue;
    const bal = walletBalances[w.id] ?? 0;
    if (w.type === 'CREDIT_CARD') {
      if (bal < 0) {
        totalCreditDebt += Math.abs(bal);
      } else {
        totalLiquid += bal;
      }
    } else if (w.type === 'SAVINGS' || w.type === 'INVESTMENT') {
      totalSavingsInvest += bal;
    } else {
      totalLiquid += bal;
    }
  }

  let totalIOwe = 0;
  let totalOwedToMe = 0;
  for (const d of data.debts || []) {
    if (d.isSettled) continue;
    const rem = Math.max(0, (Number(d.totalAmount) || 0) - (Number(d.paidAmount) || 0));
    if (rem <= 0) continue;
    if (d.direction === 'I_OWE') totalIOwe += rem;
    else totalOwedToMe += rem;
  }

  const totalAssets = totalLiquid + totalSavingsInvest;
  const totalLiabilities = totalCreditDebt + totalIOwe;
  const netWorth = totalAssets + totalOwedToMe - totalLiabilities;

  return {
    netWorth,
    totalAssets,
    totalLiquid,
    totalSavingsInvest,
    totalCreditDebt,
    totalIOwe,
    totalOwedToMe,
    totalLiabilities,
    walletBalances,
  };
}

/* =============================================================================
   MONTHLY CASHFLOW, CATEGORY BREAKDOWN & PROJECTION
   ============================================================================= */

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  icon: string;
  color: string;
  budgetGroup?: FinanceBudgetGroup;
  amount: number;
  pct: number;
  count: number;
}

export interface MonthCashflowSummary {
  monthStr: string;
  totalIncome: number;
  totalExpense: number;
  netCashflow: number;
  savingsRatePct: number;
  prevIncome: number;
  prevExpense: number;
  expenseDeltaPct: number | null;
  incomeDeltaPct: number | null;
  expenseByCategory: CategoryBreakdownItem[];
  incomeByCategory: CategoryBreakdownItem[];
  dailyExpenseSeries: Array<{ day: number; date: string; amount: number }>;
  avgDailyExpense: number;
  projectedMonthExpense: number;
  txCount: number;
}

export function computeMonthCashflow(
  data: FinanceHubData,
  monthStr: string,
  todayStr: string
): MonthCashflowSummary {
  const catMap = new Map<string, FinanceCategory>();
  for (const c of data.categories || []) catMap.set(c.id, c);

  const prevMonthStr = shiftMonthStr(monthStr, -1);
  const daysInMonth = getDaysInMonth(monthStr);
  const dailyTotals = new Array<number>(daysInMonth).fill(0);

  let totalIncome = 0;
  let totalExpense = 0;
  let prevIncome = 0;
  let prevExpense = 0;
  let txCount = 0;

  const expCatMap = new Map<string, { amount: number; count: number }>();
  const incCatMap = new Map<string, { amount: number; count: number }>();

  for (const tx of data.transactions || []) {
    if (!tx || typeof tx.date !== 'string') continue;
    const amt = Math.max(0, Number(tx.amount) || 0);
    if (amt <= 0) continue;

    if (tx.date.startsWith(monthStr)) {
      txCount++;
      if (tx.type === 'INCOME') {
        totalIncome += amt;
        const cid = tx.categoryId || 'cat-other-inc';
        const cur = incCatMap.get(cid) || { amount: 0, count: 0 };
        cur.amount += amt;
        cur.count += 1;
        incCatMap.set(cid, cur);
      } else if (tx.type === 'EXPENSE') {
        totalExpense += amt;
        const cid = tx.categoryId || 'cat-other-exp';
        const cur = expCatMap.get(cid) || { amount: 0, count: 0 };
        cur.amount += amt;
        cur.count += 1;
        expCatMap.set(cid, cur);

        const dayNum = Number(tx.date.slice(8, 10));
        if (dayNum >= 1 && dayNum <= daysInMonth) {
          dailyTotals[dayNum - 1] += amt;
        }
      }
    } else if (tx.date.startsWith(prevMonthStr)) {
      if (tx.type === 'INCOME') prevIncome += amt;
      else if (tx.type === 'EXPENSE') prevExpense += amt;
    }
  }

  const toBreakdown = (
    map: Map<string, { amount: number; count: number }>,
    total: number,
    fallbackName: string
  ): CategoryBreakdownItem[] => {
    return Array.from(map.entries())
      .map(([cid, info]) => {
        const meta = catMap.get(cid);
        return {
          categoryId: cid,
          name: meta?.name || fallbackName,
          icon: meta?.icon || '📦',
          color: meta?.color || '#90a4ae',
          budgetGroup: meta?.budgetGroup,
          amount: info.amount,
          pct: total > 0 ? Math.round((info.amount / total) * 1000) / 10 : 0,
          count: info.count,
        };
      })
      .sort((a, b) => b.amount - a.amount);
  };

  const netCashflow = totalIncome - totalExpense;
  const savingsRatePct =
    totalIncome > 0 ? Math.round((netCashflow / totalIncome) * 100) : totalExpense > 0 ? -100 : 0;

  const expenseDeltaPct =
    prevExpense > 0 ? Math.round(((totalExpense - prevExpense) / prevExpense) * 100) : null;
  const incomeDeltaPct =
    prevIncome > 0 ? Math.round(((totalIncome - prevIncome) / prevIncome) * 100) : null;

  const isCurrentMonth = todayStr.startsWith(monthStr);
  const elapsedDays = isCurrentMonth
    ? Math.max(1, Math.min(daysInMonth, Number(todayStr.slice(8, 10)) || 1))
    : daysInMonth;
  const avgDailyExpense = Math.round(totalExpense / elapsedDays);
  const projectedMonthExpense = isCurrentMonth
    ? Math.round(avgDailyExpense * daysInMonth)
    : totalExpense;

  const dailyExpenseSeries = dailyTotals.map((amount, idx) => ({
    day: idx + 1,
    date: `${monthStr}-${String(idx + 1).padStart(2, '0')}`,
    amount,
  }));

  return {
    monthStr,
    totalIncome,
    totalExpense,
    netCashflow,
    savingsRatePct,
    prevIncome,
    prevExpense,
    expenseDeltaPct,
    incomeDeltaPct,
    expenseByCategory: toBreakdown(expCatMap, totalExpense, 'Chi khác'),
    incomeByCategory: toBreakdown(incCatMap, totalIncome, 'Thu khác'),
    dailyExpenseSeries,
    avgDailyExpense,
    projectedMonthExpense,
    txCount,
  };
}

export interface MultiMonthTrendPoint {
  monthStr: string;
  shortLabel: string;
  income: number;
  expense: number;
  net: number;
}

export function computeMultiMonthTrend(
  data: FinanceHubData,
  endMonthStr: string,
  monthsCount: number = 6
): MultiMonthTrendPoint[] {
  const points: MultiMonthTrendPoint[] = [];
  const monthBuckets = new Map<string, { income: number; expense: number }>();

  for (let i = monthsCount - 1; i >= 0; i--) {
    const mStr = shiftMonthStr(endMonthStr, -i);
    monthBuckets.set(mStr, { income: 0, expense: 0 });
  }

  for (const tx of data.transactions || []) {
    if (!tx || typeof tx.date !== 'string') continue;
    const mKey = tx.date.slice(0, 7);
    const bucket = monthBuckets.get(mKey);
    if (!bucket) continue;
    const amt = Math.max(0, Number(tx.amount) || 0);
    if (tx.type === 'INCOME') bucket.income += amt;
    else if (tx.type === 'EXPENSE') bucket.expense += amt;
  }

  for (const [mStr, b] of monthBuckets.entries()) {
    points.push({
      monthStr: mStr,
      shortLabel: `T${Number(mStr.slice(5, 7))}`,
      income: b.income,
      expense: b.expense,
      net: b.income - b.expense,
    });
  }
  return points;
}

/* =============================================================================
   BUDGETS & 50/30/20 ENVELOPE ENGINE
   ============================================================================= */

export interface BudgetProgressItem {
  budget: FinanceBudget;
  categoryName: string;
  icon: string;
  color: string;
  limitAmount: number;
  spentAmount: number;
  remainingAmount: number;
  pct: number;
  dailySafeSpend: number;
  daysLeftInMonth: number;
  status: 'SAFE' | 'WARNING' | 'EXCEEDED';
}

export function computeBudgetProgress(
  data: FinanceHubData,
  monthStr: string,
  todayStr: string
): BudgetProgressItem[] {
  const catMap = new Map<string, FinanceCategory>();
  for (const c of data.categories || []) catMap.set(c.id, c);

  // Pick month-specific budget first, fallback to DEFAULT budget per categoryId
  const effectiveMap = new Map<string, FinanceBudget>();
  for (const b of data.budgets || []) {
    if (b.monthKey === 'DEFAULT' && !effectiveMap.has(b.categoryId)) {
      effectiveMap.set(b.categoryId, b);
    }
  }
  for (const b of data.budgets || []) {
    if (b.monthKey === monthStr) {
      effectiveMap.set(b.categoryId, b);
    }
  }

  let totalSpent = 0;
  const spentByCat = new Map<string, number>();
  for (const tx of data.transactions || []) {
    if (tx.type !== 'EXPENSE' || !tx.date.startsWith(monthStr)) continue;
    const amt = Math.max(0, Number(tx.amount) || 0);
    totalSpent += amt;
    const cid = tx.categoryId || 'cat-other-exp';
    spentByCat.set(cid, (spentByCat.get(cid) || 0) + amt);
  }

  const daysInMonth = getDaysInMonth(monthStr);
  const daysLeftInMonth = todayStr.startsWith(monthStr)
    ? Math.max(1, daysInMonth - (Number(todayStr.slice(8, 10)) || 1) + 1)
    : todayStr < `${monthStr}-01`
    ? daysInMonth
    : 1;

  const items: BudgetProgressItem[] = [];
  for (const b of effectiveMap.values()) {
    if (b.limitAmount <= 0) continue;
    const isOverall = b.categoryId === 'ALL_EXPENSE';
    const cat = catMap.get(b.categoryId);
    const spent = isOverall ? totalSpent : spentByCat.get(b.categoryId) || 0;
    const remaining = b.limitAmount - spent;
    const pct = Math.round((spent / b.limitAmount) * 100);
    const status: BudgetProgressItem['status'] =
      pct >= 100 ? 'EXCEEDED' : pct >= 80 ? 'WARNING' : 'SAFE';

    items.push({
      budget: b,
      categoryName: isOverall ? 'Tổng Ngân Sách Tháng' : cat?.name || 'Danh mục',
      icon: isOverall ? '🎯' : cat?.icon || '📦',
      color: isOverall ? '#f0c878' : cat?.color || '#5BAE93',
      limitAmount: b.limitAmount,
      spentAmount: spent,
      remainingAmount: remaining,
      pct,
      dailySafeSpend: remaining > 0 ? Math.floor(remaining / daysLeftInMonth) : 0,
      daysLeftInMonth,
      status,
    });
  }

  return items.sort((a, b) => {
    if (a.budget.categoryId === 'ALL_EXPENSE') return -1;
    if (b.budget.categoryId === 'ALL_EXPENSE') return 1;
    return b.pct - a.pct;
  });
}

export interface Rule503020Result {
  baseIncome: number;
  needs: { actual: number; pct: number; targetPct: number; targetAmount: number };
  wants: { actual: number; pct: number; targetPct: number; targetAmount: number };
  savings: { actual: number; pct: number; targetPct: number; targetAmount: number };
}

export function computeRule503020(data: FinanceHubData, monthStr: string): Rule503020Result {
  const catMap = new Map<string, FinanceCategory>();
  for (const c of data.categories || []) catMap.set(c.id, c);

  let totalIncome = 0;
  let needsActual = 0;
  let wantsActual = 0;
  let explicitSavingsExpense = 0;
  let totalExpense = 0;

  for (const tx of data.transactions || []) {
    if (!tx.date.startsWith(monthStr)) continue;
    const amt = Math.max(0, Number(tx.amount) || 0);
    if (tx.type === 'INCOME') {
      totalIncome += amt;
    } else if (tx.type === 'EXPENSE') {
      totalExpense += amt;
      const grp = catMap.get(tx.categoryId || '')?.budgetGroup || 'WANTS';
      if (grp === 'NEEDS') needsActual += amt;
      else if (grp === 'SAVINGS') explicitSavingsExpense += amt;
      else wantsActual += amt;
    }
  }

  // Savings includes explicit savings/education/investment outflows PLUS unspent monthly income surplus
  const unspentSurplus = Math.max(0, totalIncome - totalExpense);
  const savingsActual = explicitSavingsExpense + unspentSurplus;
  const base = totalIncome > 0 ? totalIncome : Math.max(1, needsActual + wantsActual + savingsActual);

  const needsTargetPct = data.rule503020?.needsPct ?? 50;
  const wantsTargetPct = data.rule503020?.wantsPct ?? 30;
  const savingsTargetPct = data.rule503020?.savingsPct ?? 20;

  return {
    baseIncome: totalIncome,
    needs: {
      actual: needsActual,
      pct: Math.round((needsActual / base) * 100),
      targetPct: needsTargetPct,
      targetAmount: Math.round((totalIncome * needsTargetPct) / 100),
    },
    wants: {
      actual: wantsActual,
      pct: Math.round((wantsActual / base) * 100),
      targetPct: wantsTargetPct,
      targetAmount: Math.round((totalIncome * wantsTargetPct) / 100),
    },
    savings: {
      actual: savingsActual,
      pct: Math.round((savingsActual / base) * 100),
      targetPct: savingsTargetPct,
      targetAmount: Math.round((totalIncome * savingsTargetPct) / 100),
    },
  };
}

/* =============================================================================
   RECURRING BILLS & FINANCIAL HEALTH SCORE
   ============================================================================= */

export interface UpcomingBillInfo {
  bill: FinanceRecurringBill;
  daysUntil: number;
  status: 'OVERDUE' | 'DUE_TODAY' | 'SOON' | 'UPCOMING';
}

export function computeUpcomingBills(
  data: FinanceHubData,
  todayStr: string
): UpcomingBillInfo[] {
  const list: UpcomingBillInfo[] = [];
  for (const bill of data.recurringBills || []) {
    if (!bill.active) continue;
    const daysUntil = diffCalendarDays(todayStr, bill.nextDueDate);
    const status: UpcomingBillInfo['status'] =
      daysUntil < 0
        ? 'OVERDUE'
        : daysUntil === 0
        ? 'DUE_TODAY'
        : daysUntil <= 5
        ? 'SOON'
        : 'UPCOMING';
    list.push({ bill, daysUntil, status });
  }
  return list.sort((a, b) => a.daysUntil - b.daysUntil);
}

export interface FinancialHealthReport {
  score: number; // 0..100
  grade: 'XUẤT SẮC' | 'TỐT' | 'ỔN ĐỊNH' | 'CẦN CẢI THIỆN';
  runwayMonths: number;
  debtToAssetPct: number;
  pillars: Array<{
    id: string;
    title: string;
    score: number;
    maxScore: number;
    metricText: string;
    advice: string;
  }>;
}

export function computeFinancialHealthScore(
  data: FinanceHubData,
  monthStr: string,
  todayStr: string
): FinancialHealthReport {
  const nw = computeNetWorthSummary(data);
  const cf = computeMonthCashflow(data, monthStr, todayStr);
  const budgets = computeBudgetProgress(data, monthStr, todayStr);

  // Pillar 1: Savings Rate (max 30 pts) — >= 20% gets full 30
  const srScore =
    cf.totalIncome <= 0
      ? 12
      : cf.savingsRatePct >= 25
      ? 30
      : cf.savingsRatePct >= 20
      ? 26
      : cf.savingsRatePct >= 10
      ? 18
      : cf.savingsRatePct > 0
      ? 10
      : 0;

  // Pillar 2: Budget Discipline (max 25 pts)
  let budgetScore = 18;
  let budgetMetric = 'Chưa đặt ngân sách';
  let budgetAdvice = 'Thiết lập hạn mức chi tiêu cho 3–5 danh mục chính để kiểm soát dòng tiền chủ động.';
  if (budgets.length > 0) {
    const exceeded = budgets.filter((b) => b.status === 'EXCEEDED').length;
    const warned = budgets.filter((b) => b.status === 'WARNING').length;
    budgetScore = Math.max(0, 25 - exceeded * 9 - warned * 3);
    budgetMetric = `${budgets.length - exceeded}/${budgets.length} ngân sách trong hạn mức`;
    budgetAdvice =
      exceeded > 0
        ? `Có ${exceeded} danh mục vượt ngân sách tháng này — hãy cắt giảm chi tiêu không thiết yếu.`
        : 'Bạn đang giữ kỷ luật ngân sách rất tốt trong tháng này!';
  }

  // Pillar 3: Emergency Runway (max 25 pts) — liquid + savings vs monthly expense
  const trend3 = computeMultiMonthTrend(data, monthStr, 3);
  const nonZeroExpMonths = trend3.filter((p) => p.expense > 0);
  const avgMonthlyBurn =
    nonZeroExpMonths.length > 0
      ? nonZeroExpMonths.reduce((s, p) => s + p.expense, 0) / nonZeroExpMonths.length
      : cf.totalExpense;
  const runwayMonths =
    avgMonthlyBurn > 0
      ? Math.round((Math.max(0, nw.totalAssets) / avgMonthlyBurn) * 10) / 10
      : nw.totalAssets > 0
      ? 6
      : 0;
  const runwayScore =
    avgMonthlyBurn <= 0 && nw.totalAssets <= 0
      ? 10
      : runwayMonths >= 6
      ? 25
      : runwayMonths >= 3
      ? 19
      : runwayMonths >= 1
      ? 12
      : 4;

  // Pillar 4: Debt Safety (max 20 pts)
  const debtToAssetPct =
    nw.totalAssets > 0
      ? Math.round((nw.totalLiabilities / nw.totalAssets) * 100)
      : nw.totalLiabilities > 0
      ? 100
      : 0;
  const debtScore =
    nw.totalLiabilities === 0
      ? 20
      : debtToAssetPct <= 20
      ? 16
      : debtToAssetPct <= 50
      ? 10
      : 4;

  const totalScore = Math.max(0, Math.min(100, srScore + budgetScore + runwayScore + debtScore));
  const grade: FinancialHealthReport['grade'] =
    totalScore >= 85
      ? 'XUẤT SẮC'
      : totalScore >= 70
      ? 'TỐT'
      : totalScore >= 50
      ? 'ỔN ĐỊNH'
      : 'CẦN CẢI THIỆN';

  return {
    score: totalScore,
    grade,
    runwayMonths,
    debtToAssetPct,
    pillars: [
      {
        id: 'savings',
        title: 'Tỷ lệ tiết kiệm tháng',
        score: srScore,
        maxScore: 30,
        metricText: cf.totalIncome > 0 ? `${cf.savingsRatePct}% thu nhập` : 'Chưa ghi thu nhập',
        advice:
          cf.savingsRatePct >= 20
            ? 'Tuyệt vời! Bạn đạt chuẩn tiết kiệm ≥20% thu nhập.'
            : 'Mục tiêu vàng là giữ lại ít nhất 20% thu nhập mỗi tháng ngay khi nhận lương.',
      },
      {
        id: 'budget',
        title: 'Kỷ luật ngân sách',
        score: budgetScore,
        maxScore: 25,
        metricText: budgetMetric,
        advice: budgetAdvice,
      },
      {
        id: 'runway',
        title: 'Quỹ dự phòng sinh hoạt',
        score: runwayScore,
        maxScore: 25,
        metricText: avgMonthlyBurn > 0 ? `${runwayMonths} tháng chi tiêu` : 'Chưa đủ dữ liệu chi',
        advice:
          runwayMonths >= 6
            ? 'Vững vàng! Quỹ dự phòng đủ sống ≥6 tháng không cần lo lắng.'
            : 'Hãy ưu tiên tích lũy quỹ khẩn cấp tương đương 3–6 tháng chi phí thiết yếu.',
      },
      {
        id: 'debt',
        title: 'An toàn nợ & tín dụng',
        score: debtScore,
        maxScore: 20,
        metricText:
          nw.totalLiabilities === 0 ? '0 ₫ nợ phải trả' : `Tỷ lệ nợ/tài sản ${debtToAssetPct}%`,
        advice:
          nw.totalLiabilities === 0
            ? 'Hoàn toàn không có gánh nặng nợ nần.'
            : 'Ưu tiên tất toán các khoản nợ lãi suất cao / dư nợ thẻ tín dụng trước kỳ sao kê.',
      },
    ],
  };
}

/* =============================================================================
   CSV EXPORT (EXCEL UTF-8 BOM READY)
   ============================================================================= */

function csvEscape(val: string | number): string {
  const s = String(val ?? '');
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildTransactionsCsv(
  data: FinanceHubData,
  txs: FinanceTransaction[]
): string {
  const wMap = new Map((data.wallets || []).map((w) => [w.id, w.name]));
  const cMap = new Map((data.categories || []).map((c) => [c.id, c.name]));
  const headers = ['Ngày', 'Loại', 'Số tiền (VND)', 'Ví nguồn', 'Ví đích', 'Danh mục', 'Ghi chú', 'Tags'];
  const rows = txs.map((tx) => {
    const typeLabel =
      tx.type === 'INCOME' ? 'Thu nhập' : tx.type === 'EXPENSE' ? 'Chi tiêu' : 'Chuyển khoản';
    return [
      tx.date,
      typeLabel,
      tx.type === 'EXPENSE' ? -Math.abs(tx.amount) : Math.abs(tx.amount),
      wMap.get(tx.walletId) || tx.walletId,
      tx.toWalletId ? wMap.get(tx.toWalletId) || tx.toWalletId : '',
      tx.categoryId ? cMap.get(tx.categoryId) || tx.categoryId : '',
      tx.note || '',
      (tx.tags || []).join('; '),
    ]
      .map(csvEscape)
      .join(',');
  });
  return '\uFEFF' + [headers.map(csvEscape).join(','), ...rows].join('\r\n');
}
