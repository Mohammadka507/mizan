import { useEffect } from 'react';
import { useFinanceStore } from '../store/financeStore';
import { 
  requestNotificationPermission, 
  checkSubscriptionReminders, 
  checkSavingsReminders, 
  checkBillReminders,
  sendWeeklySummary
} from '../utils/notificationUtils';

export const useNotifications = () => {
  const { 
    transactions, 
    subscriptions, 
    savingsGoals 
  } = useFinanceStore();

  // Request permission on mount
  useEffect(() => {
    requestNotificationPermission();
  }, []);

  // Check subscription reminders when subscriptions change
  useEffect(() => {
    if (subscriptions.length > 0) {
      checkSubscriptionReminders(subscriptions);
    }
  }, [subscriptions]);

  // Check savings reminders when savings goals change
  useEffect(() => {
    if (savingsGoals.length > 0) {
      checkSavingsReminders(savingsGoals);
    }
  }, [savingsGoals]);

  // Check bill reminders when transactions change
  useEffect(() => {
    if (transactions.length > 0) {
      checkBillReminders(transactions);
    }
  }, [transactions]);

  // Check weekly summary on Monday
  useEffect(() => {
    const today = new Date();
    const isMonday = today.getDay() === 1;
    const lastSent = localStorage.getItem('lastWeeklySummarySent');
    const todayKey = today.toDateString();
    
    if (isMonday && lastSent !== todayKey && transactions.length > 0) {
      sendWeeklySummary(transactions);
      localStorage.setItem('lastWeeklySummarySent', todayKey);
    }
  }, [transactions]);
};