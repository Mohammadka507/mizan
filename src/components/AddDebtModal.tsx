import { useState } from 'react';
import { useFinanceStore } from '../store/financeStore';

interface AddDebtModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AddDebtModal = ({ isOpen, onClose }: AddDebtModalProps) => {
  const { addDebt, currency } = useFinanceStore();
  
  const [name, setName] = useState('');
  const [remainingAmount, setRemainingAmount] = useState('');
  const [minimumPayment, setMinimumPayment] = useState('');
  const [isAutoPay, setIsAutoPay] = useState(false);
  const [autoPayAmount, setAutoPayAmount] = useState('');
  const [autoPayDay, setAutoPayDay] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !remainingAmount) return;
    
    setIsSubmitting(true);
    
    try {
      await addDebt({
        name: name,
        remainingAmount: parseFloat(remainingAmount),
        minimumPayment: minimumPayment ? parseFloat(minimumPayment) : 0,
        interestRate: 0,
        isActive: true,
        isAutoPay: isAutoPay,
        autoPayAmount: isAutoPay && autoPayAmount ? parseFloat(autoPayAmount) : undefined,
        autoPayDay: isAutoPay ? autoPayDay : undefined,
      });
      
      setSuccessMessage(`✨ "${name}" har lagts till! ${isAutoPay ? `Automatisk betalning på ${parseFloat(autoPayAmount).toLocaleString()} ${currency} aktiverad.` : ''}`);
      setShowSuccess(true);
      
      setName('');
      setRemainingAmount('');
      setMinimumPayment('');
      setIsAutoPay(false);
      setAutoPayAmount('');
      setAutoPayDay(1);
      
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
      <div className="bg-emerald-500 dark:bg-[#4edea3] text-white dark:text-[#003824] px-5 py-3 rounded-2xl shadow-lg flex items-center gap-3">
        <div className="w-6 h-6 rounded-full bg-white dark:bg-[#003824] flex items-center justify-center">
          <span className="material-symbols-outlined text-emerald-500 dark:text-[#4edea3] text-[14px]">check</span>
        </div>
        <span className="text-sm font-medium">{successMessage}</span>
      </div>
    </div>
  );

  return (
    <>
      {showSuccess && <SuccessToast />}
      
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50" onClick={onClose} />
      <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
        <div className="bg-white dark:bg-[#131315] rounded-2xl w-full max-w-sm mx-auto overflow-hidden shadow-xl max-h-[90vh] overflow-y-auto">
          <div className="p-5">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-[#e4e2e4]">
                Lägg till skuld
              </h3>
              <button onClick={onClose} className="text-gray-400 dark:text-[#bbcabf]">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                  Namn på skuld
                </label>
                <input
                  type="text"
                  placeholder="T.ex. Bil, CSN, Bolån..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                  Kvarvarande belopp ({currency})
                </label>
                <input
                  type="number"
                  placeholder="0"
                  value={remainingAmount}
                  onChange={(e) => setRemainingAmount(e.target.value)}
                  className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] text-xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                  Minsta betalning/månad ({currency})
                </label>
                <input
                  type="number"
                  placeholder="0"
                  value={minimumPayment}
                  onChange={(e) => setMinimumPayment(e.target.value)}
                  className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Automatisk betalning - Utan ränta */}
              <div className="border-t pt-3">
                <label className="flex items-center gap-2 cursor-pointer mb-3">
                  <input
                    type="checkbox"
                    checked={isAutoPay}
                    onChange={(e) => setIsAutoPay(e.target.checked)}
                    className="w-4 h-4 rounded border-gray-300 text-emerald-500 focus:ring-emerald-500"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    🔄 Aktivera automatisk månadsbetalning
                  </span>
                </label>

                {isAutoPay && (
                  <div className="space-y-3 pl-6">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                        Belopp per månad ({currency})
                      </label>
                      <input
                        type="number"
                        placeholder="0"
                        value={autoPayAmount}
                        onChange={(e) => setAutoPayAmount(e.target.value)}
                        className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] text-xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        required={isAutoPay}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                        Betalningsdag i månaden (1-28)
                      </label>
                      <select
                        value={autoPayDay}
                        onChange={(e) => setAutoPayDay(parseInt(e.target.value))}
                        className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        {[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28].map(day => (
                          <option key={day} value={day}>{day}</option>
                        ))}
                      </select>
                      <p className="text-xs text-gray-400 mt-1">Betalningen dras automatiskt varje månad på denna dag</p>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full py-3 rounded-xl font-semibold transition-all active:scale-[0.98] flex items-center justify-center gap-2 ${
                  isSubmitting 
                    ? 'bg-gray-400 dark:bg-gray-600 cursor-not-allowed' 
                    : 'bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824]'
                }`}
              >
                {isSubmitting ? (
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  'Lägg till skuld'
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
};