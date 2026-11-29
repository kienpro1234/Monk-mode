import React, { useCallback, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowDownLeft,
  ArrowRightLeft,
  ArrowUpRight,
  BarChart3,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Handshake,
  Image as ImageIcon,
  Landmark,
  PieChart,
  PiggyBank,
  Plus,
  Receipt,
  Repeat,
  Scale,
  Search,
  Sparkles,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
  Upload,
  Wallet,
} from 'lucide-react';
import {
  FinanceBudget,
  FinanceCategory,
  FinanceDebtRecord,
  FinanceHubData,
  FinanceRecurringBill,
  FinanceSavingsGoal,
  FinanceTransaction,
  FinanceTransactionType,
  FinanceWallet,
  ZoomedPhotoPayload,
} from '../types/models';
import {
  BUDGET_GROUP_META,
  RECURRING_FREQ_META,
  WALLET_TYPE_META,
  advanceRecurringDate,
  buildTransactionsCsv,
  computeBudgetProgress,
  computeFinancialHealthScore,
  computeMonthCashflow,
  computeMultiMonthTrend,
  computeNetWorthSummary,
  computeRule503020,
  computeUpcomingBills,
  formatCompactVnd,
  formatMonthLabelVi,
  formatSignedVnd,
  formatVnd,
  normalizeFinanceHubData,
  shiftMonthStr,
} from '../services/financeEngine';
import { resolveProofImageUrl } from '../services/desktopBridge';
import {
  CashflowTrendChart,
  DailySpendBarChart,
  ExpenseDonutChart,
  HealthScoreGauge,
} from '../components/FinanceCharts';
import {
  FinanceBudgetModal,
  FinanceCategoryModal,
  FinanceDebtModal,
  FinanceDebtPaymentModal,
  FinanceReconcileModal,
  FinanceRecurringModal,
  FinanceSavingsContributeModal,
  FinanceSavingsGoalModal,
  FinanceTransactionModal,
  FinanceWalletModal,
} from '../components/FinanceModals';

type FinanceSubTab =
  | 'OVERVIEW'
  | 'TRANSACTIONS'
  | 'WALLETS'
  | 'BUDGETS'
  | 'SAVINGS'
  | 'RECURRING_DEBTS'
  | 'REPORTS';

interface FinanceAppViewProps {
  data: FinanceHubData;
  todayStr: string;
  onUpdateData: (updater: (prev: FinanceHubData) => FinanceHubData) => void;
  onShowMessage: (title: string, message: string, type?: 'danger' | 'info' | 'seal') => void;
  onZoomPhoto: (photo: ZoomedPhotoPayload) => void;
}

function formatViDateFull(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

export const FinanceAppView: React.FC<FinanceAppViewProps> = React.memo(({
  data: rawData,
  todayStr,
  onUpdateData,
  onShowMessage,
  onZoomPhoto,
}) => {
  const data = useMemo(() => normalizeFinanceHubData(rawData), [rawData]);
  const currentMonthStr = todayStr.slice(0, 7);

  const [activeTab, setActiveTab] = useState<FinanceSubTab>('OVERVIEW');
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthStr);

  // Transaction Ledger Filters
  const [txSearch, setTxSearch] = useState('');
  const [txTypeFilter, setTxTypeFilter] = useState<'ALL' | FinanceTransactionType>('ALL');
  const [txWalletFilter, setTxWalletFilter] = useState<string>('ALL');
  const [txCatFilter, setTxCatFilter] = useState<string>('ALL');
  const [txScopeAllTime, setTxScopeAllTime] = useState<boolean>(false);

  // Modals State
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<FinanceTransaction | null>(null);
  const [txModalInitType, setTxModalInitType] = useState<FinanceTransactionType>('EXPENSE');
  const [txModalInitWallet, setTxModalInitWallet] = useState<string | undefined>(undefined);

  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<FinanceWallet | null>(null);
  const [reconcileWallet, setReconcileWallet] = useState<FinanceWallet | null>(null);
  const [showArchivedWallets, setShowArchivedWallets] = useState(false);

  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<FinanceBudget | null>(null);
  const [catModalOpen, setCatModalOpen] = useState(false);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<FinanceSavingsGoal | null>(null);
  const [contributeTarget, setContributeTarget] = useState<{
    goal: FinanceSavingsGoal;
    mode: 'DEPOSIT' | 'WITHDRAW';
  } | null>(null);

  const [recurringModalOpen, setRecurringModalOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<FinanceRecurringBill | null>(null);

  const [debtModalOpen, setDebtModalOpen] = useState(false);
  const [payingDebt, setPayingDebt] = useState<FinanceDebtRecord | null>(null);

  const privacy = data.privacyMode;

  // Derived Financial Analytics
  const walletMap = useMemo(
    () => new Map(data.wallets.map((w) => [w.id, w])),
    [data.wallets]
  );
  const categoryMap = useMemo(
    () => new Map(data.categories.map((c) => [c.id, c])),
    [data.categories]
  );

  const netWorth = useMemo(() => computeNetWorthSummary(data), [data]);
  const monthCashflow = useMemo(
    () => computeMonthCashflow(data, selectedMonth, todayStr),
    [data, selectedMonth, todayStr]
  );
  const sixMonthTrend = useMemo(
    () => computeMultiMonthTrend(data, selectedMonth, 6),
    [data, selectedMonth]
  );
  const budgetProgress = useMemo(
    () => computeBudgetProgress(data, selectedMonth, todayStr),
    [data, selectedMonth, todayStr]
  );
  const rule503020 = useMemo(
    () => computeRule503020(data, selectedMonth),
    [data, selectedMonth]
  );
  const upcomingBills = useMemo(
    () => computeUpcomingBills(data, todayStr),
    [data, todayStr]
  );
  const healthReport = useMemo(
    () => computeFinancialHealthScore(data, selectedMonth, todayStr),
    [data, selectedMonth, todayStr]
  );

  const urgentAlerts = useMemo(() => {
    const alerts: Array<{ id: string; level: 'danger' | 'warn'; text: string; targetTab: FinanceSubTab }> = [];
    for (const b of budgetProgress) {
      if (b.status === 'EXCEEDED') {
        alerts.push({
          id: `b-ex-${b.budget.id}`,
          level: 'danger',
          text: `🚨 Vượt ngân sách "${b.categoryName}": ${b.pct}% (${formatCompactVnd(b.spentAmount, privacy)} / ${formatCompactVnd(b.limitAmount, privacy)})`,
          targetTab: 'BUDGETS',
        });
      } else if (b.status === 'WARNING') {
        alerts.push({
          id: `b-warn-${b.budget.id}`,
          level: 'warn',
          text: `⚠️ Sắp chạm hạn mức "${b.categoryName}" (${b.pct}%) — còn ${formatCompactVnd(b.remainingAmount, privacy)}`,
          targetTab: 'BUDGETS',
        });
      }
    }
    for (const ub of upcomingBills) {
      if (ub.status === 'OVERDUE' || ub.status === 'DUE_TODAY') {
        alerts.push({
          id: `bill-${ub.bill.id}`,
          level: 'danger',
          text: `🔔 Hóa đơn định kỳ "${ub.bill.title}" (${formatCompactVnd(ub.bill.amount, privacy)}) ${
            ub.status === 'OVERDUE' ? `đã quá hạn ${Math.abs(ub.daysUntil)} ngày` : 'đến hạn HÔM NAY'
          }!`,
          targetTab: 'RECURRING_DEBTS',
        });
      } else if (ub.status === 'SOON') {
        alerts.push({
          id: `bill-soon-${ub.bill.id}`,
          level: 'warn',
          text: `📅 Hóa đơn "${ub.bill.title}" sắp đến hạn sau ${ub.daysUntil} ngày (${formatCompactVnd(ub.bill.amount, privacy)})`,
          targetTab: 'RECURRING_DEBTS',
        });
      }
    }
    return alerts.slice(0, 5);
  }, [budgetProgress, upcomingBills, privacy]);

  // Filtered Transactions & Grouped by Date
  const filteredTransactions = useMemo(() => {
    const q = txSearch.toLowerCase().trim();
    return [...data.transactions]
      .filter((tx) => {
        if (!txScopeAllTime && !tx.date.startsWith(selectedMonth)) return false;
        if (txTypeFilter !== 'ALL' && tx.type !== txTypeFilter) return false;
        if (txWalletFilter !== 'ALL' && tx.walletId !== txWalletFilter && tx.toWalletId !== txWalletFilter) {
          return false;
        }
        if (txCatFilter !== 'ALL' && tx.categoryId !== txCatFilter) return false;
        if (q) {
          const catName = (categoryMap.get(tx.categoryId || '')?.name || '').toLowerCase();
          const wName = (walletMap.get(tx.walletId)?.name || '').toLowerCase();
          const hit =
            (tx.note || '').toLowerCase().includes(q) ||
            catName.includes(q) ||
            wName.includes(q) ||
            (tx.tags || []).some((t) => t.toLowerCase().includes(q));
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
  }, [
    data.transactions,
    txScopeAllTime,
    selectedMonth,
    txTypeFilter,
    txWalletFilter,
    txCatFilter,
    txSearch,
    categoryMap,
    walletMap,
  ]);

  const groupedTransactions = useMemo(() => {
    const groups: Array<{
      date: string;
      dayIncome: number;
      dayExpense: number;
      items: FinanceTransaction[];
    }> = [];
    const byDate = new Map<string, (typeof groups)[number]>();
    for (const tx of filteredTransactions) {
      let g = byDate.get(tx.date);
      if (!g) {
        g = { date: tx.date, dayIncome: 0, dayExpense: 0, items: [] };
        byDate.set(tx.date, g);
        groups.push(g);
      }
      g.items.push(tx);
      if (tx.type === 'INCOME') g.dayIncome += tx.amount;
      else if (tx.type === 'EXPENSE') g.dayExpense += tx.amount;
    }
    return groups;
  }, [filteredTransactions]);

  const topExpensesThisMonth = useMemo(() => {
    return [...data.transactions]
      .filter((t) => t.type === 'EXPENSE' && t.date.startsWith(selectedMonth))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 8);
  }, [data.transactions, selectedMonth]);

  // CRUD Handlers
  const togglePrivacy = useCallback(() => {
    onUpdateData((prev) => {
      const norm = normalizeFinanceHubData(prev);
      return { ...norm, privacyMode: !norm.privacyMode };
    });
  }, [onUpdateData]);

  const openNewTransaction = useCallback(
    (initType: FinanceTransactionType = 'EXPENSE', initWalletId?: string) => {
      setEditingTx(null);
      setTxModalInitType(initType);
      setTxModalInitWallet(initWalletId);
      setTxModalOpen(true);
    },
    []
  );

  const handleSaveTransaction = useCallback(
    (payload: Omit<FinanceTransaction, 'id' | 'createdAt'>, existingId?: string) => {
      onUpdateData((prev) => {
        const norm = normalizeFinanceHubData(prev);
        if (existingId) {
          return {
            ...norm,
            transactions: norm.transactions.map((t) =>
              t.id === existingId ? { ...t, ...payload } : t
            ),
          };
        }
        const created: FinanceTransaction = {
          ...payload,
          id: `ftx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          createdAt: Date.now(),
        };
        return {
          ...norm,
          transactions: [created, ...norm.transactions],
        };
      });
      onShowMessage(
        existingId ? '✏️ ĐÃ CẬP NHẬT GIAO DỊCH' : '✅ ĐÃ GHI GIAO DỊCH TÀI CHÍNH',
        `${payload.type === 'INCOME' ? '+' : payload.type === 'EXPENSE' ? '-' : '⇄'}${formatVnd(
          payload.amount
        )}${payload.note ? ` • ${payload.note}` : ''}`,
        'seal'
      );
    },
    [onUpdateData, onShowMessage]
  );

  const handleDeleteTransaction = useCallback(
    (txId: string) => {
      onUpdateData((prev) => {
        const norm = normalizeFinanceHubData(prev);
        return {
          ...norm,
          transactions: norm.transactions.filter((t) => t.id !== txId),
        };
      });
      onShowMessage('🗑️ ĐÃ XÓA GIAO DỊCH', 'Số dư ví đã được tự động tính lại chuẩn xác.', 'info');
    },
    [onUpdateData, onShowMessage]
  );

  const handleSaveWallet = useCallback(
    (payload: Omit<FinanceWallet, 'id' | 'createdAt'>, existingId?: string) => {
      onUpdateData((prev) => {
        const norm = normalizeFinanceHubData(prev);
        if (existingId) {
          return {
            ...norm,
            wallets: norm.wallets.map((w) => (w.id === existingId ? { ...w, ...payload } : w)),
          };
        }
        const created: FinanceWallet = {
          ...payload,
          id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          createdAt: Date.now(),
        };
        return { ...norm, wallets: [...norm.wallets, created] };
      });
      onShowMessage(
        existingId ? '✏️ ĐÃ CẬP NHẬT VÍ' : '👛 ĐÃ TẠO VÍ MỚI',
        `${payload.icon} ${payload.name}`,
        'seal'
      );
    },
    [onUpdateData, onShowMessage]
  );

  const handleToggleArchiveWallet = useCallback(
    (walletId: string) => {
      onUpdateData((prev) => {
        const norm = normalizeFinanceHubData(prev);
        return {
          ...norm,
          wallets: norm.wallets.map((w) =>
            w.id === walletId ? { ...w, archived: !w.archived } : w
          ),
        };
      });
    },
    [onUpdateData]
  );

  const handleReconcileWallet = useCallback(
    (walletId: string, actualBalance: number) => {
      const curBal = netWorth.walletBalances[walletId] ?? 0;
      const diff = Math.round(actualBalance - curBal);
      if (diff === 0) return;
      handleSaveTransaction({
        type: diff > 0 ? 'INCOME' : 'EXPENSE',
        amount: Math.abs(diff),
        date: todayStr,
        walletId,
        categoryId: diff > 0 ? 'cat-other-inc' : 'cat-other-exp',
        note: `⚖️ Điều chỉnh số dư thực tế (${formatVnd(curBal)} → ${formatVnd(actualBalance)})`,
        tags: ['đối-soát'],
      });
    },
    [netWorth.walletBalances, todayStr, handleSaveTransaction]
  );

  const handleSaveBudget = useCallback(
    (payload: Omit<FinanceBudget, 'id'>, existingId?: string) => {
      onUpdateData((prev) => {
        const norm = normalizeFinanceHubData(prev);
        if (existingId) {
          return {
            ...norm,
            budgets: norm.budgets.map((b) => (b.id === existingId ? { ...b, ...payload } : b)),
          };
        }
        // Replace existing budget with same categoryId + monthKey to avoid duplicates
        const filtered = norm.budgets.filter(
          (b) => !(b.categoryId === payload.categoryId && b.monthKey === payload.monthKey)
        );
        return {
          ...norm,
          budgets: [
            { ...payload, id: `bud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` },
            ...filtered,
          ],
        };
      });
      onShowMessage('🎯 ĐÃ LƯU NGÂN SÁCH', `Hạn mức ${formatVnd(payload.limitAmount)} đã được áp dụng.`, 'seal');
    },
    [onUpdateData, onShowMessage]
  );

  const handleDeleteBudget = useCallback(
    (budgetId: string) => {
      onUpdateData((prev) => {
        const norm = normalizeFinanceHubData(prev);
        return { ...norm, budgets: norm.budgets.filter((b) => b.id !== budgetId) };
      });
    },
    [onUpdateData]
  );

  const handleAddCustomCategory = useCallback(
    (cat: Omit<FinanceCategory, 'id'>) => {
      onUpdateData((prev) => {
        const norm = normalizeFinanceHubData(prev);
        return {
          ...norm,
          categories: [
            ...norm.categories,
            { ...cat, id: `cat-custom-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` },
          ],
        };
      });
      onShowMessage('✅ ĐÃ THÊM DANH MỤC MỚI', `${cat.icon} ${cat.name}`, 'seal');
    },
    [onUpdateData, onShowMessage]
  );

  const handleSaveSavingsGoal = useCallback(
    (
      payload: Pick<
        FinanceSavingsGoal,
        'name' | 'icon' | 'color' | 'targetAmount' | 'currentAmount' | 'targetDate' | 'note'
      >,
      existingId?: string
    ) => {
      onUpdateData((prev) => {
        const norm = normalizeFinanceHubData(prev);
        if (existingId) {
          return {
            ...norm,
            savingsGoals: norm.savingsGoals.map((g) =>
              g.id === existingId
                ? {
                    ...g,
                    ...payload,
                    isCompleted: payload.currentAmount >= payload.targetAmount,
                  }
                : g
            ),
          };
        }
        const created: FinanceSavingsGoal = {
          ...payload,
          id: `sgoal-${Date.now()}`,
          isCompleted: payload.currentAmount >= payload.targetAmount,
          contributions: [],
          createdAt: Date.now(),
        };
        return { ...norm, savingsGoals: [created, ...norm.savingsGoals] };
      });
      onShowMessage('🏦 ĐÃ LƯU MỤC TIÊU TIẾT KIỆM', `${payload.icon} ${payload.name}`, 'seal');
    },
    [onUpdateData, onShowMessage]
  );

  const handleSavingsContribute = useCallback(
    (params: {
      goalId: string;
      signedAmount: number;
      date: string;
      note: string;
      walletId?: string;
      recordWalletTx: boolean;
    }) => {
      const now = Date.now();
      const txId = params.recordWalletTx && params.walletId ? `ftx-sav-${now}` : undefined;
      onUpdateData((prev) => {
        const norm = normalizeFinanceHubData(prev);
        const nextGoals = norm.savingsGoals.map((g) => {
          if (g.id !== params.goalId) return g;
          const nextCurrent = Math.max(0, g.currentAmount + params.signedAmount);
          return {
            ...g,
            currentAmount: nextCurrent,
            isCompleted: nextCurrent >= g.targetAmount,
            contributions: [
              {
                id: `sc-${now}`,
                amount: params.signedAmount,
                date: params.date,
                note: params.note,
                walletId: params.walletId,
                transactionId: txId,
                createdAt: now,
              },
              ...(g.contributions || []),
            ],
          };
        });
        let nextTxs = norm.transactions;
        if (txId && params.walletId) {
          const isDeposit = params.signedAmount > 0;
          const createdTx: FinanceTransaction = {
            id: txId,
            type: isDeposit ? 'EXPENSE' : 'INCOME',
            amount: Math.abs(params.signedAmount),
            date: params.date,
            walletId: params.walletId,
            categoryId: isDeposit ? 'cat-invest-out' : 'cat-other-inc',
            note: params.note,
            savingsGoalId: params.goalId,
            tags: ['tiết-kiệm'],
            createdAt: now,
          };
          nextTxs = [createdTx, ...norm.transactions];
        }
        return { ...norm, savingsGoals: nextGoals, transactions: nextTxs };
      });
      onShowMessage(
        params.signedAmount > 0 ? '🐷 ĐÃ NẠP TIỀN VÀO MỤC TIÊU!' : '💸 ĐÃ RÚT TIỀN TỪ MỤC TIÊU',
        `${formatSignedVnd(params.signedAmount)} • ${params.note}`,
        'seal'
      );
    },
    [onUpdateData, onShowMessage]
  );

  const handleSaveRecurring = useCallback(
    (payload: Omit<FinanceRecurringBill, 'id' | 'createdAt'>, existingId?: string) => {
      onUpdateData((prev) => {
        const norm = normalizeFinanceHubData(prev);
        if (existingId) {
          return {
            ...norm,
            recurringBills: norm.recurringBills.map((b) =>
              b.id === existingId ? { ...b, ...payload } : b
            ),
          };
        }
        const created: FinanceRecurringBill = {
          ...payload,
          id: `rbill-${Date.now()}`,
          createdAt: Date.now(),
        };
        return { ...norm, recurringBills: [created, ...norm.recurringBills] };
      });
      onShowMessage('🔁 ĐÃ LƯU KHOẢN ĐỊNH KỲ', `${payload.title} (${formatVnd(payload.amount)})`, 'seal');
    },
    [onUpdateData, onShowMessage]
  );

  const handlePayRecurringNow = useCallback(
    (bill: FinanceRecurringBill) => {
      const now = Date.now();
      const nextDue = advanceRecurringDate(bill.nextDueDate, bill.frequency);
      onUpdateData((prev) => {
        const norm = normalizeFinanceHubData(prev);
        const createdTx: FinanceTransaction = {
          id: `ftx-rec-${now}`,
          type: bill.type,
          amount: bill.amount,
          date: todayStr,
          walletId: bill.walletId,
          categoryId: bill.categoryId,
          note: `🔁 ${bill.title}${bill.note ? ` — ${bill.note}` : ''}`,
          tags: ['định-kỳ'],
          recurringId: bill.id,
          createdAt: now,
        };
        return {
          ...norm,
          transactions: [createdTx, ...norm.transactions],
          recurringBills: norm.recurringBills.map((b) =>
            b.id === bill.id ? { ...b, nextDueDate: nextDue, lastPaidDate: todayStr } : b
          ),
        };
      });
      onShowMessage(
        '✅ ĐÃ GHI NHẬN HÓA ĐƠN ĐỊNH KỲ!',
        `Đã ghi ${bill.title} (${formatVnd(bill.amount)}). Kỳ tiếp theo: ${formatViDateFull(nextDue)}.`,
        'seal'
      );
    },
    [onUpdateData, todayStr, onShowMessage]
  );

  const handleAddDebt = useCallback(
    (payload: Pick<FinanceDebtRecord, 'direction' | 'personName' | 'totalAmount' | 'dueDate' | 'note'>) => {
      onUpdateData((prev) => {
        const norm = normalizeFinanceHubData(prev);
        const created: FinanceDebtRecord = {
          ...payload,
          id: `debt-${Date.now()}`,
          paidAmount: 0,
          isSettled: false,
          payments: [],
          createdAt: Date.now(),
        };
        return { ...norm, debts: [created, ...norm.debts] };
      });
      onShowMessage('🤝 ĐÃ GHI SỔ VAY / CHO VAY', `${payload.personName} • ${formatVnd(payload.totalAmount)}`, 'seal');
    },
    [onUpdateData, onShowMessage]
  );

  const handleDebtPayment = useCallback(
    (params: {
      debtId: string;
      amount: number;
      date: string;
      walletId?: string;
      recordWalletTx: boolean;
      note: string;
    }) => {
      const now = Date.now();
      onUpdateData((prev) => {
        const norm = normalizeFinanceHubData(prev);
        const target = norm.debts.find((d) => d.id === params.debtId);
        if (!target) return norm;
        const txId = params.recordWalletTx && params.walletId ? `ftx-debt-${now}` : undefined;
        const nextPaid = Math.min(target.totalAmount, target.paidAmount + params.amount);
        const nextDebts = norm.debts.map((d) =>
          d.id === params.debtId
            ? {
                ...d,
                paidAmount: nextPaid,
                isSettled: nextPaid >= d.totalAmount,
                payments: [
                  {
                    id: `dp-${now}`,
                    amount: params.amount,
                    date: params.date,
                    walletId: params.walletId,
                    note: params.note,
                    transactionId: txId,
                    createdAt: now,
                  },
                  ...(d.payments || []),
                ],
              }
            : d
        );
        let nextTxs = norm.transactions;
        if (txId && params.walletId) {
          const createdTx: FinanceTransaction = {
            id: txId,
            type: target.direction === 'I_OWE' ? 'EXPENSE' : 'INCOME',
            amount: params.amount,
            date: params.date,
            walletId: params.walletId,
            categoryId: target.direction === 'I_OWE' ? 'cat-other-exp' : 'cat-other-inc',
            note: params.note,
            debtId: params.debtId,
            tags: ['vay-nợ'],
            createdAt: now,
          };
          nextTxs = [createdTx, ...norm.transactions];
        }
        return { ...norm, debts: nextDebts, transactions: nextTxs };
      });
      onShowMessage('✅ ĐÃ CẬP NHẬT THANH TOÁN NỢ', `${formatVnd(params.amount)} • ${params.note}`, 'seal');
    },
    [onUpdateData, onShowMessage]
  );

  // Export CSV & JSON Backup
  const handleExportCsv = () => {
    const csv = buildTransactionsCsv(data, filteredTransactions);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `so-tai-chinh-${txScopeAllTime ? 'tat-ca' : selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onShowMessage('📄 ĐÃ XUẤT EXCEL CSV', `Đã xuất ${filteredTransactions.length} giao dịch (hỗ trợ mở trực tiếp bằng Excel).`, 'seal');
  };

  const handleExportFinanceJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tai-chinh-backup-${todayStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onShowMessage('💾 ĐÃ XUẤT SAO LƯU TÀI CHÍNH', 'File JSON chứa toàn bộ ví, giao dịch, ngân sách, tiết kiệm và vay nợ.', 'seal');
  };

  const handleImportFinanceJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || '{}'));
        if (!parsed || !Array.isArray(parsed.wallets) || !Array.isArray(parsed.transactions)) {
          onShowMessage('File sao lưu không hợp lệ', 'Vui lòng chọn đúng file JSON xuất từ Sổ Tài Chính.', 'danger');
          return;
        }
        onUpdateData(() => normalizeFinanceHubData(parsed));
        onShowMessage('✅ ĐÃ KHÔI PHỤC DỮ LIỆU TÀI CHÍNH', `Đã nhập ${parsed.transactions.length} giao dịch thành công!`, 'seal');
      } catch {
        onShowMessage('Lỗi đọc file JSON', 'File bị lỗi định dạng.', 'danger');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const renderTxRow = (tx: FinanceTransaction) => {
    const cat = categoryMap.get(tx.categoryId || '');
    const srcWallet = walletMap.get(tx.walletId);
    const dstWallet = tx.toWalletId ? walletMap.get(tx.toWalletId) : null;
    const isExp = tx.type === 'EXPENSE';
    const isInc = tx.type === 'INCOME';
    const isTr = tx.type === 'TRANSFER';

    return (
      <div
        key={tx.id}
        className="fin-tx-row"
        onClick={() => {
          setEditingTx(tx);
          setTxModalOpen(true);
        }}
      >
        <div
          className="fin-tx-icon-circle"
          style={{
            background: isTr
              ? 'rgba(100, 181, 246, 0.16)'
              : `${cat?.color || '#5BAE93'}24`,
            borderColor: isTr ? 'rgba(100, 181, 246, 0.45)' : `${cat?.color || '#5BAE93'}55`,
          }}
        >
          {isTr ? '⇄' : cat?.icon || (isInc ? '💰' : '📦')}
        </div>

        <div className="fin-tx-main">
          <div className="fin-tx-title-line">
            <strong>
              {isTr
                ? `Chuyển khoản: ${srcWallet?.name || 'Ví'} → ${dstWallet?.name || 'Ví'}`
                : cat?.name || (isInc ? 'Thu nhập' : 'Chi tiêu')}
            </strong>
            {tx.note && <span className="fin-tx-note">• {tx.note}</span>}
          </div>
          <div className="fin-tx-sub-line">
            <span className="fin-tx-wallet-tag">
              {srcWallet?.icon || '👛'} {srcWallet?.name || 'Ví'}
              {isTr && dstWallet ? ` → ${dstWallet.icon} ${dstWallet.name}` : ''}
            </span>
            <span>{formatViDateFull(tx.date)}</span>
            {(tx.tags || []).map((t) => (
              <span key={t} className="fin-tx-hash-tag">
                #{t}
              </span>
            ))}
            {tx.receiptImageUris && tx.receiptImageUris.length > 0 && (
              <button
                type="button"
                className="fin-tx-receipt-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  const uris = tx.receiptImageUris || [];
                  onZoomPhoto({
                    uri: resolveProofImageUrl(uris[0]),
                    title: tx.note || cat?.name || 'Hóa đơn giao dịch',
                    caption: `${formatVnd(tx.amount, privacy)} • ${formatViDateFull(tx.date)}`,
                    dateStr: tx.date,
                    activeIndex: 0,
                    items: uris.map((u, idx) => ({
                      id: `${tx.id}-r-${idx}`,
                      uri: resolveProofImageUrl(u),
                      title: tx.note || cat?.name || 'Hóa đơn giao dịch',
                      caption: `Ảnh hóa đơn #${idx + 1}`,
                      dateStr: tx.date,
                    })),
                  });
                }}
              >
                <ImageIcon size={12} /> {tx.receiptImageUris.length} hóa đơn
              </button>
            )}
          </div>
        </div>

        <div className="fin-tx-amount-col">
          <strong className={`fin-tx-amount ${isInc ? 'is-inc' : isExp ? 'is-exp' : 'is-tr'}`}>
            {isInc ? '+' : isExp ? '-' : ''}
            {formatVnd(tx.amount, privacy)}
          </strong>
        </div>
      </div>
    );
  };

  const activeWallets = data.wallets.filter((w) => !w.archived);
  const archivedWallets = data.wallets.filter((w) => w.archived);
  const activeDebts = data.debts.filter((d) => !d.isSettled);
  const settledDebts = data.debts.filter((d) => d.isSettled);
  const totalMonthlyFixedExpense = useMemo(() => {
    return data.recurringBills
      .filter((b) => b.active && b.type === 'EXPENSE')
      .reduce((sum, b) => sum + Math.round(b.amount * RECURRING_FREQ_META[b.frequency].monthlyMultiplier), 0);
  }, [data.recurringBills]);

  return (
    <div className="fin-app-root">
      {/* FINANCE HEADER */}
      <header className="fin-top-header">
        <div className="fin-brand-block">
          <div className="fin-brand-seal">₫</div>
          <div>
            <span className="zen-tag-red">PERSONAL FINANCE PRO — QUẢN LÝ TÀI CHÍNH CÁ NHÂN TOÀN DIỆN</span>
            <h1 className="fin-brand-title">💰 Sổ Tài Chính & Tài Sản Ròng</h1>
          </div>
        </div>

        <div className="fin-header-controls">
          <div className="fin-month-switcher">
            <button
              type="button"
              className="fin-month-nav-btn"
              onClick={() => setSelectedMonth((m) => shiftMonthStr(m, -1))}
              title="Tháng trước"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              className="fin-month-label-btn"
              onClick={() => setSelectedMonth(currentMonthStr)}
              title="Bấm để quay về tháng hiện tại"
            >
              {formatMonthLabelVi(selectedMonth)}
            </button>
            <button
              type="button"
              className="fin-month-nav-btn"
              onClick={() => setSelectedMonth((m) => shiftMonthStr(m, 1))}
              title="Tháng sau"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <button
            type="button"
            className={`zen-btn zen-btn-outline ${privacy ? 'fin-privacy-on' : ''}`}
            onClick={togglePrivacy}
            title={privacy ? 'Hiện lại các con số tiền' : 'Ẩn toàn bộ số tiền (Chế độ riêng tư)'}
          >
            {privacy ? <EyeOff size={15} /> : <Eye size={15} />}
            <span>{privacy ? 'Đang ẩn tiền' : 'Ẩn tiền'}</span>
          </button>

          <button
            type="button"
            className="zen-btn zen-btn-outline"
            onClick={() => openNewTransaction('TRANSFER')}
            title="Chuyển tiền qua lại giữa 2 ví (không tính vào tổng Thu/Chi)"
          >
            <ArrowRightLeft size={15} />
            <span>Chuyển ví</span>
          </button>

          <button
            type="button"
            className="zen-btn zen-btn-seal"
            onClick={() => openNewTransaction('EXPENSE')}
          >
            <Plus size={16} />
            <span>Ghi Giao Dịch</span>
          </button>
        </div>
      </header>

      {/* 7 SUB-TABS NAV */}
      <nav className="fin-subtabs-nav" role="tablist">
        {(
          [
            { id: 'OVERVIEW', label: '1. Tổng Quan', icon: <PieChart size={15} />, badge: null },
            {
              id: 'TRANSACTIONS',
              label: '2. Sổ Giao Dịch',
              icon: <Receipt size={15} />,
              badge: `${monthCashflow.txCount}`,
            },
            {
              id: 'WALLETS',
              label: '3. Ví & Tài Khoản',
              icon: <Wallet size={15} />,
              badge: `${activeWallets.length}`,
            },
            {
              id: 'BUDGETS',
              label: '4. Ngân Sách & 50/30/20',
              icon: <Target size={15} />,
              badge:
                budgetProgress.filter((b) => b.status === 'EXCEEDED').length > 0
                  ? `🚨 ${budgetProgress.filter((b) => b.status === 'EXCEEDED').length}`
                  : budgetProgress.length > 0
                  ? `${budgetProgress.length}`
                  : null,
            },
            {
              id: 'SAVINGS',
              label: '5. Mục Tiêu Tiết Kiệm',
              icon: <PiggyBank size={15} />,
              badge: data.savingsGoals.length > 0 ? `${data.savingsGoals.length}` : null,
            },
            {
              id: 'RECURRING_DEBTS',
              label: '6. Định Kỳ & Vay Nợ',
              icon: <Repeat size={15} />,
              badge:
                upcomingBills.filter((b) => b.status === 'OVERDUE' || b.status === 'DUE_TODAY').length > 0
                  ? `🔔 ${upcomingBills.filter((b) => b.status === 'OVERDUE' || b.status === 'DUE_TODAY').length}`
                  : activeDebts.length > 0
                  ? `${activeDebts.length} nợ`
                  : null,
            },
            {
              id: 'REPORTS',
              label: '7. Báo Cáo & Sức Khỏe',
              icon: <BarChart3 size={15} />,
              badge: `${healthReport.score}đ`,
            },
          ] as Array<{ id: FinanceSubTab; label: string; icon: React.ReactNode; badge: string | null }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`fin-subtab-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.badge && <span className="fin-subtab-badge">{tab.badge}</span>}
          </button>
        ))}
      </nav>

      {/* =====================================================================
          TAB 1: OVERVIEW DASHBOARD
         ===================================================================== */}
      {activeTab === 'OVERVIEW' && (
        <div className="fin-tab-body">
          {/* 4 HERO KPI CARDS */}
          <div className="fin-kpi-grid">
            <div className="fin-kpi-card is-networth">
              <div className="fin-kpi-head">
                <span>💎 TÀI SẢN RÒNG (NET WORTH)</span>
                <Landmark size={17} color="#f0c878" />
              </div>
              <div className="fin-kpi-val is-gold">{formatVnd(netWorth.netWorth, privacy)}</div>
              <div className="fin-kpi-sub">
                Tài sản: <strong>{formatCompactVnd(netWorth.totalAssets, privacy)}</strong>
                {netWorth.totalOwedToMe > 0 && (
                  <> &bull; Phải thu: +{formatCompactVnd(netWorth.totalOwedToMe, privacy)}</>
                )}
                {netWorth.totalLiabilities > 0 && (
                  <> &bull; Nợ: -{formatCompactVnd(netWorth.totalLiabilities, privacy)}</>
                )}
              </div>
            </div>

            <div className="fin-kpi-card is-income">
              <div className="fin-kpi-head">
                <span>📈 THU NHẬP {formatMonthLabelVi(selectedMonth).toUpperCase()}</span>
                <ArrowDownLeft size={17} color="#7DBFA8" />
              </div>
              <div className="fin-kpi-val is-inc">
                +{formatVnd(monthCashflow.totalIncome, privacy)}
              </div>
              <div className="fin-kpi-sub">
                {monthCashflow.incomeDeltaPct !== null ? (
                  <>
                    So với tháng trước:{' '}
                    <strong style={{ color: monthCashflow.incomeDeltaPct >= 0 ? '#81c784' : '#ffab91' }}>
                      {monthCashflow.incomeDeltaPct >= 0 ? '+' : ''}
                      {monthCashflow.incomeDeltaPct}%
                    </strong>
                  </>
                ) : (
                  'Bấm "Ghi Giao Dịch" để ghi lương / thưởng'
                )}
              </div>
            </div>

            <div className="fin-kpi-card is-expense">
              <div className="fin-kpi-head">
                <span>📉 CHI TIÊU {formatMonthLabelVi(selectedMonth).toUpperCase()}</span>
                <ArrowUpRight size={17} color="#ff8a80" />
              </div>
              <div className="fin-kpi-val is-exp">
                -{formatVnd(monthCashflow.totalExpense, privacy)}
              </div>
              <div className="fin-kpi-sub">
                TB ngày: <strong>{formatCompactVnd(monthCashflow.avgDailyExpense, privacy)}</strong>
                {selectedMonth === currentMonthStr && monthCashflow.totalExpense > 0 && (
                  <> &bull; Dự báo tháng: {formatCompactVnd(monthCashflow.projectedMonthExpense, privacy)}</>
                )}
              </div>
            </div>

            <div className="fin-kpi-card is-net">
              <div className="fin-kpi-head">
                <span>⚖️ DÒNG TIỀN RÒNG & TIẾT KIỆM</span>
                {monthCashflow.netCashflow >= 0 ? (
                  <TrendingUp size={17} color="#81c784" />
                ) : (
                  <TrendingDown size={17} color="#ff8a80" />
                )}
              </div>
              <div
                className={`fin-kpi-val ${
                  monthCashflow.netCashflow >= 0 ? 'is-inc' : 'is-exp'
                }`}
              >
                {formatSignedVnd(monthCashflow.netCashflow, privacy)}
              </div>
              <div className="fin-kpi-sub">
                Tỷ lệ tiết kiệm:{' '}
                <strong
                  style={{
                    color:
                      monthCashflow.savingsRatePct >= 20
                        ? '#81c784'
                        : monthCashflow.savingsRatePct > 0
                        ? '#f0c878'
                        : '#ff8a80',
                  }}
                >
                  {monthCashflow.savingsRatePct}%
                </strong>{' '}
                &bull; Sức khỏe: <strong>{healthReport.score}/100</strong>
              </div>
            </div>
          </div>

          {/* SMART ALERTS */}
          {urgentAlerts.length > 0 && (
            <div className="fin-alerts-strip">
              {urgentAlerts.map((al) => (
                <button
                  key={al.id}
                  type="button"
                  className={`fin-alert-chip is-${al.level}`}
                  onClick={() => setActiveTab(al.targetTab)}
                >
                  <span>{al.text}</span>
                </button>
              ))}
            </div>
          )}

          {/* CHARTS ROW */}
          <div className="fin-two-col-grid">
            <div className="zen-card fin-panel">
              <div className="fin-panel-head">
                <h3>🍩 Cơ Cấu Chi Tiêu ({formatMonthLabelVi(selectedMonth)})</h3>
                <button
                  type="button"
                  className="zen-btn zen-btn-ghost"
                  style={{ fontSize: 12 }}
                  onClick={() => setActiveTab('BUDGETS')}
                >
                  Đặt ngân sách &rarr;
                </button>
              </div>
              <ExpenseDonutChart
                items={monthCashflow.expenseByCategory}
                totalAmount={monthCashflow.totalExpense}
                privacyMode={privacy}
              />
            </div>

            <div className="zen-card fin-panel">
              <div className="fin-panel-head">
                <h3>📊 Xu Hướng Thu – Chi 6 Tháng Gần Nhất</h3>
                <button
                  type="button"
                  className="zen-btn zen-btn-ghost"
                  style={{ fontSize: 12 }}
                  onClick={() => setActiveTab('REPORTS')}
                >
                  Báo cáo sâu &rarr;
                </button>
              </div>
              <CashflowTrendChart points={sixMonthTrend} privacyMode={privacy} />
            </div>
          </div>

          {/* BOTTOM ROW: WALLETS + 50/30/20 + RECENT TXS */}
          <div className="fin-two-col-grid">
            <div className="zen-card fin-panel">
              <div className="fin-panel-head">
                <h3>👛 Số Dư Các Ví ({activeWallets.length})</h3>
                <button
                  type="button"
                  className="zen-btn zen-btn-ghost"
                  style={{ fontSize: 12 }}
                  onClick={() => setActiveTab('WALLETS')}
                >
                  Quản lý ví &rarr;
                </button>
              </div>
              <div className="fin-mini-wallets-list">
                {activeWallets.map((w) => {
                  const bal = netWorth.walletBalances[w.id] ?? 0;
                  return (
                    <div
                      key={w.id}
                      className="fin-mini-wallet-row"
                      style={{ borderLeftColor: w.color }}
                      onClick={() => openNewTransaction('EXPENSE', w.id)}
                      title="Bấm để ghi nhanh giao dịch từ ví này"
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontSize: 20 }}>{w.icon}</span>
                        <div>
                          <strong style={{ fontSize: 13.5 }}>{w.name}</strong>
                          <div style={{ fontSize: 11, color: '#9ea8a4' }}>
                            {WALLET_TYPE_META[w.type].shortLabel}
                          </div>
                        </div>
                      </div>
                      <strong
                        style={{
                          fontFamily: 'var(--font-mono)',
                          color: bal < 0 ? '#ff8a80' : '#F6F4EE',
                        }}
                      >
                        {formatVnd(bal, privacy)}
                      </strong>
                    </div>
                  );
                })}
              </div>

              {/* Quick 50/30/20 Bar */}
              <div className="fin-mini-503020">
                <div className="fin-panel-head" style={{ marginBottom: 8 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: '#d8d4c8' }}>
                    📐 Quy Tắc 50 / 30 / 20 Tháng Này
                  </span>
                  <button
                    type="button"
                    className="zen-btn zen-btn-ghost"
                    style={{ fontSize: 11.5, padding: '2px 6px' }}
                    onClick={() => setActiveTab('BUDGETS')}
                  >
                    Chi tiết
                  </button>
                </div>
                <div className="fin-503020-bars">
                  {(
                    [
                      { key: 'NEEDS', item: rule503020.needs },
                      { key: 'WANTS', item: rule503020.wants },
                      { key: 'SAVINGS', item: rule503020.savings },
                    ] as const
                  ).map(({ key, item }) => (
                    <div key={key} className="fin-503020-row">
                      <div className="fin-503020-row-head">
                        <span>
                          {BUDGET_GROUP_META[key].icon} {BUDGET_GROUP_META[key].label}
                        </span>
                        <span>
                          <strong>{item.pct}%</strong> / {item.targetPct}% ({formatCompactVnd(item.actual, privacy)})
                        </span>
                      </div>
                      <div className="fin-progress-track">
                        <div
                          className="fin-progress-fill"
                          style={{
                            width: `${Math.min(100, item.pct)}%`,
                            background: BUDGET_GROUP_META[key].color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="zen-card fin-panel">
              <div className="fin-panel-head">
                <h3>🧾 Giao Dịch Gần Nhất</h3>
                <button
                  type="button"
                  className="zen-btn zen-btn-ghost"
                  style={{ fontSize: 12 }}
                  onClick={() => setActiveTab('TRANSACTIONS')}
                >
                  Xem toàn bộ sổ ({data.transactions.length}) &rarr;
                </button>
              </div>
              {data.transactions.length === 0 ? (
                <div className="fin-chart-empty" style={{ padding: '36px 16px' }}>
                  <span style={{ fontSize: 34 }}>💸</span>
                  <p>
                    Chưa có giao dịch nào. Hãy bấm <strong>+ Ghi Giao Dịch</strong> hoặc vào tab{' '}
                    <strong>Ví & Tài Khoản</strong> cập nhật số dư ban đầu của bạn!
                  </p>
                  <button
                    type="button"
                    className="zen-btn zen-btn-seal"
                    style={{ marginTop: 10 }}
                    onClick={() => openNewTransaction('EXPENSE')}
                  >
                    <Plus size={15} />
                    <span>Ghi Giao Dịch Đầu Tiên</span>
                  </button>
                </div>
              ) : (
                <div className="fin-tx-list">
                  {[...data.transactions]
                    .sort((a, b) =>
                      a.date !== b.date
                        ? b.date.localeCompare(a.date)
                        : (b.createdAt || 0) - (a.createdAt || 0)
                    )
                    .slice(0, 7)
                    .map(renderTxRow)}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: TRANSACTIONS LEDGER
         ===================================================================== */}
      {activeTab === 'TRANSACTIONS' && (
        <div className="fin-tab-body">
          <div className="zen-card fin-panel">
            <div className="fin-ledger-toolbar">
              <div className="fin-search-box">
                <Search size={15} />
                <input
                  type="text"
                  className="zen-input"
                  style={{ flex: 1, border: 'none', background: 'transparent', padding: '6px 4px' }}
                  placeholder="Tìm theo ghi chú, danh mục, ví, #tag..."
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                />
              </div>

              <select
                className="zen-input"
                value={txTypeFilter}
                onChange={(e) => setTxTypeFilter(e.target.value as 'ALL' | FinanceTransactionType)}
              >
                <option value="ALL">Mọi loại</option>
                <option value="EXPENSE">➖ Chi tiêu</option>
                <option value="INCOME">➕ Thu nhập</option>
                <option value="TRANSFER">⇄ Chuyển ví</option>
              </select>

              <select
                className="zen-input"
                value={txWalletFilter}
                onChange={(e) => setTxWalletFilter(e.target.value)}
              >
                <option value="ALL">Tất cả ví</option>
                {data.wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.icon} {w.name}
                  </option>
                ))}
              </select>

              <select
                className="zen-input"
                value={txCatFilter}
                onChange={(e) => setTxCatFilter(e.target.value)}
              >
                <option value="ALL">Tất cả danh mục</option>
                {data.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon} {c.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className={`zen-btn ${txScopeAllTime ? 'zen-btn-seal' : 'zen-btn-outline'}`}
                onClick={() => setTxScopeAllTime((v) => !v)}
              >
                {txScopeAllTime ? 'Đang xem: Toàn lịch sử' : `Chỉ ${formatMonthLabelVi(selectedMonth)}`}
              </button>

              <button
                type="button"
                className="zen-btn zen-btn-outline"
                onClick={handleExportCsv}
                title="Xuất danh sách giao dịch đang lọc ra file CSV mở bằng Excel"
              >
                <FileSpreadsheet size={15} />
                <span>Xuất Excel CSV</span>
              </button>
            </div>

            {/* Filtered Totals Strip */}
            <div className="fin-ledger-summary-bar">
              <span>
                Hiển thị <strong>{filteredTransactions.length}</strong> giao dịch
              </span>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                <span style={{ color: '#81c784' }}>
                  Thu:{' '}
                  <strong>
                    +
                    {formatVnd(
                      filteredTransactions
                        .filter((t) => t.type === 'INCOME')
                        .reduce((s, t) => s + t.amount, 0),
                      privacy
                    )}
                  </strong>
                </span>
                <span style={{ color: '#ff8a80' }}>
                  Chi:{' '}
                  <strong>
                    -
                    {formatVnd(
                      filteredTransactions
                        .filter((t) => t.type === 'EXPENSE')
                        .reduce((s, t) => s + t.amount, 0),
                      privacy
                    )}
                  </strong>
                </span>
              </div>
            </div>

            {groupedTransactions.length === 0 ? (
              <div className="fin-chart-empty" style={{ padding: 40 }}>
                <span style={{ fontSize: 34 }}>🧾</span>
                <p>Không có giao dịch nào khớp bộ lọc hiện tại.</p>
                <button
                  type="button"
                  className="zen-btn zen-btn-seal"
                  style={{ marginTop: 10 }}
                  onClick={() => openNewTransaction('EXPENSE')}
                >
                  <Plus size={15} />
                  <span>Ghi Giao Dịch Ngay</span>
                </button>
              </div>
            ) : (
              <div className="fin-grouped-ledger">
                {groupedTransactions.map((grp) => (
                  <div key={grp.date} className="fin-date-group">
                    <div className="fin-date-group-head">
                      <strong>📅 {formatViDateFull(grp.date)}</strong>
                      <div style={{ display: 'flex', gap: 12, fontSize: 12 }}>
                        {grp.dayIncome > 0 && (
                          <span style={{ color: '#81c784' }}>
                            +{formatVnd(grp.dayIncome, privacy)}
                          </span>
                        )}
                        {grp.dayExpense > 0 && (
                          <span style={{ color: '#ff8a80' }}>
                            -{formatVnd(grp.dayExpense, privacy)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="fin-tx-list">{grp.items.map(renderTxRow)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: WALLETS & ACCOUNTS
         ===================================================================== */}
      {activeTab === 'WALLETS' && (
        <div className="fin-tab-body">
          <div className="zen-card fin-panel">
            <div className="fin-panel-head" style={{ marginBottom: 16 }}>
              <div>
                <h3>👛 Danh Sách Ví & Tài Khoản ({activeWallets.length} đang dùng)</h3>
                <p className="zen-muted-text" style={{ margin: '4px 0 0', fontSize: 13 }}>
                  Tổng tài sản thanh khoản: <strong style={{ color: '#a8d8c6' }}>{formatVnd(netWorth.totalLiquid, privacy)}</strong>{' '}
                  &bull; Tiết kiệm & Đầu tư: <strong style={{ color: '#f0c878' }}>{formatVnd(netWorth.totalSavingsInvest, privacy)}</strong>
                  {netWorth.totalCreditDebt > 0 && (
                    <> &bull; Dư nợ tín dụng: <strong style={{ color: '#ff8a80' }}>-{formatVnd(netWorth.totalCreditDebt, privacy)}</strong></>
                  )}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  onClick={() => openNewTransaction('TRANSFER')}
                >
                  <ArrowRightLeft size={15} />
                  <span>Chuyển Tiền Giữa Ví</span>
                </button>
                <button
                  type="button"
                  className="zen-btn zen-btn-seal"
                  onClick={() => {
                    setEditingWallet(null);
                    setWalletModalOpen(true);
                  }}
                >
                  <Plus size={15} />
                  <span>Thêm Ví Mới</span>
                </button>
              </div>
            </div>

            <div className="fin-wallets-grid">
              {activeWallets.map((w) => {
                const bal = netWorth.walletBalances[w.id] ?? 0;
                const isCredit = w.type === 'CREDIT_CARD';
                const usedCredit = isCredit && bal < 0 ? Math.abs(bal) : 0;
                const creditPct =
                  isCredit && w.creditLimit && w.creditLimit > 0
                    ? Math.min(100, Math.round((usedCredit / w.creditLimit) * 100))
                    : 0;
                return (
                  <div
                    key={w.id}
                    className="fin-wallet-card"
                    style={{ borderTop: `3px solid ${w.color}` }}
                  >
                    <div className="fin-wallet-card-top">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className="fin-wallet-big-icon">{w.icon}</span>
                        <div>
                          <strong style={{ fontSize: 15 }}>{w.name}</strong>
                          <div style={{ fontSize: 11.5, color: '#9ea8a4' }}>
                            {WALLET_TYPE_META[w.type].label}
                            {!w.includeInNetWorth && ' • Ngoài tài sản ròng'}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          type="button"
                          className="zen-btn zen-btn-ghost"
                          style={{ padding: 5 }}
                          onClick={() => {
                            setEditingWallet(w);
                            setWalletModalOpen(true);
                          }}
                          title="Chỉnh sửa ví"
                        >
                          <Edit3 size={14} />
                        </button>
                        {activeWallets.length > 1 && (
                          <button
                            type="button"
                            className="zen-btn zen-btn-ghost"
                            style={{ padding: 5 }}
                            onClick={() => handleToggleArchiveWallet(w.id)}
                            title="Lưu trữ / Ẩn ví này"
                          >
                            <Archive size={14} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div
                      className="fin-wallet-balance"
                      style={{ color: bal < 0 ? '#ff8a80' : '#F6F4EE' }}
                    >
                      {formatVnd(bal, privacy)}
                    </div>

                    {isCredit && w.creditLimit && w.creditLimit > 0 && (
                      <div style={{ marginTop: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: '#c4ccc8', marginBottom: 4 }}>
                          <span>Đã dùng: {formatCompactVnd(usedCredit, privacy)} ({creditPct}%)</span>
                          <span>Hạn mức: {formatCompactVnd(w.creditLimit, privacy)}</span>
                        </div>
                        <div className="fin-progress-track">
                          <div
                            className="fin-progress-fill"
                            style={{
                              width: `${creditPct}%`,
                              background: creditPct >= 80 ? '#ef5350' : '#f0c878',
                            }}
                          />
                        </div>
                      </div>
                    )}

                    {w.note && (
                      <p className="zen-muted-text" style={{ fontSize: 12, margin: '8px 0 0' }}>
                        {w.note}
                      </p>
                    )}

                    <div className="fin-wallet-actions">
                      <button
                        type="button"
                        className="zen-btn zen-btn-outline"
                        style={{ flex: 1, padding: '6px 8px', fontSize: 12 }}
                        onClick={() => openNewTransaction('EXPENSE', w.id)}
                      >
                        + Chi / Thu
                      </button>
                      <button
                        type="button"
                        className="zen-btn zen-btn-outline"
                        style={{ flex: 1, padding: '6px 8px', fontSize: 12 }}
                        onClick={() => setReconcileWallet(w)}
                      >
                        <Scale size={13} /> Đối soát số dư
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {archivedWallets.length > 0 && (
              <div style={{ marginTop: 18 }}>
                <button
                  type="button"
                  className="zen-btn zen-btn-ghost"
                  style={{ fontSize: 12.5 }}
                  onClick={() => setShowArchivedWallets((v) => !v)}
                >
                  {showArchivedWallets ? 'Ẩn' : 'Hiện'} {archivedWallets.length} ví đã lưu trữ
                </button>
                {showArchivedWallets && (
                  <div className="fin-wallets-grid" style={{ marginTop: 10, opacity: 0.72 }}>
                    {archivedWallets.map((w) => (
                      <div key={w.id} className="fin-wallet-card">
                        <div className="fin-wallet-card-top">
                          <strong>
                            {w.icon} {w.name}
                          </strong>
                          <button
                            type="button"
                            className="zen-btn zen-btn-outline"
                            style={{ fontSize: 11.5, padding: '4px 8px' }}
                            onClick={() => handleToggleArchiveWallet(w.id)}
                          >
                            Khôi phục ví
                          </button>
                        </div>
                        <div className="fin-wallet-balance">
                          {formatVnd(netWorth.walletBalances[w.id] ?? 0, privacy)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: BUDGETS & 50/30/20 RULE
         ===================================================================== */}
      {activeTab === 'BUDGETS' && (
        <div className="fin-tab-body">
          <div className="fin-two-col-grid">
            {/* Monthly Category Budgets */}
            <div className="zen-card fin-panel">
              <div className="fin-panel-head" style={{ marginBottom: 14 }}>
                <div>
                  <h3>🎯 Ngân Sách {formatMonthLabelVi(selectedMonth)}</h3>
                  <p className="zen-muted-text" style={{ margin: '3px 0 0', fontSize: 12.5 }}>
                    Tự động tính hạn mức chi an toàn mỗi ngày cho những ngày còn lại trong tháng.
                  </p>
                </div>
                <button
                  type="button"
                  className="zen-btn zen-btn-seal"
                  onClick={() => {
                    setEditingBudget(null);
                    setBudgetModalOpen(true);
                  }}
                >
                  <Plus size={15} />
                  <span>Đặt Ngân Sách</span>
                </button>
              </div>

              {budgetProgress.length === 0 ? (
                <div className="fin-chart-empty" style={{ padding: '32px 14px' }}>
                  <span style={{ fontSize: 32 }}>🎯</span>
                  <p>
                    Chưa có ngân sách nào. Hãy đặt <strong>Tổng ngân sách tháng</strong> và hạn mức
                    cho các mục hay chi nhiều như <em>Ăn uống, Mua sắm, Cà phê</em>!
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {budgetProgress.map((item) => {
                    const barColor =
                      item.status === 'EXCEEDED'
                        ? '#ef5350'
                        : item.status === 'WARNING'
                        ? '#f0c878'
                        : '#5BAE93';
                    return (
                      <div key={item.budget.id} className={`fin-budget-card is-${item.status.toLowerCase()}`}>
                        <div className="fin-budget-top">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontSize: 19 }}>{item.icon}</span>
                            <div>
                              <strong>{item.categoryName}</strong>
                              <span className="fin-budget-scope">
                                {item.budget.monthKey === 'DEFAULT' ? 'Hàng tháng' : item.budget.monthKey}
                              </span>
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <strong style={{ color: barColor, fontFamily: 'var(--font-mono)' }}>
                              {item.pct}%
                            </strong>
                            <button
                              type="button"
                              className="zen-btn zen-btn-ghost"
                              style={{ padding: 4 }}
                              onClick={() => {
                                setEditingBudget(item.budget);
                                setBudgetModalOpen(true);
                              }}
                            >
                              <Edit3 size={13} />
                            </button>
                            <button
                              type="button"
                              className="zen-btn zen-btn-ghost"
                              style={{ padding: 4 }}
                              onClick={() => handleDeleteBudget(item.budget.id)}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        <div className="fin-progress-track" style={{ height: 8, margin: '8px 0' }}>
                          <div
                            className="fin-progress-fill"
                            style={{ width: `${Math.min(100, item.pct)}%`, background: barColor }}
                          />
                        </div>

                        <div className="fin-budget-meta">
                          <span>
                            Đã chi: <strong>{formatVnd(item.spentAmount, privacy)}</strong> /{' '}
                            {formatVnd(item.limitAmount, privacy)}
                          </span>
                          <span>
                            {item.remainingAmount >= 0 ? (
                              <>
                                Còn <strong style={{ color: '#a8d8c6' }}>{formatVnd(item.remainingAmount, privacy)}</strong>{' '}
                                (~{formatCompactVnd(item.dailySafeSpend, privacy)}/ngày × {item.daysLeftInMonth}ng)
                              </>
                            ) : (
                              <strong style={{ color: '#ff8a80' }}>
                                Vượt {formatVnd(Math.abs(item.remainingAmount), privacy)}!
                              </strong>
                            )}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 50/30/20 Envelope + Custom Categories */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="zen-card fin-panel">
                <div className="fin-panel-head" style={{ marginBottom: 12 }}>
                  <div>
                    <h3>📐 Phân Bổ Chuẩn 50 / 30 / 20</h3>
                    <p className="zen-muted-text" style={{ margin: '3px 0 0', fontSize: 12.5 }}>
                      Nền thu nhập tháng: <strong>{formatVnd(rule503020.baseIncome, privacy)}</strong>
                    </p>
                  </div>
                </div>

                <div className="fin-503020-bars" style={{ gap: 14 }}>
                  {(
                    [
                      { key: 'NEEDS', item: rule503020.needs },
                      { key: 'WANTS', item: rule503020.wants },
                      { key: 'SAVINGS', item: rule503020.savings },
                    ] as const
                  ).map(({ key, item }) => {
                    const over =
                      key !== 'SAVINGS' && item.pct > item.targetPct + 3;
                    return (
                      <div key={key} className="fin-503020-box">
                        <div className="fin-503020-row-head">
                          <div>
                            <strong>
                              {BUDGET_GROUP_META[key].icon} {BUDGET_GROUP_META[key].label}
                            </strong>
                            <div style={{ fontSize: 11, color: '#9ea8a4' }}>
                              {BUDGET_GROUP_META[key].desc}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <strong
                              style={{
                                fontSize: 15,
                                color: over ? '#ff8a80' : BUDGET_GROUP_META[key].color,
                              }}
                            >
                              {item.pct}%
                            </strong>
                            <span style={{ fontSize: 11.5, color: '#9ea8a4' }}>
                              {' '}
                              / mục tiêu {item.targetPct}%
                            </span>
                            <div style={{ fontSize: 11.5, color: '#d8d4c8' }}>
                              {formatVnd(item.actual, privacy)}
                              {item.targetAmount > 0 && (
                                <> (chuẩn {formatCompactVnd(item.targetAmount, privacy)})</>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="fin-progress-track" style={{ height: 7, marginTop: 8 }}>
                          <div
                            className="fin-progress-fill"
                            style={{
                              width: `${Math.min(100, item.pct)}%`,
                              background: over ? '#ef5350' : BUDGET_GROUP_META[key].color,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="zen-card fin-panel">
                <div className="fin-panel-head" style={{ marginBottom: 10 }}>
                  <h3>🏷️ Danh Mục Thu / Chi ({data.categories.length})</h3>
                  <button
                    type="button"
                    className="zen-btn zen-btn-outline"
                    style={{ fontSize: 12 }}
                    onClick={() => setCatModalOpen(true)}
                  >
                    <Plus size={14} /> Thêm danh mục riêng
                  </button>
                </div>
                <div className="fin-cat-chips-wrap">
                  {data.categories.map((c) => (
                    <span
                      key={c.id}
                      className="fin-cat-badge-pill"
                      style={{ borderColor: `${c.color}66` }}
                    >
                      <span>{c.icon}</span>
                      <span>{c.name}</span>
                      <em style={{ opacity: 0.65, fontSize: 10 }}>
                        {c.type === 'INCOME' ? 'Thu' : c.budgetGroup || 'Chi'}
                      </em>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 5: SAVINGS GOALS
         ===================================================================== */}
      {activeTab === 'SAVINGS' && (
        <div className="fin-tab-body">
          <div className="zen-card fin-panel">
            <div className="fin-panel-head" style={{ marginBottom: 16 }}>
              <div>
                <h3>🏦 Mục Tiêu Tiết Kiệm & Quỹ Khẩn Cấp ({data.savingsGoals.length})</h3>
                <p className="zen-muted-text" style={{ margin: '3px 0 0', fontSize: 13 }}>
                  Tổng đã tích lũy:{' '}
                  <strong style={{ color: '#f0c878' }}>
                    {formatVnd(
                      data.savingsGoals.reduce((s, g) => s + g.currentAmount, 0),
                      privacy
                    )}
                  </strong>{' '}
                  /{' '}
                  {formatVnd(
                    data.savingsGoals.reduce((s, g) => s + g.targetAmount, 0),
                    privacy
                  )}
                </p>
              </div>
              <button
                type="button"
                className="zen-btn zen-btn-seal"
                onClick={() => {
                  setEditingGoal(null);
                  setGoalModalOpen(true);
                }}
              >
                <Plus size={15} />
                <span>Tạo Mục Tiêu Mới</span>
              </button>
            </div>

            {data.savingsGoals.length === 0 ? (
              <div className="fin-chart-empty" style={{ padding: 40 }}>
                <span style={{ fontSize: 38 }}>🐷</span>
                <p>
                  Tạo mục tiêu đầu tiên như <strong>Quỹ khẩn cấp 6 tháng</strong>,{' '}
                  <strong>Quỹ đầu tư</strong> hoặc <strong>Mua thiết bị học tập</strong> để theo
                  dõi tốc độ tích lũy mỗi tháng!
                </p>
              </div>
            ) : (
              <div className="fin-goals-grid">
                {data.savingsGoals.map((g) => {
                  const pct =
                    g.targetAmount > 0
                      ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100))
                      : 0;
                  const rem = Math.max(0, g.targetAmount - g.currentAmount);
                  let monthlyNeeded: number | null = null;
                  if (g.targetDate && rem > 0) {
                    const [ty, tm] = g.targetDate.split('-').map(Number);
                    const [cy, cm] = todayStr.split('-').map(Number);
                    const monthsLeft = Math.max(1, (ty - cy) * 12 + (tm - cm));
                    monthlyNeeded = Math.ceil(rem / monthsLeft);
                  }
                  return (
                    <div key={g.id} className={`fin-goal-card ${g.isCompleted ? 'is-done' : ''}`}>
                      <div className="fin-wallet-card-top">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span style={{ fontSize: 28 }}>{g.icon}</span>
                          <div>
                            <strong style={{ fontSize: 15.5 }}>{g.name}</strong>
                            <div style={{ fontSize: 11.5, color: '#9ea8a4' }}>
                              {g.isCompleted
                                ? '✅ Đã hoàn thành mục tiêu!'
                                : g.targetDate
                                ? `Hạn: ${formatViDateFull(g.targetDate)}`
                                : 'Mục tiêu không thời hạn'}
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button
                            type="button"
                            className="zen-btn zen-btn-ghost"
                            style={{ padding: 5 }}
                            onClick={() => {
                              setEditingGoal(g);
                              setGoalModalOpen(true);
                            }}
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            className="zen-btn zen-btn-ghost"
                            style={{ padding: 5 }}
                            onClick={() =>
                              onUpdateData((prev) => {
                                const norm = normalizeFinanceHubData(prev);
                                return {
                                  ...norm,
                                  savingsGoals: norm.savingsGoals.filter((x) => x.id !== g.id),
                                };
                              })
                            }
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      <div className="fin-goal-numbers">
                        <strong style={{ color: '#f0c878', fontSize: 19 }}>
                          {formatVnd(g.currentAmount, privacy)}
                        </strong>
                        <span style={{ color: '#9ea8a4', fontSize: 13 }}>
                          / {formatVnd(g.targetAmount, privacy)} ({pct}%)
                        </span>
                      </div>

                      <div className="fin-progress-track" style={{ height: 9, margin: '8px 0' }}>
                        <div
                          className="fin-progress-fill"
                          style={{
                            width: `${pct}%`,
                            background: g.isCompleted ? '#5BAE93' : '#f0c878',
                          }}
                        />
                      </div>

                      {monthlyNeeded !== null && (
                        <div style={{ fontSize: 12, color: '#a8d8c6', marginBottom: 8 }}>
                          💡 Cần để dành ~<strong>{formatVnd(monthlyNeeded, privacy)}/tháng</strong> để về đích đúng hạn.
                        </div>
                      )}
                      {g.note && (
                        <p className="zen-muted-text" style={{ fontSize: 12, margin: '0 0 10px' }}>
                          {g.note}
                        </p>
                      )}

                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="zen-btn zen-btn-seal"
                          style={{ flex: 1, padding: '7px 10px', fontSize: 12.5 }}
                          onClick={() => setContributeTarget({ goal: g, mode: 'DEPOSIT' })}
                        >
                          ➕ Nạp tiền
                        </button>
                        <button
                          type="button"
                          className="zen-btn zen-btn-outline"
                          style={{ padding: '7px 10px', fontSize: 12.5 }}
                          disabled={g.currentAmount <= 0}
                          onClick={() => setContributeTarget({ goal: g, mode: 'WITHDRAW' })}
                        >
                          ➖ Rút
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 6: RECURRING BILLS & DEBTS/LOANS
         ===================================================================== */}
      {activeTab === 'RECURRING_DEBTS' && (
        <div className="fin-tab-body">
          <div className="fin-two-col-grid">
            {/* Recurring Bills */}
            <div className="zen-card fin-panel">
              <div className="fin-panel-head" style={{ marginBottom: 14 }}>
                <div>
                  <h3>🔁 Hóa Đơn & Thu Nhập Định Kỳ ({data.recurringBills.length})</h3>
                  <p className="zen-muted-text" style={{ margin: '3px 0 0', fontSize: 12.5 }}>
                    Chi phí cố định ước tính:{' '}
                    <strong style={{ color: '#ffab91' }}>
                      {formatVnd(totalMonthlyFixedExpense, privacy)}/tháng
                    </strong>
                  </p>
                </div>
                <button
                  type="button"
                  className="zen-btn zen-btn-seal"
                  onClick={() => {
                    setEditingBill(null);
                    setRecurringModalOpen(true);
                  }}
                >
                  <Plus size={15} />
                  <span>Thêm Định Kỳ</span>
                </button>
              </div>

              {upcomingBills.length === 0 ? (
                <div className="fin-chart-empty" style={{ padding: 30 }}>
                  <CalendarClock size={30} color="#9ea8a4" />
                  <p>
                    Thêm tiền nhà, điện nước, internet, gym, gói phần mềm hoặc lương cố định để
                    nhắc hạn và ghi sổ chỉ bằng 1 click.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {upcomingBills.map(({ bill, daysUntil, status }) => {
                    const cat = categoryMap.get(bill.categoryId);
                    return (
                      <div key={bill.id} className={`fin-recurring-row is-${status.toLowerCase()}`}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <strong>
                              {cat?.icon || '🔁'} {bill.title}
                            </strong>
                            <span className={`fin-due-pill is-${status.toLowerCase()}`}>
                              {status === 'OVERDUE'
                                ? `Quá hạn ${Math.abs(daysUntil)} ngày`
                                : status === 'DUE_TODAY'
                                ? 'Đến hạn hôm nay'
                                : `Còn ${daysUntil} ngày (${formatViDateFull(bill.nextDueDate)})`}
                            </span>
                          </div>
                          <div style={{ fontSize: 12, color: '#9ea8a4', marginTop: 4 }}>
                            {RECURRING_FREQ_META[bill.frequency].label} &bull;{' '}
                            {walletMap.get(bill.walletId)?.name || 'Ví'} &bull;{' '}
                            <strong style={{ color: bill.type === 'INCOME' ? '#81c784' : '#ffab91' }}>
                              {bill.type === 'INCOME' ? '+' : '-'}
                              {formatVnd(bill.amount, privacy)}
                            </strong>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
                          <button
                            type="button"
                            className="zen-btn zen-btn-seal"
                            style={{ padding: '6px 10px', fontSize: 12 }}
                            onClick={() => handlePayRecurringNow(bill)}
                          >
                            <Check size={13} /> Ghi kỳ này
                          </button>
                          <button
                            type="button"
                            className="zen-btn zen-btn-ghost"
                            style={{ padding: 5 }}
                            onClick={() => {
                              setEditingBill(bill);
                              setRecurringModalOpen(true);
                            }}
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            className="zen-btn zen-btn-ghost"
                            style={{ padding: 5 }}
                            onClick={() =>
                              onUpdateData((prev) => {
                                const norm = normalizeFinanceHubData(prev);
                                return {
                                  ...norm,
                                  recurringBills: norm.recurringBills.filter((x) => x.id !== bill.id),
                                };
                              })
                            }
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Debts & Loans 2-way Tracker */}
            <div className="zen-card fin-panel">
              <div className="fin-panel-head" style={{ marginBottom: 14 }}>
                <div>
                  <h3>🤝 Sổ Vay & Cho Vay ({activeDebts.length} đang mở)</h3>
                  <p className="zen-muted-text" style={{ margin: '3px 0 0', fontSize: 12.5 }}>
                    Phải trả: <strong style={{ color: '#ff8a80' }}>{formatVnd(netWorth.totalIOwe, privacy)}</strong>{' '}
                    &bull; Phải thu: <strong style={{ color: '#81c784' }}>{formatVnd(netWorth.totalOwedToMe, privacy)}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  className="zen-btn zen-btn-seal"
                  onClick={() => setDebtModalOpen(true)}
                >
                  <Plus size={15} />
                  <span>Ghi Vay / Cho Vay</span>
                </button>
              </div>

              {data.debts.length === 0 ? (
                <div className="fin-chart-empty" style={{ padding: 30 }}>
                  <Handshake size={30} color="#9ea8a4" />
                  <p>
                    Ghi chép rõ ràng các khoản đi vay / cho vay, hỗ trợ trả từng phần và tự động
                    tính vào Tài sản ròng.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {activeDebts.map((d) => {
                    const rem = Math.max(0, d.totalAmount - d.paidAmount);
                    const pct =
                      d.totalAmount > 0 ? Math.round((d.paidAmount / d.totalAmount) * 100) : 0;
                    const isIOwe = d.direction === 'I_OWE';
                    return (
                      <div key={d.id} className="fin-debt-card">
                        <div className="fin-wallet-card-top">
                          <div>
                            <span className={`fin-debt-dir-pill ${isIOwe ? 'is-owe' : 'is-lent'}`}>
                              {isIOwe ? '🔻 Phải trả' : '🟢 Phải thu'}
                            </span>
                            <strong style={{ marginLeft: 8, fontSize: 14.5 }}>{d.personName}</strong>
                            {d.dueDate && (
                              <span style={{ marginLeft: 8, fontSize: 11.5, color: '#f0c878' }}>
                                Hẹn: {formatViDateFull(d.dueDate)}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            className="zen-btn zen-btn-seal"
                            style={{ padding: '5px 10px', fontSize: 12 }}
                            onClick={() => setPayingDebt(d)}
                          >
                            {isIOwe ? 'Trả nợ' : 'Thu tiền'}
                          </button>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginTop: 8 }}>
                          <span>
                            Còn lại:{' '}
                            <strong style={{ color: isIOwe ? '#ff8a80' : '#81c784' }}>
                              {formatVnd(rem, privacy)}
                            </strong>{' '}
                            / {formatVnd(d.totalAmount, privacy)}
                          </span>
                          <span>Đã xử lý {pct}%</span>
                        </div>
                        <div className="fin-progress-track" style={{ marginTop: 6 }}>
                          <div
                            className="fin-progress-fill"
                            style={{ width: `${pct}%`, background: isIOwe ? '#f0c878' : '#5BAE93' }}
                          />
                        </div>
                        {d.note && (
                          <div style={{ fontSize: 11.5, color: '#9ea8a4', marginTop: 6 }}>{d.note}</div>
                        )}
                      </div>
                    );
                  })}

                  {settledDebts.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      <div style={{ fontSize: 12, color: '#7dbfa8', fontWeight: 700, marginBottom: 6 }}>
                        ✓ Đã tất toán ({settledDebts.length})
                      </div>
                      {settledDebts.slice(0, 5).map((d) => (
                        <div key={d.id} className="fin-settled-row">
                          <span>
                            <CheckCircle2 size={13} color="#5BAE93" /> {d.personName} (
                            {d.direction === 'I_OWE' ? 'Đi vay' : 'Cho vay'} —{' '}
                            {formatVnd(d.totalAmount, privacy)})
                          </span>
                          <button
                            type="button"
                            className="zen-btn zen-btn-ghost"
                            style={{ padding: 3 }}
                            onClick={() =>
                              onUpdateData((prev) => {
                                const norm = normalizeFinanceHubData(prev);
                                return { ...norm, debts: norm.debts.filter((x) => x.id !== d.id) };
                              })
                            }
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 7: FINANCIAL HEALTH REPORT & EXPORT
         ===================================================================== */}
      {activeTab === 'REPORTS' && (
        <div className="fin-tab-body">
          {/* Health Score Hero */}
          <div className="zen-card fin-panel">
            <div className="fin-panel-head" style={{ marginBottom: 16 }}>
              <div>
                <h3>🩺 Điểm Sức Khỏe Tài Chính ({formatMonthLabelVi(selectedMonth)})</h3>
                <p className="zen-muted-text" style={{ margin: '3px 0 0', fontSize: 13 }}>
                  Đánh giá toàn diện dựa trên 4 trụ cột chuẩn tài chính cá nhân: Tỷ lệ tiết kiệm, Kỷ
                  luật ngân sách, Quỹ dự phòng (Runway) và An toàn nợ.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="zen-btn zen-btn-outline" onClick={handleExportCsv}>
                  <FileSpreadsheet size={14} /> Xuất CSV Excel
                </button>
                <button type="button" className="zen-btn zen-btn-outline" onClick={handleExportFinanceJson}>
                  <Download size={14} /> Backup JSON
                </button>
                <label className="zen-btn zen-btn-seal" style={{ cursor: 'pointer' }}>
                  <Upload size={14} /> Khôi phục JSON
                  <input
                    type="file"
                    accept=".json"
                    style={{ display: 'none' }}
                    onChange={handleImportFinanceJson}
                  />
                </label>
              </div>
            </div>

            <div className="fin-health-layout">
              <HealthScoreGauge report={healthReport} />
              <div className="fin-health-pillars-grid">
                {healthReport.pillars.map((p) => {
                  const pct = Math.round((p.score / p.maxScore) * 100);
                  return (
                    <div key={p.id} className="fin-pillar-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>{p.title}</strong>
                        <span className="fin-pillar-score">
                          {p.score}/{p.maxScore}đ
                        </span>
                      </div>
                      <div style={{ fontSize: 12.5, color: '#f0c878', marginTop: 3 }}>
                        {p.metricText}
                      </div>
                      <div className="fin-progress-track" style={{ margin: '7px 0' }}>
                        <div
                          className="fin-progress-fill"
                          style={{
                            width: `${pct}%`,
                            background: pct >= 75 ? '#5BAE93' : pct >= 50 ? '#f0c878' : '#ef5350',
                          }}
                        />
                      </div>
                      <div style={{ fontSize: 11.5, color: '#a8b3ad', lineHeight: 1.45 }}>
                        {p.advice}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Daily Spending Burn Rate + Top Largest Expenses */}
          <div className="fin-two-col-grid">
            <div className="zen-card fin-panel">
              <div className="fin-panel-head" style={{ marginBottom: 10 }}>
                <h3>📆 Nhịp Chi Tiêu Theo Ngày ({formatMonthLabelVi(selectedMonth)})</h3>
                <Sparkles size={15} color="#f0c878" />
              </div>
              <DailySpendBarChart
                series={monthCashflow.dailyExpenseSeries}
                avgDailyExpense={monthCashflow.avgDailyExpense}
                privacyMode={privacy}
              />
            </div>

            <div className="zen-card fin-panel">
              <div className="fin-panel-head" style={{ marginBottom: 10 }}>
                <h3>🔥 Top Khoản Chi Lớn Nhất Tháng</h3>
                <AlertTriangle size={15} color="#ffab91" />
              </div>
              {topExpensesThisMonth.length === 0 ? (
                <div className="fin-chart-empty" style={{ padding: 28 }}>
                  <p>Chưa có khoản chi nào trong {formatMonthLabelVi(selectedMonth)}.</p>
                </div>
              ) : (
                <div className="fin-tx-list">{topExpensesThisMonth.map(renderTxRow)}</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ALL FINANCE MODALS */}
      <FinanceTransactionModal
        isOpen={txModalOpen}
        editingTx={editingTx}
        initialType={txModalInitType}
        initialWalletId={txModalInitWallet}
        todayStr={todayStr}
        data={data}
        onSave={handleSaveTransaction}
        onDelete={handleDeleteTransaction}
        onClose={() => setTxModalOpen(false)}
        onZoomPhoto={onZoomPhoto}
      />

      <FinanceWalletModal
        isOpen={walletModalOpen}
        editingWallet={editingWallet}
        onSave={handleSaveWallet}
        onClose={() => setWalletModalOpen(false)}
      />

      <FinanceReconcileModal
        wallet={reconcileWallet}
        currentBalance={reconcileWallet ? netWorth.walletBalances[reconcileWallet.id] ?? 0 : 0}
        onConfirm={handleReconcileWallet}
        onClose={() => setReconcileWallet(null)}
      />

      <FinanceBudgetModal
        isOpen={budgetModalOpen}
        editingBudget={editingBudget}
        categories={data.categories}
        activeMonthStr={selectedMonth}
        onSave={handleSaveBudget}
        onClose={() => setBudgetModalOpen(false)}
      />

      <FinanceCategoryModal
        isOpen={catModalOpen}
        onSave={handleAddCustomCategory}
        onClose={() => setCatModalOpen(false)}
      />

      <FinanceSavingsGoalModal
        isOpen={goalModalOpen}
        editingGoal={editingGoal}
        onSave={handleSaveSavingsGoal}
        onClose={() => setGoalModalOpen(false)}
      />

      <FinanceSavingsContributeModal
        goal={contributeTarget?.goal || null}
        mode={contributeTarget?.mode || 'DEPOSIT'}
        wallets={data.wallets}
        todayStr={todayStr}
        onConfirm={handleSavingsContribute}
        onClose={() => setContributeTarget(null)}
      />

      <FinanceRecurringModal
        isOpen={recurringModalOpen}
        editingBill={editingBill}
        data={data}
        todayStr={todayStr}
        onSave={handleSaveRecurring}
        onClose={() => setRecurringModalOpen(false)}
      />

      <FinanceDebtModal
        isOpen={debtModalOpen}
        onSave={handleAddDebt}
        onClose={() => setDebtModalOpen(false)}
      />

      <FinanceDebtPaymentModal
        debt={payingDebt}
        wallets={data.wallets}
        todayStr={todayStr}
        onConfirm={handleDebtPayment}
        onClose={() => setPayingDebt(null)}
      />
    </div>
  );
});
