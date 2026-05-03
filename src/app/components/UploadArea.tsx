import { Upload, Wand2 } from 'lucide-react';
import { useState, useRef } from 'react';

interface UploadAreaProps {
  currentCategory: string;
  onUpload: (file: File, removeBackground: boolean) => void;
}

export function UploadArea({ currentCategory, onUpload }: UploadAreaProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    files.forEach((file) => {
      if (file.type.startsWith('image/')) {
        onUpload(file, false);
      }
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, removeBackground: boolean) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      if (file.type.startsWith('image/')) {
        onUpload(file, removeBackground);
      }
    });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="mb-6">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          isDragging
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 bg-gray-50'
        }`}
      >
        <Upload className="w-12 h-12 mx-auto mb-4 text-gray-400" />
        <p className="mb-4 text-gray-600">
          拖拽图片到此处，或点击下方按钮上传到「{currentCategory}」
        </p>
        <div className="flex gap-3 justify-center">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => handleFileChange(e, false)}
            className="hidden"
            id="file-upload"
          />
          <label
            htmlFor="file-upload"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 cursor-pointer transition-colors"
          >
            <Upload className="w-4 h-4" />
            普通上传
          </label>

          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => handleFileChange(e, true)}
            className="hidden"
            id="file-upload-remove-bg"
          />
          <label
            htmlFor="file-upload-remove-bg"
            className="inline-flex items-center gap-2 px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 cursor-pointer transition-colors"
          >
            <Wand2 className="w-4 h-4" />
            上传并去背景
          </label>
        </div>
      </div>
    </div>
  );
}
