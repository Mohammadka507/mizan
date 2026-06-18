import { useState } from 'react';
import { useFinanceStore } from '../store/financeStore';

export const CategoryManager = () => {
  const { categories, addCategory, updateCategory, deleteCategory } = useFinanceStore();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    icon: '📌',
    color: '#6366f1',
    type: 'expense' as 'income' | 'expense'
  });

  const iconOptions = [
    '🍔', '🏠', '🚗', '🎬', '🛍️', '💊', '📚', '✈️', '📄', '🔄',
    '💰', '✨', '🎁', '📈', '🏋️', '☕', '🍺', '🎮', '👕', '💇',
    '🎯', '💳', '🏦', '📱', '💻', '🎵', '📺', '⚡', '💡', '🌱'
  ];

  const colorOptions = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
    '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
    '#E74C3C', '#2ECC71', '#3498DB', '#9B59B6', '#F39C12'
  ];

  const handleSubmit = async () => {
    if (!formData.name) return;
    
    const categoryData = {
      name: formData.name,
      icon: formData.icon,
      color: formData.color,
      type: formData.type
    };

    if (editing) {
      const originalCat = categories.find(c => c.id === editing.id);
      if (originalCat?.isDefault) {
        // Tillåt endast ändring av icon och color för standardkategorier
        await updateCategory(editing.id!, {
          icon: formData.icon,
          color: formData.color
        });
      } else {
        await updateCategory(editing.id!, categoryData);
      }
    } else {
      await addCategory(categoryData);
    }
    
    setShowForm(false);
    setEditing(null);
    setFormData({
      name: '',
      icon: '📌',
      color: '#6366f1',
      type: 'expense'
    });
  };

  const handleDelete = async (id: number, isDefault: boolean) => {
    if (isDefault) {
      alert('❌ Standardkategorier kan inte raderas!');
      return;
    }
    if (confirm('Är du säker på att du vill radera denna kategori?')) {
      await deleteCategory(id);
    }
  };

  const handleEdit = (cat: any) => {
    setEditing(cat);
    setFormData({
      name: cat.name,
      icon: cat.icon,
      color: cat.color,
      type: cat.type
    });
    setShowForm(true);
  };

  const expenseCats = categories.filter(c => c.type === 'expense');
  const incomeCats = categories.filter(c => c.type === 'income');

  return (
    <div className="max-w-md mx-auto px-4 py-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Kategorier</h1>
        <button onClick={() => setShowForm(true)} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm">
          + Lägg till kategori
        </button>
      </div>

      {/* UTGIFTSKATEGORIER */}
      <div className="mb-6">
        <h2 className="text-sm font-semibold text-gray-500 mb-2">Utgiftskategorier</h2>
        <div className="space-y-2">
          {expenseCats.map(cat => (
            <div key={cat.id} className="bg-white dark:bg-gray-800 rounded-xl p-3 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${cat.color}20` }}>
                  <span className="text-xl">{cat.icon}</span>
                </div>
                <div>
                  <p className="font-medium">
                    {cat.name}
                    {cat.isDefault && (
                      <span className="ml-2 text-xs bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded-full">
                        Standard
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-gray-400">Utgift</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(cat)}
                  className="text-blue-500 text-sm"
                >
                  Redigera
                </button>
                {!cat.isDefault && (
                  <button 
                    onClick={() => handleDelete(cat.id!, cat.isDefault)} 
                    className="text-red-500 text-sm"
                  >
                    Radera
                  </button>
                )}
                {cat.isDefault && (
                  <span className="text-gray-400 text-sm italic">Skyddad</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* INKOMSTKATEGORIER */}
      <div>
        <h2 className="text-sm font-semibold text-gray-500 mb-2">Inkomstkategorier</h2>
        <div className="space-y-2">
          {incomeCats.map(cat => (
            <div key={cat.id} className="bg-white dark:bg-gray-800 rounded-xl p-3 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${cat.color}20` }}>
                  <span className="text-xl">{cat.icon}</span>
                </div>
                <div>
                  <p className="font-medium">
                    {cat.name}
                    {cat.isDefault && (
                      <span className="ml-2 text-xs bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded-full">
                        Standard
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-gray-400">Inkomst</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(cat)}
                  className="text-blue-500 text-sm"
                >
                  Redigera
                </button>
                {!cat.isDefault && (
                  <button 
                    onClick={() => handleDelete(cat.id!, cat.isDefault)} 
                    className="text-red-500 text-sm"
                  >
                    Radera
                  </button>
                )}
                {cat.isDefault && (
                  <span className="text-gray-400 text-sm italic">Skyddad</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* MODAL FÖR LÄGG TILL/REDIGERA KATEGORI */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">
                {editing 
                  ? (editing.isDefault ? 'Redigera (begränsad)' : 'Redigera kategori')
                  : 'Lägg till kategori'
                }
              </h2>
              <button onClick={() => { setShowForm(false); setEditing(null); }} className="text-gray-400 text-2xl">×</button>
            </div>

            {/* Namn - disabled för standardkategorier */}
            <input
              type="text"
              placeholder="Kategorinamn"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              disabled={editing?.isDefault}
              className={`w-full p-3 border rounded-lg mb-3 ${editing?.isDefault ? 'bg-gray-100 dark:bg-gray-700 text-gray-500' : ''}`}
            />
            
            {editing?.isDefault && (
              <p className="text-xs text-amber-600 -mt-2 mb-3">Standardkategorins namn kan inte ändras</p>
            )}

            {/* Typ - disabled för standardkategorier */}
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as 'income' | 'expense' })}
              disabled={editing?.isDefault}
              className={`w-full p-3 border rounded-lg mb-3 ${editing?.isDefault ? 'bg-gray-100 dark:bg-gray-700 text-gray-500' : ''}`}
            >
              <option value="expense">Utgift</option>
              <option value="income">Inkomst</option>
            </select>

            {/* Ikon - alltid tillgänglig */}
            <div className="mb-3">
              <p className="text-sm mb-2">Ikon</p>
              <div className="grid grid-cols-8 gap-2 max-h-32 overflow-y-auto p-2 bg-gray-50 rounded-lg">
                {iconOptions.map(icon => (
                  <button
                    key={icon}
                    onClick={() => setFormData({ ...formData, icon })}
                    className={`text-2xl p-2 rounded-lg ${formData.icon === icon ? 'bg-indigo-100 ring-2 ring-indigo-500' : 'hover:bg-gray-200'}`}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>

            {/* Färg - alltid tillgänglig */}
            <div className="mb-4">
              <p className="text-sm mb-2">Färg</p>
              <div className="flex flex-wrap gap-2">
                {colorOptions.map(color => (
                  <button
                    key={color}
                    onClick={() => setFormData({ ...formData, color })}
                    className={`w-8 h-8 rounded-full ${formData.color === color ? 'ring-2 ring-offset-2 ring-indigo-500' : ''}`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            <button 
              onClick={handleSubmit} 
              className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold"
            >
              {editing ? 'Spara' : 'Lägg till'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};