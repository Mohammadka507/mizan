import { useState, useEffect } from 'react';
import { useFinanceStore } from '../store/financeStore';
import { t } from '../i18n/locales';
export const Debts = () => {
  const { 
    debts, 
    makeDebtPayment, 
    deleteDebt, 
    updateDebt, 
    currency, 
    addTransaction, 
    categories, 
    loadData, 
    addCategory,
    language 
  } = useFinanceStore();
  
  const [selectedDebt, setSelectedDebt] = useState<any>(null);
  const [amount, setAmount] = useState('');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [debtCategoryId, setDebtCategoryId] = useState<number | null>(null);
  
  const [editForm, setEditForm] = useState({
    name: '',
    remainingAmount: 0,
    minimumPayment: 0,
    interestRate: 0,
    isAutoPay: false,
    autoPayAmount: 0,
    autoPayDay: 1
  });

  // Hitta eller skapa skuldkategori
  useEffect(() => {
    const findOrCreateDebtCategory = async () => {
      let debtCat = categories.find(c => 
        c.name === 'Skulder' || 
        c.name === 'skulder' || 
        c.name === 'Lån' || 
        c.name === 'lån' ||
        c.name === 'Debts'
      );
      
      if (debtCat && debtCat.id) {
        setDebtCategoryId(debtCat.id);
        return;
      }
      
      try {
        const newCategory = {
          name: 'Skulder',
          nameAr: 'ديون',
          nameSv: 'Skulder',
          nameDe: 'Schulden',
          icon: '💳',
          color: '#F97316',
          type: 'expense' as const,
        };
        
        await addCategory(newCategory);
        
        setTimeout(() => {
          const updatedCat = categories.find(c => c.name === 'Skulder');
          if (updatedCat && updatedCat.id) {
            setDebtCategoryId(updatedCat.id);
          }
        }, 100);
      } catch (error) {
        console.error('Kunde inte skapa skuldkategori:', error);
        const expenseCat = categories.find(c => c.type === 'expense');
        if (expenseCat && expenseCat.id) {
          setDebtCategoryId(expenseCat.id);
        }
      }
    };
    
    findOrCreateDebtCategory();
  }, [categories, addCategory]);

  const totalDebt = debts.reduce((sum, debt) => sum + (debt.remainingAmount || 0), 0);

  // Direkt betalning med rätt kategori
  const handleDirectPayment = async () => {
    if (!selectedDebt || !amount || isNaN(parseFloat(amount))) {
      alert(t(language, 'enter_valid_amount') || 'Ange ett giltigt belopp');
      return;
    }

    if (parseFloat(amount) <= 0) {
      alert(t(language, 'amount_must_be_positive') || 'Beloppet måste vara större än 0');
      return;
    }

    if (parseFloat(amount) > (selectedDebt.remainingAmount || 0)) {
      alert(t(language, 'amount_exceeds_debt') || `Beloppet kan inte vara större än kvarvarande skuld`);
      return;
    }

    if (!debtCategoryId) {
      alert(t(language, 'waiting_for_categories') || 'Vänta medan kategorier laddas...');
      return;
    }

    setIsSubmitting(true);

    try {
      const amountValue = parseFloat(amount);
      
      // Skapa transaktion med skuldkategori
      await addTransaction({
        amount: amountValue,
        type: 'expense',
        categoryId: debtCategoryId,
        date: new Date(),
        note: `💰 ${t(language, 'debt_payment') || 'Betalning av skuld'}: ${selectedDebt.name}`,
        isRecurring: false,
      });
      
      // Uppdatera skuldens återstående belopp
      await makeDebtPayment(selectedDebt.id, amountValue);
      await loadData();
      
      setSuccessMessage(`✨ ${amountValue.toLocaleString()} ${currency} ${t(language, 'paid_on') || 'betalat på'} "${selectedDebt.name}"!`);
      setShowSuccess(true);
      
      setAmount('');
      setShowPaymentModal(false);
      setSelectedDebt(null);
      
      setTimeout(() => {
        setShowSuccess(false);
      }, 2000);
      
    } catch (error) {
      console.error('Error:', error);
      alert(t(language, 'error_occurred') || 'Ett fel uppstod. Försök igen.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditDebt = async () => {
    if (!selectedDebt) return;

    setIsSubmitting(true);

    try {
      await updateDebt(selectedDebt.id, {
        name: editForm.name,
        remainingAmount: editForm.remainingAmount,
        minimumPayment: editForm.minimumPayment,
        interestRate: editForm.interestRate,
        isAutoPay: editForm.isAutoPay,
        autoPayAmount: editForm.isAutoPay ? editForm.autoPayAmount : undefined,
        autoPayDay: editForm.isAutoPay ? editForm.autoPayDay : undefined,
      });
      
      await loadData();
      
      setSuccessMessage(`✨ "${editForm.name}" ${t(language, 'has_been_updated') || 'har uppdaterats'}!`);
      setShowSuccess(true);
      setShowEditModal(false);
      setSelectedDebt(null);
      
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (error) {
      console.error('Error:', error);
      alert(t(language, 'error_occurred') || 'Ett fel uppstod. Försök igen.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteDebt = async () => {
    if (!selectedDebt) return;

    setIsSubmitting(true);

    try {
      await deleteDebt(selectedDebt.id);
      await loadData();
      
      setSuccessMessage(`🗑️ "${selectedDebt.name}" ${t(language, 'has_been_deleted') || 'har tagits bort'}!`);
      setShowSuccess(true);
      setShowDeleteConfirm(null);
      setSelectedDebt(null);
      
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (error) {
      console.error('Error:', error);
      alert(t(language, 'error_occurred') || 'Ett fel uppstod. Försök igen.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openPaymentModal = (debt: any) => {
    setSelectedDebt(debt);
    setAmount('');
    setShowPaymentModal(true);
  };

  const openEditModal = (debt: any) => {
    setSelectedDebt(debt);
    setEditForm({
      name: debt.name,
      remainingAmount: debt.remainingAmount || 0,
      minimumPayment: debt.minimumPayment || 0,
      interestRate: debt.interestRate || 0,
      isAutoPay: debt.isAutoPay || false,
      autoPayAmount: debt.autoPayAmount || (debt.minimumPayment || 0),
      autoPayDay: debt.autoPayDay || 1
    });
    setShowEditModal(true);
  };

  const openDeleteConfirm = (debt: any) => {
    setSelectedDebt(debt);
    setShowDeleteConfirm(true);
  };

  const closeModal = () => {
    setShowPaymentModal(false);
    setShowEditModal(false);
    setShowDeleteConfirm(false);
    setSelectedDebt(null);
    setAmount('');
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
          {t(language, 'debts')}
        </h2>
      </div>

      <div className="bg-white dark:bg-[#131315] rounded-xl p-5 border border-gray-200 dark:border-[#353437]">
        <p className="text-xs font-semibold text-gray-500 dark:text-[#bbcabf] uppercase tracking-wider mb-1">
          {t(language, 'total_debt').toUpperCase()}
        </p>
        <p className="text-3xl font-bold text-red-500 dark:text-[#ffb4ab]">
          {totalDebt.toLocaleString()} <span className="text-base font-normal text-gray-500 dark:text-[#bbcabf]">{currency}</span>
        </p>
      </div>

      <div className="space-y-3">
        {debts.length === 0 ? (
          <div className="bg-white dark:bg-[#131315] rounded-xl p-8 text-center border border-gray-200 dark:border-[#353437]">
            <div className="w-16 h-16 bg-gray-100 dark:bg-[#353437] rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="material-symbols-outlined text-[32px] text-gray-400 dark:text-[#bbcabf]">credit_card</span>
            </div>
            <p className="text-gray-500 dark:text-[#bbcabf]">{t(language, 'no_debts') || 'Inga skulder registrerade'}</p>
            <p className="text-xs text-gray-400 mt-1">{t(language, 'tap_to_add_debt') || 'Lägg till dina skulder via + knappen'}</p>
          </div>
        ) : (
          debts.map(debt => {
            const remainingAmount = debt.remainingAmount || 0;
            const minimumPayment = debt.minimumPayment || 0;
            
            return (
              <div key={debt.id} className="bg-white dark:bg-[#131315] rounded-xl p-4 border border-gray-200 dark:border-[#353437]">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-gray-900 dark:text-[#e4e2e4]">{debt.name}</h3>
                      {debt.isAutoPay && debt.autoPayAmount && (
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <span className="material-symbols-outlined text-[12px]">autorenew</span>
                          {t(language, 'auto')}: {debt.autoPayAmount.toLocaleString()} {currency}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-red-500 dark:text-[#ffb4ab] font-medium mt-0.5">
                      {t(language, 'remaining')}: {remainingAmount.toLocaleString()} {currency}
                    </p>
                    {debt.interestRate > 0 && (
                      <p className="text-xs text-gray-400 mt-0.5">{t(language, 'interest_rate')}: {debt.interestRate}%</p>
                    )}
                    {debt.isAutoPay && debt.autoPayDay && (
                      <p className="text-xs text-gray-500 mt-1">
                        📅 {t(language, 'auto_draft')}: {t(language, 'day')} {debt.autoPayDay} {t(language, 'every_month')}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => openEditModal(debt)}
                      className="p-2 rounded-lg bg-blue-100 text-blue-600 hover:bg-blue-200 transition-colors"
                      title={t(language, 'edit_debt') || 'Redigera skuld'}
                    >
                      <span className="material-symbols-outlined text-[18px]">edit</span>
                    </button>
                    <button
                      onClick={() => openDeleteConfirm(debt)}
                      className="p-2 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 transition-colors"
                      title={t(language, 'delete_debt') || 'Radera skuld'}
                    >
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </div>
                </div>
                <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-100 dark:border-[#353437]">
                  <p className="text-xs text-gray-500 dark:text-[#bbcabf]">
                    {t(language, 'minimum_payment')}: {minimumPayment.toLocaleString()} {currency}
                  </p>
                  <button
                    onClick={() => openPaymentModal(debt)}
                    className="px-4 py-2 rounded-xl text-sm font-medium bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824] hover:opacity-90 transition-colors"
                  >
                    {t(language, 'pay_now') || 'Betala direkt'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Betalningsmodal */}
      {showPaymentModal && selectedDebt && (
        <>
          <div className="fixed inset-0 bg-black/50 z-50" onClick={closeModal} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-[#131315] rounded-2xl w-full max-w-sm mx-auto shadow-xl">
              <div className="p-5">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-[#e4e2e4]">
                    {t(language, 'pay')} {selectedDebt.name}
                  </h3>
                  <button onClick={closeModal} className="text-gray-400 dark:text-[#bbcabf]">
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/30">
                  <p className="text-xs text-gray-500 dark:text-[#bbcabf] mb-1">{t(language, 'remaining_debt') || 'Kvarvarande skuld'}</p>
                  <p className="text-xl font-bold text-red-500 dark:text-[#ffb4ab]">
                    {(selectedDebt.remainingAmount || 0).toLocaleString()} {currency}
                  </p>
                </div>

                <div className="mb-5">
                  <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                    {t(language, 'payment_amount') || 'Betalningsbelopp'} ({currency})
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/30 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] text-xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    autoFocus
                  />
                  <div className="flex gap-2 mt-2">
                    <button
                      onClick={() => setAmount((selectedDebt.minimumPayment || 0).toString())}
                      className="text-xs px-2 py-1 rounded-lg bg-gray-100 dark:bg-[#353437] text-gray-600 dark:text-[#bbcabf] hover:bg-gray-200"
                    >
                      {t(language, 'minimum')}: {(selectedDebt.minimumPayment || 0).toLocaleString()}
                    </button>
                    {selectedDebt.autoPayAmount && (
                      <button
                        onClick={() => setAmount(selectedDebt.autoPayAmount.toString())}
                        className="text-xs px-2 py-1 rounded-lg bg-gray-100 dark:bg-[#353437] text-gray-600 dark:text-[#bbcabf] hover:bg-gray-200"
                      >
                        {t(language, 'auto')}: {selectedDebt.autoPayAmount.toLocaleString()}
                      </button>
                    )}
                    <button
                      onClick={() => setAmount((selectedDebt.remainingAmount || 0).toString())}
                      className="text-xs px-2 py-1 rounded-lg bg-gray-100 dark:bg-[#353437] text-gray-600 dark:text-[#bbcabf] hover:bg-gray-200"
                    >
                      {t(language, 'full_amount') || 'Hela'}
                    </button>
                  </div>
                </div>

                <button
                  onClick={handleDirectPayment}
                  disabled={isSubmitting || !amount}
                  className={`w-full py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 ${
                    !isSubmitting && amount
                      ? 'bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824]'
                      : 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                  }`}
                >
                  {isSubmitting ? (
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[18px]">payments</span>
                      {t(language, 'pay')} {amount ? parseFloat(amount).toLocaleString() : '0'} {currency}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Redigera Modal */}
      {showEditModal && selectedDebt && (
        <>
          <div className="fixed inset-0 bg-black/50 z-50" onClick={closeModal} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white dark:bg-[#131315] rounded-2xl w-full max-w-md mx-auto shadow-xl max-h-[90vh] overflow-y-auto">
              <div className="p-5">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-[#e4e2e4]">
                    {t(language, 'edit')} {selectedDebt.name}
                  </h3>
                  <button onClick={closeModal} className="text-gray-400 dark:text-[#bbcabf]">
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">{t(language, 'name')}</label>
                    <input
                      type="text"
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                      {t(language, 'remaining_amount') || 'Kvarvarande belopp'} ({currency})
                    </label>
                    <input
                      type="number"
                      value={editForm.remainingAmount}
                      onChange={(e) => setEditForm({ ...editForm, remainingAmount: parseFloat(e.target.value) || 0 })}
                      className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] text-xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                      {t(language, 'minimum_payment')} ({currency})
                    </label>
                    <input
                      type="number"
                      value={editForm.minimumPayment}
                      onChange={(e) => setEditForm({ ...editForm, minimumPayment: parseFloat(e.target.value) || 0 })}
                      className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">{t(language, 'interest_rate')} (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={editForm.interestRate}
                      onChange={(e) => setEditForm({ ...editForm, interestRate: parseFloat(e.target.value) || 0 })}
                      className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="border-t pt-3">
                    <label className="flex items-center gap-2 cursor-pointer mb-3">
                      <input
                        type="checkbox"
                        checked={editForm.isAutoPay}
                        onChange={(e) => setEditForm({ ...editForm, isAutoPay: e.target.checked })}
                        className="w-4 h-4 rounded"
                      />
                      <span className="text-sm font-medium">🔄 {t(language, 'auto_payment') || 'Automatisk månadsbetalning'}</span>
                    </label>

                    {editForm.isAutoPay && (
                      <div className="space-y-3 pl-6">
                        <div>
                          <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                            {t(language, 'auto_amount') || 'Auto-belopp'} ({currency})
                          </label>
                          <input
                            type="number"
                            value={editForm.autoPayAmount}
                            onChange={(e) => setEditForm({ ...editForm, autoPayAmount: parseFloat(e.target.value) || 0 })}
                            className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] text-xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                            {t(language, 'payment_day') || 'Betalningsdag'} (1-28)
                          </label>
                          <select
                            value={editForm.autoPayDay}
                            onChange={(e) => setEditForm({ ...editForm, autoPayDay: parseInt(e.target.value) })}
                            className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          >
                            {[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28].map(day => (
                              <option key={day} value={day}>{day}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button onClick={closeModal} className="flex-1 py-2 rounded-xl font-medium bg-gray-100 dark:bg-[#353437] text-gray-700 dark:text-[#bbcabf]">
                      {t(language, 'cancel') || 'Avbryt'}
                    </button>
                    <button
                      onClick={handleEditDebt}
                      disabled={isSubmitting}
                      className="flex-1 py-2 rounded-xl font-semibold bg-emerald-600 text-white"
                    >
                      {t(language, 'save_changes') || 'Spara ändringar'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Radera Bekräftelse */}
      {showDeleteConfirm && selectedDebt && (
        <>
          <div className="fixed inset-0 bg-black/50 z-50" onClick={closeModal} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-[#131315] rounded-2xl w-full max-w-sm mx-auto shadow-xl">
              <div className="p-5">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-red-600 dark:text-red-400">{t(language, 'delete_debt') || 'Ta bort skuld'}</h3>
                  <button onClick={closeModal} className="text-gray-400 dark:text-[#bbcabf]">
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <div className="bg-red-50 dark:bg-red-950/20 rounded-xl p-3 mb-4 border border-red-200 dark:border-red-800/30">
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    {t(language, 'confirm_delete_debt') || 'Är du säker på att du vill ta bort'} <span className="font-bold">{selectedDebt.name}</span>?
                  </p>
                  <p className="text-xs text-red-500 dark:text-red-400 mt-2">⚠️ {t(language, 'cannot_be_undone') || 'Detta kan inte ångras!'}</p>
                </div>

                <div className="flex gap-3">
                  <button onClick={closeModal} className="flex-1 py-2 rounded-xl font-medium bg-gray-100 dark:bg-[#353437] text-gray-700 dark:text-[#bbcabf]">
                    {t(language, 'cancel') || 'Avbryt'}
                  </button>
                  <button
                    onClick={handleDeleteDebt}
                    disabled={isSubmitting}
                    className="flex-1 py-2 rounded-xl font-semibold bg-red-500 text-white"
                  >
                    {t(language, 'yes_delete') || 'Ja, ta bort'}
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