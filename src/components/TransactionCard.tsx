interface TransactionCardProps {
  transaction: {
    id?: number;
    amount: number;
    type: 'income' | 'expense';
    categoryName: string;
    categoryIcon: string;
    note?: string;
    date: Date;
  };
  onDelete: () => void;
}

export const TransactionCard = ({ transaction, onDelete }: TransactionCardProps) => {
  const date = new Date(transaction.date).toLocaleDateString('sv-SE', { 
    day: 'numeric', 
    month: 'short' 
  });

  return (
    <div className="group flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-700 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-xl px-2 transition-all duration-200">
      <div className="flex items-center gap-3">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${transaction.type === 'income' ? 'bg-green-100 dark:bg-green-900/30' : 'bg-red-100 dark:bg-red-900/30'}`}>
          <span className="text-2xl">{transaction.categoryIcon}</span>
        </div>
        <div>
          <p className="font-medium text-gray-800 dark:text-white">{transaction.categoryName}</p>
          {transaction.note && <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{transaction.note}</p>}
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{date}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <p className={`font-bold ${transaction.type === 'income' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
          {transaction.type === 'income' ? '+' : '-'}{transaction.amount.toLocaleString()} kr
        </p>
        <button 
          onClick={onDelete} 
          className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-700"
          aria-label="Ta bort transaktion"
        >
          <span className="text-gray-400 hover:text-red-500 text-lg">🗑️</span>
        </button>
      </div>
    </div>
  );
};