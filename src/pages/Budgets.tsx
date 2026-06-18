import { useState, useMemo } from 'react';
import { useFinanceStore } from '../store/financeStore';
import { t, translateCategory } from '../i18n/locales';

export const Budgets = () => {
  const { 
    categories, 
    budgets, 
    setBudget, 
    deleteCategory,
    updateCategory,
    transactions,
    language,
    currency 
  } = useFinanceStore();
  
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [editingCategory, setEditingCategory] = useState<any>(null);
  const [budgetAmount, setBudgetAmount] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<any>(null);
  const [confirmDeleteText, setConfirmDeleteText] = useState('');

  // FILTRERA BORT SPARANDE
  const expenseCategories = useMemo(() => {
    return categories
      .filter(c => c.type === 'expense')
      .filter(c => c.name !== 'Sparande')
      .filter(c => c.id)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }, [categories]);

  const monthlyExpensesMap = useMemo(() => {
    const map = new Map<number, number>();
    transactions.forEach(t => {
      const tDate = t.date instanceof Date ? t.date : new Date(t.date);
      const tMonth = tDate.getMonth();
      const tYear = tDate.getFullYear();

      if (t.type === 'expense' && tMonth === selectedMonth && tYear === selectedYear) {
        map.set(t.categoryId, (map.get(t.categoryId) || 0) + t.amount);
      }
    });
    return map;
  }, [transactions, selectedMonth, selectedYear]);

  const getBudgetForCategory = (categoryId: number) => {
    return budgets.find(b => 
      b.categoryId === categoryId && 
      b.month === selectedMonth && 
      b.year === selectedYear
    );
  };

  const { totalBudget, totalSpent, overallPercentage } = useMemo(() => {
    let budgetSum = 0;
    let spentSum = 0;

    expenseCategories.forEach(cat => {
      const budget = getBudgetForCategory(cat.id!);
      const spent = monthlyExpensesMap.get(cat.id!) || 0;
      budgetSum += budget?.amount || 0;
      spentSum += spent;
    });

    return { 
      totalBudget: budgetSum, 
      totalSpent: spentSum, 
      overallPercentage: budgetSum > 0 ? (spentSum / budgetSum) * 100 : 0 
    };
  }, [expenseCategories, budgets, monthlyExpensesMap, selectedMonth, selectedYear]);

  const totalRemaining = totalBudget - totalSpent;

  const handleSaveBudget = async () => {
    if (!editingCategory || !budgetAmount || isNaN(parseFloat(budgetAmount))) {
      return;
    }
    
    setIsSaving(true);
    
    try {
      const amountValue = parseFloat(budgetAmount);
      await setBudget(editingCategory.id, amountValue, selectedMonth, selectedYear);
      
      const categoryName = translateCategory(language, editingCategory.name);
      setSuccessMessage(`${t(language, 'budget_saved') || 'Budget för'} ${categoryName} ${t(language, 'saved') || 'sparad!'}`);
      setShowSuccess(true);
      
      setEditingCategory(null);
      setBudgetAmount('');
      
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (error) {
      console.error('Error:', error);
      alert(t(language, 'error_occurred') || 'Ett fel uppstod. Försök igen.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCategory = async (category: any) => {
    if (category.isDefault) {
      alert(t(language, 'cannot_delete_default') || 'Standardkategorier kan inte raderas!');
      setShowDeleteConfirm(null);
      setConfirmDeleteText('');
      return;
    }
    
    if (confirmDeleteText !== category.name) {
      alert(`${t(language, 'type_to_confirm') || 'Skriv'} "${category.name}" ${t(language, 'to_confirm_delete') || 'för att bekräfta borttagning'}`);
      return;
    }
    
    try {
      await deleteCategory(category.id);
      const categoryName = translateCategory(language, category.name);
      setSuccessMessage(`${t(language, 'category_deleted') || 'Kategorin'} "${categoryName}" ${t(language, 'has_been_deleted') || 'har tagits bort'}`);
      setShowSuccess(true);
      setShowDeleteConfirm(null);
      setConfirmDeleteText('');
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (error) {
      alert(t(language, 'cannot_delete_category') || 'Kunde inte ta bort kategorin. Den kanske används i transaktioner?');
    }
  };

  const moveCategoryUp = async (category: any, index: number) => {
    if (index === 0) return;
    const prevCategory = expenseCategories[index - 1];
    if (prevCategory && prevCategory.id && category.id) {
      await updateCategory(category.id, { order: prevCategory.order - 1 });
      await updateCategory(prevCategory.id, { order: prevCategory.order + 1 });
      const categoryName = translateCategory(language, category.name);
      setSuccessMessage(`"${categoryName}" ${t(language, 'moved_up') || 'flyttades upp'}`);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 1500);
    }
  };

  const moveCategoryDown = async (category: any, index: number) => {
    if (index === expenseCategories.length - 1) return;
    const nextCategory = expenseCategories[index + 1];
    if (nextCategory && nextCategory.id && category.id) {
      await updateCategory(category.id, { order: nextCategory.order + 1 });
      await updateCategory(nextCategory.id, { order: nextCategory.order - 1 });
      const categoryName = translateCategory(language, category.name);
      setSuccessMessage(`"${categoryName}" ${t(language, 'moved_down') || 'flyttades ner'}`);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 1500);
    }
  };

  const openBudgetModal = (category: any) => {
    const existingBudget = getBudgetForCategory(category.id!);
    setEditingCategory(category);
    setBudgetAmount(existingBudget?.amount?.toString() || '');
  };

  const closeModal = () => {
    setEditingCategory(null);
    setBudgetAmount('');
  };

  const closeDeleteModal = () => {
    setShowDeleteConfirm(null);
    setConfirmDeleteText('');
  };

  const monthNames = [
    t(language, 'january'), t(language, 'february'), t(language, 'march'),
    t(language, 'april'), t(language, 'may'), t(language, 'june'),
    t(language, 'july'), t(language, 'august'), t(language, 'september'),
    t(language, 'october'), t(language, 'november'), t(language, 'december')
  ];

  const SuccessToast = () => (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] animate-slide-down">
      <div className="bg-emerald-500 dark:bg-[#4edea3] text-white dark:text-[#003824] px-5 py-3 rounded-2xl shadow-lg flex items-center gap-3">
        <span className="material-symbols-outlined">check_circle</span>
        <span className="text-sm font-medium">{successMessage}</span>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 pb-24">
      {showSuccess && <SuccessToast />}

      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-[#e4e2e4]">
          {t(language, 'budgets')}
        </h2>
        <div className="flex gap-2 bg-gray-100 dark:bg-[#353437] p-1 rounded-xl">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
            className="bg-transparent text-sm font-medium py-1.5 px-3 text-gray-700 dark:text-[#bbcabf] focus:outline-none cursor-pointer rounded-lg"
          >
            {monthNames.map((name, idx) => (
              <option key={idx} value={idx}>{name}</option>
            ))}
          </select>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            className="bg-transparent text-sm font-medium py-1.5 px-3 text-gray-700 dark:text-[#bbcabf] focus:outline-none cursor-pointer rounded-lg"
          >
            {[2024, 2025, 2026].map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Total Overview Card */}
      {expenseCategories.length > 0 && (
        <div className="bg-white dark:bg-[#131315] rounded-xl p-5 border border-gray-200 dark:border-[#353437]">
          <p className="text-xs font-semibold text-gray-500 dark:text-[#bbcabf] uppercase tracking-wider mb-1">
            {t(language, 'total_budget').toUpperCase()}
          </p>
          <p className="text-3xl font-bold text-emerald-700 dark:text-[#4edea3]">
            {totalBudget.toLocaleString()} <span className="text-base font-normal text-gray-500 dark:text-[#bbcabf]">{currency}</span>
          </p>
          
          <div className="mt-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500 dark:text-[#bbcabf]">{t(language, 'spent')}: {totalSpent.toLocaleString()} {currency}</span>
              <span className={totalRemaining >= 0 ? 'text-emerald-600 dark:text-[#4edea3]' : 'text-red-500 dark:text-[#ffb4ab]'}>
                {totalRemaining >= 0 ? `${totalRemaining.toLocaleString()} ${t(language, 'remaining') || 'kvar'}` : `${Math.abs(totalRemaining).toLocaleString()} ${t(language, 'over') || 'över'}`}
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-[#353437] rounded-full h-2 overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-500 ${
                  overallPercentage > 100 ? 'bg-red-500 dark:bg-[#fc7c78]' : overallPercentage >= 80 ? 'bg-orange-500 dark:bg-[#ffb3af]' : 'bg-emerald-500 dark:bg-[#4edea3]'
                }`}
                style={{ width: `${Math.min(overallPercentage, 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Budget Categories List */}
      <div className="space-y-3">
        {expenseCategories.length === 0 ? (
          <div className="bg-white dark:bg-[#131315] rounded-xl p-8 text-center border border-gray-200 dark:border-[#353437]">
            <p className="text-gray-500 dark:text-[#bbcabf]">{t(language, 'no_expense_categories') || 'Inga utgiftskategorier hittades'}</p>
          </div>
        ) : (
          expenseCategories.map((category, index) => {
            const budget = getBudgetForCategory(category.id!);
            const spent = monthlyExpensesMap.get(category.id!) || 0;
            const budgetAmountNum = budget?.amount || 0;
            const percentage = budgetAmountNum > 0 ? (spent / budgetAmountNum) * 100 : 0;
            const remaining = budgetAmountNum - spent;
            const displayName = translateCategory(language, category.name);

            return (
              <div 
                key={category.id} 
                className="bg-white dark:bg-[#131315] rounded-xl p-4 border border-gray-200 dark:border-[#353437] group"
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-10 h-10 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: `${category.color}15` }}
                    >
                      <span className="text-xl">{category.icon}</span>
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-[#e4e2e4]">
                        {displayName}
                        {category.isDefault && (
                          <span className="ml-2 text-xs bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded-full">
                            {t(language, 'default') || 'Standard'}
                          </span>
                        )}
                      </p>
                      {budgetAmountNum > 0 ? (
                        <p className="text-xs text-gray-500 dark:text-[#bbcabf]">
                          {t(language, 'budget')}: {budgetAmountNum.toLocaleString()} {currency}
                        </p>
                      ) : (
                        <p className="text-xs text-gray-400">{t(language, 'no_budget_set') || 'Ingen budget satt'}</p>
                      )}
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <p className="font-semibold text-gray-900 dark:text-[#e4e2e4]">
                      {spent.toLocaleString()} <span className="text-xs font-normal text-gray-500 dark:text-[#bbcabf]">{currency}</span>
                    </p>
                    {budgetAmountNum > 0 && (
                      <p className={`text-xs ${remaining >= 0 ? 'text-emerald-600 dark:text-[#4edea3]' : 'text-red-500 dark:text-[#ffb4ab]'}`}>
                        {remaining >= 0 ? `${remaining.toLocaleString()} ${t(language, 'remaining') || 'kvar'}` : `${Math.abs(remaining).toLocaleString()} ${t(language, 'over') || 'över'}`}
                      </p>
                    )}
                  </div>
                </div>

                {budgetAmountNum > 0 && (
                  <div className="mt-2 mb-3">
                    <div className="w-full bg-gray-200 dark:bg-[#353437] rounded-full h-1.5 overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-300 ${
                          spent > budgetAmountNum ? 'bg-red-500 dark:bg-[#fc7c78]' : percentage >= 80 ? 'bg-orange-500 dark:bg-[#ffb3af]' : 'bg-emerald-500 dark:bg-[#4edea3]'
                        }`}
                        style={{ width: `${Math.min(percentage, 100)}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    onClick={() => openBudgetModal(category)}
                    className="flex-1 py-2 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-1.5 bg-gray-100 text-gray-700 dark:bg-[#353437] dark:text-[#bbcabf] hover:bg-gray-200 dark:hover:bg-[#353437]/80"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {budgetAmountNum > 0 ? 'edit' : 'add'}
                    </span>
                    {budgetAmountNum > 0 ? t(language, 'edit_budget') || 'Redigera budget' : t(language, 'set_budget') || 'Sätt budget'}
                  </button>

                  <div className="flex gap-1">
                    <button
                      onClick={() => moveCategoryUp(category, index)}
                      disabled={index === 0}
                      className={`w-8 h-8 rounded-xl text-sm font-medium transition-all flex items-center justify-center ${
                        index === 0
                          ? 'bg-gray-50 text-gray-300 dark:bg-[#353437]/30 dark:text-gray-600 cursor-not-allowed'
                          : 'bg-gray-100 text-gray-600 dark:bg-[#353437] dark:text-[#bbcabf] hover:bg-gray-200 dark:hover:bg-[#353437]/80'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]">arrow_upward</span>
                    </button>
                    <button
                      onClick={() => moveCategoryDown(category, index)}
                      disabled={index === expenseCategories.length - 1}
                      className={`w-8 h-8 rounded-xl text-sm font-medium transition-all flex items-center justify-center ${
                        index === expenseCategories.length - 1
                          ? 'bg-gray-50 text-gray-300 dark:bg-[#353437]/30 dark:text-gray-600 cursor-not-allowed'
                          : 'bg-gray-100 text-gray-600 dark:bg-[#353437] dark:text-[#bbcabf] hover:bg-gray-200 dark:hover:bg-[#353437]/80'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]">arrow_downward</span>
                    </button>
                  </div>

                  {/* ⭐ RADERA KNAPP – DÖLD FÖR STANDARDKATEGORIER */}
                  {!category.isDefault && (
                    <button
                      onClick={() => setShowDeleteConfirm(category)}
                      className="w-8 h-8 rounded-xl text-sm font-medium transition-all flex items-center justify-center bg-red-50 text-red-500 dark:bg-red-950/20 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/40"
                    >
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <>
          <div className="fixed inset-0 bg-black/50 z-50" onClick={closeDeleteModal} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-[#131315] rounded-2xl w-full max-w-sm mx-auto overflow-hidden shadow-xl">
              <div className="p-5 pb-3">
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-10 h-10 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: `${showDeleteConfirm.color}20` }}
                    >
                      <span className="text-xl">{showDeleteConfirm.icon}</span>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-[#e4e2e4]">
                      {t(language, 'delete_category') || 'Ta bort kategori'}
                    </h3>
                  </div>
                  <button onClick={closeDeleteModal} className="text-gray-400 dark:text-[#bbcabf]">
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <div className="bg-red-50 dark:bg-red-950/20 rounded-xl p-3 mb-4 border border-red-200 dark:border-red-800/30">
                  <p className="text-sm font-semibold text-red-600 dark:text-red-400">
                    ⚠️ {t(language, 'cannot_be_undone') || 'Detta kan inte ångras!'}
                  </p>
                  <p className="text-xs text-red-500 dark:text-red-300 mt-1">
                    {t(language, 'transactions_will_be_unknown') || 'Alla transaktioner med'} "{showDeleteConfirm.name}" {t(language, 'will_be_unknown') || 'kommer att visas som "Okänd".'}
                  </p>
                </div>

                <div className="mb-5">
                  <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                    {t(language, 'type_to_confirm') || 'Skriv'} <span className="font-bold text-red-600">{showDeleteConfirm.name}</span> {t(language, 'to_confirm_delete') || 'för att bekräfta'}:
                  </p>
                  <input
                    type="text"
                    value={confirmDeleteText}
                    onChange={(e) => setConfirmDeleteText(e.target.value)}
                    placeholder={`${t(language, 'type') || 'Skriv'} "${showDeleteConfirm.name}" ${t(language, 'here') || 'här'}`}
                    className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-red-500 text-base"
                    autoFocus
                  />
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={closeDeleteModal}
                    className="flex-1 py-3 rounded-xl font-medium bg-gray-100 text-gray-700 dark:bg-[#353437] dark:text-[#bbcabf] active:scale-95 transition-all"
                  >
                    {t(language, 'cancel') || 'Avbryt'}
                  </button>
                  <button
                    onClick={() => handleDeleteCategory(showDeleteConfirm)}
                    disabled={confirmDeleteText !== showDeleteConfirm.name}
                    className={`flex-1 py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 active:scale-95 ${
                      confirmDeleteText === showDeleteConfirm.name
                        ? 'bg-red-500 text-white'
                        : 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                    {t(language, 'delete') || 'Ta bort'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Edit Budget Modal */}
      {editingCategory && (
        <>
          <div className="fixed inset-0 bg-black/50 z-50" onClick={closeModal} />
          <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-[#131315] rounded-t-2xl p-5 pb-6 z-50 animate-slide-up border-t border-gray-200 dark:border-[#353437]">
            
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-[#e4e2e4]">
                {getBudgetForCategory(editingCategory.id) ? t(language, 'edit_budget') || 'Redigera budget' : t(language, 'set_budget') || 'Sätt budget'}
              </h3>
              <button onClick={closeModal} className="text-gray-400 dark:text-[#bbcabf]">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="flex items-center gap-3 mb-4 p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/30">
              <div 
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: `${editingCategory.color}20` }}
              >
                <span className="text-xl">{editingCategory.icon}</span>
              </div>
              <div>
                <p className="font-semibold text-gray-900 dark:text-[#e4e2e4]">{translateCategory(language, editingCategory.name)}</p>
                <p className="text-xs text-gray-500 dark:text-[#bbcabf]">
                  {monthNames[selectedMonth]} {selectedYear}
                </p>
              </div>
            </div>

            <div className="mb-5">
              <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                {t(language, 'budget_amount') || 'Budgetbelopp'} ({currency})
              </label>
              <input
                type="number"
                placeholder={t(language, 'enter_budget_amount') || 'Ange budgetbelopp'}
                value={budgetAmount}
                onChange={(e) => setBudgetAmount(e.target.value)}
                className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/30 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] text-xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                autoFocus
              />
            </div>

            <button
              onClick={handleSaveBudget}
              disabled={isSaving}
              className={`w-full py-3 rounded-xl font-semibold transition-all active:scale-[0.98] shadow-md flex items-center justify-center gap-2 ${
                isSaving 
                  ? 'bg-gray-400 cursor-not-allowed' 
                  : 'bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824]'
              }`}
            >
              {isSaving ? (
                <>
                  <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  {t(language, 'saving') || 'Sparar...'}
                </>
              ) : (
                t(language, 'save_budget') || 'Spara budget'
              )}
            </button>
            
            <button
              onClick={closeModal}
              className="w-full mt-2 py-2 rounded-xl text-gray-500 dark:text-[#bbcabf] font-medium text-sm transition-all"
            >
              {t(language, 'cancel') || 'Avbryt'}
            </button>
          </div>
        </>
      )}
    </div>
  );
};