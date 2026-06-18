import { useState, useMemo, useEffect } from 'react';
import { useFinanceStore } from '../store/financeStore';
import { AddTransactionModal } from '../components/AddTransactionModal';
import { t, translateCategory } from '../i18n/locales';

export const Transactions = () => {
  const { transactions, categories, deleteTransaction, currency, language } = useFinanceStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | 'all'>('all');
  
  const [transactionToDelete, setTransactionToDelete] = useState<any>(null);
  const [confirmDeleteText, setConfirmDeleteText] = useState('');

  const getCategoryName = (categoryId: number) => {
    const cat = categories.find(c => c.id === categoryId);
    if (!cat) return t(language, 'unknown') || 'Unknown';
    return translateCategory(language, cat.name);
  };

  const getCategoryIcon = (categoryId: number) => {
    return categories.find(c => c.id === categoryId)?.icon || '💰';
  };

  const getCategoryColor = (categoryId: number) => {
    return categories.find(c => c.id === categoryId)?.color || '#10b981';
  };

  // Filtrera och sortera – nyaste först
  const filteredAndSortedTransactions = useMemo(() => {
    const filtered = transactions.filter(t => {
      if (filterType !== 'all' && t.type !== filterType) return false;
      if (selectedCategory !== 'all' && t.categoryId !== selectedCategory) return false;
      if (searchQuery) {
        const categoryName = getCategoryName(t.categoryId);
        return categoryName.toLowerCase().includes(searchQuery.toLowerCase()) ||
               (t.note?.toLowerCase().includes(searchQuery.toLowerCase()) || false);
      }
      return true;
    });
    
    return [...filtered].sort((a, b) => {
      const dateA = new Date(a.date);
      const dateB = new Date(b.date);
      return dateB.getTime() - dateA.getTime();
    });
  }, [transactions, filterType, selectedCategory, searchQuery, language]);

  const totalIncome = filteredAndSortedTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
    
  const totalExpenses = filteredAndSortedTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const expenseCategories = categories.filter(c => c.type === 'expense');
  const incomeCategories = categories.filter(c => c.type === 'income');

  const openDeleteConfirm = (transaction: any) => {
    setTransactionToDelete(transaction);
    setConfirmDeleteText('');
  };

  const closeDeleteConfirm = () => {
    setTransactionToDelete(null);
    setConfirmDeleteText('');
  };

  const handleDeleteTransaction = async () => {
    if (!transactionToDelete) return;
    
    if (confirmDeleteText !== 'RADERA') {
      alert(t(language, 'check_to_confirm') || 'Markera rutan för att bekräfta borttagning');
      return;
    }
    
    try {
      await deleteTransaction(transactionToDelete.id);
      closeDeleteConfirm();
    } catch (error) {
      console.error('Error deleting transaction:', error);
      alert(t(language, 'could_not_delete') || 'Kunde inte ta bort transaktionen. Försök igen.');
    }
  };

  useEffect(() => {
    if (filteredAndSortedTransactions.length > 0) {
      console.log('=== Transaktioner (nyaste överst) ===');
      filteredAndSortedTransactions.slice(0, 5).forEach(t => {
        console.log(`${new Date(t.date).toLocaleDateString()} - ${t.amount} kr - ${getCategoryName(t.categoryId)}`);
      });
    }
  }, [filteredAndSortedTransactions]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-[#e4e2e4]">
          {t(language, 'transactions')}
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#131315] rounded-xl p-4 border border-gray-200 dark:border-[#353437]">
          <div className="flex items-center gap-2 mb-1">
            <span className="material-symbols-outlined text-emerald-600 dark:text-[#4edea3] text-[20px]">trending_up</span>
            <p className="text-xs text-gray-500 dark:text-[#bbcabf]">{t(language, 'total_income') || 'Total inkomst'}</p>
          </div>
          <p className="text-xl font-bold text-emerald-600 dark:text-[#4edea3]">
            +{totalIncome.toLocaleString()} {currency}
          </p>
        </div>
        <div className="bg-white dark:bg-[#131315] rounded-xl p-4 border border-gray-200 dark:border-[#353437]">
          <div className="flex items-center gap-2 mb-1">
            <span className="material-symbols-outlined text-red-500 dark:text-[#ffb4ab] text-[20px]">trending_down</span>
            <p className="text-xs text-gray-500 dark:text-[#bbcabf]">{t(language, 'total_expenses') || 'Total utgifter'}</p>
          </div>
          <p className="text-xl font-bold text-red-500 dark:text-[#ffb4ab]">
            -{totalExpenses.toLocaleString()} {currency}
          </p>
        </div>
      </div>

      <div className="relative">
        <input
          type="text"
          placeholder={t(language, 'search_transactions') || 'Sök transaktioner...'}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full p-3 pl-10 rounded-xl bg-white dark:bg-[#131315] border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-[#bbcabf] text-[20px]">search</span>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
        <button
          onClick={() => setFilterType('all')}
          className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-200 ${
            filterType === 'all' 
              ? 'bg-emerald-600 text-white dark:bg-[#4edea3] dark:text-[#003824]' 
              : 'bg-gray-100 text-gray-700 dark:bg-[#353437] dark:text-[#bbcabf]'
          }`}
        >
          {t(language, 'all') || 'Alla'}
        </button>
        <button
          onClick={() => setFilterType('income')}
          className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-200 flex items-center gap-1 ${
            filterType === 'income' 
              ? 'bg-emerald-600 text-white dark:bg-[#4edea3] dark:text-[#003824]' 
              : 'bg-gray-100 text-gray-700 dark:bg-[#353437] dark:text-[#bbcabf]'
          }`}
        >
          <span className="material-symbols-outlined text-[16px]">arrow_upward</span>
          {t(language, 'income') || 'Inkomst'}
        </button>
        <button
          onClick={() => setFilterType('expense')}
          className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-200 flex items-center gap-1 ${
            filterType === 'expense' 
              ? 'bg-red-500 text-white dark:bg-[#fc7c78] dark:text-white' 
              : 'bg-gray-100 text-gray-700 dark:bg-[#353437] dark:text-[#bbcabf]'
          }`}
        >
          <span className="material-symbols-outlined text-[16px]">arrow_downward</span>
          {t(language, 'expense') || 'Utgift'}
        </button>
        
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value === 'all' ? 'all' : parseInt(e.target.value))}
          className="px-4 py-2 rounded-full text-sm font-medium bg-gray-100 text-gray-700 dark:bg-[#353437] dark:text-[#bbcabf] border-none focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="all">{t(language, 'all_categories') || 'Alla kategorier'}</option>
          <optgroup label={t(language, 'expense_categories') || 'Utgifter'}>
            {expenseCategories.filter(cat => cat.id).map(cat => (
              <option key={cat.id} value={cat.id}>
                {cat.icon} {translateCategory(language, cat.name)}
              </option>
            ))}
          </optgroup>
          <optgroup label={t(language, 'income_categories') || 'Inkomster'}>
            {incomeCategories.filter(cat => cat.id).map(cat => (
              <option key={cat.id} value={cat.id}>
                {cat.icon} {translateCategory(language, cat.name)}
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      <div className="space-y-3">
        {filteredAndSortedTransactions.length === 0 ? (
          <div className="bg-white dark:bg-[#131315] rounded-xl p-8 text-center border border-gray-200 dark:border-[#353437]">
            <div className="w-16 h-16 bg-gray-100 dark:bg-[#353437] rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="material-symbols-outlined text-[32px] text-gray-400 dark:text-[#bbcabf]">inbox</span>
            </div>
            <p className="text-gray-500 dark:text-[#bbcabf]">{t(language, 'no_transactions_found') || 'Inga transaktioner hittades'}</p>
            <p className="text-xs text-gray-400 mt-1">{t(language, 'tap_plus_to_add') || 'Tryck på + för att lägga till'}</p>
          </div>
        ) : (
          filteredAndSortedTransactions.map(t => {
            const isIncome = t.type === 'income';
            const displayName = getCategoryName(t.categoryId);
            
            return (
              <div 
                key={t.id}
                className="bg-white dark:bg-[#131315] rounded-xl p-4 border border-gray-200 dark:border-[#353437] hover:bg-gray-50 dark:hover:bg-[#353437]/30 transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-10 h-10 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: `${getCategoryColor(t.categoryId)}20` }}
                    >
                      <span className="text-xl">{getCategoryIcon(t.categoryId)}</span>
                    </div>
                    <div>
                      <p className="font-medium text-sm text-gray-900 dark:text-[#e4e2e4]">
                        {displayName}
                      </p>
                      <p className="text-xs text-gray-400 dark:text-[#bbcabf]">
                        {new Date(t.date).toLocaleDateString(language === 'sv' ? 'sv-SE' : 'en-US')}
                        {t.note && ` • ${t.note}`}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-semibold text-sm ${isIncome ? 'text-emerald-600 dark:text-[#4edea3]' : 'text-red-500 dark:text-[#ffb4ab]'}`}>
                      {isIncome ? '+' : '-'}{t.amount.toLocaleString()} {currency}
                    </p>
                    <button
                      onClick={() => openDeleteConfirm(t)}
                      className="text-gray-400 hover:text-red-500 transition-colors mt-1 opacity-0 group-hover:opacity-100"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* DELETE CONFIRMATION MODAL */}
      {transactionToDelete && (
        <>
          <div className="fixed inset-0 bg-black/50 z-50" onClick={closeDeleteConfirm} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-[#131315] rounded-2xl w-full max-w-sm mx-auto overflow-hidden shadow-xl">
              <div className="p-5">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-[#e4e2e4]">
                    {t(language, 'delete_transaction') || 'Ta bort transaktion'}
                  </h3>
                  <button onClick={closeDeleteConfirm} className="text-gray-400 dark:text-[#bbcabf]">
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <div className="bg-red-50 dark:bg-red-950/20 rounded-xl p-3 mb-4 border border-red-200 dark:border-red-800/30">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-10 h-10 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: `${getCategoryColor(transactionToDelete.categoryId)}20` }}
                    >
                      <span className="text-xl">{getCategoryIcon(transactionToDelete.categoryId)}</span>
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-[#e4e2e4]">
                        {getCategoryName(transactionToDelete.categoryId)}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-[#bbcabf]">
                        {new Date(transactionToDelete.date).toLocaleDateString()}
                      </p>
                    </div>
                    <p className={`ml-auto font-bold ${transactionToDelete.type === 'income' ? 'text-emerald-600' : 'text-red-500'}`}>
                      {transactionToDelete.type === 'income' ? '+' : '-'}{transactionToDelete.amount.toLocaleString()} {currency}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-red-600 dark:text-red-400 mb-4 font-medium">
                  ⚠️ {t(language, 'cannot_be_undone') || 'Detta kan inte ångras!'}
                </p>

                <div className="mb-5 p-3 rounded-xl bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800/30">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={confirmDeleteText === 'RADERA'}
                      onChange={(e) => setConfirmDeleteText(e.target.checked ? 'RADERA' : '')}
                      className="w-5 h-5 rounded border-gray-300 text-red-500 focus:ring-red-500 cursor-pointer"
                    />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      {t(language, 'confirm_permanent_delete') || 'Ja, jag vill permanent ta bort denna transaktion'}
                    </span>
                  </label>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 ml-8">
                    * {t(language, 'cannot_be_undone') || 'Detta kan inte ångras'}
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={closeDeleteConfirm}
                    className="flex-1 py-3 rounded-xl font-medium bg-gray-100 text-gray-700 dark:bg-[#353437] dark:text-[#bbcabf] active:scale-95 transition-all"
                  >
                    {t(language, 'cancel') || 'Avbryt'}
                  </button>
                  <button
                    onClick={handleDeleteTransaction}
                    disabled={confirmDeleteText !== 'RADERA'}
                    className={`flex-1 py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 active:scale-95 ${
                      confirmDeleteText === 'RADERA'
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

      <AddTransactionModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
};