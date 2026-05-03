import { Loader2, X, Wand2 } from 'lucide-react';
import { useDrag } from 'react-dnd';

interface ClothingItem {
  id: string;
  imageUrl: string;
  category: string;
  createdAt: number;
  isBackgroundRemoved?: boolean;
  processingStatus?: 'pending' | 'processing' | 'completed' | 'failed';
  processingError?: string;
}

interface ClothingCardProps {
  item: ClothingItem;
  onDelete: (id: string) => void;
}

const FALLBACK_IMAGE_SRC =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjMwMCIgdmlld0JveD0iMCAwIDMwMCAzMDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAvc3ZnIiByb2xlPSJpbWciIGFyaWEtbGFiZWw9IuWbvueJh+WKoOi9veWksei0pSI+PHJlY3Qgd2lkdGg9IjMwMCIgaGVpZ2h0PSIzMDAiIGZpbGw9IiNGOEY5RkUiLz48cmVjdCB4PSI3NSIgeT0iODAiIHdpZHRoPSIxNTAiIGhlaWdodD0iMTQwIiByeD0iMTYiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0M3Q0VEMSIgc3Ryb2tlLXdpZHRoPSI4Ii8+PGNpcmNsZSBjeD0iMTIxIiBjeT0iMTIzIiByPSIxNSIgZmlsbD0iI0M3Q0VEMSIvPjxwYXRoIGQ9Ik04NiAxOTVsNDMtNDggMzAgMzMgMjEtMjIgMzQgMzciIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0M3Q0VEMSIgc3Ryb2tlLXdpZHRoPSI4IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiLz48dGV4IHg9IjE1MCIgeT0iMjUzIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXNpemU9IjE4IiBmb250LWZhbWlseT0iQXJpYWwsICdQaW5nRmFuZyBTQycsICdIZWl0aSBTQycsIHNhbnMtc2VyaWYiIGZpbGw9IiM4Qjk1QTYiPuWbvueJh+WKoOi9veWksei0pTwvdGV4Pjwvc3ZnPg==';

export function ClothingCard({ item, onDelete }: ClothingCardProps) {
  const isProcessing = item.processingStatus === 'pending' || item.processingStatus === 'processing';

  const [{ isDragging }, drag] = useDrag(() => ({
    type: 'CLOTHING_ITEM',
    item: { id: item.id },
    collect: (monitor) => ({
      isDragging: !!monitor.isDragging(),
    }),
  }));

  return (
    <div
      ref={drag as any}
      className={`relative group bg-white rounded-2xl shadow-sm border border-[#F0F2F8] overflow-hidden hover:shadow-md transition-all duration-300 ${
        isDragging ? 'opacity-40 cursor-grabbing' : 'cursor-grab'
      }`}
    >
      <div className="aspect-square bg-white flex items-center justify-center p-2 pointer-events-none">
        <img
          src={item.imageUrl}
          alt={`${item.category} 衣物`}
          className="w-full h-full object-contain"
          loading="lazy"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.onerror = null;
            target.src = FALLBACK_IMAGE_SRC;
            console.error('Image load failed for URL:', item.imageUrl);
          }}
        />
      </div>

      {isProcessing && (
        <div className="absolute inset-0 bg-white/70 backdrop-blur-[1px] flex flex-col items-center justify-center gap-2 text-blue-600">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-[10px] font-bold">处理中</span>
        </div>
      )}
      
      {item.isBackgroundRemoved && (
        <div className="absolute top-2 left-2 p-1 bg-purple-500/80 backdrop-blur-sm text-white rounded-md shadow-sm" title="已去背景">
          <Wand2 className="w-3 h-3" />
        </div>
      )}

      {item.processingStatus === 'failed' && (
        <div className="absolute bottom-2 left-2 right-2 px-2 py-1 bg-red-50 text-red-500 rounded-md text-[10px] font-bold text-center shadow-sm">
          去背景失败
        </div>
      )}

      <button
        onClick={(e) => {
          e.stopPropagation();
          onDelete(item.id);
        }}
        className="absolute top-2 right-2 bg-red-500/10 text-red-500 rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 hover:text-white"
        aria-label="删除"
      >
        <X className="w-3 h-3" />
      </button>
    </div>
  );
}
