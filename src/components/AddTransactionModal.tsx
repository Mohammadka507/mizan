import { useState } from 'react';
import { useFinanceStore } from '../store/financeStore';

interface AddTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AddTransactionModal = ({ isOpen, onClose }: AddTransactionModalProps) => {
  const { addTransaction, categories, currency, savingsGoals, addToSavings } = useFinanceStore();
  
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState<number>(0);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  
  // State för sparande-påminnelse
  const [showSavingsReminder, setShowSavingsReminder] = useState(false);
  const [savingsAmount, setSavingsAmount] = useState('');
  const [selectedSavingsGoal, setSelectedSavingsGoal] = useState<any>(null);
  const [justAddedIncome, setJustAddedIncome] = useState<{ amount: number; categoryName: string } | null>(null);

  // Hitta aktiva sparmål
  const activeSavingsGoals = savingsGoals.filter(goal => goal.currentAmount < goal.targetAmount);

  if (!isOpen) return null;

  const filteredCategories = categories.filter(c => c.type === type);
  
  if (categoryId === 0 && filteredCategories.length > 0) {
    setTimeout(() => setCategoryId(filteredCategories[0].id!), 0);
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !categoryId) return;
    
    setIsSubmitting(true);
    
    try {
      const amountValue = parseFloat(amount);
      const selectedCategory = categories.find(c => c.id === categoryId);
      
      // Lägg till transaktion
      await addTransaction({
        amount: amountValue,
        type,
        categoryId,
        date: new Date(date),
        note: note || undefined,
        isRecurring: false,
      });
      
      // Om det är INKOMST och det finns sparmål, visa påminnelse (för ALLA inkomstkategorier)
      if (type === 'income' && activeSavingsGoals.length > 0) {
        setJustAddedIncome({ amount: amountValue, categoryName: selectedCategory?.name || 'Inkomst' });
        setShowSavingsReminder(true);
      } else {
        // Annars visa vanligt successmeddelande
        const message = type === 'income' 
          ? `+${amountValue.toLocaleString()} ${currency} har lagts till som ${selectedCategory?.name}`
          : `${amountValue.toLocaleString()} ${currency} har registrerats som ${selectedCategory?.name}`;
        
        setSuccessMessage(message);
        setShowSuccess(true);
        
        setAmount('');
        setNote('');
        
        setTimeout(() => {
          setShowSuccess(false);
          onClose();
        }, 1500);
      }
      
    } catch (error) {
      console.error('Error:', error);
      setSuccessMessage('Något gick fel. Försök igen.');
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveToSavings = async () => {
    if (!selectedSavingsGoal || !savingsAmount || isNaN(parseFloat(savingsAmount))) {
      alert('Välj ett sparmål och ange ett belopp');
      return;
    }

    if (parseFloat(savingsAmount) <= 0) {
      alert('Ange ett giltigt belopp');
      return;
    }

    setIsSubmitting(true);

    try {
      const amountValue = parseFloat(savingsAmount);
      
      // Lägg till pengar till sparmålet
      await addToSavings(selectedSavingsGoal.id, amountValue);
      
      // Skapa transaktion för sparandet
      const savingsCat = categories.find(c => c.name === 'Sparande');
      if (savingsCat) {
        await addTransaction({
          amount: amountValue,
          type: 'expense',
          categoryId: savingsCat.id!,
          date: new Date(),
          note: `💰 Sparande från ${justAddedIncome?.categoryName}: ${selectedSavingsGoal.name}`,
          isRecurring: false,
        });
      }
      
      setSuccessMessage(`✨ ${amountValue.toLocaleString()} ${currency} sparat till "${selectedSavingsGoal.name}"!`);
      setShowSuccess(true);
      
      setShowSavingsReminder(false);
      setSavingsAmount('');
      setSelectedSavingsGoal(null);
      setJustAddedIncome(null);
      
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

  const skipSavings = () => {
    setShowSavingsReminder(false);
    setJustAddedIncome(null);
    setSuccessMessage(`✅ ${justAddedIncome?.amount.toLocaleString()} ${currency} har lagts till som ${justAddedIncome?.categoryName}`);
    setShowSuccess(true);
    setAmount('');
    setNote('');
    setTimeout(() => {
      setShowSuccess(false);
      onClose();
    }, 1500);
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
      
      {/* Vanlig Add Transaction Modal */}
      {!showSavingsReminder && (
        <>
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50" onClick={onClose} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-[#131315] rounded-2xl w-full max-w-sm mx-auto overflow-hidden shadow-xl">
              <div className="p-5">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-[#e4e2e4]">
                    Lägg till transaktion
                  </h3>
                  <button onClick={onClose} className="text-gray-400 dark:text-[#bbcabf]">
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setType('expense');
                        setCategoryId(filteredCategories.find(c => c.type === 'expense')?.id || 0);
                      }}
                      className={`flex-1 py-2 rounded-xl font-semibold transition-all ${
                        type === 'expense'
                          ? 'bg-red-500 dark:bg-[#fc7c78] text-white'
                          : 'bg-gray-100 dark:bg-[#353437] text-gray-700 dark:text-[#bbcabf]'
                      }`}
                    >
                      Utgift
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setType('income');
                        setCategoryId(filteredCategories.find(c => c.type === 'income')?.id || 0);
                      }}
                      className={`flex-1 py-2 rounded-xl font-semibold transition-all ${
                        type === 'income'
                          ? 'bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824]'
                          : 'bg-gray-100 dark:bg-[#353437] text-gray-700 dark:text-[#bbcabf]'
                      }`}
                    >
                      Inkomst
                    </button>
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
                      autoFocus
                      required
                      disabled={isSubmitting}
                    />
                  </div>

                  <div>
  <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
    Kategori
  </label>
  <select
    value={categoryId || ''}
    onChange={(e) => setCategoryId(parseInt(e.target.value))}
    className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
    required
  >
    <option value="">Välj kategori</option>
    {filteredCategories.map((cat, idx) => (
      <option key={cat.id ? cat.id : `temp-${idx}`} value={cat.id}>
        {cat.icon} {cat.name}
      </option>
    ))}
  </select>
</div>

                  <div>
                    <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                      Datum
                    </label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      disabled={isSubmitting}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                      Anteckning (valfritt)
                    </label>
                    <input
                      type="text"
                      placeholder="T.ex. Matinköp, Löning..."
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      disabled={isSubmitting}
                    />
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
                      'Lägg till transaktion'
                    )}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </>
      )}

      {/* SPARANDE PÅMINNELSE MODAL - Visas för ALLA inkomster */}
      {showSavingsReminder && justAddedIncome && activeSavingsGoals.length > 0 && (
        <>
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50" onClick={skipSavings} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-[#131315] rounded-2xl w-full max-w-sm mx-auto overflow-hidden shadow-xl">
              <div className="p-5">
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">💰</span>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-[#e4e2e4]">
                      Bra jobbat! 🎉
                    </h3>
                  </div>
                  <button onClick={skipSavings} className="text-gray-400 dark:text-[#bbcabf]">
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <div className="bg-emerald-50 dark:bg-emerald-950/20 rounded-xl p-3 mb-4 border border-emerald-200 dark:border-emerald-800/30">
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    Du har precis lagt till <span className="font-bold text-emerald-600 dark:text-[#4edea3]">{justAddedIncome.amount.toLocaleString()} {currency}</span> som <span className="font-bold">{justAddedIncome.categoryName}</span>!
                  </p>
                </div>

                <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">
                  Vill du spara en del av denna inkomst till ett sparmål?
                </p>

                {/* Välj sparmål */}
                <div className="mb-4">
                  <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                    Välj sparmål
                  </label>
                  <select
                    value={selectedSavingsGoal?.id || ''}
                    onChange={(e) => {
                      const goal = activeSavingsGoals.find(g => g.id === parseInt(e.target.value));
                      setSelectedSavingsGoal(goal);
                    }}
                    className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">Välj sparmål</option>
                    {activeSavingsGoals.map(goal => (
                      <option key={goal.id} value={goal.id}>
                        {goal.name} ({goal.currentAmount.toLocaleString()} / {goal.targetAmount.toLocaleString()} {currency})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Belopp att spara */}
                <div className="mb-5">
                  <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                    Belopp att spara ({currency})
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    value={savingsAmount}
                    onChange={(e) => setSavingsAmount(e.target.value)}
                    className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] text-xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    autoFocus
                  />
                  <div className="flex gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => setSavingsAmount(Math.round(justAddedIncome.amount * 0.05).toString())}
                      className="text-xs px-2 py-1 rounded-lg bg-gray-100 dark:bg-[#353437] text-gray-600 dark:text-[#bbcabf] hover:bg-gray-200"
                    >
                      5%
                    </button>
                    <button
                      type="button"
                      onClick={() => setSavingsAmount(Math.round(justAddedIncome.amount * 0.1).toString())}
                      className="text-xs px-2 py-1 rounded-lg bg-gray-100 dark:bg-[#353437] text-gray-600 dark:text-[#bbcabf] hover:bg-gray-200"
                    >
                      10%
                    </button>
                    <button
                      type="button"
                      onClick={() => setSavingsAmount(Math.round(justAddedIncome.amount * 0.2).toString())}
                      className="text-xs px-2 py-1 rounded-lg bg-gray-100 dark:bg-[#353437] text-gray-600 dark:text-[#bbcabf] hover:bg-gray-200"
                    >
                      20%
                    </button>
                    <button
                      type="button"
                      onClick={() => setSavingsAmount(Math.round(justAddedIncome.amount * 0.5).toString())}
                      className="text-xs px-2 py-1 rounded-lg bg-gray-100 dark:bg-[#353437] text-gray-600 dark:text-[#bbcabf] hover:bg-gray-200"
                    >
                      50%
                    </button>
                  </div>
                </div>

                {/* Knappar */}
                <div className="flex gap-3">
                  <button
                    onClick={skipSavings}
                    className="flex-1 py-2 rounded-xl font-medium bg-gray-100 text-gray-700 dark:bg-[#353437] dark:text-[#bbcabf] active:scale-95 transition-all"
                  >
                    Inte nu
                  </button>
                  <button
                    onClick={handleSaveToSavings}
                    disabled={!selectedSavingsGoal || !savingsAmount}
                    className={`flex-1 py-2 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 active:scale-95 ${
                      selectedSavingsGoal && savingsAmount
                        ? 'bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824]'
                        : 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">savings</span>
                    Spara
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
};