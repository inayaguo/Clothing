import { Upload, Wand2, X, Plus, Sparkles } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

interface UploadDialogProps {
  categories: string[];
  isOpen: boolean;
  onClose: () => void;
  onUpload: (files: File[], category: string, removeBackground: boolean) => void;
  onAddCategory: (name: string) => void;
}

export function UploadDialog({ categories, isOpen, onClose, onUpload, onAddCategory }: UploadDialogProps) {
  const [selectedCategory, setSelectedCategory] = useState('');
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [pendingFiles, setPendingFiles] = useState<{ file: File; preview: string }[]>([]);
  const removeBackground = false;
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 当分类列表更新时，如果当前选择的分类已不存在，则重置选择
  useEffect(() => {
    if (selectedCategory && !categories.includes(selectedCategory)) {
      setSelectedCategory('');
    }
  }, [categories, selectedCategory]);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const newPending = files
      .filter(file => file.type.startsWith('image/'))
      .map(file => ({
        file,
        preview: URL.createObjectURL(file)
      }));
    
    setPendingFiles(prev => [...prev, ...newPending]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removePendingFile = (index: number) => {
    setPendingFiles(prev => {
      const updated = [...prev];
      URL.revokeObjectURL(updated[index].preview);
      updated.splice(index, 1);
      return updated;
    });
  };

  const handleUploadClick = () => {
    if (pendingFiles.length > 0 && selectedCategory) {
      onUpload(pendingFiles.map(p => p.file), selectedCategory, removeBackground);
      // 清理预览 URL
      pendingFiles.forEach(p => URL.revokeObjectURL(p.preview));
      setPendingFiles([]);
    }
  };

  const handleClose = () => {
    pendingFiles.forEach(p => URL.revokeObjectURL(p.preview));
    setPendingFiles([]);
    onClose();
  };

  const handleAddNewCategory = () => {
    const trimmed = newCategoryName.trim();
    if (trimmed) {
      onAddCategory(trimmed);
      setSelectedCategory(trimmed);
      setNewCategoryName('');
      setIsAddingCategory(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={handleClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-800">添加新衣物</h2>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto scrollbar-hide">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-gray-700">1. 选择分类</label>
              {!isAddingCategory && (
                <button
                  onClick={() => setIsAddingCategory(true)}
                  className="text-xs text-blue-500 hover:text-blue-600 font-medium flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> 新建分类
                </button>
              )}
            </div>
            
            {isAddingCategory ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddNewCategory()}
                  placeholder="分类名称..."
                  className="flex-1 px-3 py-2 border border-blue-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                  autoFocus
                />
                <button onClick={handleAddNewCategory} className="px-4 py-2 bg-blue-500 text-white rounded-xl text-sm font-bold">确定</button>
                <button onClick={() => setIsAddingCategory(false)} className="px-4 py-2 bg-gray-100 text-gray-600 rounded-xl text-sm font-bold">取消</button>
              </div>
            ) : (
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-sm appearance-none"
              >
                <option value="">点击选择分类...</option>
                {categories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            )}
          </div>

          <div className="space-y-3">
            <label className="text-sm font-semibold text-gray-700 block">2. 选择图片 ({pendingFiles.length})</label>
            
            <div className="grid grid-cols-3 gap-3">
              {pendingFiles.map((p, i) => (
                <div key={i} className="relative aspect-square rounded-xl overflow-hidden border border-gray-100 bg-gray-50 group">
                  <img src={p.preview} className="w-full h-full object-contain" alt="preview" />
                  <button 
                    onClick={() => removePendingFile(i)}
                    className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
              <label className="aspect-square border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 hover:border-blue-300 transition-all text-gray-400">
                <Plus className="w-6 h-6 mb-1" />
                <span className="text-[10px]">继续添加</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-50 space-y-4">
            <button
              type="button"
              disabled
              onClick={() => {}}
              className="w-full flex items-center justify-between p-4 rounded-2xl border transition-all bg-gray-50 border-gray-100 text-gray-400 cursor-not-allowed opacity-60"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-white shadow-sm">
                  <Sparkles className="w-5 h-5 text-gray-300" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-bold">智能去背景</p>
                  <p className="text-xs opacity-70">暂未开放</p>
                </div>
              </div>
              <div className="w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all bg-white border-gray-200" />
            </button>

            <button
              onClick={handleUploadClick}
              disabled={pendingFiles.length === 0 || !selectedCategory}
              className={`w-full py-4 rounded-2xl font-bold text-white shadow-lg transition-all ${
                pendingFiles.length > 0 && selectedCategory
                ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-200 active:scale-[0.98]'
                : 'bg-gray-300 cursor-not-allowed shadow-none'
              }`}
            >
              开始上传 ({pendingFiles.length}件)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
