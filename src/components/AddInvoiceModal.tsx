import { useState, useEffect } from 'react';
import { useFinanceStore } from '../store/financeStore';

interface AddInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (invoice: any) => void;
}

export const AddInvoiceModal = ({ isOpen, onClose, onAdd }: AddInvoiceModalProps) => {
  const { currency } = useFinanceStore();
  
  const [formData, setFormData] = useState({
    name: '',
    amount: '',
    dueDate: new Date().toISOString().split('T')[0],
    category: '',
    invoiceNumber: '',
    isRecurring: false,
    recurringInterval: 'monthly' as 'monthly' | 'yearly' | 'quarterly',
    notes: ''
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Förhindra scrolling på body när modal är öppen
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.amount || !formData.dueDate) {
      alert('Fyll i alla obligatoriska fält');
      return;
    }

    setIsSubmitting(true);

    try {
      const newInvoice = {
        id: Date.now().toString(),
        name: formData.name,
        amount: parseFloat(formData.amount),
        dueDate: new Date(formData.dueDate),
        category: formData.category || 'Övrigt',
        invoiceNumber: formData.invoiceNumber || undefined,
        isPaid: false,
        isRecurring: formData.isRecurring,
        recurringInterval: formData.isRecurring ? formData.recurringInterval : undefined,
        notes: formData.notes || undefined,
        createdAt: new Date()
      };

      onAdd(newInvoice);
      
      setFormData({
        name: '',
        amount: '',
        dueDate: new Date().toISOString().split('T')[0],
        category: '',
        invoiceNumber: '',
        isRecurring: false,
        recurringInterval: 'monthly',
        notes: ''
      });
      
      onClose();
    } catch (error) {
      console.error('Error:', error);
      alert('Ett fel uppstod. Försök igen.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      amount: '',
      dueDate: new Date().toISOString().split('T')[0],
      category: '',
      invoiceNumber: '',
      isRecurring: false,
      recurringInterval: 'monthly',
      notes: ''
    });
    onClose();
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-50" onClick={resetForm} />
      <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
        <div className="bg-white dark:bg-[#131315] rounded-2xl w-full max-w-md mx-auto shadow-xl flex flex-col" style={{ maxHeight: '90vh' }}>
          
          {/* Header */}
          <div className="flex justify-between items-center p-5 pb-3 border-b border-gray-100 dark:border-[#353437]">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-[#e4e2e4]">
              Ny faktura
            </h3>
            <button onClick={resetForm} className="text-gray-400 dark:text-[#bbcabf]">
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          {/* Scrollbart innehåll */}
          <div className="overflow-y-auto p-5" style={{ flex: 1 }}>
            <div className="space-y-4">
              {/* Namn */}
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-1">
                  Namn *
                </label>
                <input
                  type="text"
                  placeholder="T.ex. Elräkning, Internet, Hyra..."
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                  autoFocus
                />
              </div>

              {/* Belopp och Datum */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-1">
                    Belopp ({currency}) *
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] text-xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-1">
                    Förfallodatum *
                  </label>
                  <input
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>
              </div>

              {/* Kategori och Fakturanummer */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-1">
                    Kategori
                  </label>
                  <input
                    type="text"
                    placeholder="T.ex. El, Internet..."
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-1">
                    Fakturanummer
                  </label>
                  <input
                    type="text"
                    placeholder="T.ex. INV-001"
                    value={formData.invoiceNumber}
                    onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                    className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Återkommande */}
              <div className="flex flex-wrap items-center justify-between gap-2 py-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isRecurring}
                    onChange={(e) => setFormData({ ...formData, isRecurring: e.target.checked })}
                    className="w-4 h-4 rounded border-gray-300 text-emerald-500 focus:ring-emerald-500"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    🔄 Återkommande faktura
                  </span>
                </label>
                
                {formData.isRecurring && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, recurringInterval: 'monthly' })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        formData.recurringInterval === 'monthly'
                          ? 'bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824]'
                          : 'bg-gray-100 dark:bg-[#353437] text-gray-700 dark:text-[#bbcabf]'
                      }`}
                    >
                      Månadsvis
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, recurringInterval: 'quarterly' })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        formData.recurringInterval === 'quarterly'
                          ? 'bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824]'
                          : 'bg-gray-100 dark:bg-[#353437] text-gray-700 dark:text-[#bbcabf]'
                      }`}
                    >
                      Kvartalsvis
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, recurringInterval: 'yearly' })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        formData.recurringInterval === 'yearly'
                          ? 'bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824]'
                          : 'bg-gray-100 dark:bg-[#353437] text-gray-700 dark:text-[#bbcabf]'
                      }`}
                    >
                      Årsvis
                    </button>
                  </div>
                )}
              </div>

              {/* Anteckning */}
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-[#bbcabf] mb-1">
                  Anteckning (valfritt)
                </label>
                <textarea
                  rows={2}
                  placeholder="Extra information..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-[#e4e2e4] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* KNAPPAR - ALLTID SYNLIGA LÄNGST NER */}
          <div className="p-5 pt-3 border-t border-gray-100 dark:border-[#353437] bg-white dark:bg-[#131315] rounded-b-2xl">
            <div className="flex gap-3">
              <button
                type="button"
                onClick={resetForm}
                className="flex-1 py-3 rounded-xl font-medium bg-gray-100 dark:bg-[#353437] text-gray-700 dark:text-[#bbcabf] active:scale-95 transition-all"
              >
                Avbryt
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitting}
                className={`flex-1 py-3 rounded-xl font-semibold transition-all active:scale-95 ${
                  isSubmitting
                    ? 'bg-gray-400 dark:bg-gray-600 cursor-not-allowed'
                    : 'bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824]'
                }`}
              >
                {isSubmitting ? 'Sparar...' : 'Lägg till faktura'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};