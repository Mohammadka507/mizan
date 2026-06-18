import { supabase } from '../lib/supabase';

// ============ TRANSAKTIONER ============
export const getTransactions = async () => {
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .order('date', { ascending: false });
  
  if (error) throw error;
  return data || [];
};

export const addTransaction = async (transaction: any) => {
  const dbTransaction = {
    amount: transaction.amount,
    type: transaction.type,
    category_id: transaction.categoryId,
    date: transaction.date,
    note: transaction.note,
    is_recurring: transaction.isRecurring || false,
    user_id: (await supabase.auth.getUser()).data.user?.id
  };
  
  const { data, error } = await supabase
    .from('transactions')
    .insert([dbTransaction])
    .select()
    .single();
  
  if (error) throw error;
  return { ...data, categoryId: data.category_id };
};

export const updateTransaction = async (id: number, updates: any) => {
  const dbUpdates: any = {};
  if (updates.amount !== undefined) dbUpdates.amount = updates.amount;
  if (updates.type !== undefined) dbUpdates.type = updates.type;
  if (updates.categoryId !== undefined) dbUpdates.category_id = updates.categoryId;
  if (updates.date !== undefined) dbUpdates.date = updates.date;
  if (updates.note !== undefined) dbUpdates.note = updates.note;
  
  const { data, error } = await supabase
    .from('transactions')
    .update(dbUpdates)
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return { ...data, categoryId: data.category_id };
};

export const deleteTransaction = async (id: number) => {
  const { error } = await supabase
    .from('transactions')
    .delete()
    .eq('id', id);
  if (error) throw error;
};

// ============ KATEGORIER ============
// Hämta kategorier (standard + användarens egna)
export const getCategories = async () => {
  // Hämta från vyn som kombinerar standard + egna
  const { data, error } = await supabase
    .from('user_categories')
    .select('*')
    .order('order', { ascending: true });
  
  if (error) throw error;
  return data || [];
};

export const addCategory = async (category: any) => {
  const dbCategory = {
    name: category.name,
    name_sv: category.nameSv || category.name,
    icon: category.icon,
    color: category.color,
    type: category.type,
    order: category.order,
    user_id: (await supabase.auth.getUser()).data.user?.id
  };
  
  const { data, error } = await supabase
    .from('categories')
    .insert([dbCategory])
    .select()
    .single();
  
  if (error) throw error;
  return data;
};

export const updateCategory = async (id: number, updates: any) => {
  const dbUpdates: any = {};
  if (updates.name !== undefined) dbUpdates.name = updates.name;
  if (updates.icon !== undefined) dbUpdates.icon = updates.icon;
  if (updates.color !== undefined) dbUpdates.color = updates.color;
  
  const { data, error } = await supabase
    .from('categories')
    .update(dbUpdates)
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return { ...data, userId: data.user_id };
};

export const deleteCategory = async (id: number) => {
  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', id);
  if (error) throw error;
};

// ============ BUDGETAR ============
export const getBudgets = async () => {
  const { data, error } = await supabase
    .from('budgets')
    .select('*');
  
  if (error) throw error;
  return (data || []).map((b: any) => ({
    ...b,
    categoryId: b.category_id
  }));
};

export const setBudget = async (budget: any) => {
  const dbBudget = {
    category_id: budget.category_id,
    amount: budget.amount,
    month: budget.month,
    year: budget.year,
    spent: budget.spent,
    user_id: (await supabase.auth.getUser()).data.user?.id
  };
  
  const { data: existing } = await supabase
    .from('budgets')
    .select('id')
    .eq('category_id', dbBudget.category_id)
    .eq('month', dbBudget.month)
    .eq('year', dbBudget.year)
    .single();
  
  if (existing) {
    const { data, error } = await supabase
      .from('budgets')
      .update({ amount: dbBudget.amount, spent: dbBudget.spent })
      .eq('id', existing.id)
      .select()
      .single();
    if (error) throw error;
    return { ...data, categoryId: data.category_id };
  } else {
    const { data, error } = await supabase
      .from('budgets')
      .insert([dbBudget])
      .select()
      .single();
    if (error) throw error;
    return { ...data, categoryId: data.category_id };
  }
};

// ============ SPARMÅL ============
export const getSavingsGoals = async () => {
  const { data, error } = await supabase
    .from('savings_goals')
    .select('*');
  if (error) throw error;
  return data || [];
};

export const addSavingsGoal = async (goal: any) => {
  const dbGoal = {
    name: goal.name,
    target_amount: goal.targetAmount,
    current_amount: goal.currentAmount || 0,
    deadline: goal.deadline,
    user_id: (await supabase.auth.getUser()).data.user?.id
  };
  
  const { data, error } = await supabase
    .from('savings_goals')
    .insert([dbGoal])
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const updateSavingsGoal = async (id: number, updates: any) => {
  const dbUpdates: any = {};
  if (updates.name !== undefined) dbUpdates.name = updates.name;
  if (updates.targetAmount !== undefined) dbUpdates.target_amount = updates.targetAmount;
  if (updates.currentAmount !== undefined) dbUpdates.current_amount = updates.currentAmount;
  if (updates.deadline !== undefined) dbUpdates.deadline = updates.deadline;
  
  const { data, error } = await supabase
    .from('savings_goals')
    .update(dbUpdates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const deleteSavingsGoal = async (id: number) => {
  const { error } = await supabase
    .from('savings_goals')
    .delete()
    .eq('id', id);
  if (error) throw error;
};

// ============ SKULDER ============
export const getDebts = async () => {
  const { data, error } = await supabase
    .from('debts')
    .select('*');
  if (error) throw error;
  return data || [];
};

export const addDebt = async (debt: any) => {
  const dbDebt = {
    name: debt.name,
    remaining_amount: debt.remainingAmount,
    minimum_payment: debt.minimumPayment,
    interest_rate: debt.interestRate || 0,
    is_active: debt.isActive !== false,
    is_auto_pay: debt.isAutoPay || false,
    auto_pay_amount: debt.autoPayAmount,
    auto_pay_day: debt.autoPayDay,
    user_id: (await supabase.auth.getUser()).data.user?.id
  };
  
  const { data, error } = await supabase
    .from('debts')
    .insert([dbDebt])
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const updateDebt = async (id: number, updates: any) => {
  const dbUpdates: any = {};
  if (updates.name !== undefined) dbUpdates.name = updates.name;
  if (updates.remainingAmount !== undefined) dbUpdates.remaining_amount = updates.remainingAmount;
  if (updates.minimumPayment !== undefined) dbUpdates.minimum_payment = updates.minimumPayment;
  if (updates.interestRate !== undefined) dbUpdates.interest_rate = updates.interestRate;
  if (updates.isActive !== undefined) dbUpdates.is_active = updates.isActive;
  
  const { data, error } = await supabase
    .from('debts')
    .update(dbUpdates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const deleteDebt = async (id: number) => {
  const { error } = await supabase
    .from('debts')
    .delete()
    .eq('id', id);
  if (error) throw error;
};

// ============ PRENUMERATIONER ============
export const getSubscriptions = async () => {
  const { data, error } = await supabase
    .from('subscriptions')
    .select('*');
  if (error) throw error;
  return data || [];
};

export const addSubscription = async (subscription: any) => {
  const dbSub = {
    name: subscription.name,
    amount: subscription.amount,
    billing_cycle: subscription.billingCycle,
    next_billing_date: subscription.nextBillingDate,
    is_active: subscription.isActive !== false,
    icon: subscription.icon || '🔄',
    user_id: (await supabase.auth.getUser()).data.user?.id
  };
  
  const { data, error } = await supabase
    .from('subscriptions')
    .insert([dbSub])
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const updateSubscription = async (id: number, updates: any) => {
  const dbUpdates: any = {};
  if (updates.name !== undefined) dbUpdates.name = updates.name;
  if (updates.amount !== undefined) dbUpdates.amount = updates.amount;
  if (updates.billingCycle !== undefined) dbUpdates.billing_cycle = updates.billingCycle;
  if (updates.nextBillingDate !== undefined) dbUpdates.next_billing_date = updates.nextBillingDate;
  if (updates.isActive !== undefined) dbUpdates.is_active = updates.isActive;
  
  const { data, error } = await supabase
    .from('subscriptions')
    .update(dbUpdates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const deleteSubscription = async (id: number) => {
  const { error } = await supabase
    .from('subscriptions')
    .delete()
    .eq('id', id);
  if (error) throw error;
};

// ============ FAKTUROR ============
export const getInvoices = async () => {
  const { data, error } = await supabase
    .from('invoices')
    .select('*')
    .order('due_date', { ascending: true });
  if (error) throw error;
  return data || [];
};

export const addInvoice = async (invoice: any) => {
  const dbInvoice = {
    name: invoice.name,
    amount: invoice.amount,
    due_date: invoice.dueDate,
    category: invoice.category,
    invoice_number: invoice.invoiceNumber,
    is_paid: invoice.isPaid || false,
    paid_date: invoice.paidDate,
    is_recurring: invoice.isRecurring || false,
    recurring_interval: invoice.recurringInterval,
    notes: invoice.notes,
    user_id: (await supabase.auth.getUser()).data.user?.id
  };
  
  const { data, error } = await supabase
    .from('invoices')
    .insert([dbInvoice])
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const updateInvoice = async (id: number, updates: any) => {
  const dbUpdates: any = {};
  if (updates.name !== undefined) dbUpdates.name = updates.name;
  if (updates.amount !== undefined) dbUpdates.amount = updates.amount;
  if (updates.dueDate !== undefined) dbUpdates.due_date = updates.dueDate;
  if (updates.isPaid !== undefined) dbUpdates.is_paid = updates.isPaid;
  if (updates.paidDate !== undefined) dbUpdates.paid_date = updates.paidDate;
  
  const { data, error } = await supabase
    .from('invoices')
    .update(dbUpdates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const deleteInvoice = async (id: number) => {
  const { error } = await supabase
    .from('invoices')
    .delete()
    .eq('id', id);
  if (error) throw error;
};