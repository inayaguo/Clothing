import { ClothingCard } from './ClothingCard';
import { useDrop } from 'react-dnd';
import { X } from 'lucide-react';

interface ClothingItem {
  id: string;
  imageUrl: string;
  category: string;
  createdAt: number;
  isBackgroundRemoved?: boolean;
  processingStatus?: 'pending' | 'processing' | 'completed' | 'failed';
  processingError?: string;
}

interface CategoryRowProps {
  category: string;
  items: ClothingItem[];
  onDelete: (id: string) => void;
  onDeleteCategory?: () => void;
  onMoveItem: (itemId: string, newCategory: string) => void;
}

export function CategoryRow({ category, items, onDelete, onDeleteCategory, onMoveItem }: CategoryRowProps) {
  const [{ isOver }, drop] = useDrop(() => ({
    accept: 'CLOTHING_ITEM',
    drop: (item: { id: string }) => {
      onMoveItem(item.id, category);
    },
    collect: (monitor) => ({
      isOver: !!monitor.isOver(),
    }),
  }));

  return (
    <div
      ref={drop as any}
      className={`space-y-4 p-4 rounded-3xl transition-colors duration-200 ${
        isOver ? 'bg-blue-50/50 ring-2 ring-blue-200 ring-dashed' : ''
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-bold text-[#1A1C1E]">{category}</h2>
          <span className="px-2 py-0.5 bg-[#EEF0FF] text-[#5D6DFF] text-xs font-bold rounded-md">
            {items.length}件
          </span>
        </div>
        
        {onDeleteCategory && (
          <button
            onClick={onDeleteCategory}
            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
            title="删除分类"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      
      <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide -mx-2 px-2">
        {items.map((item) => (
          <div key={item.id} className="flex-shrink-0 w-32">
            <ClothingCard item={item} onDelete={onDelete} />
          </div>
        ))}
      </div>
    </div>
  );
}
