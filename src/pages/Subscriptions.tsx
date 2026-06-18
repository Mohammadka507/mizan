import { useState, useEffect } from 'react';
import { useFinanceStore } from '../store/financeStore';

export const Subscriptions = () => {
  const { 
    subscriptions, 
    addTransaction, 
    categories, 
    currency, 
    updateSubscription, 
    deleteSubscription,
    addCategory 
  } = useFinanceStore();
  
  const [showSuccess, setShowSuccess] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  const [warningMessage, setWarningMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [subscriptionCategoryId, setSubscriptionCategoryId] = useState<number | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState<any>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<any>(null);
  
  const [editForm, setEditForm] = useState({
    name: '',
    amount: 0,
    billingCycle: 'monthly' as 'monthly' | 'yearly' | 'weekly',
    isActive: true
  });

  // Hitta eller skapa en prenumerationskategori
  useEffect(() => {
    const findOrCreateCategory = async () => {
      const subCat = categories.find(c => 
        c.name === 'Prenumerationer' || 
        c.name === 'Subscription' || 
        c.name === 'Abonnemang' ||
        c.name === 'Streaming'
      );
      
      if (subCat && subCat.id) {
        setSubscriptionCategoryId(subCat.id);
        return;
      }
      
      try {
        const newCategory = {
          name: 'Prenumerationer',
          nameAr: 'الاشتراكات',
          nameSv: 'Prenumerationer',
          nameDe: 'Abonnements',
          icon: '🔄',
          color: '#8B5CF6',
          type: 'expense' as const,
        };
        
        await addCategory(newCategory);
        
        setTimeout(() => {
          const updatedCat = categories.find(c => c.name === 'Prenumerationer');
          if (updatedCat && updatedCat.id) {
            setSubscriptionCategoryId(updatedCat.id);
          }
        }, 100);
      } catch (error) {
        console.error('Kunde inte skapa kategori:', error);
        const expenseCat = categories.find(c => c.type === 'expense');
        if (expenseCat && expenseCat.id) {
          setSubscriptionCategoryId(expenseCat.id);
        }
      }
    };
    
    findOrCreateCategory();
  }, [categories, addCategory]);

const canRenew = (subscription: any): { allowed: boolean; daysLeft: number; message: string } => {
  if (!subscription.lastRenewedAt) {
    return { allowed: true, daysLeft: 0, message: '' };
  }
  
  const lastRenewed = new Date(subscription.lastRenewedAt);
  const today = new Date();
  
  lastRenewed.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  
  const diffTime = today.getTime() - lastRenewed.getTime();
  const daysSinceLastRenewal = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  // ⭐ Prioritera anpassad period om den finns
  let requiredDays = 0;
  let periodText = '';
  
  if (subscription.customInactiveDays && subscription.customInactiveDays > 0) {
    // Använd anpassad period
    requiredDays = subscription.customInactiveDays;
    periodText = `${requiredDays} dagar`;
  } else {
    // Annars använd standard baserat på billingCycle
    switch (subscription.billingCycle) {
      case 'weekly':
        requiredDays = 3;
        periodText = '3 dagar';
        break;
      case 'monthly':
        requiredDays = 15;
        periodText = '15 dagar';
        break;
      case 'yearly':
        requiredDays = 330;
        periodText = '11 månader';
        break;
      default:
        requiredDays = 15;
        periodText = '15 dagar';
    }
  }
  
  const daysUntilCanRenew = requiredDays - daysSinceLastRenewal;
  
  if (daysSinceLastRenewal >= requiredDays) {
    return { allowed: true, daysLeft: 0, message: '' };
  }
  
  // Visa anpassad text
  let displayText = '';
  if (requiredDays >= 30 && requiredDays % 30 === 0) {
    const months = requiredDays / 30;
    displayText = `${months} månader`;
  } else {
    displayText = `${daysUntilCanRenew} dagar`;
  }
  
  return { 
    allowed: false, 
    daysLeft: daysUntilCanRenew,
    message: `Kan förnyas om ${displayText} (${periodText} krävs mellan förnyelser)` 
  };
};

  // ⭐ MANUELL FÖRNYELSE
  const handleRenewNow = async (sub: any) => {
  if (!subscriptionCategoryId) {
    alert('Vänta medan kategorier laddas...');
    return;
  }
  
  console.log('🔍 BEFORE RENEW - sub.lastRenewedAt:', sub.lastRenewedAt);
  
  const { allowed, message } = canRenew(sub);
  
  if (!allowed) {
    setWarningMessage(message);
    setShowWarning(true);
    setTimeout(() => setShowWarning(false), 3000);
    return;
  }
  
  setIsSubmitting(true);
  
  try {
    // Skapa transaktion för betalningen
    await addTransaction({
      amount: sub.amount,
      type: 'expense',
      categoryId: subscriptionCategoryId,
      date: new Date(),
      note: `🔄 ${sub.name} (${sub.billingCycle === 'yearly' ? 'Årsvis' : sub.billingCycle === 'monthly' ? 'Månadsvis' : 'Veckovis'})`,
      isRecurring: false,
    });
    
    const now = new Date().toISOString();
    console.log('📝 Uppdaterar med lastRenewedAt:', now);
    
    // ⭐ Uppdatera senaste förnyelsedatum
    await updateSubscription(sub.id!, { 
      lastRenewedAt: now
    });
    
    // ⭐ Tvinga en re-render genom att uppdatera store (om updateSubscription inte gör det)
    setSuccessMessage(`✨ "${sub.name}" har förnyats! ${sub.amount.toLocaleString()} ${currency} har dragits.`);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
    
  } catch (error) {
    console.error('Error:', error);
    alert('Ett fel uppstod. Försök igen.');
  } finally {
    setIsSubmitting(false);
  }
};

  const openEditModal = (sub: any) => {
    setEditingSubscription(sub);
    setEditForm({
      name: sub.name,
      amount: sub.amount,
      billingCycle: sub.billingCycle,
      isActive: sub.isActive
    });
    setShowEditModal(true);
  };

  const handleEditSubscription = async () => {
    if (!editingSubscription) return;
    
    setIsSubmitting(true);
    
    try {
      await updateSubscription(editingSubscription.id!, {
        name: editForm.name,
        amount: editForm.amount,
        billingCycle: editForm.billingCycle,
        isActive: editForm.isActive
      });
      
      setSuccessMessage(`✨ "${editForm.name}" har uppdaterats!`);
      setShowSuccess(true);
      setShowEditModal(false);
      setEditingSubscription(null);
      
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (error) {
      console.error('Error:', error);
      alert('Ett fel uppstod. Försök igen.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteSubscription = async () => {
    if (!showDeleteConfirm) return;
    
    setIsSubmitting(true);
    
    try {
      await deleteSubscription(showDeleteConfirm.id!);
      
      setSuccessMessage(`🗑️ "${showDeleteConfirm.name}" har tagits bort!`);
      setShowSuccess(true);
      setShowDeleteConfirm(null);
      
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (error) {
      console.error('Error:', error);
      alert('Ett fel uppstod. Försök igen.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleActiveStatus = async (sub: any) => {
    setIsSubmitting(true);
    
    try {
      await updateSubscription(sub.id!, { isActive: !sub.isActive });
      
      setSuccessMessage(`${!sub.isActive ? '✅' : '⏸️'} "${sub.name}" har ${!sub.isActive ? 'aktiverats' : 'pausats'}!`);
      setShowSuccess(true);
      
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (error) {
      console.error('Error:', error);
      alert('Ett fel uppstod. Försök igen.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalMonthly = subscriptions
    .filter(s => s.isActive && s.billingCycle === 'monthly')
    .reduce((sum, s) => sum + s.amount, 0);
  
  const totalYearly = subscriptions
    .filter(s => s.isActive && s.billingCycle === 'yearly')
    .reduce((sum, s) => sum + s.amount, 0);

  // ⭐ Funktion för att få knappens text baserat på återstående dagar
  const getRenewButtonText = (sub: any) => {
  if (!sub.lastRenewedAt) {
    return 'Förnya';
  }
  const { allowed, daysLeft } = canRenew(sub);
  if (allowed) {
    return 'Förnya';
  }
  
  // ⭐ Visa olika text baserat på intervall
  if (sub.billingCycle === 'yearly') {
    const monthsLeft = Math.ceil(daysLeft / 30);
    return `${monthsLeft}m kvar`;
  }
  if (sub.billingCycle === 'weekly') {
    return `${daysLeft}d kvar`;
  }
  return `${daysLeft}d kvar`;
};

  const SuccessToast = () => (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] animate-slide-down">
      <div className="bg-emerald-500 text-white px-5 py-3 rounded-2xl shadow-lg flex items-center gap-3">
        <span className="material-symbols-outlined">check_circle</span>
        <span className="text-sm font-medium">{successMessage}</span>
      </div>
    </div>
  );

  const WarningToast = () => (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] animate-slide-down">
      <div className="bg-orange-500 text-white px-5 py-3 rounded-2xl shadow-lg flex items-center gap-3">
        <span className="material-symbols-outlined">warning</span>
        <span className="text-sm font-medium">{warningMessage}</span>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 pb-24">
      {showSuccess && <SuccessToast />}
      {showWarning && <WarningToast />}

      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-[#e4e2e4]">
          Prenumerationer
        </h2>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#131315] rounded-xl p-4 border border-gray-200 dark:border-[#353437]">
          <div className="flex items-center gap-2 mb-1">
            <span className="material-symbols-outlined text-emerald-600 dark:text-[#4edea3] text-[20px]">calendar_month</span>
            <p className="text-xs text-gray-500 dark:text-[#bbcabf]">Månadsvis</p>
          </div>
          <p className="text-xl font-bold text-gray-900 dark:text-[#e4e2e4]">
            {totalMonthly.toLocaleString()} {currency}
          </p>
          <p className="text-xs text-gray-400 mt-1">per månad</p>
        </div>
        <div className="bg-white dark:bg-[#131315] rounded-xl p-4 border border-gray-200 dark:border-[#353437]">
          <div className="flex items-center gap-2 mb-1">
            <span className="material-symbols-outlined text-emerald-600 dark:text-[#4edea3] text-[20px]">calendar_today</span>
            <p className="text-xs text-gray-500 dark:text-[#bbcabf]">Årsvis</p>
          </div>
          <p className="text-xl font-bold text-gray-900 dark:text-[#e4e2e4]">
            {totalYearly.toLocaleString()} {currency}
          </p>
          <p className="text-xs text-gray-400 mt-1">per år</p>
        </div>
      </div>

      {/* Subscriptions List */}
      <div className="space-y-3">
        {subscriptions.length === 0 ? (
          <div className="bg-white dark:bg-[#131315] rounded-xl p-8 text-center border border-gray-200 dark:border-[#353437]">
            <div className="w-16 h-16 bg-gray-100 dark:bg-[#353437] rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="material-symbols-outlined text-[32px] text-gray-400 dark:text-[#bbcabf]">subscriptions</span>
            </div>
            <p className="text-gray-500 dark:text-[#bbcabf]">Inga prenumerationer</p>
            <p className="text-xs text-gray-400 mt-1">Lägg till dina prenumerationer via + knappen</p>
          </div>
        ) : (
          subscriptions.map(sub => {
            const { allowed: canRenewNow, daysLeft } = canRenew(sub);
            
            return (
              <div 
                key={sub.id} 
                className={`bg-white dark:bg-[#131315] rounded-xl p-4 border ${
                  !sub.isActive 
                    ? 'border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900/30 opacity-60'
                    : 'border-gray-200 dark:border-[#353437]'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-[#353437] flex items-center justify-center">
                      <span className="material-symbols-outlined text-gray-600 dark:text-[#bbcabf]">subscriptions</span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-gray-900 dark:text-[#e4e2e4]">{sub.name}</h3>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-[#353437] text-gray-600 dark:text-[#bbcabf]">
  {sub.isCustom 
    ? `⚙️ Anpassad (${sub.customInactiveDays}d)`
    : sub.billingCycle === 'monthly' 
    ? '📅 Månadsvis' 
    : sub.billingCycle === 'yearly' 
    ? '📅 Årsvis' 
    : '📅 Veckovis'}
</span>
                        {!sub.isActive && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-gray-400 text-white">
                            ⏸️ Pausad
                          </span>
                        )}
                        {sub.lastRenewedAt && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                            Senast: {new Date(sub.lastRenewedAt).toLocaleDateString()}
                          </span>
                        )}
                        {!canRenewNow && sub.lastRenewedAt && (
  <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-700">
    {sub.billingCycle === 'yearly' 
      ? `${Math.ceil(daysLeft / 30)} mån kvar` 
      : sub.billingCycle === 'weekly'
      ? `${daysLeft} dagar kvar`
      : `${daysLeft} dagar kvar`}
  </span>
)}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-gray-900 dark:text-[#e4e2e4]">
                      {sub.amount.toLocaleString()} {currency}
                    </p>
                    <div className="flex gap-1 mt-2 justify-end">
                      <button
                        onClick={() => toggleActiveStatus(sub)}
                        disabled={isSubmitting}
                        className="p-1.5 rounded-lg bg-gray-100 dark:bg-[#353437] text-gray-600 dark:text-[#bbcabf] hover:bg-gray-200 dark:hover:bg-[#353437]/80 transition-colors"
                        title={sub.isActive ? 'Pausa' : 'Aktivera'}
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          {sub.isActive ? 'pause_circle' : 'play_circle'}
                        </span>
                      </button>
                      
                      <button
                        onClick={() => openEditModal(sub)}
                        disabled={isSubmitting}
                        className="p-1.5 rounded-lg bg-blue-100 text-blue-600 hover:bg-blue-200 transition-colors"
                        title="Redigera"
                      >
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                      </button>
                      
                      <button
                        onClick={() => setShowDeleteConfirm(sub)}
                        disabled={isSubmitting}
                        className="p-1.5 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 transition-colors"
                        title="Radera"
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                      
                      {sub.isActive && (
                        <button
                          onClick={() => handleRenewNow(sub)}
                          disabled={isSubmitting || (!canRenewNow && sub.lastRenewedAt !== undefined && sub.lastRenewedAt !== null)}
                          className={`px-2 py-1.5 rounded-lg text-xs font-medium transition-all ${
                            !canRenewNow && sub.lastRenewedAt
                              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                              : 'bg-emerald-600 text-white'
                          }`}
                        >
                          {getRenewButtonText(sub)}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Edit Modal */}
      {showEditModal && editingSubscription && (
        <>
          <div className="fixed inset-0 bg-black/50 z-50" onClick={() => setShowEditModal(false)} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-[#131315] rounded-2xl w-full max-w-sm mx-auto shadow-xl">
              <div className="p-5">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-[#e4e2e4]">
                    Redigera {editingSubscription.name}
                  </h3>
                  <button onClick={() => setShowEditModal(false)} className="text-gray-400 dark:text-[#bbcabf]">
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                      Namn
                    </label>
                    <input
                      type="text"
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                      Belopp ({currency})
                    </label>
                    <input
                      type="number"
                      value={editForm.amount}
                      onChange={(e) => setEditForm({ ...editForm, amount: parseFloat(e.target.value) || 0 })}
                      className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] text-xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                      Betalningsintervall
                    </label>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setEditForm({ ...editForm, billingCycle: 'monthly' })}
                        className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                          editForm.billingCycle === 'monthly'
                            ? 'bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824]'
                            : 'bg-gray-100 dark:bg-[#353437] text-gray-700 dark:text-[#bbcabf]'
                        }`}
                      >
                        Månadsvis
                      </button>
                      <button
                        onClick={() => setEditForm({ ...editForm, billingCycle: 'yearly' })}
                        className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                          editForm.billingCycle === 'yearly'
                            ? 'bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824]'
                            : 'bg-gray-100 dark:bg-[#353437] text-gray-700 dark:text-[#bbcabf]'
                        }`}
                      >
                        Årsvis
                      </button>
                      <button
                        onClick={() => setEditForm({ ...editForm, billingCycle: 'weekly' })}
                        className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                          editForm.billingCycle === 'weekly'
                            ? 'bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824]'
                            : 'bg-gray-100 dark:bg-[#353437] text-gray-700 dark:text-[#bbcabf]'
                        }`}
                      >
                        Veckovis
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editForm.isActive}
                        onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
                        className="w-4 h-4 rounded border-gray-300 text-emerald-500 focus:ring-emerald-500"
                      />
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Aktiv</span>
                    </label>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => setShowEditModal(false)}
                      className="flex-1 py-2 rounded-xl font-medium bg-gray-100 dark:bg-[#353437] text-gray-700 dark:text-[#bbcabf]"
                    >
                      Avbryt
                    </button>
                    <button
                      onClick={handleEditSubscription}
                      disabled={isSubmitting}
                      className="flex-1 py-2 rounded-xl font-semibold bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824]"
                    >
                      Spara
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <>
          <div className="fixed inset-0 bg-black/50 z-50" onClick={() => setShowDeleteConfirm(null)} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-[#131315] rounded-2xl w-full max-w-sm mx-auto shadow-xl">
              <div className="p-5">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-red-600 dark:text-red-400">Ta bort prenumeration</h3>
                  <button onClick={() => setShowDeleteConfirm(null)} className="text-gray-400 dark:text-[#bbcabf]">
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <div className="bg-red-50 dark:bg-red-950/20 rounded-xl p-3 mb-4 border border-red-200 dark:border-red-800/30">
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    Är du säker på att du vill ta bort <span className="font-bold">{showDeleteConfirm.name}</span>?
                  </p>
                  <p className="text-xs text-red-500 dark:text-red-400 mt-2">⚠️ Detta kan inte ångras!</p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setShowDeleteConfirm(null)}
                    className="flex-1 py-2 rounded-xl font-medium bg-gray-100 dark:bg-[#353437] text-gray-700 dark:text-[#bbcabf]"
                  >
                    Avbryt
                  </button>
                  <button
                    onClick={handleDeleteSubscription}
                    disabled={isSubmitting}
                    className="flex-1 py-2 rounded-xl font-semibold bg-red-500 text-white"
                  >
                    Ja, ta bort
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
