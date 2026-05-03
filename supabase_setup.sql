-- 1. 创建分类表 (categories)
CREATE TABLE IF NOT EXISTS categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. 创建衣物表 (clothing_items)
CREATE TABLE IF NOT EXISTS clothing_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  original_image_url TEXT,
  processed_image_url TEXT,
  storage_path TEXT,
  processed_storage_path TEXT,
  processing_status TEXT DEFAULT 'completed',
  processing_error TEXT,
  category TEXT NOT NULL,
  is_deleted BOOLEAN DEFAULT false,
  is_background_removed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 已创建过旧表的项目，运行这些语句补齐“一键去背景”需要的字段
ALTER TABLE clothing_items ADD COLUMN IF NOT EXISTS original_image_url TEXT;
ALTER TABLE clothing_items ADD COLUMN IF NOT EXISTS processed_image_url TEXT;
ALTER TABLE clothing_items ADD COLUMN IF NOT EXISTS storage_path TEXT;
ALTER TABLE clothing_items ADD COLUMN IF NOT EXISTS processed_storage_path TEXT;
ALTER TABLE clothing_items ADD COLUMN IF NOT EXISTS processing_status TEXT DEFAULT 'completed';
ALTER TABLE clothing_items ADD COLUMN IF NOT EXISTS processing_error TEXT;

-- 3. 开启行级安全策略 (RLS)
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE clothing_items ENABLE ROW LEVEL SECURITY;

-- 4. 创建策略：用户只能看到和操作自己的数据
-- 先删除旧策略（如果存在）以避免重复冲突
DROP POLICY IF EXISTS "Users can manage their own categories" ON categories;
DROP POLICY IF EXISTS "Users can manage their own clothing items" ON clothing_items;

-- 重新创建策略，增加 WITH CHECK 确保插入权限
CREATE POLICY "Users can manage their own categories" ON categories
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can manage their own clothing items" ON clothing_items
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 5. 存储桶说明与权限配置
-- 请在 Supabase 控制台手动创建一个名为 'clothing-images' 的公开存储桶 (Public Bucket)
-- 然后运行以下 SQL 来配置存储权限

-- 允许已登录用户上传文件到自己的文件夹
DROP POLICY IF EXISTS "Allow authenticated uploads" ON storage.objects;
CREATE POLICY "Allow authenticated uploads" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'clothing-images' AND 
    auth.role() = 'authenticated' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- 允许公开查看图片
DROP POLICY IF EXISTS "Allow public view" ON storage.objects;
CREATE POLICY "Allow public view" ON storage.objects
  FOR SELECT USING (bucket_id = 'clothing-images');

-- 允许用户删除自己的文件
DROP POLICY IF EXISTS "Allow individual delete" ON storage.objects;
CREATE POLICY "Allow individual delete" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'clothing-images' AND 
    auth.role() = 'authenticated' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );
