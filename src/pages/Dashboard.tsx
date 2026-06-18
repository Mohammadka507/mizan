import { useState, useEffect, useMemo } from 'react';
import { useFinanceStore } from '../store/financeStore';
import { t, translateCategory } from '../i18n/locales';

// ⭐ LÄGG TILL PROPS INTERFACE
interface DashboardProps {
  setActivePage?: (page: string) => void;
}

export const Dashboard = ({ setActivePage }: DashboardProps) => {
  const { 
    transactions, 
    categories, 
    budgets,
    subscriptions,
    savingsGoals,
    debts,
    getTotalExpenses, 
    getRemainingBudget, 
    getSavingsProgress,
    language,
    currency 
  } = useFinanceStore();

  const [stats, setStats] = useState({
    totalExpenses: 0,
    remainingBudget: 0,
    savingsProgress: 0
  });
  
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const selectedMonth = currentDate.getMonth();
  const selectedYear = currentDate.getFullYear();

  useEffect(() => {
    let isMounted = true;
    
    const loadStats = async () => {
      const [expenses, budget, savings] = await Promise.all([
        getTotalExpenses(),
        getRemainingBudget(selectedMonth, selectedYear),
        getSavingsProgress()
      ]);
      
      if (isMounted) {
        setStats({
          totalExpenses: expenses,
          remainingBudget: budget,
          savingsProgress: savings
        });
      }
    };
    
    loadStats();
    return () => { isMounted = false; };
  }, [transactions, selectedMonth, selectedYear, getTotalExpenses, getRemainingBudget, getSavingsProgress]);

  // Aktiva skulder (utan ränta)
  const activeDebts = debts.filter(d => d.remainingAmount > 0);

  // Analysera utgifter per kategori
  const categorySpending = useMemo(() => {
    const map = new Map<number, { name: string; icon: string; amount: number; color: string; budget?: number }>();
    
    categories.forEach(cat => {
      if (cat.type === 'expense') {
        map.set(cat.id!, {
          name: cat.name,
          icon: cat.icon,
          amount: 0,
          color: cat.color,
          budget: budgets.find(b => b.categoryId === cat.id && b.month === selectedMonth && b.year === selectedYear)?.amount
        });
      }
    });
    
    transactions.forEach(t => {
      if (t.type === 'expense') {
        const date = new Date(t.date);
        if (date.getMonth() === selectedMonth && date.getFullYear() === selectedYear) {
          const existing = map.get(t.categoryId);
          if (existing) {
            existing.amount += t.amount;
          }
        }
      }
    });
    
    return Array.from(map.values())
      .filter(c => c.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  }, [transactions, categories, budgets, selectedMonth, selectedYear]);

  // Sparinsikt
  const savingsInsight = useMemo(() => {
    if (categorySpending.length === 0) return null;
    
    const topCategory = categorySpending[0];
    const amount = topCategory.amount;
    
    const insights: Record<string, { icon: string; title: string; message: string; savings: number }> = {
      'Mat': {
        icon: '🍔',
        title: t(language, 'savings_tips_food_title') || 'Matsparande',
        message: `${t(language, 'savings_tips_food_message')?.replace('{amount}', amount.toLocaleString()).replace('{currency}', currency) || `Du spenderar ${amount.toLocaleString()} ${currency} på mat.`}`,
        savings: 1200
      },
      'Nöje': {
        icon: '🎬',
        title: t(language, 'savings_tips_entertainment_title') || 'Nöjesparande',
        message: `${t(language, 'savings_tips_entertainment_message')?.replace('{amount}', amount.toLocaleString()).replace('{currency}', currency) || `Du spenderar ${amount.toLocaleString()} ${currency} på nöje.`}`,
        savings: 400
      },
      'Transport': {
        icon: '🚗',
        title: t(language, 'savings_tips_transport_title') || 'Transportsparande',
        message: `${t(language, 'savings_tips_transport_message')?.replace('{amount}', amount.toLocaleString()).replace('{currency}', currency) || `Du spenderar ${amount.toLocaleString()} ${currency} på transport.`}`,
        savings: 800
      },
      'Shopping': {
        icon: '🛍️',
        title: t(language, 'savings_tips_shopping_title') || 'Smart shopping',
        message: `${t(language, 'savings_tips_shopping_message')?.replace('{amount}', amount.toLocaleString()).replace('{currency}', currency) || `Du spenderar ${amount.toLocaleString()} ${currency} på shopping.`}`,
        savings: 500
      }
    };
    
    for (const [key, insight] of Object.entries(insights)) {
      if (topCategory.name.includes(key)) {
        return insight;
      }
    }
    
    return {
      icon: topCategory.icon,
      title: `${translateCategory(language, topCategory.name)}${t(language, 'savings_tips_default_title') || 'sparande'}`,
      message: `${t(language, 'savings_tips_default_message')?.replace('{amount}', amount.toLocaleString()).replace('{currency}', currency).replace('{category}', translateCategory(language, topCategory.name).toLowerCase()) || `Du spenderar ${amount.toLocaleString()} ${currency} på ${translateCategory(language, topCategory.name).toLowerCase()}.`}`,
      savings: Math.round(amount * 0.15)
    };
  }, [categorySpending, currency, language]);

  // Varningar
  const warnings = useMemo(() => {
    const warningList: { icon: string; title: string; message: string; type: 'danger' | 'warning' | 'info' }[] = [];
    
    // Budget överskriden
    categorySpending.forEach(cat => {
      if (cat.budget && cat.amount > cat.budget) {
        const overspent = cat.amount - cat.budget;
        warningList.push({
          icon: '⚠️',
          title: t(language, 'warning_budget_exceeded') || 'Budget överskriden',
          message: `${translateCategory(language, cat.name)}: ${overspent.toLocaleString()} ${currency} ${t(language, 'warning_over_budget') || 'över budget.'}`,
          type: 'danger'
        });
      } else if (cat.budget && cat.amount > cat.budget * 0.8 && cat.amount <= cat.budget) {
        warningList.push({
          icon: '📊',
          title: t(language, 'warning_budget_nearing') || 'Budget nästan nådd',
          message: `${translateCategory(language, cat.name)}: ${Math.round((cat.amount / cat.budget) * 100)}% ${t(language, 'warning_used') || 'använt.'}`,
          type: 'warning'
        });
      }
    });
    
    // Prenumerationer
    const today = new Date();
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    subscriptions.forEach(sub => {
      if (sub.isActive) {
        const nextDate = new Date(sub.nextBillingDate);
        if (nextDate <= nextWeek && nextDate >= today) {
          const daysLeft = Math.ceil((nextDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          warningList.push({
            icon: '🔄',
            title: t(language, 'warning_renewal_soon') || 'Förnyas snart',
            message: `${sub.name} ${t(language, 'warning_renewal_in') || 'förnyas om'} ${daysLeft} ${t(language, 'warning_days') || 'dagar'} (${sub.amount.toLocaleString()} ${currency}).`,
            type: 'info'
          });
        }
      }
    });
    
    // Sparmål deadline
    savingsGoals.forEach(goal => {
      if (goal.deadline) {
        const deadline = new Date(goal.deadline);
        const daysLeft = Math.ceil((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        if (daysLeft <= 30 && daysLeft > 0 && goal.currentAmount < goal.targetAmount) {
          const remaining = goal.targetAmount - goal.currentAmount;
          warningList.push({
            icon: '🎯',
            title: t(language, 'warning_savings_deadline') || 'Sparmål deadline',
            message: `${goal.name}: ${remaining.toLocaleString()} ${currency} ${t(language, 'warning_savings_remaining') || 'kvar att spara på'} ${daysLeft} ${t(language, 'warning_days') || 'dagar'}.`,
            type: 'warning'
          });
        }
      }
    });
    
    return warningList.slice(0, 2);
  }, [categorySpending, subscriptions, savingsGoals, currency, language]);

  // Filtrering
  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const date = new Date(t.date);
      return date.getMonth() === selectedMonth && date.getFullYear() === selectedYear;
    });
  }, [transactions, selectedMonth, selectedYear]);

  const recentTransactions = useMemo(() => filteredTransactions.slice(0, 4), [filteredTransactions]);

  const getCategoryData = (categoryId: number) => {
    const cat = categories.find(c => c.id === categoryId);
    if (!cat) return { name: t(language, 'unknown') || 'Okänd', icon: '💰', color: '#10b981' };
    
    return {
      name: translateCategory(language, cat.name),
      icon: cat.icon || '💰',
      color: cat.color || '#10b981'
    };
  };

  const monthNames = [
    t(language, 'january'), t(language, 'february'), t(language, 'march'),
    t(language, 'april'), t(language, 'may'), t(language, 'june'),
    t(language, 'july'), t(language, 'august'), t(language, 'september'),
    t(language, 'october'), t(language, 'november'), t(language, 'december')
  ];

  const expensesByCategory = useMemo(() => {
    return categories
      .filter(c => c.type === 'expense')
      .map(cat => ({
        ...cat,
        total: filteredTransactions
          .filter(t => t.type === 'expense' && t.categoryId === cat.id)
          .reduce((sum, t) => sum + t.amount, 0)
      }))
      .filter(c => c.total > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, 3);
  }, [categories, filteredTransactions]);

  const totalBudget = stats.totalExpenses + stats.remainingBudget;
  const budgetPercent = totalBudget > 0 ? (stats.totalExpenses / totalBudget) * 100 : 0;

  // ⭐ FUNKTION FÖR ATT NAVIGERA TILL TRANSAKTIONER
  const handleViewAll = () => {
    if (setActivePage) {
      setActivePage('transactions');
    }
  };

  return (
    <div className="space-y-5">
      {/* Månadsväljare */}
      <div className="flex justify-between items-center bg-white dark:bg-[#131315] rounded-xl p-3 border border-gray-200 dark:border-[#353437]">
        <button 
          onClick={() => setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))}
          className="material-symbols-outlined text-gray-500 dark:text-[#bbcabf] hover:bg-gray-100 dark:hover:bg-[#353437]/50 p-2 rounded-full transition-colors"
        >
          chevron_left
        </button>
        <div className="text-center">
          <p className="text-base font-semibold text-gray-900 dark:text-[#e4e2e4]">
            {monthNames[selectedMonth]} {selectedYear}
          </p>
        </div>
        <button 
          onClick={() => setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))}
          className="material-symbols-outlined text-gray-500 dark:text-[#bbcabf] hover:bg-gray-100 dark:hover:bg-[#353437]/50 p-2 rounded-full transition-colors"
        >
          chevron_right
        </button>
      </div>

      {/* Budget Cirkel + Stats */}
      <div className="bg-white dark:bg-[#131315] rounded-xl p-5 border border-gray-200 dark:border-[#353437]">
        <div className="flex items-center gap-5">
          <div className="relative w-24 h-24 flex-shrink-0">
            <svg className="w-full h-full -rotate-90">
              <circle cx="48" cy="48" fill="none" r="42" stroke="#E5E7EB" strokeWidth="8"></circle>
              <circle 
                cx="48" 
                cy="48" 
                fill="none" 
                r="42" 
                stroke="#10b981" 
                strokeDasharray={`${(budgetPercent / 100) * 263.89} 263.89`}
                strokeDashoffset="0"
                strokeLinecap="round" 
                strokeWidth="8"
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <span className="text-xs text-gray-500 dark:text-[#bbcabf]">{t(language, 'used') || 'Använt'}</span>
                <span className="block text-lg font-bold text-gray-900 dark:text-[#e4e2e4]">{budgetPercent.toFixed(0)}%</span>
              </div>
            </div>
          </div>
          
          <div className="flex-1">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-gray-600 dark:text-[#bbcabf]">{t(language, 'spent') || 'Spenderat'}</span>
              <span className="text-sm font-medium text-gray-900 dark:text-[#e4e2e4]">{stats.totalExpenses.toLocaleString()} {currency}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-[#bbcabf]">{t(language, 'remaining_budget') || 'Budget kvar'}</span>
              <span className="text-sm font-medium text-gray-900 dark:text-[#e4e2e4]">{stats.remainingBudget.toLocaleString()} {currency}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Två små kort */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white dark:bg-[#131315] rounded-xl p-3 border border-gray-200 dark:border-[#353437]">
          <div className="flex items-center justify-between mb-1">
            <span className="material-symbols-outlined text-emerald-600 dark:text-[#4edea3] text-[20px]">savings</span>
            <span className="text-xs font-semibold text-emerald-600 dark:text-[#4edea3]">{stats.savingsProgress.toFixed(0)}%</span>
          </div>
          <p className="text-sm font-semibold text-gray-900 dark:text-[#e4e2e4]">{t(language, 'savings_goal') || 'Sparmål'}</p>
          <div className="w-full bg-gray-200 dark:bg-[#353437] rounded-full h-1 mt-2">
            <div className="bg-emerald-500 h-1 rounded-full transition-all duration-500" style={{ width: `${stats.savingsProgress}%` }} />
          </div>
        </div>

        <div className="bg-white dark:bg-[#131315] rounded-xl p-3 border border-gray-200 dark:border-[#353437]">
          <div className="flex items-center justify-between mb-1">
            <span className="material-symbols-outlined text-emerald-600 dark:text-[#4edea3] text-[20px]">account_balance_wallet</span>
            <span className="text-xs font-semibold text-emerald-600 dark:text-[#4edea3]">{budgetPercent.toFixed(0)}%</span>
          </div>
          <p className="text-sm font-semibold text-gray-900 dark:text-[#e4e2e4]">{t(language, 'remaining') || 'Kvar i budget'}</p>
          <p className="text-xs text-gray-500 dark:text-[#bbcabf] mt-0.5">{stats.remainingBudget.toLocaleString()} {currency}</p>
        </div>
      </div>

      {/* Aktiva skulder */}
      {activeDebts.length > 0 && (
        <div className="bg-yellow-50 dark:bg-yellow-950/20 rounded-xl p-4 border border-yellow-200 dark:border-yellow-800/30">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xl">💰</span>
            <h3 className="font-semibold text-yellow-800 dark:text-yellow-300">{t(language, 'active_debts') || 'Aktiva skulder'}</h3>
          </div>
          <div className="space-y-2">
            {activeDebts.map(debt => (
              <div key={debt.id} className="bg-white dark:bg-[#131315] rounded-lg p-3">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">{debt.name}</p>
                    <p className="text-xs text-gray-500">{t(language, 'remaining') || 'Kvar'}: {debt.remainingAmount.toLocaleString()} {currency}</p>
                    {debt.isAutoPay && debt.autoPayAmount && (
                      <p className="text-xs text-green-600 mt-1">
                        🤖 {t(language, 'auto') || 'Auto'}: {debt.autoPayAmount.toLocaleString()} {currency} {t(language, 'on_day') || 'den'} {debt.autoPayDay}:e
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-yellow-700">
                      {t(language, 'minimum_payment') || 'Minsta'}: {debt.minimumPayment.toLocaleString()} {currency}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-yellow-700 dark:text-yellow-400 mt-3 text-center">
            {t(language, 'go_to_debts_to_pay') || 'Gå till Skulder för att betala'}
          </p>
        </div>
      )}

      {/* Toppkategori */}
      {expensesByCategory[0] && (
        <div className="bg-white dark:bg-[#131315] rounded-xl p-3 border border-gray-200 dark:border-[#353437]">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div 
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: `${getCategoryData(expensesByCategory[0].id!).color}20` }}
              >
                <span className="text-base">{getCategoryData(expensesByCategory[0].id!).icon}</span>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-[#bbcabf]">{t(language, 'most_spent') || 'Mest spenderat'}</p>
                <p className="text-sm font-semibold text-gray-900 dark:text-[#e4e2e4]">{getCategoryData(expensesByCategory[0].id!).name}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold text-gray-900 dark:text-[#e4e2e4]">{expensesByCategory[0].total.toLocaleString()} {currency}</p>
              <p className="text-xs text-gray-500 dark:text-[#bbcabf]">
                {stats.totalExpenses > 0 ? ((expensesByCategory[0].total / stats.totalExpenses) * 100).toFixed(0) : 0}% {t(language, 'of_total') || 'av totalt'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Senaste transaktioner */}
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-[#e4e2e4]">{t(language, 'recent') || 'Senaste'}</h3>
          <button 
            onClick={handleViewAll}
            className="text-xs text-emerald-600 dark:text-[#4edea3] font-medium hover:underline"
          >
            {t(language, 'view_all') || 'Visa alla'}
          </button>
        </div>
        
        {recentTransactions.length === 0 ? (
          <div className="bg-white dark:bg-[#131315] rounded-xl p-6 text-center border border-gray-200 dark:border-[#353437]">
            <span className="material-symbols-outlined text-3xl text-gray-400 dark:text-[#bbcabf]">inbox</span>
            <p className="text-xs text-gray-500 dark:text-[#bbcabf] mt-1">{t(language, 'no_transactions') || 'Inga transaktioner än'}</p>
          </div>
        ) : (
          <div className="bg-white dark:bg-[#131315] rounded-xl overflow-hidden border border-gray-200 dark:border-[#353437] divide-y divide-gray-100 dark:divide-[#353437]">
            {recentTransactions.map(t => {
              const catInfo = getCategoryData(t.categoryId);
              const isIncome = t.type === 'income';
              return (
                <div key={t.id} className="flex items-center justify-between p-3">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-8 h-8 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: `${catInfo.color}20` }}
                    >
                      <span className="text-sm">{catInfo.icon}</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-[#e4e2e4]">{catInfo.name}</p>
                      <p className="text-xs text-gray-400 dark:text-[#bbcabf]">
                        {new Date(t.date).toLocaleDateString(language === 'sv' ? 'sv-SE' : 'en-US')}
                      </p>
                    </div>
                  </div>
                  <p className={`text-sm font-semibold ${isIncome ? 'text-emerald-600 dark:text-[#4edea3]' : 'text-red-600 dark:text-[#ffb4ab]'}`}>
                    {isIncome ? '+' : '-'}{t.amount.toLocaleString()} {currency}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Separator */}
      <div className="flex items-center gap-2 my-2">
        <div className="flex-1 h-px bg-gray-200 dark:bg-[#353437]"></div>
        <span className="text-xs text-gray-400 dark:text-[#bbcabf]">{t(language, 'insights') || 'Insikter'}</span>
        <div className="flex-1 h-px bg-gray-200 dark:bg-[#353437]"></div>
      </div>

      {/* Smart Sparinsikt */}
      {savingsInsight && (
        <div className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/20 dark:to-teal-950/20 rounded-xl p-3 border border-emerald-200 dark:border-emerald-800/30">
          <div className="flex items-start gap-2">
            <div className="text-2xl">{savingsInsight.icon}</div>
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-semibold text-gray-900 dark:text-[#e4e2e4]">💡 {savingsInsight.title}</p>
                <span className="text-xs bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full">
                  {t(language, 'save') || 'Spara'} {savingsInsight.savings.toLocaleString()} {currency}/{t(language, 'month') || 'mån'}
                </span>
              </div>
              <p className="text-xs text-gray-600 dark:text-[#bbcabf] mt-1">{savingsInsight.message}</p>
            </div>
          </div>
        </div>
      )}

      {/* Varningar */}
      {warnings.length > 0 && warnings.map((warning, idx) => (
        <div 
          key={idx}
          className={`rounded-xl p-3 border ${
            warning.type === 'danger' 
              ? 'bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800/30'
              : warning.type === 'warning'
              ? 'bg-yellow-50 dark:bg-yellow-950/20 border-yellow-200 dark:border-yellow-800/30'
              : 'bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800/30'
          }`}
        >
          <div className="flex items-start gap-2">
            <div className="text-xl">{warning.icon}</div>
            <div className="flex-1">
              <p className={`text-sm font-semibold ${
                warning.type === 'danger' 
                  ? 'text-red-700 dark:text-red-400'
                  : warning.type === 'warning'
                  ? 'text-yellow-700 dark:text-yellow-400'
                  : 'text-blue-700 dark:text-blue-400'
              }`}>
                {warning.title}
              </p>
              <p className="text-xs text-gray-600 dark:text-[#bbcabf] mt-0.5">{warning.message}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};