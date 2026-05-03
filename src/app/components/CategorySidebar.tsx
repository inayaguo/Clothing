import { Plus, LayoutGrid, Trash2 } from 'lucide-react';
import { useState } from 'react';

interface CategorySidebarProps {
  categories: { name: string; count: number }[];
  selectedFilter: string;
  onSelectFilter: (category: string) => void;
  onAddCategory: (name: string) => void;
}

export function CategorySidebar({
  categories,
  selectedFilter,
  onSelectFilter,
  onAddCategory,
}: CategorySidebarProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const handleAddCategory = () => {
    if (newCategoryName.trim()) {
      onAddCategory(newCategoryName.trim());
      setNewCategoryName('');
      setIsAdding(false);
    }
  };

  return (
    <div className="w-64 bg-white border-r border-gray-200 flex flex-col h-full flex-shrink-0">
      <div className="p-6 border-b border-gray-100">
        <h2 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          衣橱助手
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        <p className="px-2 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
          所有分类
        </p>
        {categories.map((category) => (
          <button
            key={category.name}
            onClick={() => onSelectFilter(category.name)}
            className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between transition-all duration-200 group ${
              selectedFilter === category.name
                ? 'bg-blue-50 text-blue-600 shadow-sm'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center gap-3">
              <LayoutGrid className={`w-4 h-4 ${selectedFilter === category.name ? 'text-blue-500' : 'text-gray-400 group-hover:text-gray-500'}`} />
              <span className="font-medium">{category.name}</span>
            </div>
            <span className={`text-xs px-2 py-0.5 rounded-full ${
              selectedFilter === category.name
                ? 'bg-blue-100 text-blue-600'
                : 'bg-gray-100 text-gray-500'
            }`}>
              {category.count}
            </span>
          </button>
        ))}
      </div>

      <div className="p-4 border-t border-gray-100">
        {isAdding ? (
          <div className="space-y-2">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddCategory()}
              placeholder="分类名称..."
              className="w-full px-3 py-2 border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              autoFocus
            />
            <div className="flex gap-2">
              <button
                onClick={handleAddCategory}
                className="flex-1 px-3 py-1.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm font-medium transition-colors"
              >
                添加
              </button>
              <button
                onClick={() => {
                  setIsAdding(false);
                  setNewCategoryName('');
                }}
                className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 text-sm font-medium transition-colors"
              >
                取消
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setIsAdding(true)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 border-2 border-dashed border-gray-200 rounded-xl text-gray-500 hover:border-blue-400 hover:text-blue-500 transition-all duration-200 font-medium text-sm"
          >
            <Plus className="w-4 h-4" />
            新建分类
          </button>
        )}
      </div>
    </div>
  );
}
