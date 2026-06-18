import { useState } from 'react';
import { useFinanceStore } from '../store/financeStore';
import { exportToCSV, exportToExcel, exportToPDF } from '../utils/exportUtils';
import { supabase } from '../lib/supabase';

export const Settings = () => {
  const { 
    darkMode, 
    toggleDarkMode, 
    currency, 
    setCurrency, 
    transactions, 
    categories,
    loadData,
    addCategory,
    deleteCategory,
    updateCategory
  } = useFinanceStore();
  
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showAddIncomeCategory, setShowAddIncomeCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryIcon, setNewCategoryIcon] = useState('💼');
  const [newCategoryColor, setNewCategoryColor] = useState('#A8E6CF');
  const [editingCategory, setEditingCategory] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const currencies = [
    { code: 'SEK', name: 'Swedish Krona', symbol: 'kr' },
    { code: 'USD', name: 'US Dollar', symbol: '$' },
    { code: 'EUR', name: 'Euro', symbol: '€' },
    { code: 'NOK', name: 'Norwegian Krone', symbol: 'kr' },
    { code: 'DKK', name: 'Danish Krone', symbol: 'kr' },
    { code: 'GBP', name: 'British Pound', symbol: '£' },
  ];

  const commonIcons = ['💼', '💰', '💵', '💶', '💷', '📈', '🏦', '🎁', '🏆', '⭐', '🔥', '🌟', '💎', '🪙', '📊', '📉'];
  const commonColors = ['#A8E6CF', '#FFD3B6', '#FFAAA5', '#C7CEE6', '#B5EAD7', '#FFB7B2', '#E2F0CB', '#FFDAC1', '#B5F2E8', '#FF9AA2'];

  const incomeCategories = categories.filter(c => c.type === 'income');

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.reload();
  };

  const handleExport = (format: string) => {
    if (transactions.length === 0) {
      alert('Inga transaktioner att exportera');
      return;
    }
    
    switch (format) {
      case 'csv':
        exportToCSV(transactions, categories);
        break;
      case 'excel':
        exportToExcel(transactions, categories);
        break;
      case 'pdf':
        exportToPDF(transactions, categories);
        break;
    }
    setShowExportMenu(false);
  };

  const handleAddIncomeCategory = async () => {
    if (!newCategoryName.trim()) {
      alert('Ange ett namn på kategorin');
      return;
    }

    setIsSubmitting(true);
    
    try {
      await addCategory({
        name: newCategoryName,
        icon: newCategoryIcon,
        color: newCategoryColor,
        type: 'income',
      });

      setSuccessMessage(`✨ Kategorin "${newCategoryName}" har skapats!`);
      setShowSuccess(true);
      
      setNewCategoryName('');
      setNewCategoryIcon('💼');
      setNewCategoryColor('#A8E6CF');
      setShowAddIncomeCategory(false);
      
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (error) {
      console.error('Error creating category:', error);
      alert('Kunde inte skapa kategorin. Försök igen.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCategory = async (category: any) => {
    if (category.isDefault) {
      alert('Du kan inte ta bort standardkategorier som "Lön".');
      return;
    }
    
    if (confirm(`Är du säker på att du vill ta bort "${category.name}"?`)) {
      try {
        await deleteCategory(category.id!);
        setSuccessMessage(`Kategorin "${category.name}" har tagits bort`);
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 2000);
      } catch (error) {
        alert('Kunde inte ta bort kategorin. Den används kanske i transaktioner?');
      }
    }
  };

  const handleUpdateCategory = async () => {
    if (!editingCategory || !editingCategory.name.trim()) return;
    
    setIsSubmitting(true);
    
    try {
      await updateCategory(editingCategory.id, {
        name: editingCategory.name,
        icon: editingCategory.icon,
        color: editingCategory.color,
      });
      
      setSuccessMessage(`✨ Kategorin "${editingCategory.name}" har uppdaterats!`);
      setShowSuccess(true);
      setEditingCategory(null);
      
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (error) {
      console.error('Error updating category:', error);
      alert('Kunde inte uppdatera kategorin.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalTransactions = transactions.length;
  const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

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

      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-[#e4e2e4]">
          Inställningar
        </h2>
      </div>

      {/* ===== INKOMSTKATEGORIER ===== */}
      <div className="bg-white dark:bg-[#131315] rounded-xl overflow-hidden border border-gray-200 dark:border-[#353437]">
        <div className="p-4 border-b border-gray-100 dark:border-[#353437]">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-base font-semibold text-gray-900 dark:text-[#e4e2e4]">
                💰 Inkomstkategorier
              </h3>
              <p className="text-xs text-gray-500 dark:text-[#bbcabf] mt-0.5">
                Lägg till egna inkomstkällor som Foodora, Wolt, Skatt, etc.
              </p>
            </div>
            <button
              onClick={() => setShowAddIncomeCategory(true)}
              className="bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824] px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              Ny
            </button>
          </div>
        </div>
        
        <div className="p-3 space-y-2">
          {incomeCategories.length === 0 ? (
            <p className="text-center text-gray-500 dark:text-[#bbcabf] py-4 text-sm">
              Inga inkomstkategorier än. Lägg till din första!
            </p>
          ) : (
            incomeCategories.map(cat => (
              <div key={cat.id} className="flex items-center justify-between p-2 rounded-xl bg-gray-50 dark:bg-[#353437]/30">
                {editingCategory?.id === cat.id ? (
                  <div className="flex-1 flex items-center gap-2">
                    <input
                      type="text"
                      value={editingCategory.name}
                      onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                      className="flex-1 p-2 rounded-lg bg-white dark:bg-[#353437] border border-gray-200 dark:border-[#353437] text-sm"
                      autoFocus
                    />
                    <input
                      type="text"
                      value={editingCategory.icon}
                      onChange={(e) => setEditingCategory({ ...editingCategory, icon: e.target.value })}
                      className="w-12 p-2 text-center rounded-lg bg-white dark:bg-[#353437] border border-gray-200 dark:border-[#353437] text-sm"
                      maxLength={2}
                    />
                    <input
                      type="color"
                      value={editingCategory.color}
                      onChange={(e) => setEditingCategory({ ...editingCategory, color: e.target.value })}
                      className="w-8 h-8 rounded-lg cursor-pointer"
                    />
                    <button
                      onClick={handleUpdateCategory}
                      className="p-1.5 rounded-lg bg-emerald-500 text-white"
                    >
                      <span className="material-symbols-outlined text-[16px]">check</span>
                    </button>
                    <button
                      onClick={() => setEditingCategory(null)}
                      className="p-1.5 rounded-lg bg-gray-300 dark:bg-gray-600"
                    >
                      <span className="material-symbols-outlined text-[16px]">close</span>
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-8 h-8 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: `${cat.color}20` }}
                      >
                        <span className="text-base">{cat.icon}</span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-[#e4e2e4]">{cat.name}</p>
                        {cat.isDefault && (
                          <span className="text-xs text-gray-400">Standard</span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      {!cat.isDefault && (
                        <>
                          <button
                            onClick={() => setEditingCategory(cat)}
                            className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-200 dark:hover:bg-[#353437] transition-colors"
                          >
                            <span className="material-symbols-outlined text-[16px]">edit</span>
                          </button>
                          <button
                            onClick={() => handleDeleteCategory(cat)}
                            className="p-1.5 rounded-lg text-gray-500 hover:bg-red-100 dark:hover:bg-red-950/20 hover:text-red-500 transition-colors"
                          >
                            <span className="material-symbols-outlined text-[16px]">delete</span>
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* ===== NY KATEGORI MODAL ===== */}
      {showAddIncomeCategory && (
        <>
          <div className="fixed inset-0 bg-black/50 z-50" onClick={() => setShowAddIncomeCategory(false)} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-[#131315] rounded-2xl w-full max-w-sm mx-auto overflow-hidden shadow-xl">
              <div className="p-5">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-[#e4e2e4]">
                    Ny inkomstkategori
                  </h3>
                  <button onClick={() => setShowAddIncomeCategory(false)} className="text-gray-400 dark:text-[#bbcabf]">
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-2">
                      Namn på kategorin
                    </label>
                    <input
                      type="text"
                      placeholder="T.ex. Foodora, Wolt, Skatt, Bonus..."
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      autoFocus
                    />
                  </div>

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
                          className={`text-xl p-2 rounded-lg transition-all ${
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
                      <span className="text-xs text-gray-500">Eller skriv egen:</span>
                      <input
                        type="text"
                        placeholder="💰"
                        value={newCategoryIcon}
                        onChange={(e) => setNewCategoryIcon(e.target.value)}
                        className="w-16 p-2 text-center rounded-lg bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        maxLength={2}
                      />
                    </div>
                  </div>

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
                      className="w-full h-10 rounded-lg cursor-pointer"
                    />
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => setShowAddIncomeCategory(false)}
                      className="flex-1 py-2 rounded-xl font-medium bg-gray-100 text-gray-700 dark:bg-[#353437] dark:text-[#bbcabf] active:scale-95 transition-all"
                    >
                      Avbryt
                    </button>
                    <button
                      onClick={handleAddIncomeCategory}
                      disabled={isSubmitting || !newCategoryName.trim()}
                      className={`flex-1 py-2 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 active:scale-95 ${
                        !isSubmitting && newCategoryName.trim()
                          ? 'bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824]'
                          : 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]">add</span>
                      Skapa kategori
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ⭐ SPRÅKSEKTIONEN ÄR HELT BORTTAGEN ⭐ */}

      {/* Dark Mode Toggle */}
      <div className="bg-white dark:bg-[#131315] rounded-xl overflow-hidden border border-gray-200 dark:border-[#353437]">
        <div className="p-4 border-b border-gray-100 dark:border-[#353437]">
          <h3 className="text-base font-semibold text-gray-900 dark:text-[#e4e2e4]">
            Mörkt läge
          </h3>
        </div>
        <div className="p-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-gray-500 dark:text-[#bbcabf]">
                {darkMode ? 'dark_mode' : 'light_mode'}
              </span>
              <span className="text-gray-900 dark:text-[#e4e2e4]">
                {darkMode ? 'Mörkt läge' : 'Ljust läge'}
              </span>
            </div>
            <button
              onClick={toggleDarkMode}
              className={`relative w-12 h-6 rounded-full transition-all duration-300 ${
                darkMode ? 'bg-emerald-600 dark:bg-[#4edea3]' : 'bg-gray-300 dark:bg-[#353437]'
              }`}
            >
              <div 
                className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-md transition-all duration-300 ${
                  darkMode ? 'right-0.5' : 'left-0.5'
                }`} 
              />
            </button>
          </div>
        </div>
      </div>

      {/* Currency */}
      <div className="bg-white dark:bg-[#131315] rounded-xl overflow-hidden border border-gray-200 dark:border-[#353437]">
        <div className="p-4 border-b border-gray-100 dark:border-[#353437]">
          <h3 className="text-base font-semibold text-gray-900 dark:text-[#e4e2e4]">
            Valuta
          </h3>
        </div>
        <div className="p-4">
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/30 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {currencies.map(c => (
              <option key={c.code} value={c.code}>{c.symbol} - {c.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Data Export */}
      <div className="bg-white dark:bg-[#131315] rounded-xl overflow-hidden border border-gray-200 dark:border-[#353437]">
        <div className="p-4 border-b border-gray-100 dark:border-[#353437]">
          <h3 className="text-base font-semibold text-gray-900 dark:text-[#e4e2e4]">
            Exportera data
          </h3>
        </div>
        <div className="p-4">
          <div className="grid grid-cols-3 gap-2 mb-4">
            <div className="text-center p-2 rounded-xl bg-gray-100 dark:bg-[#353437]/30">
              <p className="text-xl font-bold text-gray-900 dark:text-[#e4e2e4]">
                {totalTransactions}
              </p>
              <p className="text-xs text-gray-500 dark:text-[#bbcabf]">
                Transaktioner
              </p>
            </div>
            <div className="text-center p-2 rounded-xl bg-emerald-50 dark:bg-[#4edea3]/10">
              <p className="text-xl font-bold text-emerald-600 dark:text-[#4edea3]">
                +{totalIncome.toLocaleString()}
              </p>
              <p className="text-xs text-gray-500 dark:text-[#bbcabf]">
                Inkomster
              </p>
            </div>
            <div className="text-center p-2 rounded-xl bg-red-50 dark:bg-[#fc7c78]/10">
              <p className="text-xl font-bold text-red-500 dark:text-[#ffb4ab]">
                -{totalExpenses.toLocaleString()}
              </p>
              <p className="text-xs text-gray-500 dark:text-[#bbcabf]">
                Utgifter
              </p>
            </div>
          </div>

          <div className="relative">
            <button
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="w-full bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824] py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2 text-sm"
            >
              <span className="material-symbols-outlined text-[18px]">file_download</span>
              Exportera data
            </button>
            
            {showExportMenu && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setShowExportMenu(false)} />
                <div className="absolute bottom-full left-0 right-0 mb-2 bg-white dark:bg-[#131315] rounded-xl shadow-xl border border-gray-200 dark:border-[#353437] overflow-hidden z-40">
                  <button
                    onClick={() => handleExport('csv')}
                    className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-[#353437]/30 flex items-center gap-3 transition-colors text-sm"
                  >
                    <span className="material-symbols-outlined text-gray-500 dark:text-[#bbcabf] text-[18px]">description</span>
                    <span>Exportera som CSV</span>
                  </button>
                  <button
                    onClick={() => handleExport('excel')}
                    className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-[#353437]/30 flex items-center gap-3 border-t border-gray-100 dark:border-[#353437] transition-colors text-sm"
                  >
                    <span className="material-symbols-outlined text-gray-500 dark:text-[#bbcabf] text-[18px]">table_chart</span>
                    <span>Exportera som Excel</span>
                  </button>
                  <button
                    onClick={() => handleExport('pdf')}
                    className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-[#353437]/30 flex items-center gap-3 border-t border-gray-100 dark:border-[#353437] transition-colors text-sm"
                  >
                    <span className="material-symbols-outlined text-gray-500 dark:text-[#bbcabf] text-[18px]">picture_as_pdf</span>
                    <span>Exportera som PDF</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* LOGGA UT KNAPP */}
      <button
        onClick={handleLogout}
        className="w-full py-3 rounded-xl font-semibold bg-red-500 text-white active:scale-95 transition-all hover:bg-red-600"
      >
        Logga ut
      </button>

      {/* About */}
      <div className="bg-white dark:bg-[#131315] rounded-xl p-4 text-center border border-gray-200 dark:border-[#353437]">
        <p className="text-base font-semibold text-emerald-700 dark:text-[#4edea3]">Mizan</p>
        <p className="text-xs text-gray-500 dark:text-[#bbcabf] mt-1">Version 3.0.0</p>
        <p className="text-xs text-gray-500 dark:text-[#bbcabf] mt-2">Personal Finance Manager</p>
        <p className="text-xs text-gray-400 dark:text-[#bbcabf]/70">© 2024 Mizan</p>
      </div>
    </div>
  );
};