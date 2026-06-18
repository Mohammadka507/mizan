import type { Transaction, Category } from '../db/database';

// Get category name helper
const getCategoryName = (categoryId: number, categories: Category[]) => {
  const cat = categories.find(c => c.id === categoryId);
  return cat?.name || 'Unknown';
};

// Export to CSV
export const exportToCSV = (transactions: Transaction[], categories: Category[]) => {
  if (transactions.length === 0) {
    alert('No transactions to export');
    return;
  }

  const headers = ['Date', 'Amount', 'Type', 'Category', 'Note'];
  
  const rows = transactions.map(t => [
    new Date(t.date).toLocaleDateString('sv-SE'),
    t.amount.toString(),
    t.type === 'income' ? 'Income' : 'Expense',
    getCategoryName(t.categoryId, categories),
    t.note || ''
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.setAttribute('download', `mizan_transactions_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// Export to Excel
export const exportToExcel = (transactions: Transaction[], categories: Category[]) => {
  if (transactions.length === 0) {
    alert('No transactions to export');
    return;
  }

  const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const balance = totalIncome - totalExpenses;
  
  let html = `<!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <title>Mizan Finance Export</title>
        <style>
          * { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
          body { padding: 40px; max-width: 1200px; margin: 0 auto; }
          h1 { color: #4f46e5; margin-bottom: 10px; }
          .subtitle { color: #6b7280; margin-bottom: 30px; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px; }
          .summary { background: #f3f4f6; padding: 20px; border-radius: 12px; margin: 20px 0; display: flex; gap: 20px; flex-wrap: wrap; }
          .summary-card { flex: 1; min-width: 150px; text-align: center; padding: 15px; background: white; border-radius: 10px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
          .summary-card h3 { margin: 0 0 5px 0; color: #6b7280; font-size: 12px; text-transform: uppercase; }
          .summary-card .income { color: #10b981; font-size: 20px; font-weight: bold; margin: 0; }
          .summary-card .expense { color: #ef4444; font-size: 20px; font-weight: bold; margin: 0; }
          .summary-card .balance { color: #4f46e5; font-size: 20px; font-weight: bold; margin: 0; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th { background: #4f46e5; color: white; padding: 12px; text-align: left; font-weight: 600; }
          td { padding: 10px 12px; border-bottom: 1px solid #e5e7eb; }
          tr:hover { background: #f9fafb; }
          .income-row td:first-child { border-left: 3px solid #10b981; }
          .expense-row td:first-child { border-left: 3px solid #ef4444; }
          .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #9ca3af; border-top: 1px solid #e5e7eb; padding-top: 20px; }
        </style>
      </head>
      <body>
        <h1>💰 Mizan Finance Report</h1>
        <div class="subtitle">Generated: ${new Date().toLocaleString()}</div>
        
        <div class="summary">
          <div class="summary-card">
            <h3>Total Income</h3>
            <p class="income">+${totalIncome.toLocaleString()} SEK</p>
          </div>
          <div class="summary-card">
            <h3>Total Expenses</h3>
            <p class="expense">-${totalExpenses.toLocaleString()} SEK</p>
          </div>
          <div class="summary-card">
            <h3>Net Balance</h3>
            <p class="balance">${balance.toLocaleString()} SEK</p>
          </div>
        </div>

        <h2>Transaction History</h2>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Amount</th>
              <th>Type</th>
              <th>Category</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>`;

  transactions.forEach(t => {
    html += `
            <tr class="${t.type}-row">
              <td>${new Date(t.date).toLocaleDateString('sv-SE')}</td>
              <td>${t.amount.toLocaleString()} SEK</td>
              <td>${t.type === 'income' ? 'Income' : 'Expense'}</td>
              <td>${getCategoryName(t.categoryId, categories)}</td>
              <td>${t.note || '-'}</td>
            </tr>`;
  });

  html += `
          </tbody>
        </table>

        <div class="footer">
          <p>Mizan Finance - Personal Finance Manager</p>
          <p>© ${new Date().getFullYear()} Mizan</p>
        </div>
      </body>
    </html>`;

  const blob = new Blob([html], { type: 'application/vnd.ms-excel' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.setAttribute('download', `mizan_export_${new Date().toISOString().split('T')[0]}.xls`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// Export to PDF
export const exportToPDF = (transactions: Transaction[], categories: Category[]) => {
  if (transactions.length === 0) {
    alert('No transactions to export');
    return;
  }

  const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const balance = totalIncome - totalExpenses;

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to export PDF');
    return;
  }

  printWindow.document.write(`<!DOCTYPE html>
    <html>
      <head>
        <title>Mizan Finance Report</title>
        <style>
          * { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
          body { margin: 40px; color: #1a1a2e; }
          h1 { color: #4f46e5; font-size: 28px; margin-bottom: 5px; }
          .date { color: #6b7280; margin-bottom: 30px; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px; }
          .summary { background: #f3f4f6; padding: 20px; border-radius: 12px; margin: 20px 0; display: flex; gap: 20px; }
          .summary-card { flex: 1; text-align: center; padding: 15px; background: white; border-radius: 10px; }
          .summary-card h3 { margin: 0 0 5px 0; color: #6b7280; font-size: 12px; }
          .income { color: #10b981; font-size: 20px; font-weight: bold; }
          .expense { color: #ef4444; font-size: 20px; font-weight: bold; }
          .balance { color: #4f46e5; font-size: 20px; font-weight: bold; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th { background: #4f46e5; color: white; padding: 10px; text-align: left; }
          td { padding: 8px 10px; border-bottom: 1px solid #e5e7eb; }
          .footer { margin-top: 40px; text-align: center; font-size: 11px; color: #9ca3af; border-top: 1px solid #e5e7eb; padding-top: 20px; }
          @media print {
            body { margin: 20px; }
            button { display: none; }
          }
        </style>
      </head>
      <body>
        <h1>💰 Mizan Finance Report</h1>
        <div class="date">Generated: ${new Date().toLocaleString()}</div>
        
        <div class="summary">
          <div class="summary-card">
            <h3>Total Income</h3>
            <p class="income">+${totalIncome.toLocaleString()} SEK</p>
          </div>
          <div class="summary-card">
            <h3>Total Expenses</h3>
            <p class="expense">-${totalExpenses.toLocaleString()} SEK</p>
          </div>
          <div class="summary-card">
            <h3>Net Balance</h3>
            <p class="balance">${balance.toLocaleString()} SEK</p>
          </div>
        </div>

        <h2>Transaction History</h2>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Amount</th>
              <th>Type</th>
              <th>Category</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>`);

  transactions.forEach(t => {
    printWindow.document.write(`
            <tr>
              <td>${new Date(t.date).toLocaleDateString('sv-SE')}</td>
              <td>${t.amount.toLocaleString()} SEK</td>
              <td>${t.type === 'income' ? 'Income' : 'Expense'}</td>
              <td>${getCategoryName(t.categoryId, categories)}</td>
              <td>${t.note || '-'}</td>
            </tr>`);
  });

  printWindow.document.write(`
          </tbody>
        </table>

        <div class="footer">
          <p>Mizan Finance - Personal Finance Manager</p>
          <p>© ${new Date().getFullYear()} Mizan</p>
        </div>

        <div style="text-align: center; margin-top: 30px;">
          <button onclick="window.print()" style="padding: 10px 20px; background: #4f46e5; color: white; border: none; border-radius: 8px; cursor: pointer;">🖨️ Print / Save as PDF</button>
        </div>
      </body>
    </html>`);

  printWindow.document.close();
};