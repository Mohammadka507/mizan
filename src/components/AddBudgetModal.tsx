import { useState } from 'react';
import { useFinanceStore } from '../store/financeStore';

interface AddBudgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedMonth?: number;
  selectedYear?: number;
}

export const AddBudgetModal = ({ isOpen, onClose, selectedMonth: propMonth, selectedYear: propYear }: AddBudgetModalProps) => {
  const { categories, setBudget, addCategory, currency } = useFinanceStore();
  
  const [categoryId, setCategoryId] = useState<number>(0);
  const [amount, setAmount] = useState('');
  const [month, setMonth] = useState(propMonth !== undefined ? propMonth : new Date().getMonth());
  const [year, setYear] = useState(propYear !== undefined ? propYear : new Date().getFullYear());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  
  // State för att skapa ny kategori
  const [showNewCategoryForm, setShowNewCategoryForm] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryIcon, setNewCategoryIcon] = useState('📌');
  const [newCategoryColor, setNewCategoryColor] = useState('#10b981');

  if (!isOpen) return null;

  const expenseCategories = categories.filter(c => c.type === 'expense');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId || !amount) return;
    
    setIsSubmitting(true);
    
    try {
      const category = expenseCategories.find(c => c.id === categoryId);
      const categoryName = category?.name || 'Kategori';
      const amountValue = parseFloat(amount);
      
      await setBudget(categoryId, amountValue, month, year);
      
      setSuccessMessage(`Budget för ${categoryName}: ${amountValue.toLocaleString()} ${currency} för ${getMonthName(month)} ${year}`);
      setShowSuccess(true);
      
      setAmount('');
      setCategoryId(0);
      
      setTimeout(() => {
        setShowSuccess(false);
        onClose();
      }, 1500);
      
    } catch (error) {
      console.error('Error:', error);
      setSuccessMessage('Något gick fel. Försök igen.');
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateNewCategory = async () => {
    if (!newCategoryName.trim()) {
      alert('Ange ett namn på kategorin');
      return;
    }

  setIsSubmitting(true);
    
    try {
      await addCategory({
        name: newCategoryName,
        nameSv: newCategoryName,
        icon: newCategoryIcon,
        color: newCategoryColor,
        type: 'expense',
      });
      
      setSuccessMessage(`Kategorin "${newCategoryName}" har skapats!`);
      setShowSuccess(true);
      
      // Återställ formuläret
      setNewCategoryName('');
      setNewCategoryIcon('📌');
      setNewCategoryColor('#10b981');
      setShowNewCategoryForm(false);
      
      setTimeout(() => setShowSuccess(false), 1500);
    } catch (error) {
      console.error('Error creating category:', error);
      alert('Kunde inte skapa kategorin. Försök igen.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getMonthName = (monthIndex: number) => {
    const monthNames = ['Januari', 'Februari', 'Mars', 'April', 'Maj', 'Juni', 'Juli', 'Augusti', 'September', 'Oktober', 'November', 'December'];
    return monthNames[monthIndex];
  };

  const monthNames = [
    'Januari', 'Februari', 'Mars', 'April', 'Maj', 'Juni',
    'Juli', 'Augusti', 'September', 'Oktober', 'November', 'December'
  ];

  const commonIcons = ['🏠', '🍔', '🚗', '🎬', '🛍️', '💪', '📚', '🐶', '☕', '🍕', '✈️', '🎮', '📱', '💡', '🧹', '🎁'];
  const commonColors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7D794', '#F8A5C2', '#63CDDA'];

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
      <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-[#131315] rounded-t-2xl p-6 z-50 animate-slide-up border-t border-gray-200 dark:border-[#353437] max-h-[85vh] overflow-y-auto">
        
        <div className="flex justify-between items-center mb-5">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-[#e4e2e4]">
            {showNewCategoryForm ? 'Skapa ny kategori' : 'Lägg till budget'}
          </h3>
          <button onClick={() => {
            setShowNewCategoryForm(false);
            onClose();
          }} className="text-gray-400 dark:text-[#bbcabf]">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {!showNewCategoryForm ? (
          // EXISTERANDE BUDGET FORMULÄR
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Kategori med knapp för att skapa ny */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf]">
                  Välj kategori
                </label>
                <button
                  type="button"
                  onClick={() => setShowNewCategoryForm(true)}
                  className="text-xs text-emerald-600 dark:text-[#4edea3] flex items-center gap-1 hover:underline"
                >
                  <span className="material-symbols-outlined text-[14px]">add</span>
                  Skapa ny kategori
                </button>
              </div>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(parseInt(e.target.value))}
                className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
                disabled={isSubmitting}
              >
                <option value={0}>-- Välj kategori --</option>
                {expenseCategories.map(cat => (
                  <option key={cat.id} value={cat.id}>
                    {cat.icon} {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Budgetbelopp */}
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                Budgetbelopp ({currency})
              </label>
              <input
                type="number"
                placeholder="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full p-4 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] text-2xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500 placeholder:text-gray-400 dark:placeholder:text-[#bbcabf]/50"
                required
                autoFocus
                disabled={isSubmitting}
              />
            </div>

            {/* Månad och År */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                  Månad
                </label>
                <select
                  value={month}
                  onChange={(e) => setMonth(parseInt(e.target.value))}
                  className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  disabled={isSubmitting}
                >
                  {monthNames.map((name, idx) => (
                    <option key={idx} value={idx}>{name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                  År
                </label>
                <select
                  value={year}
                  onChange={(e) => setYear(parseInt(e.target.value))}
                  className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  disabled={isSubmitting}
                >
                  {[2024, 2025, 2026, 2027].map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || categoryId === 0}
              className={`w-full py-3.5 rounded-xl font-semibold transition-all active:scale-[0.98] flex items-center justify-center gap-2 ${
                isSubmitting || categoryId === 0
                  ? 'bg-gray-400 dark:bg-gray-600 cursor-not-allowed'
                  : 'bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824]'
              }`}
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Bearbetar...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">check_circle</span>
                  Lägg till budget
                </>
              )}
            </button>
          </form>
        ) : (
          // NY KATEGORI FORMULÄR
          <div className="space-y-5">
            <p className="text-sm text-gray-500 dark:text-[#bbcabf] mb-4">
              Skapa en ny kategori för din budget
            </p>

            {/* Kategorinamn */}
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                Kategorinamn
              </label>
              <input
                type="text"
                placeholder="T.ex. Kaffe, Hundmat, Gym..."
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                autoFocus
              />
            </div>

            {/* Ikon */}
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                Välj ikon
              </label>
              <div className="grid grid-cols-8 gap-2 mb-2">
                {commonIcons.map(icon => (
                  <button
                    key={icon}
                    type="button"
                    onClick={() => setNewCategoryIcon(icon)}
                    className={`text-2xl p-2 rounded-xl transition-all ${
                      newCategoryIcon === icon 
                        ? 'bg-emerald-100 dark:bg-emerald-900/30 ring-2 ring-emerald-500' 
                        : 'bg-gray-100 dark:bg-[#353437]/50 hover:bg-gray-200 dark:hover:bg-[#353437]'
                    }`}
                  >
                    {icon}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500">Eller skriv egen:</span>
                <input
                  type="text"
                  placeholder="😊"
                  value={newCategoryIcon}
                  onChange={(e) => setNewCategoryIcon(e.target.value)}
                  className="w-16 p-2 text-center rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  maxLength={2}
                />
              </div>
            </div>

            {/* Färg */}
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                Välj färg
              </label>
              <div className="flex flex-wrap gap-2 mb-2">
                {commonColors.map(color => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setNewCategoryColor(color)}
                    className={`w-8 h-8 rounded-full transition-all ${
                      newCategoryColor === color ? 'ring-2 ring-offset-2 ring-emerald-500' : ''
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
              <input
                type="color"
                value={newCategoryColor}
                onChange={(e) => setNewCategoryColor(e.target.value)}
                className="w-full h-10 rounded-xl cursor-pointer"
              />
            </div>

            {/* Knappar */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowNewCategoryForm(false)}
                className="flex-1 py-3 rounded-xl font-medium bg-gray-100 text-gray-700 dark:bg-[#353437] dark:text-[#bbcabf] hover:bg-gray-200 dark:hover:bg-[#353437]/80 transition-all"
              >
                Tillbaka
              </button>
              <button
                onClick={handleCreateNewCategory}
                disabled={isSubmitting || !newCategoryName.trim()}
                className={`flex-1 py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 ${
                  isSubmitting || !newCategoryName.trim()
                    ? 'bg-gray-400 dark:bg-gray-600 cursor-not-allowed'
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
                    <span className="material-symbols-outlined text-[18px]">add</span>
                    Skapa kategori
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};