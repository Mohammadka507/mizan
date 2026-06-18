import Dexie from 'dexie';
import type { Table } from 'dexie';

export interface Transaction {
  id?: number;
  amount: number;
  type: 'income' | 'expense';
  categoryId: number;
  date: Date;
  note?: string;
  isRecurring: boolean;
  synced: boolean;
}

export interface Category {
 id?: number;
  name: string;
  nameSv?: string;    // Bara svenska kvar
  icon: string;
  color: string;
  type: 'income' | 'expense';
  order: number;
  isDefault: boolean;
}

export interface Budget {
  id?: number;
  categoryId: number;
  amount: number;
  month: number;
  year: number;
  spent: number;
}

export interface SavingsGoal {
  id?: number;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: Date;
}

export interface Debt {
  id?: number;
  name: string;
  remainingAmount: number;
  minimumPayment: number;
  interestRate: number;
  isActive: boolean;
  isAutoPay?: boolean;
  autoPayAmount?: number;
  autoPayDay?: number;
  lastAutoPayDate?: Date;
  lastInterestDate?: Date;
}

export interface Subscription {
  id?: number;
  name: string;
  amount: number;
  billingCycle: 'monthly' | 'yearly' | 'weekly';
  nextBillingDate: Date;
  isActive: boolean;
  icon: string;
  categoryId: number;
  lastRenewalDate?: Date;
  lastRenewedAt?: string;
  customInactiveDays?: number;
  isCustom?: boolean;
}

class MyDatabase extends Dexie {
  transactions!: Table<Transaction>;
  categories!: Table<Category>;
  budgets!: Table<Budget>;
  savingsGoals!: Table<SavingsGoal>;
  debts!: Table<Debt>;
  subscriptions!: Table<Subscription>;

  constructor() {
    super('FinanceDB_v3');
    
    this.version(1).stores({
      transactions: '++id, date, type, categoryId, synced',
      categories: '++id, name, type, order',
      budgets: '++id, categoryId, month, year',
      savingsGoals: '++id',
      debts: '++id',
      subscriptions: '++id, nextBillingDate, isActive'
    });
  }
}

export const db = new MyDatabase();

let initializationPromise: Promise<boolean> | null = null;

export async function initDatabase() {
  if (initializationPromise) {
    console.log('Database initialization already in progress, waiting...');
    return initializationPromise;
  }

  initializationPromise = (async () => {
    try {
      console.log('Opening database...');
      await db.open();
      console.log('Database opened successfully!');
      
      const existingCategories = await db.categories.toArray();
      const existingCategoryNames = existingCategories.map(c => c.name);
      
      console.log('Existing categories:', existingCategoryNames);
      
      const hasSavings = existingCategoryNames.includes('Sparande');
      const hasMat = existingCategoryNames.includes('Mat');
      
      // Om inga kategorier finns alls, skapa standardkategorier
      if (existingCategories.length === 0) {
        console.log('No categories found, seeding default categories...');
        await seedDefaultCategories();
        console.log('Default categories added!');
      } 
      // Om Sparande saknas men andra kategorier finns, lägg bara till Sparande
      else if (!hasSavings && hasMat) {
        console.log('Sparande category missing, adding it...');
        await addSavingsCategory();
      }
      
      console.log('Database initialization complete!');
      return true;
    } catch (error) {
      console.error('Database initialization failed:', error);
      initializationPromise = null;
      return false;
    }
  })();

  return initializationPromise;
}

async function seedDefaultCategories() {
  const existingCategories = await db.categories.toArray();
  const defaultCount = existingCategories.filter(c => c.isDefault === true).length;
  
  if (defaultCount > 0) {
    console.log('Default categories already exist in Dexie, skipping...');
    return;
  }
  
  const defaultCategories: Category[] = [
    { name: 'Mat', nameSv: 'Mat', icon: '🍔', color: '#FF6B6B', type: 'expense', order: 0, isDefault: true },
    { name: 'Hyra', nameSv: 'Hyra', icon: '🏠', color: '#4ECDC4', type: 'expense', order: 1, isDefault: true },
    { name: 'Transport', nameSv: 'Transport', icon: '🚗', color: '#45B7D1', type: 'expense', order: 2, isDefault: true },
    { name: 'Nöje', nameSv: 'Nöje', icon: '🎬', color: '#96CEB4', type: 'expense', order: 3, isDefault: true },
    { name: 'Shopping', nameSv: 'Shopping', icon: '🛍️', color: '#FFEAA7', type: 'expense', order: 4, isDefault: true },
    { name: 'Hälsa', nameSv: 'Hälsa', icon: '💪', color: '#DDA0DD', type: 'expense', order: 5, isDefault: true },
    { name: 'Sparande', nameSv: 'Sparande', icon: '🏦', color: '#10b981', type: 'expense', order: 6, isDefault: true },
    { name: 'Lön', nameSv: 'Lön', icon: '💼', color: '#A8E6CF', type: 'income', order: 7, isDefault: true },
    { name: 'Bidrag', nameSv: 'Bidrag', icon: '🎁', color: '#FFD3B6', type: 'income', order: 8, isDefault: true },
    { name: 'Investering', nameSv: 'Investering', icon: '📈', color: '#FFAAA5', type: 'income', order: 9, isDefault: true },
    { name: 'Faktura', nameSv: 'Faktura', icon: '📄', color: '#8B5CF6', type: 'expense', order: 10, isDefault: true },
  ];
  
  await db.categories.bulkAdd(defaultCategories);
  console.log('Default categories seeded to Dexie');
}

async function addSavingsCategory() {
  const existing = await db.categories.where('name').equals('Sparande').first();
  if (!existing) {
    const savingsCategory: Category = {
      name: 'Sparande',
      nameSv: 'Sparande',
      icon: '🏦',
      color: '#10b981',
      type: 'expense',
      order: 99,
      isDefault: false
    };
    await db.categories.add(savingsCategory);
    console.log('Sparande category added!');
  }
}

// Exportera standardkategorier (för användning i store)
export const getDefaultCategories = (): Category[] => {
  return [
    { name: 'Mat', nameSv: 'Mat', icon: '🍔', color: '#FF6B6B', type: 'expense', order: 0, isDefault: true },
    { name: 'Hyra', nameSv: 'Hyra', icon: '🏠', color: '#4ECDC4', type: 'expense', order: 1, isDefault: true },
    { name: 'Transport', nameSv: 'Transport', icon: '🚗', color: '#45B7D1', type: 'expense', order: 2, isDefault: true },
    { name: 'Nöje', nameSv: 'Nöje', icon: '🎬', color: '#96CEB4', type: 'expense', order: 3, isDefault: true },
    { name: 'Shopping', nameSv: 'Shopping', icon: '🛍️', color: '#FFEAA7', type: 'expense', order: 4, isDefault: true },
    { name: 'Hälsa', nameSv: 'Hälsa', icon: '💪', color: '#DDA0DD', type: 'expense', order: 5, isDefault: true },
    { name: 'Sparande', nameSv: 'Sparande', icon: '🏦', color: '#10b981', type: 'expense', order: 6, isDefault: true },
    { name: 'Lön', nameSv: 'Lön', icon: '💼', color: '#A8E6CF', type: 'income', order: 7, isDefault: true },
    { name: 'Bidrag', nameSv: 'Bidrag', icon: '🎁', color: '#FFD3B6', type: 'income', order: 8, isDefault: true },
    { name: 'Investering', nameSv: 'Investering', icon: '📈', color: '#FFAAA5', type: 'income', order: 9, isDefault: true },
    { name: 'Faktura', nameSv: 'Faktura', icon: '📄', color: '#8B5CF6', type: 'expense', order: 10, isDefault: true },
  ];
};