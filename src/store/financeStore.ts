import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { db } from '../db/database';
import type { Transaction, Category, Budget, SavingsGoal, Debt, Subscription } from '../db/database';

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

interface FinanceState {
  transactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  debts: Debt[];
  subscriptions: Subscription[];
  invoices: Invoice[];
  isLoading: boolean;
  darkMode: boolean;
  currency: string;
  // ⭐ language borttagen
  
  loadData: () => Promise<void>;
  toggleDarkMode: () => void;
  setCurrency: (currency: string) => void;
  // ⭐ setLanguage borttagen
  
  addTransaction: (transaction: Omit<Transaction, 'id' | 'synced'>) => Promise<void>;
  updateTransaction: (id: number, transaction: Partial<Transaction>) => Promise<void>;
  deleteTransaction: (id: number) => Promise<void>;
  
  addCategory: (category: Omit<Category, 'id' | 'order' | 'isDefault'>) => Promise<void>;
  updateCategory: (id: number, category: Partial<Category>) => Promise<void>;
  deleteCategory: (id: number) => Promise<void>;
  
  setBudget: (categoryId: number, amount: number, month: number, year: number) => Promise<void>;
  getBudget: (categoryId: number, month: number, year: number) => Budget | undefined;
  getAllBudgets: () => Budget[];
  
  addSavingsGoal: (goal: Omit<SavingsGoal, 'id'>) => Promise<void>;
  updateSavingsGoal: (id: number, goal: Partial<SavingsGoal>) => Promise<void>;
  deleteSavingsGoal: (id: number) => Promise<void>;
  addToSavings: (id: number, amount: number) => Promise<void>;
  
  addDebt: (debt: Omit<Debt, 'id'>) => Promise<void>;
  updateDebt: (id: number, debt: Partial<Debt>) => Promise<void>;
  deleteDebt: (id: number) => Promise<void>;
  makeDebtPayment: (id: number, amount: number) => Promise<void>;
  
  addSubscription: (subscription: Omit<Subscription, 'id'>) => Promise<void>;
  updateSubscription: (id: number, subscription: Partial<Subscription>) => Promise<void>;
  deleteSubscription: (id: number) => Promise<void>;
  renewSubscription: (id: number) => Promise<void>;
  
  addInvoice: (invoice: Omit<Invoice, 'id' | 'createdAt'>) => Promise<void>;
  updateInvoice: (id: number, invoice: Partial<Invoice>) => Promise<void>;
  deleteInvoice: (id: number) => Promise<void>;
  
  getMonthlyIncome: (month: number, year: number) => number;
  getMonthlyExpenses: (month: number, year: number) => number;
  getExpensesByCategory: (month: number, year: number) => Map<string, number>;
  getMonthlyTrend: () => { month: string; income: number; expenses: number }[];
  getBudgetPerformance: () => { category: string; spent: number; budget: number }[];
  
  getBalance: () => number;
  getTotalIncome: () => number;
  getTotalExpenses: () => number;
  getRemainingBudget: (month: number, year: number) => number;
  getSavingsProgress: () => number;
  getUpcomingBills: () => any[];
}

export const useFinanceStore = create<FinanceState>((set, get) => ({
  transactions: [],
  categories: [],
  budgets: [],
  savingsGoals: [],
  debts: [],
  subscriptions: [],
  invoices: [],
  isLoading: false,
  darkMode: localStorage.getItem('darkMode') === 'true',
  currency: localStorage.getItem('currency') || 'SEK',
  // ⭐ language borttagen

  // ============ LOAD DATA ============
  loadData: async () => {
    set({ isLoading: true });
    
    try {
      // ⭐ Använd getSession istället för getUser för att undvika 403
      const { data: sessionData } = await supabase.auth.getSession();
      
      if (!sessionData.session) {
        console.log('No active session, skipping data load');
        set({ isLoading: false });
        return;
      }
      
      const user = sessionData.session.user;
      
      if (!user) {
        console.log('No user found, skipping data load');
        set({ isLoading: false });
        return;
      }
      
      const userId = user.id;
      
      let allCategories: Category[] = [];
      let transactions: Transaction[] = [];
      let budgets: Budget[] = [];
      let savingsGoals: SavingsGoal[] = [];
      let debts: Debt[] = [];
      let subscriptions: Subscription[] = [];
      let invoices: Invoice[] = [];
      
      // ⭐ HÄMTA KATEGORIER - INGA SPRÅKFÄLT
      const { data: cat } = await supabase
        .from('categories')
        .select('*')
        .or(`user_id.eq.${userId},is_default.eq.true`);
      
      allCategories = (cat || []).map((item: any) => ({
        id: item.id,
        name: item.name,
        icon: item.icon || '📌',
        color: item.color || '#10b981',
        type: item.type,
        order: item.order || 0,
        isDefault: item.is_default || false
      }));
      
      await db.categories.clear();
      if (allCategories.length > 0) {
        await db.categories.bulkAdd(allCategories);
      }
      
      // Hämta transaktioner - sorterade med nyaste först
      const { data: t } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false });
      
      transactions = (t || []).map((item: any) => ({
        id: item.id,
        amount: item.amount,
        type: item.type,
        categoryId: item.category_id,
        date: new Date(item.date),
        note: item.note,
        isRecurring: item.is_recurring,
        synced: true
      }));
      
      const { data: b } = await supabase.from('budgets').select('*').eq('user_id', userId);
      budgets = (b || []).map((item: any) => ({
        id: item.id,
        categoryId: item.category_id,
        amount: item.amount,
        month: item.month,
        year: item.year,
        spent: item.spent || 0
      }));
      
      const { data: sg } = await supabase.from('savings_goals').select('*').eq('user_id', userId);
      savingsGoals = (sg || []).map((item: any) => ({
        id: item.id,
        name: item.name,
        targetAmount: item.target_amount,
        currentAmount: item.current_amount || 0,
        deadline: item.deadline ? new Date(item.deadline) : undefined
      }));
      
      const { data: d } = await supabase.from('debts').select('*').eq('user_id', userId);
      debts = (d || []).map((item: any) => ({
        id: item.id,
        name: item.name,
        remainingAmount: item.remaining_amount,
        minimumPayment: item.minimum_payment,
        interestRate: item.interest_rate,
        isActive: item.is_active,
        isAutoPay: item.is_auto_pay,
        autoPayAmount: item.auto_pay_amount,
        autoPayDay: item.auto_pay_day
      }));
      
      const { data: sub } = await supabase.from('subscriptions').select('*').eq('user_id', userId);
      subscriptions = (sub || []).map((item: any) => ({
        id: item.id,
        name: item.name,
        amount: item.amount,
        billingCycle: item.billing_cycle,
        nextBillingDate: new Date(item.next_billing_date),
        isActive: item.is_active,
        icon: item.icon,
        categoryId: item.category_id || 0,
        lastRenewedAt: item.last_renewed_at || null,
        customInactiveDays: item.custom_inactive_days || null,
        isCustom: item.is_custom || false
      }));
      
      const { data: inv } = await supabase.from('invoices').select('*').eq('user_id', userId);
      invoices = (inv || []).map((item: any) => ({
        id: item.id,
        name: item.name,
        amount: item.amount,
        dueDate: new Date(item.due_date),
        category: item.category,
        invoiceNumber: item.invoice_number,
        isPaid: item.is_paid,
        paidDate: item.paid_date ? new Date(item.paid_date) : undefined,
        isRecurring: item.is_recurring,
        recurringInterval: item.recurring_interval,
        notes: item.notes,
        createdAt: new Date(item.created_at)
      }));
      
      set({ 
        categories: allCategories,
        transactions,
        budgets,
        savingsGoals,
        debts,
        subscriptions,
        invoices,
        isLoading: false 
      });
      
    } catch (error) {
      console.error('Error loading data:', error);
      set({ isLoading: false });
    }
  },

  // ============ SETTINGS ============
  toggleDarkMode: () => {
    const newMode = !get().darkMode;
    localStorage.setItem('darkMode', String(newMode));
    set({ darkMode: newMode });
    document.documentElement.classList.toggle('dark', newMode);
  },

  setCurrency: (currency: string) => {
    localStorage.setItem('currency', currency);
    set({ currency });
  },

  // ⭐ setLanguage borttagen

  // ============ TRANSAKTIONER ============
  addTransaction: async (transaction) => {
    const { data: user } = await supabase.auth.getUser();
    if (user.user) {
      const { data, error } = await supabase
        .from('transactions')
        .insert({
          amount: transaction.amount,
          type: transaction.type,
          category_id: transaction.categoryId,
          date: transaction.date.toISOString(),
          note: transaction.note,
          is_recurring: transaction.isRecurring || false,
          user_id: user.user.id
        })
        .select()
        .single();

      if (error) throw error;

      const newTransaction: Transaction = {
        id: data.id,
        amount: data.amount,
        type: data.type,
        categoryId: data.category_id,
        date: new Date(data.date),
        note: data.note,
        isRecurring: data.is_recurring,
        synced: true
      };

      set((state) => ({
        transactions: [newTransaction, ...state.transactions]
      }));
      return;
    }

    const tempId = Date.now();
    const newTransaction = {
      ...transaction,
      id: tempId,
      synced: false
    };

    set((state) => ({
      transactions: [newTransaction, ...state.transactions]
    }));
  },

  updateTransaction: async (id, transaction) => {
    set((state) => ({
      transactions: state.transactions.map(t => t.id === id ? { ...t, ...transaction, synced: false } : t)
    }));
    
    const { data: user } = await supabase.auth.getUser();
    if (user.user) {
      const updateData: any = {};
      if (transaction.amount !== undefined) updateData.amount = transaction.amount;
      if (transaction.type !== undefined) updateData.type = transaction.type;
      if (transaction.categoryId !== undefined) updateData.category_id = transaction.categoryId;
      if (transaction.date !== undefined) updateData.date = transaction.date.toISOString();
      if (transaction.note !== undefined) updateData.note = transaction.note;
      
      setTimeout(async () => {
        const { error } = await supabase
          .from('transactions')
          .update(updateData)
          .eq('id', id);
        
        if (!error) {
          set((state) => ({
            transactions: state.transactions.map(t => t.id === id ? { ...t, synced: true } : t)
          }));
        }
      }, 0);
    }
  },

  deleteTransaction: async (id) => {
    set((state) => ({ 
      transactions: state.transactions.filter(t => t.id !== id) 
    }));
    
    const { data: user } = await supabase.auth.getUser();
    if (user.user && typeof id === 'number' && id < 1000000) {
      setTimeout(async () => {
        const { error } = await supabase
          .from('transactions')
          .delete()
          .eq('id', id);
        
        if (error) console.warn('Failed to delete from Supabase:', error);
      }, 0);
    }
  },

  // ============ KATEGORIER ============
  addCategory: async (category) => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('No user logged in');

    const { data, error } = await supabase
      .from('categories')
      .insert({
        name: category.name,
        icon: category.icon,
        color: category.color,
        type: category.type,
        user_id: user.user.id,
        is_default: false
      })
      .select()
      .single();
    
    if (error) {
      console.error('Supabase error:', error);
      throw error;
    }
    
    const newCategory: Category = {
      id: data.id,
      name: data.name,
      icon: data.icon,
      color: data.color,
      type: data.type,
      order: get().categories.length,
      isDefault: false
    };
    set((state) => ({ 
      categories: [...state.categories, newCategory] 
    }));
    
    await db.categories.add(newCategory);
  },

  updateCategory: async (id, category) => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('No user logged in');
    
    const updateData: any = {};
    if (category.name !== undefined) updateData.name = category.name;
    if (category.icon !== undefined) updateData.icon = category.icon;
    if (category.color !== undefined) updateData.color = category.color;
    
    const { error } = await supabase
      .from('categories')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', user.user.id);
    
    if (error) throw error;
    
    await db.categories.update(id, category);
    
    set((state) => ({
      categories: state.categories.map(c => c.id === id ? { ...c, ...category } : c)
    }));
  },

  deleteCategory: async (id) => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('No user logged in');
    
    const categoryToDelete = get().categories.find(c => c.id === id);
    
    if (categoryToDelete?.isDefault === true) {
      alert('Standardkategorier kan inte raderas!');
      throw new Error('Cannot delete default category');
    }
    
    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id)
      .eq('user_id', user.user.id);
    
    if (error) throw error;
    
    await db.categories.delete(id);
    
    set((state) => ({ 
      categories: state.categories.filter(c => c.id !== id) 
    }));
  },

  // ============ BUDGETAR ============
  setBudget: async (categoryId, amount, month, year) => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('No user logged in');

    const spent = get().transactions
      .filter(t => {
        const tDate = new Date(t.date);
        return t.type === 'expense' && 
               t.categoryId === categoryId && 
               tDate.getMonth() === month && 
               tDate.getFullYear() === year;
      })
      .reduce((sum, t) => sum + t.amount, 0);
    
    const { data: existing } = await supabase
      .from('budgets')
      .select('id')
      .eq('category_id', categoryId)
      .eq('month', month)
      .eq('year', year)
      .eq('user_id', user.user.id)
      .maybeSingle();
    
    let newBudget;
    if (existing) {
      const { data, error } = await supabase
        .from('budgets')
        .update({ amount, spent })
        .eq('id', existing.id)
        .select()
        .single();
      
      if (error) throw error;
      newBudget = data;
    } else {
      const { data, error } = await supabase
        .from('budgets')
        .insert([{
          category_id: categoryId,
          amount,
          spent,
          month,
          year,
          user_id: user.user.id
        }])
        .select()
        .single();
      
      if (error) throw error;
      newBudget = data;
    }
    
    const budgetObj: Budget = {
      id: newBudget.id,
      categoryId: newBudget.category_id,
      amount: newBudget.amount,
      spent: newBudget.spent,
      month: newBudget.month,
      year: newBudget.year
    };
    
    set((state) => {
      const existing = state.budgets.find(b => b.categoryId === categoryId && b.month === month && b.year === year);
      if (existing) {
        return {
          budgets: state.budgets.map(b => 
            b.id === existing.id ? budgetObj : b
          )
        };
      } else {
        return { budgets: [...state.budgets, budgetObj] };
      }
    });
  },

  getBudget: (categoryId, month, year) => {
    return get().budgets.find(b => b.categoryId === categoryId && b.month === month && b.year === year);
  },

  getAllBudgets: () => get().budgets,

  // ============ SPARMÅL ============
  addSavingsGoal: async (goal) => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('No user logged in');

    const { data, error } = await supabase
      .from('savings_goals')
      .insert([{
        name: goal.name,
        target_amount: goal.targetAmount,
        current_amount: goal.currentAmount || 0,
        deadline: goal.deadline ? goal.deadline.toISOString() : null,
        user_id: user.user.id
      }])
      .select()
      .single();
    
    if (error) throw error;
    
    const newGoal: SavingsGoal = {
      id: data.id,
      name: data.name,
      targetAmount: data.target_amount,
      currentAmount: data.current_amount || 0,
      deadline: data.deadline ? new Date(data.deadline) : undefined
    };
    
    set((state) => ({ 
      savingsGoals: [...state.savingsGoals, newGoal] 
    }));
  },

  updateSavingsGoal: async (id, goal) => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('No user logged in');
    
    const updateData: any = {};
    if (goal.name !== undefined) updateData.name = goal.name;
    if (goal.targetAmount !== undefined) updateData.target_amount = goal.targetAmount;
    if (goal.currentAmount !== undefined) updateData.current_amount = goal.currentAmount;
    if (goal.deadline !== undefined) updateData.deadline = goal.deadline ? goal.deadline.toISOString() : null;
    
    const { error } = await supabase
      .from('savings_goals')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', user.user.id);
    
    if (error) throw error;
    
    set((state) => ({
      savingsGoals: state.savingsGoals.map(g => g.id === id ? { ...g, ...goal } : g)
    }));
  },

  deleteSavingsGoal: async (id) => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('No user logged in');
    
    const { error } = await supabase
      .from('savings_goals')
      .delete()
      .eq('id', id)
      .eq('user_id', user.user.id);
    
    if (error) throw error;
    
    set((state) => ({ 
      savingsGoals: state.savingsGoals.filter(g => g.id !== id) 
    }));
  },

  addToSavings: async (id, amount) => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('No user logged in');
    
    const goal = get().savingsGoals.find(g => g.id === id);
    if (!goal) throw new Error('Savings goal not found');
    
    const newAmount = (goal.currentAmount || 0) + amount;
    
    const { error } = await supabase
      .from('savings_goals')
      .update({ current_amount: newAmount })
      .eq('id', id)
      .eq('user_id', user.user.id);
    
    if (error) throw error;
    
    set((state) => ({
      savingsGoals: state.savingsGoals.map(g =>
        g.id === id ? { ...g, currentAmount: newAmount } : g
      )
    }));
  },

  // ============ SKULDER ============
  addDebt: async (debt) => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('No user logged in');

    const { data, error } = await supabase
      .from('debts')
      .insert([{
        name: debt.name,
        remaining_amount: debt.remainingAmount,
        minimum_payment: debt.minimumPayment || 0,
        interest_rate: debt.interestRate || 0,
        is_active: debt.isActive !== false,
        is_auto_pay: debt.isAutoPay || false,
        auto_pay_amount: debt.autoPayAmount,
        auto_pay_day: debt.autoPayDay,
        user_id: user.user.id
      }])
      .select()
      .single();
    
    if (error) throw error;
    
    const newDebt: Debt = {
      id: data.id,
      name: data.name,
      remainingAmount: data.remaining_amount,
      minimumPayment: data.minimum_payment,
      interestRate: data.interest_rate,
      isActive: data.is_active,
      isAutoPay: data.is_auto_pay,
      autoPayAmount: data.auto_pay_amount,
      autoPayDay: data.auto_pay_day
    };
    
    set((state) => ({ 
      debts: [...state.debts, newDebt] 
    }));
  },

  updateDebt: async (id, debt) => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('No user logged in');
    
    const updateData: any = {};
    if (debt.name !== undefined) updateData.name = debt.name;
    if (debt.remainingAmount !== undefined) updateData.remaining_amount = debt.remainingAmount;
    if (debt.minimumPayment !== undefined) updateData.minimum_payment = debt.minimumPayment;
    
    const { error } = await supabase
      .from('debts')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', user.user.id);
    
    if (error) throw error;
    
    set((state) => ({
      debts: state.debts.map(d => d.id === id ? { ...d, ...debt } : d)
    }));
  },

  deleteDebt: async (id) => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('No user logged in');
    
    const { error } = await supabase
      .from('debts')
      .delete()
      .eq('id', id)
      .eq('user_id', user.user.id);
    
    if (error) throw error;
    
    set((state) => ({ 
      debts: state.debts.filter(d => d.id !== id) 
    }));
  },

  makeDebtPayment: async (id, amount) => {
    const debt = get().debts.find(d => d.id === id);
    if (debt) {
      const newRemaining = Math.max(debt.remainingAmount - amount, 0);
      await get().updateDebt(id, { remainingAmount: newRemaining });
    }
  },

  // ============ PRENUMERATIONER ============
  addSubscription: async (subscription: any) => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('No user logged in');

    const { data, error } = await supabase
      .from('subscriptions')
      .insert([{
        name: subscription.name,
        amount: subscription.amount,
        billing_cycle: subscription.billingCycle,
        next_billing_date: new Date().toISOString(),
        is_active: subscription.isActive,
        icon: subscription.icon,
        last_renewed_at: null,
        custom_inactive_days: subscription.customInactiveDays || null,
        is_custom: subscription.isCustom || false,
        user_id: user.user.id
      }])
      .select()
      .single();
    
    if (error) throw error;
    
    const newSub: Subscription = {
      id: data.id,
      name: data.name,
      amount: data.amount,
      billingCycle: data.billing_cycle,
      nextBillingDate: new Date(data.next_billing_date),
      isActive: data.is_active,
      icon: data.icon,
      categoryId: subscription.categoryId,
      lastRenewedAt: data.last_renewed_at,
      customInactiveDays: data.custom_inactive_days,
      isCustom: data.is_custom
    };
    
    set((state) => ({ 
      subscriptions: [...state.subscriptions, newSub] 
    }));
  },

  updateSubscription: async (id, subscription) => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('No user logged in');
    
    const updateData: any = {};
    if (subscription.name !== undefined) updateData.name = subscription.name;
    if (subscription.amount !== undefined) updateData.amount = subscription.amount;
    if (subscription.billingCycle !== undefined) updateData.billing_cycle = subscription.billingCycle;
    if (subscription.isActive !== undefined) updateData.is_active = subscription.isActive;
    if (subscription.lastRenewedAt !== undefined) updateData.last_renewed_at = subscription.lastRenewedAt;
    if (subscription.customInactiveDays !== undefined) updateData.custom_inactive_days = subscription.customInactiveDays;
    
    const { error } = await supabase
      .from('subscriptions')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', user.user.id);
    
    if (error) throw error;
    
    set((state) => ({
      subscriptions: state.subscriptions.map(s => s.id === id ? { ...s, ...subscription } : s)
    }));
  },

  deleteSubscription: async (id) => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('No user logged in');
    
    const { error } = await supabase
      .from('subscriptions')
      .delete()
      .eq('id', id)
      .eq('user_id', user.user.id);
    
    if (error) throw error;
    
    set((state) => ({ 
      subscriptions: state.subscriptions.filter(s => s.id !== id) 
    }));
  },

  renewSubscription: async (id) => {
    const sub = get().subscriptions.find(s => s.id === id);
    if (!sub) return;
    
    const now = new Date().toISOString();
    
    await get().updateSubscription(id, { 
      lastRenewedAt: now
    });
  },

  // ============ FAKTUROR ============
  addInvoice: async (invoice) => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('No user logged in');

    const { data, error } = await supabase
      .from('invoices')
      .insert([{
        name: invoice.name,
        amount: invoice.amount,
        due_date: invoice.dueDate.toISOString(),
        category: invoice.category,
        invoice_number: invoice.invoiceNumber,
        is_paid: invoice.isPaid,
        paid_date: invoice.paidDate ? invoice.paidDate.toISOString() : null,
        is_recurring: invoice.isRecurring,
        recurring_interval: invoice.recurringInterval,
        notes: invoice.notes,
        user_id: user.user.id
      }])
      .select()
      .single();
    
    if (error) throw error;
    
    const newInvoice: Invoice = {
      id: data.id,
      name: data.name,
      amount: data.amount,
      dueDate: new Date(data.due_date),
      category: data.category,
      invoiceNumber: data.invoice_number,
      isPaid: data.is_paid,
      paidDate: data.paid_date ? new Date(data.paid_date) : undefined,
      isRecurring: data.is_recurring,
      recurringInterval: data.recurring_interval,
      notes: data.notes,
      createdAt: new Date(data.created_at)
    };
    
    set((state) => ({ 
      invoices: [...state.invoices, newInvoice] 
    }));
  },

  updateInvoice: async (id, invoice) => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('No user logged in');
    
    const updateData: any = {};
    if (invoice.name !== undefined) updateData.name = invoice.name;
    if (invoice.amount !== undefined) updateData.amount = invoice.amount;
    if (invoice.dueDate !== undefined) updateData.due_date = invoice.dueDate.toISOString();
    if (invoice.category !== undefined) updateData.category = invoice.category;
    if (invoice.invoiceNumber !== undefined) updateData.invoice_number = invoice.invoiceNumber;
    if (invoice.isPaid !== undefined) updateData.is_paid = invoice.isPaid;
    if (invoice.paidDate !== undefined) updateData.paid_date = invoice.paidDate ? invoice.paidDate.toISOString() : null;
    if (invoice.isRecurring !== undefined) updateData.is_recurring = invoice.isRecurring;
    if (invoice.recurringInterval !== undefined) updateData.recurring_interval = invoice.recurringInterval;
    if (invoice.notes !== undefined) updateData.notes = invoice.notes;
    
    const { error } = await supabase
      .from('invoices')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', user.user.id);
    
    if (error) throw error;
    
    set((state) => ({
      invoices: state.invoices.map(i => i.id === id ? {
        ...i,
        ...invoice,
        dueDate: invoice.dueDate ?? i.dueDate,
        paidDate: invoice.paidDate ?? i.paidDate
      } : i)
    }));
  },

  deleteInvoice: async (id) => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('No user logged in');
    
    const { error } = await supabase
      .from('invoices')
      .delete()
      .eq('id', id)
      .eq('user_id', user.user.id);
    
    if (error) throw error;
    
    set((state) => ({ 
      invoices: state.invoices.filter(i => i.id !== id) 
    }));
  },

  // ============ ANALYTICS ============
  getMonthlyIncome: (month, year) => {
    return get().transactions
      .filter(t => {
        const date = new Date(t.date);
        return t.type === 'income' && date.getMonth() === month && date.getFullYear() === year;
      })
      .reduce((sum, t) => sum + t.amount, 0);
  },

  getMonthlyExpenses: (month, year) => {
    return get().transactions
      .filter(t => {
        const date = new Date(t.date);
        return t.type === 'expense' && date.getMonth() === month && date.getFullYear() === year;
      })
      .reduce((sum, t) => sum + t.amount, 0);
  },

  getExpensesByCategory: (month, year) => {
    const { transactions, categories } = get();
    
    // ⭐ Filtrera bort skuldbetalningar från kategorianalys
    const filtered = transactions.filter(t => {
      const date = new Date(t.date);
      if (t.type !== 'expense') return false;
      if (date.getMonth() !== month || date.getFullYear() !== year) return false;
      
      const category = categories.find(c => c.id === t.categoryId);
      const isDebt = category?.name === 'Skulder' || 
                     category?.name === 'skulder' || 
                     category?.name === 'Lån' ||
                     t.note?.includes('Betalning av skuld');
      
      return !isDebt;
    });
    
    const map = new Map<string, number>();
    filtered.forEach(t => {
      const category = categories.find(c => c.id === t.categoryId);
      const name = category?.name || 'Unknown';
      map.set(name, (map.get(name) || 0) + t.amount);
    });
    return map;
  },

  getMonthlyTrend: () => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Maj', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dec'];
    const currentYear = new Date().getFullYear();
    return months.map((monthName, i) => ({
      month: monthName,
      income: get().getMonthlyIncome(i, currentYear),
      expenses: get().getMonthlyExpenses(i, currentYear)
    }));
  },

  getBudgetPerformance: () => {
    const { budgets, categories } = get();
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    return budgets
      .filter(b => b.month === currentMonth && b.year === currentYear)
      .map(budget => {
        const category = categories.find(c => c.id === budget.categoryId);
        return {
          category: category?.name || 'Unknown',
          spent: budget.spent,
          budget: budget.amount
        };
      });
  },

  // ============ STATS ============
  getBalance: () => get().getTotalIncome() - get().getTotalExpenses(),

  getTotalIncome: () => get().transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0),

  getTotalExpenses: () => {
    // ⭐ Exkludera skuldbetalningar från totala utgifter
    const categories = get().categories;
    return get().transactions
      .filter(t => {
        if (t.type !== 'expense') return false;
        const category = categories.find(c => c.id === t.categoryId);
        const isDebt = category?.name === 'Skulder' || 
                       category?.name === 'skulder' || 
                       category?.name === 'Lån' ||
                       t.note?.includes('Betalning av skuld');
        return !isDebt;
      })
      .reduce((sum, t) => sum + t.amount, 0);
  },

  getRemainingBudget: (month, year) => {
    const monthlyBudgets = get().budgets.filter(b => b.month === month && b.year === year);
    const totalBudget = monthlyBudgets.reduce((sum, b) => sum + b.amount, 0);
    
    // ⭐ Exkludera skuldbetalningar från budget-beräkningen
    const categories = get().categories;
    const totalSpent = get().transactions
      .filter(t => {
        const date = new Date(t.date);
        if (t.type !== 'expense') return false;
        if (date.getMonth() !== month || date.getFullYear() !== year) return false;
        
        const category = categories.find(c => c.id === t.categoryId);
        const isDebt = category?.name === 'Skulder' || 
                       category?.name === 'skulder' || 
                       category?.name === 'Lån' ||
                       t.note?.includes('Betalning av skuld');
        return !isDebt;
      })
      .reduce((sum, t) => sum + t.amount, 0);
    
    return totalBudget - totalSpent;
  },

  getSavingsProgress: () => {
    const goals = get().savingsGoals;
    if (goals.length === 0) return 0;
    const totalTarget = goals.reduce((sum, g) => sum + (g.targetAmount || 0), 0);
    const totalCurrent = goals.reduce((sum, g) => sum + (g.currentAmount || 0), 0);
    return totalTarget > 0 ? (totalCurrent / totalTarget) * 100 : 0;
  },

  getUpcomingBills: () => {
    const now = new Date();
    const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    return get().subscriptions
      .filter(s => s.isActive && new Date(s.nextBillingDate) <= nextMonth)
      .map(s => ({
        id: s.id,
        amount: s.amount,
        categoryId: s.categoryId,
        date: s.nextBillingDate,
        name: s.name
      }));
  },
}));