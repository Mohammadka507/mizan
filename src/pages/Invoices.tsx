import { useState } from 'react';
import { useFinanceStore } from '../store/financeStore';
import { AddInvoiceModal } from '../components/AddInvoiceModal';

interface Invoice {
  id?: number;
  name: string;
  amount: number;
  dueDate: Date;
  category: string;
  invoiceNumber?: string;
  isPaid: boolean;
  paidDate?: Date;
  isRecurring: boolean;
  recurringInterval?: 'monthly' | 'yearly' | 'quarterly';
  notes?: string;
  createdAt: Date;
}

export const Invoices = () => {
  const { invoices, addInvoice, updateInvoice, deleteInvoice, addTransaction, categories, currency } = useFinanceStore();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState<Invoice | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [filter, setFilter] = useState<'all' | 'paid' | 'unpaid'>('unpaid');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Form state för redigering
  const [editForm, setEditForm] = useState({
    name: '',
    amount: '',
    dueDate: '',
    category: '',
    invoiceNumber: '',
    isRecurring: false,
    recurringInterval: 'monthly' as 'monthly' | 'yearly' | 'quarterly',
    notes: ''
  });

  // FIXAD: Hitta "Faktura" kategori - returnerar alltid number
  const getInvoiceCategoryId = (): number => {
    const invoiceCat = categories.find(c => 
      c.name === 'Faktura' || 
      c.name === 'Fakturor' || 
      c.name === 'Räkningar'
    );
    
    if (invoiceCat && invoiceCat.id) {
      return invoiceCat.id;
    }
    
    const expenseCat = categories.find(c => c.type === 'expense');
    if (expenseCat && expenseCat.id) {
      return expenseCat.id;
    }
    
    return 1; // Default fallback
  };

  // Kontrollera om en faktura kan betalas
  const canPayInvoice = (invoice: Invoice): { canPay: boolean; reason?: string } => {
    if (invoice.isPaid) {
      return { canPay: false, reason: 'Redan betald' };
    }
    
    const today = new Date();
    const dueDate = new Date(invoice.dueDate);
    const daysUntilDue = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    if (invoice.isRecurring && invoice.recurringInterval && invoice.paidDate) {
      const lastPaidDate = new Date(invoice.paidDate);
      const nextAllowedDate = new Date(lastPaidDate);
      
      if (invoice.recurringInterval === 'monthly') {
        nextAllowedDate.setMonth(nextAllowedDate.getMonth() + 1);
        nextAllowedDate.setDate(nextAllowedDate.getDate() - 7);
      } else if (invoice.recurringInterval === 'quarterly') {
        nextAllowedDate.setMonth(nextAllowedDate.getMonth() + 3);
        nextAllowedDate.setDate(nextAllowedDate.getDate() - 14);
      } else if (invoice.recurringInterval === 'yearly') {
        nextAllowedDate.setFullYear(nextAllowedDate.getFullYear() + 1);
        nextAllowedDate.setDate(nextAllowedDate.getDate() - 30);
      }
      
      if (today < nextAllowedDate) {
        const daysUntilAllowed = Math.ceil((nextAllowedDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        return { canPay: false, reason: `Kan betalas om ${daysUntilAllowed} dagar` };
      }
    }
    
    const canPay = daysUntilDue <= 7 || daysUntilDue < 0;
    
    if (!canPay && daysUntilDue > 7) {
      return { canPay: false, reason: `Kan betalas tidigast ${daysUntilDue - 7} dagar före förfall` };
    }
    
    return { canPay: true };
  };

  // Lägg till ny faktura
  const handleAddInvoice = async (newInvoice: any) => {
    try {
      await addInvoice({
        name: newInvoice.name,
        amount: newInvoice.amount,
        dueDate: newInvoice.dueDate,
        category: newInvoice.category || 'Övrigt',
        invoiceNumber: newInvoice.invoiceNumber || undefined,
        isPaid: false,
        paidDate: undefined,
        isRecurring: newInvoice.isRecurring,
        recurringInterval: newInvoice.isRecurring ? newInvoice.recurringInterval : undefined,
        notes: newInvoice.notes || undefined
      });

      setSuccessMessage(`✅ "${newInvoice.name}" har lagts till!`);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (error) {
      console.error('Error:', error);
      alert('Ett fel uppstod. Försök igen.');
    }
  };

  // FIXAD: Betala faktura - categoryId är nu number
  const handlePayInvoice = async (invoice: Invoice) => {
    if (invoice.id == null) {
      alert('Kunde inte hitta fakturans ID');
      return;
    }

    const { canPay, reason } = canPayInvoice(invoice);
    
    if (!canPay) {
      setSuccessMessage(`⚠️ ${reason || 'Kan inte betala denna faktura än'}`);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
      return;
    }

    setIsSubmitting(true);

    try {
      const categoryId = getInvoiceCategoryId(); // Nu returnerar den number
      
      await addTransaction({
        amount: invoice.amount,
        type: 'expense',
        categoryId: categoryId, // Nu number
        date: new Date(),
        note: `📄 ${invoice.name}${invoice.invoiceNumber ? ` (${invoice.invoiceNumber})` : ''}`,
        isRecurring: false,
      });

      const now = new Date();
      await updateInvoice(invoice.id, { isPaid: true, paidDate: now });

      if (invoice.isRecurring && invoice.recurringInterval) {
        const nextDueDate = new Date(invoice.dueDate);
        if (invoice.recurringInterval === 'monthly') {
          nextDueDate.setMonth(nextDueDate.getMonth() + 1);
        } else if (invoice.recurringInterval === 'yearly') {
          nextDueDate.setFullYear(nextDueDate.getFullYear() + 1);
        } else if (invoice.recurringInterval === 'quarterly') {
          nextDueDate.setMonth(nextDueDate.getMonth() + 3);
        }

        await addInvoice({
          name: invoice.name,
          amount: invoice.amount,
          dueDate: nextDueDate,
          category: invoice.category,
          invoiceNumber: invoice.invoiceNumber,
          isPaid: false,
          paidDate: undefined,
          isRecurring: true,
          recurringInterval: invoice.recurringInterval,
          notes: invoice.notes
        });
        
        setSuccessMessage(`✨ "${invoice.name}" är betald! Ny faktura skapad för ${nextDueDate.toLocaleDateString()}`);
      } else {
        setSuccessMessage(`✨ "${invoice.name}" är betald!`);
      }
      
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error('Error:', error);
      alert('Ett fel uppstod. Försök igen.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Redigera faktura
  const openEditModal = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setEditForm({
      name: invoice.name,
      amount: invoice.amount.toString(),
      dueDate: new Date(invoice.dueDate).toISOString().split('T')[0],
      category: invoice.category,
      invoiceNumber: invoice.invoiceNumber || '',
      isRecurring: invoice.isRecurring,
      recurringInterval: invoice.recurringInterval || 'monthly',
      notes: invoice.notes || ''
    });
    setShowEditModal(true);
  };

  const handleEditInvoice = async () => {
    if (!selectedInvoice) return;
    if (selectedInvoice.id == null) {
      alert('Kunde inte hitta fakturans ID');
      return;
    }
    
    if (!editForm.name || !editForm.amount || !editForm.dueDate) {
      alert('Fyll i alla obligatoriska fält');
      return;
    }

    setIsSubmitting(true);

    try {
      await updateInvoice(selectedInvoice.id, {
        name: editForm.name,
        amount: parseFloat(editForm.amount),
        dueDate: new Date(editForm.dueDate),
        category: editForm.category || 'Övrigt',
        invoiceNumber: editForm.invoiceNumber || undefined,
        isRecurring: editForm.isRecurring,
        recurringInterval: editForm.isRecurring ? editForm.recurringInterval : undefined,
        notes: editForm.notes || undefined
      });
      
      setSuccessMessage(`✨ "${editForm.name}" har uppdaterats!`);
      setShowSuccess(true);
      setShowEditModal(false);
      setSelectedInvoice(null);
      
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (error) {
      console.error('Error:', error);
      alert('Ett fel uppstod. Försök igen.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Radera faktura
  const openDeleteModal = (invoice: Invoice) => {
    setShowDeleteModal(invoice);
  };

  const handleDeleteInvoice = async () => {
    if (!showDeleteModal) return;
    if (showDeleteModal.id == null) {
      alert('Kunde inte hitta fakturans ID');
      return;
    }

    setIsSubmitting(true);

    try {
      await deleteInvoice(showDeleteModal.id);
      
      setSuccessMessage(`🗑️ "${showDeleteModal.name}" har tagits bort!`);
      setShowSuccess(true);
      setShowDeleteModal(null);
      
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (error) {
      console.error('Error:', error);
      alert('Ett fel uppstod. Försök igen.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getDaysUntilDue = (dueDate: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getStatusColor = (days: number, isPaid: boolean) => {
    if (isPaid) return 'text-green-600 bg-green-50 dark:bg-green-950/20';
    if (days < 0) return 'text-red-600 bg-red-50 dark:bg-red-950/20';
    if (days === 0) return 'text-orange-600 bg-orange-50 dark:bg-orange-950/20';
    if (days <= 3) return 'text-yellow-600 bg-yellow-50 dark:bg-yellow-950/20';
    return 'text-gray-600 bg-gray-50 dark:bg-gray-800';
  };

  const getStatusText = (days: number, isPaid: boolean) => {
    if (isPaid) return 'Betald';
    if (days < 0) return `${Math.abs(days)} dagar försenad`;
    if (days === 0) return 'Förfaller idag!';
    if (days === 1) return 'Förfaller imorgon';
    return `${days} dagar kvar`;
  };

  const filteredInvoices = invoices.filter(invoice => {
    if (filter === 'paid' && !invoice.isPaid) return false;
    if (filter === 'unpaid' && invoice.isPaid) return false;
    if (categoryFilter !== 'all' && invoice.category !== categoryFilter) return false;
    return true;
  });

  const uniqueCategories = ['all', ...new Set(invoices.map(i => i.category))];
  const totalUnpaid = invoices.filter(i => !i.isPaid).reduce((sum, i) => sum + i.amount, 0);
  const overdueCount = invoices.filter(i => !i.isPaid && new Date(i.dueDate) < new Date()).length;

  const SuccessToast = () => (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] animate-slide-down">
      <div className="bg-emerald-500 text-white px-5 py-3 rounded-2xl shadow-lg flex items-center gap-3">
        <span className="material-symbols-outlined">check_circle</span>
        <span className="text-sm font-medium">{successMessage}</span>
      </div>
    </div>
  );

  return (
    <div className="space-y-5 pb-24">
      {showSuccess && <SuccessToast />}

      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-[#e4e2e4]">
          📄 Fakturor
        </h2>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-1 active:scale-95 transition-transform"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Ny
        </button>
      </div>

      {/* Add Invoice Modal */}
      <AddInvoiceModal 
        isOpen={showAddModal} 
        onClose={() => setShowAddModal(false)}
        onAdd={handleAddInvoice}
      />

      {/* Statistik kort */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white dark:bg-[#131315] rounded-xl p-3 border border-gray-200 dark:border-[#353437]">
          <p className="text-xs text-gray-500">Obetalda fakturor</p>
          <p className="text-2xl font-bold text-red-600">{totalUnpaid.toLocaleString()} {currency}</p>
          <p className="text-xs text-gray-400">{overdueCount} försenade</p>
        </div>
        <div className="bg-white dark:bg-[#131315] rounded-xl p-3 border border-gray-200 dark:border-[#353437]">
          <p className="text-xs text-gray-500">Totalt fakturor</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{invoices.length}</p>
          <p className="text-xs text-gray-400">{invoices.filter(i => i.isPaid).length} betalda</p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        <button
          onClick={() => setFilter('unpaid')}
          className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap ${
            filter === 'unpaid' ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-700 dark:bg-[#353437] dark:text-[#bbcabf]'
          }`}
        >
          Obetalda
        </button>
        <button
          onClick={() => setFilter('paid')}
          className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap ${
            filter === 'paid' ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-700 dark:bg-[#353437] dark:text-[#bbcabf]'
          }`}
        >
          Betalda
        </button>
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap ${
            filter === 'all' ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-700 dark:bg-[#353437] dark:text-[#bbcabf]'
          }`}
        >
          Alla
        </button>
        
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-1.5 rounded-full text-sm font-medium bg-gray-100 text-gray-700 dark:bg-[#353437] dark:text-[#bbcabf] border-none"
        >
          <option value="all">Alla kategorier</option>
          {uniqueCategories.filter(c => c !== 'all').map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      {/* Fakturalista */}
      <div className="space-y-3">
        {filteredInvoices.length === 0 ? (
          <div className="bg-white dark:bg-[#131315] rounded-xl p-8 text-center border border-gray-200 dark:border-[#353437]">
            <span className="material-symbols-outlined text-4xl text-gray-400">receipt</span>
            <p className="text-gray-500 mt-2">Inga fakturor</p>
            <p className="text-xs text-gray-400">Klicka på "+ Ny" för att lägga till</p>
          </div>
        ) : (
          filteredInvoices.map(invoice => {
            const daysUntil = getDaysUntilDue(invoice.dueDate);
            const isOverdue = daysUntil < 0;
            const { canPay, reason } = canPayInvoice(invoice);
            const isPaid = invoice.isPaid;
            
            return (
              <div 
                key={invoice.id}
                className={`bg-white dark:bg-[#131315] rounded-xl p-4 border ${
                  !isPaid && isOverdue
                    ? 'border-red-300 dark:border-red-800 bg-red-50/50 dark:bg-red-950/10'
                    : !isPaid && daysUntil <= 3
                    ? 'border-yellow-300 dark:border-yellow-800 bg-yellow-50/50 dark:bg-yellow-950/10'
                    : 'border-gray-200 dark:border-[#353437]'
                }`}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-gray-900 dark:text-white">{invoice.name}</h3>
                      {invoice.isRecurring && (
                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                          🔄 Återkommande ({invoice.recurringInterval === 'monthly' ? 'månadsvis' : invoice.recurringInterval === 'yearly' ? 'årsvis' : 'kvartalsvis'})
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {invoice.category} • Förfaller: {new Date(invoice.dueDate).toLocaleDateString()}
                      {invoice.invoiceNumber && ` • Nr: ${invoice.invoiceNumber}`}
                    </p>
                    <p className={`text-xs font-medium mt-1 inline-block px-2 py-0.5 rounded-full ${getStatusColor(daysUntil, isPaid)}`}>
                      {getStatusText(daysUntil, isPaid)}
                    </p>
                    {!canPay && !isPaid && reason && (
                      <p className="text-xs text-gray-400 mt-1">
                        🔒 {reason}
                      </p>
                    )}
                    {invoice.notes && (
                      <p className="text-xs text-gray-400 mt-2">{invoice.notes}</p>
                    )}
                    {isPaid && invoice.paidDate && (
                      <p className="text-xs text-green-600 mt-1">
                        Betald: {new Date(invoice.paidDate).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-gray-900 dark:text-white">
                      {invoice.amount.toLocaleString()} {currency}
                    </p>
                    <div className="flex gap-1 mt-2 justify-end">
                      {/* Redigera knapp (endast för obetalda) */}
                      {!isPaid && (
                        <button
                          onClick={() => openEditModal(invoice)}
                          className="p-1.5 rounded-lg bg-blue-100 text-blue-600 hover:bg-blue-200 transition-colors"
                          title="Redigera"
                        >
                          <span className="material-symbols-outlined text-[16px]">edit</span>
                        </button>
                      )}
                      
                      {/* Radera knapp */}
                      <button
                        onClick={() => openDeleteModal(invoice)}
                        className="p-1.5 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 transition-colors"
                        title="Radera"
                      >
                        <span className="material-symbols-outlined text-[16px]">delete</span>
                      </button>
                      
                      {/* Betala knapp (endast om inte betald och kan betalas) */}
                      {!isPaid && (
                        <button
                          onClick={() => handlePayInvoice(invoice)}
                          disabled={isSubmitting || !canPay}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                            canPay
                              ? 'bg-emerald-600 text-white active:scale-95'
                              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                          }`}
                          title={!canPay ? reason : 'Betala faktura'}
                        >
                          Betala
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

      {/* Radera bekräftelsemodal */}
      {showDeleteModal && (
        <>
          <div className="fixed inset-0 bg-black/50 z-50" onClick={() => setShowDeleteModal(null)} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-[#131315] rounded-2xl w-full max-w-sm mx-auto shadow-xl">
              <div className="p-5">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-red-600">Ta bort faktura</h3>
                  <button onClick={() => setShowDeleteModal(null)} className="text-gray-400">
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <div className="bg-red-50 dark:bg-red-950/20 rounded-xl p-3 mb-4 border border-red-200 dark:border-red-800/30">
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    Är du säker på att du vill ta bort <span className="font-bold">{showDeleteModal.name}</span>?
                  </p>
                  <p className="text-xs text-red-500 dark:text-red-400 mt-2">
                    ⚠️ Detta kan inte ångras! Alla betalningshistorik försvinner.
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setShowDeleteModal(null)}
                    className="flex-1 py-2 rounded-xl font-medium bg-gray-100 dark:bg-[#353437] text-gray-700 dark:text-[#bbcabf] active:scale-95 transition-all"
                  >
                    Avbryt
                  </button>
                  <button
                    onClick={handleDeleteInvoice}
                    disabled={isSubmitting}
                    className="flex-1 py-2 rounded-xl font-semibold bg-red-500 text-white active:scale-95 transition-all"
                  >
                    Ja, ta bort
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Redigera modal */}
      {showEditModal && selectedInvoice && (
        <>
          <div className="fixed inset-0 bg-black/50 z-50" onClick={() => setShowEditModal(false)} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-[#131315] rounded-2xl w-full max-w-sm mx-auto shadow-xl">
              <div className="p-5">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Redigera faktura</h3>
                  <button onClick={() => setShowEditModal(false)} className="text-gray-400">
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Namn *</label>
                    <input
                      type="text"
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Belopp ({currency}) *</label>
                    <input
                      type="number"
                      value={editForm.amount}
                      onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })}
                      className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-white text-xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Förfallodatum *</label>
                    <input
                      type="date"
                      value={editForm.dueDate}
                      onChange={(e) => setEditForm({ ...editForm, dueDate: e.target.value })}
                      className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Kategori</label>
                    <input
                      type="text"
                      value={editForm.category}
                      onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                      className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Fakturanummer</label>
                    <input
                      type="text"
                      value={editForm.invoiceNumber}
                      onChange={(e) => setEditForm({ ...editForm, invoiceNumber: e.target.value })}
                      className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  {/* Återkommande */}
                  <div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editForm.isRecurring}
                        onChange={(e) => setEditForm({ ...editForm, isRecurring: e.target.checked })}
                        className="w-4 h-4 rounded"
                      />
                      <span className="text-sm font-medium">🔄 Återkommande faktura</span>
                    </label>
                  </div>

                  {editForm.isRecurring && (
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Upprepning</label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setEditForm({ ...editForm, recurringInterval: 'monthly' })}
                          className={`flex-1 py-2 rounded-lg text-sm font-medium ${
                            editForm.recurringInterval === 'monthly' ? 'bg-emerald-600 text-white' : 'bg-gray-100'
                          }`}
                        >
                          Månadsvis
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditForm({ ...editForm, recurringInterval: 'quarterly' })}
                          className={`flex-1 py-2 rounded-lg text-sm font-medium ${
                            editForm.recurringInterval === 'quarterly' ? 'bg-emerald-600 text-white' : 'bg-gray-100'
                          }`}
                        >
                          Kvartalsvis
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditForm({ ...editForm, recurringInterval: 'yearly' })}
                          className={`flex-1 py-2 rounded-lg text-sm font-medium ${
                            editForm.recurringInterval === 'yearly' ? 'bg-emerald-600 text-white' : 'bg-gray-100'
                          }`}
                        >
                          Årsvis
                        </button>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Anteckning</label>
                    <textarea
                      rows={2}
                      value={editForm.notes}
                      onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                      className="w-full p-3 rounded-xl bg-gray-100 dark:bg-[#353437]/50 border border-gray-200 dark:border-[#353437] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => setShowEditModal(false)}
                      className="flex-1 py-2 rounded-xl font-medium bg-gray-100 dark:bg-[#353437] text-gray-700 dark:text-[#bbcabf]"
                    >
                      Avbryt
                    </button>
                    <button
                      onClick={handleEditInvoice}
                      disabled={isSubmitting}
                      className="flex-1 py-2 rounded-xl font-semibold bg-emerald-600 text-white"
                    >
                      Spara ändringar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
