import { useState, useEffect } from 'react';
import { useFinanceStore } from './store/financeStore';
import { useNotifications } from './hooks/useNotifications';
import { supabase } from './lib/supabase';
import { initDatabase } from './db/database';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Transactions } from './pages/Transactions';
import { Budgets } from './pages/Budgets';
import { Savings } from './pages/Savings';
import { Debts } from './pages/Debts';
import { Subscriptions } from './pages/Subscriptions';
import { Analytics } from './pages/Analytics';
import { Settings } from './pages/Settings';
import { AddTransactionModal } from './components/AddTransactionModal';
import { AddSavingsGoalModal } from './components/AddSavingsGoalModal';
import { AddBudgetModal } from './components/AddBudgetModal';
import { AddDebtModal } from './components/AddDebtModal';
import { AddSubscriptionModal } from './components/AddSubscriptionModal';
import { Invoices } from './pages/Invoices';
import ConfirmEmail from './pages/ConfirmEmail';
import { App as CapacitorApp } from '@capacitor/app';

function App() {
  const { 
    loadData, 
    darkMode, 
    language, 
    getTotalIncome, 
    getTotalExpenses, 
    getBalance, 
    transactions,
    currency 
  } = useFinanceStore();
  
  const [activePage, setActivePage] = useState('dashboard');
  const [showMenu, setShowMenu] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isConfirmingEmail, setIsConfirmingEmail] = useState(false);
  
  const [isAddTxModalOpen, setIsAddTxModalOpen] = useState(false);
  const [isAddSavingsModalOpen, setIsAddSavingsModalOpen] = useState(false);
  const [isAddBudgetModalOpen, setIsAddBudgetModalOpen] = useState(false);
  const [isAddDebtModalOpen, setIsAddDebtModalOpen] = useState(false);
  const [isAddSubscriptionModalOpen, setIsAddSubscriptionModalOpen] = useState(false);
  
  const [headerStats, setHeaderStats] = useState({
    income: 0,
    expenses: 0,
    balance: 0
  });
  
  useNotifications();

  // ⭐ DEEP LINKING FÖR MOBIL ⭐
  useEffect(() => {
    const handleDeepLink = async () => {
      try {
        await CapacitorApp.addListener('appUrlOpen', async (data) => {
          console.log('Deep link opened:', data.url);
          
          const url = new URL(data.url);
          const params = new URLSearchParams(url.search);
          
          const accessToken = params.get('access_token') || url.searchParams.get('access_token');
          const refreshToken = params.get('refresh_token') || url.searchParams.get('refresh_token');
          const type = params.get('type') || url.searchParams.get('type');
          
          if (type === 'signup' && accessToken) {
            try {
              const { error } = await supabase.auth.setSession({
                access_token: accessToken,
                refresh_token: refreshToken || '',
              });
              
              if (!error) {
                setIsAuthenticated(true);
                setActivePage('dashboard');
                await loadData();
              }
            } catch (error) {
              console.error('Verification error:', error);
            }
          }
        });
      } catch (error) {
        console.log('Deep linking not available on web');
      }
    };
    
    handleDeepLink();
    
    return () => {
      CapacitorApp.removeAllListeners();
    };
  }, [loadData]);

  // ⭐ KONTROLLERA OM DET ÄR EN VERIFIERINGSLÄNK (Web)
  useEffect(() => {
    const hash = window.location.hash;
    if (hash && (hash.includes('access_token') || hash.includes('type=signup'))) {
      setIsConfirmingEmail(true);
    }
    
    // Kolla även URL search params (för vissa redirects)
    const params = new URLSearchParams(window.location.search);
    if (params.get('access_token')) {
      setIsConfirmingEmail(true);
    }
  }, []);

  // Kontrollera inloggningsstatus
  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setIsAuthenticated(!!session);
      setCheckingAuth(false);
    };
    
    checkUser();

    // Lyssna på auth ändringar (login/logout)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(!!session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // ⭐ INITIALISERA DATABASEN OCH LADDA DATA NÄR ANVÄNDAREN ÄR INLOGGAD ⭐
  useEffect(() => {
    const initAndLoad = async () => {
      if (isAuthenticated) {
        await initDatabase();
        await loadData();
      }
    };
    
    initAndLoad();
  }, [isAuthenticated, loadData]);

  useEffect(() => {
    let isMounted = true;
    
    const loadHeaderStats = async () => {
      if (!isAuthenticated) return;
      
      const [income, expenses, bal] = await Promise.all([
        getTotalIncome(),
        getTotalExpenses(),
        getBalance()
      ]);
      
      if (isMounted) {
        setHeaderStats({ income, expenses, balance: bal });
      }
    };
    
    loadHeaderStats();
    return () => { isMounted = false; };
  }, [transactions, getTotalIncome, getTotalExpenses, getBalance, isAuthenticated]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.classList.toggle('rtl', language === 'ar');
  }, [language]);

  const pages = [
    { id: 'dashboard', icon: 'dashboard', name: 'Hem' },
    { id: 'transactions', icon: 'receipt_long', name: 'Transaktioner' },
    { id: 'budgets', icon: 'account_balance_wallet', name: 'Budgetar' },
    { id: 'savings', icon: 'savings', name: 'Sparande' },
    { id: 'debts', icon: 'credit_card', name: 'Skulder' },
    { id: 'invoices', icon: 'receipt', name: 'Fakturor' },
    { id: 'subscriptions', icon: 'subscriptions', name: 'Prenumerationer' },
    { id: 'analytics', icon: 'analytics', name: 'Analys' },
    { id: 'settings', icon: 'settings', name: 'Inställningar' },
  ];

  const handleFabClick = () => {
    switch (activePage) {
      case 'dashboard':
      case 'transactions':
        setIsAddTxModalOpen(true);
        break;
      case 'savings':
        setIsAddSavingsModalOpen(true);
        break;
      case 'budgets':
        setIsAddBudgetModalOpen(true);
        break;
      case 'debts':
        setIsAddDebtModalOpen(true);
        break;
      case 'subscriptions':
        setIsAddSubscriptionModalOpen(true);
        break;
      default:
        setIsAddTxModalOpen(true);
        break;
    }
  };

  const renderPage = () => {
    // ⭐ VISA VERIFIERINGSSIDAN FÖRST OM DET ÄR EN VERIFIERINGSLÄNK
    if (isConfirmingEmail) {
      return <ConfirmEmail />;
    }
    
    switch (activePage) {
      case 'dashboard': return <Dashboard setActivePage={setActivePage} />;
      case 'transactions': return <Transactions />;
      case 'budgets': return <Budgets />;
      case 'savings': return <Savings />;
      case 'debts': return <Debts />;
      case 'invoices': return <Invoices />;
      case 'subscriptions': return <Subscriptions />;
      case 'analytics': return <Analytics />;
      case 'settings': return <Settings />;
      default: return <Dashboard setActivePage={setActivePage} />;
    }
  };

  const getFabIcon = () => {
    switch (activePage) {
      case 'savings': return 'savings';
      case 'budgets': return 'account_balance_wallet';
      case 'debts': return 'credit_card';
      case 'subscriptions': return 'subscriptions';
      default: return 'add';
    }
  };

  const showFab = () => {
    return !['invoices'].includes(activePage);
  };

  const percentChange = headerStats.income > 0 
    ? ((headerStats.balance / headerStats.income) * 100).toFixed(1) 
    : '0';

  const goToHome = () => {
    setActivePage('dashboard');
  };

  // Visa laddningsskärm medan vi kontrollerar inloggning
  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-[#131315] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Om inte inloggad och inte på verifieringssidan, visa inloggningssidan
  if (!isAuthenticated && !isConfirmingEmail) {
    return <Login onLogin={() => setIsAuthenticated(true)} />;
  }

  // Inloggad eller på verifieringssidan - visa appen/verifiering
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#131315] text-gray-900 dark:text-[#e4e2e4]">
      {!isConfirmingEmail && (
        <header className="bg-white dark:bg-[#131315] border-b border-gray-200 dark:border-[#353437] w-full top-0 sticky z-50 flex justify-between items-center px-5 h-16">
          <button 
            onClick={goToHome}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity active:scale-95"
          >
            <div className="w-8 h-8 rounded-lg bg-emerald-600 dark:bg-[#4edea3] flex items-center justify-center">
              <span className="text-white dark:text-[#003824] text-sm font-bold">M</span>
            </div>
            <span className="text-xl font-bold text-emerald-800 dark:text-[#4edea3]">
              Mizan
            </span>
          </button>
          
          <div className="flex items-center gap-4">
            <div className="relative">
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-[#353437] border border-gray-200 dark:border-[#353437] overflow-hidden hover:opacity-80 transition-opacity"
              >
                <span className="flex items-center justify-center w-full h-full text-sm">👤</span>
              </button>

              {showMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />
                  <div className="absolute right-0 top-12 w-64 bg-white dark:bg-[#131315] rounded-xl shadow-lg z-50 overflow-hidden border border-gray-200 dark:border-[#353437]">
                    <div className="p-3 border-b border-gray-100 dark:border-[#353437]">
                      <p className="font-semibold text-gray-900 dark:text-[#e4e2e4]">Meny</p>
                      <p className="text-xs text-gray-500 dark:text-[#bbcabf] mt-0.5">Välj sida att navigera till</p>
                    </div>
                    <div className="py-2 max-h-96 overflow-y-auto">
                      {pages.map(page => (
                        <button
                          key={page.id}
                          onClick={() => {
                            setActivePage(page.id);
                            setShowMenu(false);
                          }}
                          className={`w-full flex items-center gap-3 px-4 py-3 transition-colors ${
                            activePage === page.id
                              ? 'bg-emerald-50 dark:bg-[#4edea3]/20 text-emerald-700 dark:text-[#4edea3] font-semibold'
                              : 'hover:bg-gray-50 dark:hover:bg-[#353437]/30 text-gray-700 dark:text-[#bbcabf]'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[20px]">{page.icon}</span>
                          <span className="text-sm flex-1 text-left rtl:text-right">{page.name}</span>
                          {activePage === page.id && <span className="text-emerald-600 dark:text-[#4edea3] text-sm">✓</span>}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>
      )}

      <main className={`max-w-[1200px] mx-auto px-5 py-8 space-y-6 mb-24 ${isConfirmingEmail ? 'flex items-center justify-center min-h-screen' : ''}`}>
        {activePage === 'dashboard' && !isConfirmingEmail && (
          <section className="space-y-1">
            <h2 className="text-xs font-semibold text-gray-500 dark:text-[#bbcabf] tracking-wider">
              TOTALT SALDO
            </h2>
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="text-3xl font-bold text-gray-900 dark:text-[#e4e2e4]">
                {headerStats.balance.toLocaleString()} {currency}
              </span>
              <span className="text-sm text-gray-500 dark:text-[#bbcabf]">
                SEK
              </span>
            </div>
            <div className="flex items-center gap-2 text-emerald-600 dark:text-[#4edea3] text-xs font-semibold">
              <span className="material-symbols-outlined text-[16px]">trending_up</span>
              <span>+{percentChange}% denna månad</span>
              <span className="text-gray-500 dark:text-[#bbcabf] ml-1">
                (Inkomst: +{headerStats.income.toLocaleString()} kr)
              </span>
            </div>
          </section>
        )}

        {renderPage()}
      </main>

      {!isConfirmingEmail && showFab() && (
        <button
          onClick={handleFabClick}
          className="fixed bottom-24 right-6 w-14 h-14 bg-emerald-600 dark:bg-[#4edea3] text-white dark:text-[#003824] rounded-full shadow-lg flex items-center justify-center hover:scale-105 active:scale-95 transition-transform z-40"
        >
          <span className="material-symbols-outlined text-[28px]">{getFabIcon()}</span>
        </button>
      )}

      {!isConfirmingEmail && (
        <nav className="bg-white/90 dark:bg-[#131315]/90 backdrop-blur-xl border-t border-gray-200 dark:border-[#353437] fixed bottom-0 w-full z-50 flex justify-around items-center h-20 px-4">
          {pages.slice(0, 5).map(page => (
            <button
              key={page.id}
              onClick={() => setActivePage(page.id)}
              className={`flex flex-col items-center justify-center transition-all duration-150 active:scale-90 ${
                activePage === page.id
                  ? 'text-emerald-600 dark:text-[#4edea3] font-bold'
                  : 'text-gray-500 dark:text-[#bbcabf] hover:opacity-80'
              }`}
            >
              <span 
                className="material-symbols-outlined text-[24px]"
                style={activePage === page.id ? { fontVariationSettings: "'FILL' 1" } : {}}
              >
                {page.icon}
              </span>
              <span className="text-[11px] font-semibold mt-1">{page.name}</span>
            </button>
          ))}
        </nav>
      )}

      <AddTransactionModal isOpen={isAddTxModalOpen} onClose={() => setIsAddTxModalOpen(false)} />
      <AddSavingsGoalModal isOpen={isAddSavingsModalOpen} onClose={() => setIsAddSavingsModalOpen(false)} />
      <AddBudgetModal isOpen={isAddBudgetModalOpen} onClose={() => setIsAddBudgetModalOpen(false)} />
      <AddDebtModal isOpen={isAddDebtModalOpen} onClose={() => setIsAddDebtModalOpen(false)} />
      <AddSubscriptionModal isOpen={isAddSubscriptionModalOpen} onClose={() => setIsAddSubscriptionModalOpen(false)} />
    </div>
  );
}

export default App;