import { X, RotateCcw, Trash2 } from 'lucide-react';

interface ClothingItem {
  id: string;
  imageUrl: string;
  category: string;
  createdAt: number;
}

interface RecycleBinDialogProps {
  isOpen: boolean;
  onClose: () => void;
  items: ClothingItem[];
  onRestore: (id: string) => void;
  onPermanentDelete: (id: string) => void;
  onClearAll: () => void;
}

const FALLBACK_IMAGE_SRC =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjMwMCIgdmlld0JveD0iMCAwIDMwMCAzMDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAvc3ZnIiByb2xlPSJpbWciIGFyaWEtbGFiZWw9IuWbvueJh+WKoOi9veWksei0pSI+PHJlY3Qgd2lkdGg9IjMwMCIgaGVpZ2h0PSIzMDAiIGZpbGw9IiNGOEY5RkUiLz48cmVjdCB4PSI3NSIgeT0iODAiIHdpZHRoPSIxNTAiIGhlaWdodD0iMTQwIiByeD0iMTYiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0M3Q0VEMSIgc3Ryb2tlLXdpZHRoPSI4Ii8+PGNpcmNsZSBjeD0iMTIxIiBjeT0iMTIzIiByPSIxNSIgZmlsbD0iI0M3Q0VEMSIvPjxwYXRoIGQ9Ik04NiAxOTVsNDMtNDggMzAgMzMgMjEtMjIgMzQgMzciIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0M3Q0VEMSIgc3Ryb2tlLXdpZHRoPSI4IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiLz48dGV4IHg9IjE1MCIgeT0iMjUzIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXNpemU9IjE4IiBmb250LWZhbWlseT0iQXJpYWwsICdQaW5nRmFuZyBTQycsICdIZWl0aSBTQycsIHNhbnMtc2VyaWYiIGZpbGw9IiM4Qjk1QTYiPuWbvueJh+WKoOi9veWksei0pTwvdGV4Pjwvc3ZnPg==';

export function RecycleBinDialog({
  isOpen,
  onClose,
  items,
  onRestore,
  onPermanentDelete,
  onClearAll,
}: RecycleBinDialogProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl m-4 max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <h2>衣物回收站</h2>
            <span className="text-sm text-gray-500">({items.length} 件)</span>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {items.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {items.map((item) => (
                <div key={item.id} className="relative group">
                  <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
                    <img
                      src={item.imageUrl}
                      alt={`${item.category} 衣物`}
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.onerror = null;
                        target.src = FALLBACK_IMAGE_SRC;
                      }}
                    />
                  </div>
                  <div className="mt-2 text-xs text-gray-500 text-center">{item.category}</div>
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                    <button
                      onClick={() => onRestore(item.id)}
                      className="p-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                      title="恢复"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onPermanentDelete(item.id)}
                      className="p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                      title="永久删除"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-400">
              <Trash2 className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p>回收站是空的</p>
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 border-t border-gray-200">
            <button
              onClick={onClearAll}
              className="w-full px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
            >
              清空回收站
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
