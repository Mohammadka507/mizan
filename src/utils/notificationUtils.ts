import type { Transaction, SavingsGoal, Subscription } from '../db/database';

// Request notification permission
export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) {
    console.log('This browser does not support notifications');
    return false;
  }
  
  if (Notification.permission === 'granted') {
    return true;
  }
  
  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }
  
  return false;
}

// Send a simple notification
export function sendNotification(title: string, body: string, tag?: string): void {
  if (!('Notification' in window)) return;
  
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, {
        body: body,
        icon: '/icons/icon-192x192.png',
        tag: tag,
        silent: false,
        requireInteraction: tag === 'urgent' || tag === 'high-priority'
      });
    } catch (error) {
      console.error('Notification error:', error);
    }
  }
}

// Check and send subscription reminders
export function checkSubscriptionReminders(subscriptions: Subscription[]): void {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  subscriptions.forEach(sub => {
    const nextDate = new Date(sub.nextBillingDate);
    nextDate.setHours(0, 0, 0, 0);
    const daysUntil = Math.ceil((nextDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysUntil === 3) {
      sendNotification(
        '🔄 Subscription Renewal Reminder',
        `${sub.name} will renew in 3 days. Amount: ${sub.amount.toLocaleString()} SEK`,
        'subscription-reminder'
      );
    } else if (daysUntil === 1) {
      sendNotification(
        '⚠️ Subscription Renewing Tomorrow',
        `${sub.name} will be charged ${sub.amount.toLocaleString()} SEK tomorrow!`,
        'high-priority'
      );
    } else if (daysUntil === 0) {
      sendNotification(
        '💳 Subscription Renewed Today',
        `${sub.name} has been renewed for ${sub.amount.toLocaleString()} SEK`,
        'subscription-renewed'
      );
    }
  });
}

// Check and send savings goal reminders
export function checkSavingsReminders(goals: SavingsGoal[]): void {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  goals.forEach(goal => {
    if (!goal.deadline) return;
    
    const deadline = new Date(goal.deadline);
    deadline.setHours(0, 0, 0, 0);
    const daysUntil = Math.ceil((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    const remainingAmount = goal.targetAmount - goal.currentAmount;
    const progress = (goal.currentAmount / goal.targetAmount) * 100;
    
    if (daysUntil === 30 && remainingAmount > 0) {
      const neededPerDay = remainingAmount / 30;
      sendNotification(
        '🎯 Savings Goal Update',
        `${goal.name}: ${progress.toFixed(0)}% complete. Need ${remainingAmount.toLocaleString()} SEK in 30 days. Save ${neededPerDay.toFixed(0)} SEK/day!`,
        'savings-reminder'
      );
    } else if (daysUntil === 7 && remainingAmount > 0) {
      sendNotification(
        '⚠️ Savings Goal Deadline Soon',
        `${goal.name}: Only 7 days left! Need ${remainingAmount.toLocaleString()} SEK to reach your goal.`,
        'high-priority'
      );
    } else if (daysUntil === 0 && remainingAmount > 0) {
      sendNotification(
        '📅 Savings Goal Deadline Passed',
        `${goal.name}: Goal deadline has passed. You missed your target by ${remainingAmount.toLocaleString()} SEK.`,
        'urgent'
      );
    } else if (goal.currentAmount >= goal.targetAmount && daysUntil > 0) {
      sendNotification(
        '🎉 Congratulations!',
        `You have reached your savings goal "${goal.name}"! 🎉`,
        'celebration'
      );
    }
  });
}

// Check and send bill reminders
export function checkBillReminders(transactions: Transaction[]): void {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const nextWeek = new Date(today);
  nextWeek.setDate(today.getDate() + 7);
  
  const upcomingBills = transactions.filter(t => {
    const date = new Date(t.date);
    date.setHours(0, 0, 0, 0);
    return t.type === 'expense' && date >= today && date <= nextWeek;
  });
  
  upcomingBills.forEach(bill => {
    const billDate = new Date(bill.date);
    billDate.setHours(0, 0, 0, 0);
    const daysUntil = Math.ceil((billDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysUntil === 1) {
      sendNotification(
        '📅 Bill Due Tomorrow',
        `Your bill of ${bill.amount.toLocaleString()} SEK is due tomorrow!`,
        'high-priority'
      );
    } else if (daysUntil === 0) {
      sendNotification(
        '⚠️ Bill Due Today',
        `Your bill of ${bill.amount.toLocaleString()} SEK is due today! Please make payment.`,
        'urgent'
      );
    }
  });
}

// Send weekly summary notification
export function sendWeeklySummary(transactions: Transaction[]): void {
  const today = new Date();
  const lastWeek = new Date(today);
  lastWeek.setDate(today.getDate() - 7);
  lastWeek.setHours(0, 0, 0, 0);
  
  const weekTransactions = transactions.filter(t => new Date(t.date) >= lastWeek);
  const weekIncome = weekTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const weekExpenses = weekTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const weekBalance = weekIncome - weekExpenses;
  const transactionCount = weekTransactions.length;
  
  let message = `Income: +${weekIncome.toLocaleString()} SEK | Expenses: -${weekExpenses.toLocaleString()} SEK | Balance: ${weekBalance.toLocaleString()} SEK | Transactions: ${transactionCount}`;
  
  if (weekBalance > 0) {
    message = `✅ Good week! +${weekBalance.toLocaleString()} SEK saved. ${message}`;
  } else if (weekBalance < 0) {
    message = `⚠️ You spent ${Math.abs(weekBalance).toLocaleString()} SEK more than you earned this week. ${message}`;
  } else {
    message = `📊 You broke even this week. ${message}`;
  }
  
  const lastSummaryDate = localStorage.getItem('lastWeeklySummary');
  const thisWeekKey = `${today.getFullYear()}-W${getWeekNumber(today)}`;
  
  if (lastSummaryDate !== thisWeekKey) {
    sendNotification('📊 Weekly Finance Summary', message);
    localStorage.setItem('lastWeeklySummary', thisWeekKey);
  }
}

// Helper: Get week number
function getWeekNumber(date: Date): number {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7);
  const week1 = new Date(d.getFullYear(), 0, 4);
  return 1 + Math.round(((d.getTime() - week1.getTime()) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7);
}