import { useState, useMemo } from 'react';
import { useFinanceStore } from '../store/financeStore';
import { t } from '../i18n/locales';

export const Savings = () => {
  const { 
    savingsGoals, 
    addToSavings, 
    updateSavingsGoal, 
    deleteSavingsGoal, 
    addTransaction,
    categories,
    currency,
    loadData,
    language
  } = useFinanceStore();
  
  const [selectedGoal, setSelectedGoal] = useState<any>(null);
  const [amount, setAmount] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<any>(null);
  const [confirmDeleteText, setConfirmDeleteText] = useState('');
  const [editName, setEditName] = useState('');
  const [editTargetAmount, setEditTargetAmount] = useState('');
  const [editDeadline, setEditDeadline] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  // Hitta sparande-kategorin
  const savingsCategory = useMemo(() => {
    const savingsCat = categories.find(c => 
      c.name === 'Sparande' || 
      c.name.toLowerCase() === 'sparande' || 
      c.name === 'Savings' ||
      c.name.toLowerCase() === 'savings'
    );
    
    if (savingsCat) {
      return savingsCat;
    }
    
    const expenseCat = categories.find(c => c.type === 'expense');
    return expenseCat;
  }, [categories]);

  const totalSaved = useMemo(() => {
    return savingsGoals.reduce((sum, goal) => sum + (goal.currentAmount || 0), 0);
  }, [savingsGoals]);

  const totalTarget = useMemo(() => {
    return savingsGoals.reduce((sum, goal) => sum + (goal.targetAmount || 0), 0);
  }, [savingsGoals]);

  const overallProgress = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

  // Lägg till pengar till sparmål
  const handleAddToSavings = async () => {
    if (!selectedGoal || !amount || isNaN(parseFloat(amount))) {
      alert(t(language, 'enter_valid_amount') || 'Ange ett giltigt belopp');
      return;
    }

    if (parseFloat(amount) <= 0) {
      alert(t(language, 'amount_must_be_positive') || 'Beloppet måste vara större än 0');
      return;
    }

    setIsSubmitting(true);

    try {
      const amountValue = parseFloat(amount);
      
      await addToSavings(selectedGoal.id, amountValue);
      
      if (savingsCategory && savingsCategory.id) {
        await addTransaction({
          amount: amountValue,
          type: 'expense',
          categoryId: savingsCategory.id,
          date: new Date(),
          note: `💰 ${t(language, 'savings_goal') || 'Sparmål'}: ${selectedGoal.name}`,
          isRecurring: false,
        });
      }
      
      setSuccessMessage(`✨ ${amountValue.toLocaleString()} ${currency} ${t(language, 'saved_to') || 'sparat till'} "${selectedGoal.name}"`);
      setShowSuccess(true);
      
      setAmount('');
      setShowAddModal(false);
      setSelectedGoal(null);
      
      setTimeout(() => setShowSuccess(false), 2500);
    } catch (error) {
      console.error('Error:', error);
      alert(t(language, 'error_occurred') || 'Ett fel uppstod. Försök igen.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditGoal = async () => {
    if (!selectedGoal || !editName || !editTargetAmount) {
      alert(t(language, 'fill_all_fields') || 'Fyll i alla fält');
      return;
    }

    if (parseFloat(editTargetAmount) <= 0) {
      alert(t(language, 'target_must_be_positive') || 'Målbeloppet måste vara större än 0');
      return;
    }

    setIsSubmitting(true);

    try {
      await updateSavingsGoal(selectedGoal.id, {
        name: editName,
        targetAmount: parseFloat(editTargetAmount),
        deadline: editDeadline ? new Date(editDeadline) : undefined,
      });
      
      await loadData();
      
      setSuccessMessage(`✨ ${t(language, 'savings_goal_updated') || 'Sparmålet'} "${editName}" ${t(language, 'has_been_updated') || 'har uppdaterats'}!`);
      setShowSuccess(true);
      
      setShowEditModal(false);
      setSelectedGoal(null);
      
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (error) {
      console.error('Error:', error);
      alert(t(language, 'error_occurred') || 'Ett fel uppstod. Försök igen.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteGoal = async () => {
    if (confirmDeleteText !== selectedGoal?.name) {
      alert(`${t(language, 'type_to_confirm') || 'Skriv'} "${selectedGoal?.name}" ${t(language, 'to_confirm_delete') || 'för att bekräfta borttagning'}`);
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      await deleteSavingsGoal(selectedGoal.id);
      await loadData();
      
      setSuccessMessage(`${t(language, 'savings_goal_deleted') || 'Sparmålet'} "${selectedGoal.name}" ${t(language, 'has_been_deleted') || 'har tagits bort'}`);
      setShowSuccess(true);
      setShowDeleteConfirm(false);
      setSelectedGoal(null);
      setConfirmDeleteText('');
      setTimeout(() => setShowSuccess(false), 2500);
    } catch (error) {
      console.error('Error:', error);
      alert(t(language, 'error_occurred') || 'Ett fel uppstod. Försök igen.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openAddModal = (goal: any) => {
    setSelectedGoal(goal);
    setAmount('');
    setShowAddModal(true);
  };

  const openEditModal = (goal: any) => {
    setSelectedGoal(goal);
    setEditName(goal.name);
    setEditTargetAmount(goal.targetAmount?.toString() || '0');
    setEditDeadline(goal.deadline ? new Date(goal.deadline).toISOString().split('T')[0] : '');
    setShowEditModal(true);
  };

  const openDeleteModal = (goal: any) => {
    setSelectedGoal(goal);
    setConfirmDeleteText('');
    setShowDeleteConfirm(true);
  };

  const closeModals = () => {
    setShowAddModal(false);
    setShowEditModal(false);
    setShowDeleteConfirm(false);
    setSelectedGoal(null);
    setAmount('');
    setEditName('');
    setEditTargetAmount('');
    setEditDeadline('');
    setConfirmDeleteText('');
  };

  const SuccessToast = () => (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] animate-slide-down">
      <div className="bg-emerald-500 dark:bg-[#4edea3] text-white dark:text-[#003824] px-5 py-3 rounded-2xl shadow-lg flex items-center gap-3">
        <div className="w-6 h-6 rounded-full bg-white dark:bg-[#003824] flex items-center justify-center">
          <span className="material-symbols-outlined text-emerald-500 dark:text-[#4edea3] text-[14px]">check</span>
        </div>
        <span className="text-sm font-medium">{successMessage}</span>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 pb-24">
      {showSuccess && <SuccessToast />}

      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-[#e4e2e4]">
          {t(language, 'savings') || 'Sparmål'}
        </h2>
      </div>

      {/* Total Overview */}
      <div className="bg-white dark:bg-[#131315] rounded-xl p-5 border border-gray-200 dark:border-[#353437]">
        <p className="text-xs font-semibold text-gray-500 dark:text-[#bbcabf] uppercase tracking-wider mb-1">
          {t(language, 'total_saved') || 'TOTAL SPARAT'}
        </p>
        <p className="text-3xl font-bold text-emerald-700 dark:text-[#4edea3]">
          {totalSaved.toLocaleString()} <span className="text-base font-normal text-gray-500 dark:text-[#bbcabf]">{currency}</span>
        </p>
        <p className="text-sm text-gray-500 dark:text-[#bbcabf] mt-1">
          {t(language, 'goal') || 'Mål'}: {totalTarget.toLocaleString()} {currency}
        </p>
        <div className="mt-3">
          <div className="flex justify-between text-sm mb-1">
            <span className="text-gray-500 dark:text-[#bbcabf]">{t(language, 'progress') || 'Framsteg'}</span>
            <span className="text-emerald-600 dark:text-[#4edea3] font-medium">{overallProgress.toFixed(0)}%</span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-[#353437] rounded-full h-2">
            <div 
              className="bg-emerald-500 dark:bg-[#4edea3] h-2 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(overallProgress, 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Savings Goals List */}
      <div className="space-y-3">
        {savingsGoals.length === 0 ? (
          <div className="bg-white dark:bg-[#131315] rounded-xl p-8 text-center border border-gray-200 dark:border-[#353437]">
            <div className="w-16 h-16 bg-gray-100 dark:bg-[#353437] rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="material-symbols-outlined text-[32px] text-gray-400 dark:text-[#bbcabf]">savings</span>
            </div>
            <p className="text-gray-500 dark:text-[#bbcabf]">{t(language, 'no_savings_goals') || 'Inga sparmål än'}</p>
            <p className="text-xs text-gray-400 mt-1">{t(language, 'add_first_savings_goal') || 'Lägg till ditt första sparmål via + knappen'}</p>
          </div>
        ) : (
          savingsGoals.map(goal => {
            const currentAmount = goal.currentAmount || 0;
            const targetAmount = goal.targetAmount || 0;
            const progress = targetAmount > 0 ? (currentAmount / targetAmount) * 100 : 0;
            
            return (
              <div key={goal.id} className="bg-white dark:bg-[#131315] rounded-xl p-4 border border-gray-200 dark:border-[#353437]">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 dark:text-[#e4e2e4]">{goal.name}</h3>
                    <p className="text-xs text-gray-500 dark:text-[#bbcabf] mt-0.5">
                      {currentAmount.toLocaleString()} / {targetAmount.toLocaleString()} {currency}
                    </p>
                    {goal.deadline && (
                      <p className="text-xs text-gray-400 mt-0.5">
                        {t(language, 'deadline')}: {new Date(goal.deadline).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-semibold text-emerald-600 dark:text-[#4edea3]">{progress.toFixed(0)}%</span>
                    <button
                      onClick={() => openEditModal(goal)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 transition-colors"
                      title={t(language, 'edit') || 'Redigera'}
                    >
                      <span className="material-symbols-outlined text-[18px]">edit</span>
                    </button>
                    <button
                      onClick={() => openDeleteModal(goal)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
                      title={t(language, 'delete') || 'Radera'}
                    >
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </div>
                </div>
                <div className="w-full bg-gray-200 dark:bg-[#353437] rounded-full h-1.5 mb-3">
                  <div 
                    className="bg-emerald-500 dark:bg-[#4edea3] h-1.5 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(progress, 100)}%` }}
                  />
                </div>
                <button
                  onClick={() => openAddModal(goal)}
                  className="w-full py-2 rounded-xl text-sm font-medium bg-gray-100 text-gray-700 dark:bg-[#353437] dark:text-[#bbcabf] hover:bg-gray-200 dark:hover:bg-[#353437]/80 transition-colors flex items-center justify-center gap-1"
                >
                  <span className="material-symbols-outlined text-[16px]">add</span>
                  {t(language, 'add_money') || 'Lägg till pengar'}
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Add Money Modal */}
      {showAddModal && selectedGoal && (
        <>
          <div className="fixed inset-0 bg-black/50 z-50" onClick={closeModals} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-[#131315] rounded-2xl w-full max-w-sm mx-auto overflow-hidden shadow-xl">
              <div className="p-5">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-[#e4e2e4]">
                    {t(language, 'add_money_to') || 'Lägg till pengar till'} "{selectedGoal.name}"
                  </h3>
                  <button onClick={closeModals} className="text-gray-400 dark:text-[#bbcabf]">
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/30">
                  <p className="text-xs text-gray-500 dark:text-[#bbcabf] mb-1">{t(language, 'current_saved') || 'Nuvarande sparat'}</p>
                  <p className="text-xl font-bold text-emerald-600 dark:text-[#4edea3]">
                    {(selectedGoal.currentAmount || 0).toLocaleString()} {currency}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    {t(language, 'goal') || 'Mål'}: {(selectedGoal.targetAmount || 0).toLocaleString()} {currency}
                  </p>
                </div>

                <div className="mb-5">
                  <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                    {t(language, 'amount_to_save') || 'Belopp att spara'} ({currency})
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/30 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] text-xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    autoFocus
                  />
                </div>

                <button
                  onClick={handleAddToSavings}
                  disabled={isSubmitting}
                  className={`w-full py-3 rounded-xl font-semibold transition-all active:scale-[0.98] flex items-center justify-center gap-2 ${
                    isSubmitting 
                      ? 'bg-gray-400 cursor-not-allowed' 
                      : 'bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824]'
                  }`}
                >
                  {isSubmitting ? (
                    <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[18px]">savings</span>
                      {t(language, 'add') || 'Lägg till'} {amount ? parseFloat(amount).toLocaleString() : '0'} {currency}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Edit Goal Modal */}
      {showEditModal && selectedGoal && (
        <>
          <div className="fixed inset-0 bg-black/50 z-50" onClick={closeModals} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-[#131315] rounded-2xl w-full max-w-sm mx-auto overflow-hidden shadow-xl">
              <div className="p-5">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-[#e4e2e4]">
                    {t(language, 'edit_savings_goal') || 'Redigera sparmål'}
                  </h3>
                  <button onClick={closeModals} className="text-gray-400 dark:text-[#bbcabf]">
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <div className="mb-4">
                  <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                    {t(language, 'savings_goal_name') || 'Namn på sparmål'}
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/30 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                    {t(language, 'target_amount')} ({currency})
                  </label>
                  <input
                    type="number"
                    value={editTargetAmount}
                    onChange={(e) => setEditTargetAmount(e.target.value)}
                    className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/30 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] text-xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="mb-5">
                  <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                    {t(language, 'deadline') || 'Deadline'} ({t(language, 'optional') || 'valfritt'})
                  </label>
                  <input
                    type="date"
                    value={editDeadline}
                    onChange={(e) => setEditDeadline(e.target.value)}
                    className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/30 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <button
                  onClick={handleEditGoal}
                  disabled={isSubmitting}
                  className={`w-full py-3 rounded-xl font-semibold transition-all active:scale-[0.98] flex items-center justify-center gap-2 ${
                    isSubmitting 
                      ? 'bg-gray-400 cursor-not-allowed' 
                      : 'bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824]'
                  }`}
                >
                  {t(language, 'save_changes') || 'Spara ändringar'}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && selectedGoal && (
        <>
          <div className="fixed inset-0 bg-black/50 z-50" onClick={closeModals} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-[#131315] rounded-2xl w-full max-w-sm mx-auto overflow-hidden shadow-xl">
              <div className="p-5">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-[#e4e2e4]">
                    {t(language, 'delete_savings_goal') || 'Ta bort sparmål'}
                  </h3>
                  <button onClick={closeModals} className="text-gray-400 dark:text-[#bbcabf]">
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <div className="bg-red-50 dark:bg-red-950/20 rounded-xl p-3 mb-4 border border-red-200 dark:border-red-800/30">
                  <p className="text-sm font-semibold text-red-600 dark:text-red-400">⚠️ {t(language, 'cannot_be_undone') || 'Detta kan inte ångras!'}</p>
                  <p className="text-xs text-red-500 dark:text-red-300 mt-1">{t(language, 'goal_deleted_transactions_remain') || 'Sparmålet raderas, men dina transaktioner finns kvar.'}</p>
                </div>

                <div className="mb-5">
                  <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                    {t(language, 'type_to_confirm') || 'Skriv'} <span className="font-bold text-red-600">{selectedGoal.name}</span> {t(language, 'to_confirm_delete') || 'för att bekräfta'}:
                  </p>
                  <input
                    type="text"
                    value={confirmDeleteText}
                    onChange={(e) => setConfirmDeleteText(e.target.value)}
                    placeholder={`${t(language, 'type') || 'Skriv'} "${selectedGoal.name}" ${t(language, 'here') || 'här'}`}
                    className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-red-500 text-base"
                    autoFocus
                  />
                </div>

                <div className="flex gap-3">
                  <button onClick={closeModals} className="flex-1 py-2 rounded-xl font-medium bg-gray-100 text-gray-700 dark:bg-[#353437] dark:text-[#bbcabf] active:scale-95 transition-all">
                    {t(language, 'cancel') || 'Avbryt'}
                  </button>
                  <button
                    onClick={handleDeleteGoal}
                    disabled={confirmDeleteText !== selectedGoal.name || isSubmitting}
                    className={`flex-1 py-2 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 active:scale-95 ${
                      confirmDeleteText === selectedGoal.name && !isSubmitting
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
    </div>
  );
};