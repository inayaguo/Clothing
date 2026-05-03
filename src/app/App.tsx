import { useState, useEffect } from 'react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { CategoryRow } from './components/CategoryRow';
import { UploadDialog } from './components/UploadDialog';
import { RecycleBinDialog } from './components/RecycleBinDialog';
import { AuthForm } from './components/Auth/AuthForm';
import { supabase } from '../lib/supabase';
import { toast, Toaster } from 'sonner';
import { Plus, Trash2, LayoutGrid, X, LogOut, Loader2 } from 'lucide-react';

interface ClothingItem {
  id: string;
  imageUrl: string;
  category: string;
  createdAt: number;
  isBackgroundRemoved?: boolean;
  userId?: string;
  originalImageUrl?: string;
  processedImageUrl?: string;
  storagePath?: string;
  processedStoragePath?: string;
  processingStatus?: 'pending' | 'processing' | 'completed' | 'failed';
  processingError?: string;
}

interface ClothingItemRow {
  id: string;
  image_url: string;
  category: string;
  created_at?: string;
  is_background_removed?: boolean;
  user_id?: string;
  original_image_url?: string;
  processed_image_url?: string;
  storage_path?: string;
  processed_storage_path?: string;
  processing_status?: 'pending' | 'processing' | 'completed' | 'failed';
  processing_error?: string;
}

const DEFAULT_CATEGORIES = ['短袖', '长裤', '长裙', '外套', '配饰'];
const ENABLE_BACKGROUND_REMOVAL = false;

const normalizeClothingItem = (item: ClothingItem | ClothingItemRow): ClothingItem => {
  if ('imageUrl' in item) return item;

  return {
    id: item.id,
    imageUrl: item.image_url,
    category: item.category,
    createdAt: item.created_at ? new Date(item.created_at).getTime() : Date.now(),
    isBackgroundRemoved: item.is_background_removed,
    userId: item.user_id,
    originalImageUrl: item.original_image_url,
    processedImageUrl: item.processed_image_url,
    storagePath: item.storage_path,
    processedStoragePath: item.processed_storage_path,
    processingStatus: item.processing_status,
    processingError: item.processing_error,
  };
};

export default function App() {
  const [items, setItems] = useState<ClothingItem[]>([]);
  const [recycleBin, setRecycleBin] = useState<ClothingItem[]>([]);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [isRecycleBinOpen, setIsRecycleBinOpen] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<string>('全部');
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // 监听认证状态变化
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // 从 Supabase 加载数据
  useEffect(() => {
    if (session?.user) {
      fetchUserData();
    } else {
      // 未登录时尝试加载本地数据作为演示，或者清空
      setItems([]);
      setRecycleBin([]);
      setCategories(DEFAULT_CATEGORIES);
    }
  }, [session]);

  const fetchUserData = async () => {
    if (!session?.user) return;
    setLoading(true);
    try {
      // 1. 获取衣物（非回收站）
      const { data: clothingData, error: clothingError } = await supabase
        .from('clothing_items')
        .select('*')
        .eq('user_id', session.user.id)
        .eq('is_deleted', false)
        .order('created_at', { ascending: false });

      if (clothingError) throw clothingError;
      setItems((clothingData || []).map(normalizeClothingItem));

      // 2. 获取回收站衣物
      const { data: recycleData, error: recycleError } = await supabase
        .from('clothing_items')
        .select('*')
        .eq('user_id', session.user.id)
        .eq('is_deleted', true)
        .order('created_at', { ascending: false });

      if (recycleError) throw recycleError;
      setRecycleBin((recycleData || []).map(normalizeClothingItem));

      // 3. 获取分类
      const { data: categoryData, error: categoryError } = await supabase
        .from('categories')
        .select('name')
        .eq('user_id', session.user.id);

      if (categoryError) throw categoryError;
      if (categoryData && categoryData.length > 0) {
        setCategories(categoryData.map(c => c.name));
      } else {
        setCategories(DEFAULT_CATEGORIES);
      }
    } catch (error: any) {
      toast.error('获取数据失败: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success('已退出登录');
  };

  if (loading && !session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FE]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!session) {
    return (
      <>
        <Toaster position="top-center" />
        <AuthForm onAuthSuccess={() => {}} />
      </>
    );
  }

  const updateItemAfterBackgroundRemoval = (updatedItem: ClothingItem) => {
    setItems((prev) =>
      prev.map((item) => (item.id === updatedItem.id ? updatedItem : item))
    );
    setRecycleBin((prev) =>
      prev.map((item) => (item.id === updatedItem.id ? updatedItem : item))
    );
  };

  const removeBackgroundForItem = async (item: ClothingItem) => {
    const processingItem: ClothingItem = {
      ...item,
      processingStatus: 'processing',
      processingError: undefined,
    };
    updateItemAfterBackgroundRemoval(processingItem);

    try {
      const { data, error } = await supabase.functions.invoke('remove-background', {
        body: { itemId: item.id },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const updatedItem = normalizeClothingItem(data.item);
      updateItemAfterBackgroundRemoval(updatedItem);
      toast.success('背景已去除');
      return updatedItem;
    } catch (error: any) {
      const failedItem: ClothingItem = {
        ...item,
        processingStatus: 'failed',
        processingError: error.message || '去背景失败',
      };
      updateItemAfterBackgroundRemoval(failedItem);
      toast.error('去背景失败: ' + (error.message || '请检查 PhotoRoom 配置'));
      return failedItem;
    }
  };

  const handleRemoveBackground = async (itemId: string) => {
    if (!ENABLE_BACKGROUND_REMOVAL) {
      toast.info('智能去背景暂未开放');
      return;
    }

    const item = items.find((i) => i.id === itemId) || recycleBin.find((i) => i.id === itemId);
    if (!item) return;
    await removeBackgroundForItem(item);
  };

  const handleUpload = async (files: File[], category: string, shouldRemoveBackground: boolean) => {
    if (!session?.user) return;
    const canRemoveBackground = shouldRemoveBackground && ENABLE_BACKGROUND_REMOVAL;
    const uploadToastId = 'upload-' + Date.now();
    try {
      toast.loading(`正在处理 ${files.length} 件衣物...`, { id: uploadToastId });
      
      const uploadPromises = files.map(async (file) => {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `${session.user.id}/originals/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('clothing-images')
          .upload(filePath, file, { contentType: file.type });

        if (uploadError) throw uploadError;

        const { data } = supabase.storage
          .from('clothing-images')
          .getPublicUrl(filePath);

        const { data: newItem, error: dbError } = await supabase
          .from('clothing_items')
          .insert({
            user_id: session.user.id,
            image_url: data.publicUrl,
            original_image_url: data.publicUrl,
            storage_path: filePath,
            category,
            is_background_removed: false,
            is_deleted: false,
            processing_status: canRemoveBackground ? 'pending' : 'completed',
          })
          .select()
          .single();

        if (dbError) throw dbError;

        const normalizedItem = normalizeClothingItem(newItem);
        if (!canRemoveBackground) return normalizedItem;

        return await removeBackgroundForItem(normalizedItem);
      });

      const newItems = await Promise.all(uploadPromises);

      setItems((prev) => [...newItems, ...prev]);
      toast.success(`成功上传 ${files.length} 件衣物到「${category}」！`, { id: uploadToastId });
      setIsUploadDialogOpen(false);
    } catch (error: any) {
      toast.error('上传失败: ' + (error.message || '请检查存储桶配置'), { id: uploadToastId });
      console.error('Upload error:', error);
    }
  };

  const handleDeleteItem = async (id: string) => {
    try {
      const { error } = await supabase
        .from('clothing_items')
        .update({ is_deleted: true })
        .eq('id', id);

      if (error) throw error;

      const item = items.find((i: ClothingItem) => i.id === id);
      if (item) {
        setRecycleBin((prev: ClothingItem[]) => [item, ...prev]);
        setItems((prev: ClothingItem[]) => prev.filter((i: ClothingItem) => i.id !== id));
        toast.success('已移至回收站');
      }
    } catch (error: any) {
      toast.error('删除失败: ' + error.message);
    }
  };

  const handleRestoreItem = async (id: string) => {
    try {
      const { error } = await supabase
        .from('clothing_items')
        .update({ is_deleted: false })
        .eq('id', id);

      if (error) throw error;

      const item = recycleBin.find((i: ClothingItem) => i.id === id);
      if (item) {
        setItems((prev: ClothingItem[]) => [item, ...prev]);
        setRecycleBin((prev: ClothingItem[]) => prev.filter((i: ClothingItem) => i.id !== id));
        toast.success('已恢复');
      }
    } catch (error: any) {
      toast.error('恢复失败: ' + error.message);
    }
  };

  const handlePermanentDelete = async (id: string) => {
    try {
      const item = recycleBin.find((i: ClothingItem) => i.id === id);
      const { error } = await supabase
        .from('clothing_items')
        .delete()
        .eq('id', id);

      if (error) throw error;

      const storagePaths = [item?.storagePath, item?.processedStoragePath].filter(Boolean) as string[];
      if (storagePaths.length > 0) {
        await supabase.storage.from('clothing-images').remove(storagePaths);
      }

      setRecycleBin((prev: ClothingItem[]) => prev.filter((i: ClothingItem) => i.id !== id));
      toast.success('已永久删除');
    } catch (error: any) {
      toast.error('操作失败: ' + error.message);
    }
  };

  const handleClearRecycleBin = async () => {
    if (window.confirm(`确定要清空回收站吗？这将永久删除 ${recycleBin.length} 件衣物。`)) {
      try {
        const storagePaths = recycleBin
          .flatMap((item) => [item.storagePath, item.processedStoragePath])
          .filter(Boolean) as string[];

        const { error } = await supabase
          .from('clothing_items')
          .delete()
          .eq('user_id', session.user.id)
          .eq('is_deleted', true);

        if (error) throw error;

        if (storagePaths.length > 0) {
          await supabase.storage.from('clothing-images').remove(storagePaths);
        }

        setRecycleBin([]);
        toast.success('回收站已清空');
      } catch (error: any) {
        toast.error('清空失败: ' + error.message);
      }
    }
  };

  const handleAddCategory = async (name: string) => {
    if (categories.includes(name)) {
      toast.error('分类已存在');
      return;
    }
    
    try {
      const { error } = await supabase
        .from('categories')
        .insert({ user_id: session.user.id, name });

      if (error) throw error;

      setCategories((prev: string[]) => [...prev, name]);
      toast.success(`已添加分类「${name}」`);
    } catch (error: any) {
      toast.error('添加失败: ' + error.message);
    }
  };

  const handleMoveItem = async (itemId: string, newCategory: string) => {
    try {
      const { error } = await supabase
        .from('clothing_items')
        .update({ category: newCategory })
        .eq('id', itemId);

      if (error) throw error;

      setItems((prev) =>
        prev.map((item) =>
          item.id === itemId ? { ...item, category: newCategory } : item
        )
      );
      toast.success(`已移动到「${newCategory}」`);
    } catch (error: any) {
      toast.error('移动失败: ' + error.message);
    }
  };

  const handleDeleteCategory = async (categoryToDelete: string) => {
    if (categoryToDelete === '其他') return;

    try {
      const itemsInCategory = items.filter(i => i.category === categoryToDelete);
      
      if (itemsInCategory.length > 0) {
        // 1. 将该分类下的衣物迁移到“其他”
        const { error: moveError } = await supabase
          .from('clothing_items')
          .update({ category: '其他' })
          .eq('user_id', session.user.id)
          .eq('category', categoryToDelete);

        if (moveError) throw moveError;

        if (!categories.includes('其他')) {
          await supabase.from('categories').insert({ user_id: session.user.id, name: '其他' });
          setCategories(prev => [...prev, '其他']);
        }
        setItems(prev => prev.map(item => 
          item.category === categoryToDelete ? { ...item, category: '其他' } : item
        ));
        toast.success(`分类已删除，${itemsInCategory.length}件衣物已移至「其他」`);
      } else {
        toast.success(`分类「${categoryToDelete}」已删除`);
      }

      // 2. 删除分类本身
      const { error: deleteError } = await supabase
        .from('categories')
        .delete()
        .eq('user_id', session.user.id)
        .eq('name', categoryToDelete);

      if (deleteError) throw deleteError;

      setCategories(prev => prev.filter(c => c !== categoryToDelete));
      if (selectedFilter === categoryToDelete) setSelectedFilter('全部');
    } catch (error: any) {
      toast.error('删除分类失败: ' + error.message);
    }
  };

  // 动态处理分类列表逻辑：分类表 + 当前衣物实际使用到的分类，避免“全部”计数包含但页面不展示。
  const itemCategories = Array.from(new Set(items.map(i => i.category).filter(Boolean)));
  const displayCategories = Array.from(new Set([...categories, ...itemCategories]));
  
  // 用于主页显示的分类：遵循“隐藏空的‘其他’”规则
  const finalCategories = displayCategories.filter(cat => {
    if (cat === '其他') return items.some(i => i.category === '其他');
    return true;
  });

  // 用于上传弹窗的分类：与主页实际展示分类保持一致，同时保留“其他”作为兜底分类
  const uploadCategories = displayCategories.includes('其他') 
    ? displayCategories 
    : [...displayCategories, '其他'];

  const groupedItems = finalCategories
    .filter(cat => selectedFilter === '全部' || selectedFilter === cat)
    .map(category => ({
      category,
      items: items.filter(item => item.category === category)
    }))
    .filter(group => group.items.length > 0);

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="min-h-screen bg-[#F8F9FE] pb-24">
        <Toaster position="top-center" />
        
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-[#1A1C1E]">我的衣橱</h1>
            <div className="relative">
              <select 
                value={selectedFilter}
                onChange={(e) => setSelectedFilter(e.target.value)}
                className="appearance-none bg-[#F0F2F8] px-4 py-1.5 pr-10 rounded-full text-sm font-medium text-[#44474E] outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
              >
                <option value="全部">全部 ({items.length})</option>
                {finalCategories.map(cat => (
                  <option key={cat} value={cat}>{cat} ({items.filter(i => i.category === cat).length})</option>
                ))}
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg className="w-4 h-4 text-[#44474E]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:block text-right">
              <p className="text-xs text-gray-400">已登录账号</p>
              <p className="text-sm font-medium text-gray-700">{session.user.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
              title="退出登录"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        <main className="p-6 space-y-8">
          {groupedItems.length > 0 ? (
            groupedItems.map((group) => (
              <CategoryRow
                key={group.category}
                category={group.category}
                items={group.items}
                onDelete={handleDeleteItem}
                onDeleteCategory={group.category !== '其他' ? () => handleDeleteCategory(group.category) : undefined}
                onMoveItem={handleMoveItem}
              />
            ))
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
              <LayoutGrid className="w-16 h-16 mb-4 opacity-20" />
              <p>衣橱里空空如也，快去上传吧</p>
            </div>
          )}
        </main>

        <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-100 px-6 py-3 flex justify-around items-center shadow-[0_-4px_20px_rgba(0,0,0,0.03)]">
          <button onClick={() => setIsUploadDialogOpen(true)} className="flex flex-col items-center gap-1 group transition-all">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600 group-hover:bg-blue-100 transition-colors">
              <Plus className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-blue-600">上传</span>
          </button>

          <button onClick={() => setIsRecycleBinOpen(true)} className="flex flex-col items-center gap-1 group transition-all relative">
            <div className="p-2 rounded-xl text-gray-400 group-hover:bg-gray-50 transition-colors">
              <Trash2 className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-gray-400">回收站</span>
            {recycleBin.length > 0 && (
              <span className="absolute top-1 right-1 w-5 h-5 bg-[#FF5252] text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                {recycleBin.length}
              </span>
            )}
          </button>
        </nav>

        <UploadDialog
          isOpen={isUploadDialogOpen}
          onClose={() => setIsUploadDialogOpen(false)}
          onUpload={handleUpload}
          categories={uploadCategories}
          onAddCategory={handleAddCategory}
        />

        <RecycleBinDialog
          isOpen={isRecycleBinOpen}
          onClose={() => setIsRecycleBinOpen(false)}
          items={recycleBin}
          onRestore={handleRestoreItem}
          onPermanentDelete={handlePermanentDelete}
          onClearAll={handleClearRecycleBin}
        />

        <style>{`
          .scrollbar-hide::-webkit-scrollbar {
            display: none;
          }
        `}</style>
      </div>
    </DndProvider>
  );
}
