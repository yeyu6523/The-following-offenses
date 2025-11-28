import React from 'react';

interface ExportModalProps {
  imageSrc: string | null;
  onClose: () => void;
}

const ExportModal: React.FC<ExportModalProps> = ({ imageSrc, onClose }) => {
  if (!imageSrc) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md animate-in fade-in duration-300">
      <div className="relative max-w-4xl w-full p-6 flex flex-col items-center">
        
        <div className="w-full flex justify-between items-center mb-4 border-b border-cyan-500/30 pb-2">
          <h2 className="text-cyan-400 text-xl font-mono uppercase tracking-widest">艺术作品已生成 (GENERATED)</h2>
          <button 
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            [关闭]
          </button>
        </div>

        <div className="relative border-2 border-cyan-500/20 p-1 bg-black shadow-[0_0_50px_rgba(6,182,212,0.2)]">
          <img src={imageSrc} alt="Generated Art" className="max-h-[70vh] w-auto block" />
          <div className="absolute bottom-4 right-4 text-xs text-white/50 bg-black/50 px-2 py-1">
            HD 1000x1000
          </div>
        </div>

        <div className="flex gap-4 mt-6">
          <a 
            href={imageSrc} 
            download={`cyberhand-art-${Date.now()}.png`}
            className="bg-cyan-600 hover:bg-cyan-500 text-black font-bold py-2 px-8 rounded-none skew-x-[-10deg] transition-all"
          >
            下载图片 (DOWNLOAD)
          </a>
          <button 
            onClick={onClose}
            className="border border-cyan-600 text-cyan-400 hover:bg-cyan-900/30 py-2 px-8 rounded-none skew-x-[-10deg] transition-all"
          >
            放弃 (DISCARD)
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExportModal;