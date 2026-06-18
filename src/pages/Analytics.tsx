import { useMemo, useState } from 'react';
import { useFinanceStore } from '../store/financeStore';

export const Analytics = () => {
const { transactions, categories, currency } = useFinanceStore();
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const currentYear = selectedYear;
  
  const availableYears = useMemo(() => {
    const years = new Set<number>();
    transactions.forEach(t => {
      const date = new Date(t.date);
      years.add(date.getFullYear());
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const date = new Date(t.date);
      if (date.getFullYear() !== currentYear) return false;
      if (selectedMonth !== 'all' && date.getMonth() !== selectedMonth) return false;
      return true;
    });
  }, [transactions, currentYear, selectedMonth]);

  const stats = useMemo(() => {
    const income = filteredTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const expenses = filteredTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const savings = income - expenses;
    const savingsRate = income > 0 ? (savings / income) * 100 : 0;
    
    return { income, expenses, savings, savingsRate };
  }, [filteredTransactions]);

  const categorySpending = useMemo(() => {
    const map = new Map<string, { amount: number; icon: string; color: string }>();
    
    categories.forEach(cat => {
      if (cat.type === 'expense') {
        map.set(cat.name, {
          amount: 0,
          icon: cat.icon || '💰',
          color: cat.color || '#10b981',
        });
      }
    });
    
    filteredTransactions.forEach(t => {
      if (t.type === 'expense') {
        const category = categories.find(c => c.id === t.categoryId);
        if (category && map.has(category.name)) {
          const existing = map.get(category.name)!;
          existing.amount += t.amount;
        }
      }
    });
    
    return Array.from(map.entries())
      .filter(([_, data]) => data.amount > 0)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.amount - a.amount);
  }, [filteredTransactions, categories]);

  const totalExpenses = categorySpending.reduce((sum, cat) => sum + cat.amount, 0);
  
  const chartColors = [
    '#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', 
    '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1', 
    '#14b8a6', '#d946ef', '#a855f7', '#22c55e', '#eab308'
  ];

  const chartSegments = useMemo(() => {
    let currentAngle = 0;
    const radius = 100;
    const center = 110;
    
    return categorySpending.map((cat, index) => {
      const percentage = (cat.amount / totalExpenses) * 100;
      const angle = (percentage / 100) * 360;
      const startAngle = currentAngle;
      const endAngle = currentAngle + angle;
      currentAngle = endAngle;
      
      const startRad = (startAngle - 90) * Math.PI / 180;
      const endRad = (endAngle - 90) * Math.PI / 180;
      
      const x1 = center + radius * Math.cos(startRad);
      const y1 = center + radius * Math.sin(startRad);
      const x2 = center + radius * Math.cos(endRad);
      const y2 = center + radius * Math.sin(endRad);
      
      const largeArcFlag = angle > 180 ? 1 : 0;
      
      return {
        ...cat,
        percentage,
        angle,
        color: chartColors[index % chartColors.length],
        path: `M ${center} ${center} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`,
      };
    });
  }, [categorySpending, totalExpenses]);

  const monthlyData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Maj', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dec'];
    return months.map((month, index) => {
      const monthTransactions = transactions.filter(t => {
        const date = new Date(t.date);
        return date.getFullYear() === currentYear && date.getMonth() === index;
      });
      
      const income = monthTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
      const expenses = monthTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
      
      return { month, income, expenses, savings: income - expenses };
    });
  }, [transactions, currentYear]);

  const maxValue = Math.max(...monthlyData.map(d => Math.max(d.income, d.expenses)), 1);
  const monthNames = [
    'Januari', 'Februari', 'Mars', 'April', 'Maj', 'Juni',
    'Juli', 'Augusti', 'September', 'Oktober', 'November', 'December'
  ];

  const top5Categories = categorySpending.slice(0, 5);
  const otherCategories = categorySpending.slice(5);
  const otherTotal = otherCategories.reduce((sum, cat) => sum + cat.amount, 0);

  const handleCategoryClick = (categoryName: string) => {
    if (selectedCategory === categoryName) {
      setSelectedCategory(null);
    } else {
      setSelectedCategory(categoryName);
    }
  };

  return (
    <div className="space-y-5 pb-24">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-2">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-[#e4e2e4]">
          Analys
        </h2>
        <div className="flex gap-2">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            className="px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-[#353437] text-gray-700 dark:text-[#bbcabf] text-sm font-medium border-none focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {availableYears.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
          
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value === 'all' ? 'all' : parseInt(e.target.value))}
            className="px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-[#353437] text-gray-700 dark:text-[#bbcabf] text-sm font-medium border-none focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">Hela året</option>
            {monthNames.map((name, idx) => (
              <option key={idx} value={idx}>{name.substring(0, 3)}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Huvudkort */}
      <div className="bg-gradient-to-r from-emerald-500 to-teal-500 dark:from-emerald-700 dark:to-teal-700 rounded-2xl p-4 text-white">
        <p className="text-xs font-semibold opacity-80 uppercase tracking-wider">
          {selectedMonth === 'all' ? `TOTAL FÖR ${selectedYear}` : `${monthNames[selectedMonth]} ${selectedYear}`}
        </p>
        <div className="flex justify-between items-end mt-2">
          <div>
            <p className="text-2xl font-bold">{stats.savings.toLocaleString()} {currency}</p>
            <p className="text-xs opacity-80 mt-0.5">Sparat</p>
          </div>
          <div className="text-right">
            <p className="text-base font-semibold">+{stats.income.toLocaleString()} {currency}</p>
            <p className="text-xs opacity-80">Inkomst</p>
            <p className="text-base font-semibold mt-1">-{stats.expenses.toLocaleString()} {currency}</p>
            <p className="text-xs opacity-80">Utgifter</p>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-white/20">
          <div className="flex justify-between text-xs">
            <span>Spargrad</span>
            <span className="font-semibold">{stats.savingsRate.toFixed(1)}%</span>
          </div>
          <div className="w-full bg-white/20 rounded-full h-1.5 mt-1">
            <div 
              className="bg-white h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(stats.savingsRate, 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* CIRKELDIAGRAM - MED TYDLIG TEXT I MITTEN */}
      {categorySpending.length > 0 && (
        <div className="bg-white dark:bg-[#131315] rounded-2xl p-4 border border-gray-200 dark:border-[#353437]">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold text-gray-900 dark:text-[#e4e2e4] text-base">Utgiftsfördelning</h3>
            <span className="text-xs font-medium text-gray-500 bg-gray-100 dark:bg-[#353437] px-2 py-1 rounded-full">
              Totalt: {totalExpenses.toLocaleString()} {currency}
            </span>
          </div>
          
          <div className="flex flex-col items-center gap-5">
            {/* Cirkeldiagram med förbättrad text i mitten */}
            <div className="relative flex-shrink-0">
              <svg width="220" height="220" viewBox="0 0 220 220" className="transform -rotate-90">
                {chartSegments.map((segment, idx) => (
                  <path
                    key={idx}
                    d={segment.path}
                    fill={segment.color}
                    stroke="#fff"
                    strokeWidth="2"
                    className="transition-all duration-300"
                    style={{ 
                      opacity: selectedCategory && selectedCategory !== segment.name ? 0.5 : 1
                    }}
                  />
                ))}
              </svg>
              {/* Förbättrad text i mitten - med bakgrund för bättre läsbarhet */}
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="bg-white/85 dark:bg-black/70 rounded-full w-28 h-28 flex flex-col items-center justify-center shadow-lg backdrop-blur-sm border border-gray-200 dark:border-gray-700">
                  <p className="text-xl font-bold text-gray-900 dark:text-white">
                    {totalExpenses.toLocaleString()}
                  </p>
                  <p className="text-[11px] font-semibold text-gray-600 dark:text-gray-300">{currency}</p>
                  <p className="text-[10px] text-gray-500 dark:text-gray-400">totalt</p>
                </div>
              </div>
            </div>
            
            {/* Kategorilista */}
            <div className="w-full max-h-64 overflow-y-auto pr-1 space-y-2">
              {top5Categories.map((cat, idx) => {
                const catColor = chartColors[idx % chartColors.length];
                const percentage = ((cat.amount / totalExpenses) * 100).toFixed(1);
                const isSelected = selectedCategory === cat.name;
                
                return (
                  <div 
                    key={idx}
                    onClick={() => handleCategoryClick(cat.name)}
                    className={`flex items-center justify-between p-2 rounded-xl transition-all cursor-pointer active:scale-[0.99] ${
                      isSelected
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/30'
                        : 'bg-gray-50 dark:bg-[#353437]/30'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div 
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-base flex-shrink-0"
                        style={{ backgroundColor: `${catColor}20` }}
                      >
                        <span>{cat.icon}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-gray-900 dark:text-[#e4e2e4] truncate">{cat.name}</p>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1 bg-gray-100 dark:bg-[#353437] rounded-full overflow-hidden max-w-[80px]">
                            <div 
                              className="h-full rounded-full"
                              style={{ width: `${percentage}%`, backgroundColor: catColor }}
                            />
                          </div>
                          <span className="text-xs text-gray-500 flex-shrink-0">{percentage}%</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0 ml-2">
                      <p className="text-sm font-bold text-gray-900 dark:text-[#e4e2e4]">
                        {cat.amount.toLocaleString()}
                      </p>
                    </div>
                  </div>
                );
              })}
              
              {/* Övrigt */}
              {otherCategories.length > 0 && (
                <div 
                  onClick={() => handleCategoryClick('Övrigt')}
                  className={`flex items-center justify-between p-2 rounded-xl transition-all cursor-pointer active:scale-[0.99] ${
                    selectedCategory === 'Övrigt'
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/30'
                      : 'bg-gray-50 dark:bg-[#353437]/30'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <div className="w-8 h-8 rounded-lg bg-gray-200 dark:bg-[#353437] flex items-center justify-center text-base flex-shrink-0">
                      <span>📦</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900 dark:text-[#e4e2e4]">Övrigt</p>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1 bg-gray-100 dark:bg-[#353437] rounded-full overflow-hidden max-w-[80px]">
                          <div 
                            className="h-full rounded-full bg-gray-400"
                            style={{ width: `${((otherTotal / totalExpenses) * 100).toFixed(1)}%` }}
                          />
                        </div>
                        <span className="text-xs text-gray-500 flex-shrink-0">{((otherTotal / totalExpenses) * 100).toFixed(1)}%</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 ml-2">
                    <p className="text-sm font-bold text-gray-900 dark:text-[#e4e2e4]">
                      {otherTotal.toLocaleString()}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {/* Detaljpanel */}
          {selectedCategory && (
            <div className="mt-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xl">
                    {selectedCategory === 'Övrigt' 
                      ? '📦' 
                      : categorySpending.find(c => c.name === selectedCategory)?.icon}
                  </span>
                  <div>
                    <p className="text-xs text-gray-500">Vald kategori</p>
                    <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">{selectedCategory}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">Andel av totalt</p>
                  <p className="text-sm font-bold text-emerald-600">
                    {selectedCategory === 'Övrigt'
                      ? ((otherTotal / totalExpenses) * 100).toFixed(1)
                      : chartSegments.find(s => s.name === selectedCategory)?.percentage.toFixed(1)}%
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedCategory(null)}
                className="mt-2 w-full py-1.5 text-xs font-medium text-emerald-600 bg-white/50 rounded-lg active:scale-95 transition-transform"
              >
                Stäng
              </button>
            </div>
          )}
        </div>
      )}

      {/* Månadstrend */}
      <div className="bg-white dark:bg-[#131315] rounded-xl p-4 border border-gray-200 dark:border-[#353437]">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-semibold text-gray-900 dark:text-[#e4e2e4] text-base">Månadstrend {selectedYear}</h3>
          <div className="flex gap-2">
            <div className="flex items-center gap-1">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
              <span className="text-[10px] text-gray-500">Ink</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2.5 h-2.5 rounded-full bg-rose-500"></div>
              <span className="text-[10px] text-gray-500">Utg</span>
            </div>
          </div>
        </div>
        <div className="space-y-2">
          {monthlyData.map((data, idx) => {
            const incomeHeight = (data.income / maxValue) * 100;
            const expenseHeight = (data.expenses / maxValue) * 100;
            const isPositive = data.savings >= 0;
            
            return (
              <div key={idx} className="flex items-center gap-2">
                <div className="w-8 text-xs font-medium text-gray-500">{data.month}</div>
                <div className="flex-1">
                  <div className="flex gap-0.5 h-8">
                    <div className="relative flex-1 bg-gray-100 dark:bg-[#353437] rounded-l-lg overflow-hidden">
                      <div 
                        className="absolute bottom-0 left-0 w-full bg-emerald-500 transition-all duration-500 rounded-l-lg"
                        style={{ height: `${incomeHeight}%`, maxHeight: '100%' }}
                      />
                    </div>
                    <div className="relative flex-1 bg-gray-100 dark:bg-[#353437] rounded-r-lg overflow-hidden">
                      <div 
                        className="absolute bottom-0 left-0 w-full bg-rose-500 transition-all duration-500 rounded-r-lg"
                        style={{ height: `${expenseHeight}%`, maxHeight: '100%' }}
                      />
                    </div>
                  </div>
                </div>
                <div className={`text-right text-xs font-semibold w-16 ${isPositive ? 'text-emerald-600' : 'text-rose-500'}`}>
                  {data.savings >= 0 ? '+' : ''}{data.savings.toLocaleString()}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Toppkategori tips */}
      {categorySpending[0] && (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20 rounded-xl p-3 border border-amber-200 dark:border-amber-800/30">
          <div className="flex items-start gap-2">
            <div className="text-2xl">{categorySpending[0].icon}</div>
            <div className="flex-1">
              <p className="text-xs text-gray-500">Största utgiftsposten</p>
              <p className="text-sm font-semibold text-gray-900 dark:text-[#e4e2e4]">{categorySpending[0].name}</p>
              <p className="text-base font-bold text-amber-600 dark:text-amber-400">
                {categorySpending[0].amount.toLocaleString()} {currency}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">
                {((categorySpending[0].amount / totalExpenses) * 100).toFixed(0)}% av totala utgifter
              </p>
              <div className="mt-2 p-1.5 rounded-lg bg-white/60 dark:bg-black/20">
                <p className="text-xs text-gray-600 dark:text-[#bbcabf]">
                  💡 Minska med 20% = spara {(categorySpending[0].amount * 0.2).toLocaleString()} {currency}!
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Smart insikt */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 rounded-xl p-3 border border-blue-200 dark:border-blue-800/30">
        <div className="flex items-start gap-2">
          <span className="material-symbols-outlined text-blue-500 text-lg">lightbulb</span>
          <div>
            <p className="text-xs font-semibold text-blue-700 dark:text-blue-300">Smart insikt</p>
            <p className="text-xs text-gray-700 dark:text-[#bbcabf] mt-0.5">
              {stats.savingsRate > 20 
                ? "🌟 Fantastiskt! Du sparar över 20% av din inkomst!"
                : stats.savingsRate > 10
                ? "👍 Bra jobbat! Du sparar över 10% av din inkomst!"
                : stats.savingsRate > 0
                ? "📈 Du sparar, men det finns utrymme för förbättring."
                : "⚠️ Du spenderar mer än du tjänar. Se över din budget!"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};