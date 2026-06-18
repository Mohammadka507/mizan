import { useState } from 'react';
import { useFinanceStore } from '../store/financeStore';

interface AddSubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AddSubscriptionModal = ({ isOpen, onClose }: AddSubscriptionModalProps) => {
  const { addSubscription, currency, categories } = useFinanceStore();
  
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly' | 'weekly' | 'custom'>('monthly');
  const [customDays, setCustomDays] = useState(30);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const getSubscriptionCategoryId = () => {
    const subCat = categories.find(c => 
      c.name === 'Prenumerationer' || 
      c.name === 'Subscription' || 
      c.name === 'Abonnemang' ||
      c.name === 'Streaming'
    );
    return subCat?.id || 1;
  };

  if (!isOpen) return null;

  const getInactiveDays = () => {
    switch (billingCycle) {
      case 'weekly': return 3;
      case 'monthly': return 15;
      case 'yearly': return 330;
      case 'custom': return customDays;
      default: return 15;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!name || !amount) return;
  
  setIsSubmitting(true);
  
  try {
    const amountValue = parseFloat(amount);
    const inactiveDays = getInactiveDays();
    
    await addSubscription({
      name: name,
      amount: amountValue,
      billingCycle: billingCycle === 'custom' ? 'monthly' : billingCycle,
      nextBillingDate: new Date(),  // ⭐ LÄGG TILL DENNA!
      isActive: true,
      icon: '🔄',
      categoryId: getSubscriptionCategoryId(),
      customInactiveDays: inactiveDays,
    });
    
    let periodText = '';
    if (billingCycle === 'custom') {
      periodText = `${customDays} dagar`;
    } else if (billingCycle === 'weekly') {
      periodText = '3 dagar';
    } else if (billingCycle === 'monthly') {
      periodText = '15 dagar';
    } else {
      periodText = '11 månader';
    }
    
    setSuccessMessage(`✨ "${name}" har lagts till! Inaktiverad i ${periodText} efter förnyelse.`);
    setShowSuccess(true);
    
    setName('');
    setAmount('');
    setBillingCycle('monthly');
    setCustomDays(30);
    
    setTimeout(() => {
      setShowSuccess(false);
      onClose();
    }, 2000);
    
  } catch (error) {
    console.error('Error:', error);
    alert('Ett fel uppstod. Försök igen.');
  } finally {
    setIsSubmitting(false);
  }
};

  const SuccessToast = () => (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] animate-slide-down">
      <div className="bg-emerald-500 text-white px-5 py-3 rounded-2xl shadow-lg flex items-center gap-3">
        <span className="material-symbols-outlined">check_circle</span>
        <span className="text-sm font-medium">{successMessage}</span>
      </div>
    </div>
  );

  return (
    <>
      {showSuccess && <SuccessToast />}
      
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50" onClick={onClose} />
      <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
        <div className="bg-white dark:bg-[#131315] rounded-2xl w-full max-w-sm mx-auto overflow-hidden shadow-xl">
          <div className="p-5">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-[#e4e2e4]">
                Lägg till prenumeration
              </h3>
              <button onClick={onClose} className="text-gray-400 dark:text-[#bbcabf]">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                  Prenumeration
                </label>
                <input
                  type="text"
                  placeholder="T.ex. Netflix, Spotify, Gym..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                  Belopp ({currency})
                </label>
                <input
                  type="number"
                  placeholder="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] text-xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                  Inaktiveringsperiod efter förnyelse
                </label>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => setBillingCycle('weekly')}
                    className={`py-2 rounded-lg text-sm font-medium transition-all ${
                      billingCycle === 'weekly'
                        ? 'bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824]'
                        : 'bg-gray-100 dark:bg-[#353437] text-gray-700 dark:text-[#bbcabf]'
                    }`}
                  >
                    📅 Veckovis (3 dagar)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingCycle('monthly')}
                    className={`py-2 rounded-lg text-sm font-medium transition-all ${
                      billingCycle === 'monthly'
                        ? 'bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824]'
                        : 'bg-gray-100 dark:bg-[#353437] text-gray-700 dark:text-[#bbcabf]'
                    }`}
                  >
                    📅 Månadsvis (15 dagar)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingCycle('yearly')}
                    className={`py-2 rounded-lg text-sm font-medium transition-all ${
                      billingCycle === 'yearly'
                        ? 'bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824]'
                        : 'bg-gray-100 dark:bg-[#353437] text-gray-700 dark:text-[#bbcabf]'
                    }`}
                  >
                    📅 Årsvis (11 mån)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingCycle('custom')}
                    className={`py-2 rounded-lg text-sm font-medium transition-all ${
                      billingCycle === 'custom'
                        ? 'bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824]'
                        : 'bg-gray-100 dark:bg-[#353437] text-gray-700 dark:text-[#bbcabf]'
                    }`}
                  >
                    ⚙️ Anpassad
                  </button>
                </div>
                
                {billingCycle === 'custom' && (
                  <div className="mt-3 p-3 bg-gray-100 dark:bg-[#353437]/30 rounded-xl">
                    <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                      Antal dagar inaktiverad efter förnyelse
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={730}
                      value={customDays}
                      onChange={(e) => setCustomDays(parseInt(e.target.value) || 30)}
                      className="w-full p-3 rounded-xl bg-white dark:bg-[#131315] border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] text-xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <p className="text-xs text-gray-500 mt-2">
                      ⚡ Efter förnyelse kommer knappen vara inaktiverad i {customDays} dagar
                    </p>
                  </div>
                )}
              </div>

              <button
                type="submit"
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
                  'Lägg till prenumeration'
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
};