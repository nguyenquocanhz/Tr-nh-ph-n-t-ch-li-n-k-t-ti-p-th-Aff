import React, { useState, useEffect } from 'react';

// Fix: The global type declaration for `window.aistudio` has been moved to `types.ts`
// to resolve declaration conflict errors.

interface ApiKeySelectorProps {
  onApiKeySelected: () => void;
}

const ApiKeySelector: React.FC<ApiKeySelectorProps> = ({ onApiKeySelected }) => {
  const [isKeySelected, setIsKeySelected] = useState(false);

  useEffect(() => {
    const checkApiKey = async () => {
      if (window.aistudio?.hasSelectedApiKey) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        setIsKeySelected(hasKey);
        if (hasKey) {
          onApiKeySelected();
        }
      }
    };
    checkApiKey();
  }, [onApiKeySelected]);

  const handleSelectKey = async () => {
    if (window.aistudio?.openSelectKey) {
      await window.aistudio.openSelectKey();
      // As per guidelines, assume selection is successful to avoid race conditions.
      setIsKeySelected(true);
      onApiKeySelected();
    }
  };

  if (isKeySelected) {
    return null; // Don't render anything if the key is already selected
  }

  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-80 flex items-center justify-center z-50">
      <div className="bg-gray-800 text-white p-8 rounded-lg shadow-2xl max-w-sm text-center">
        <h2 className="text-2xl font-bold mb-4">Yêu Cầu Khóa API</h2>
        <p className="text-gray-400 mb-6">Vui lòng chọn khóa API của bạn để sử dụng ứng dụng.</p>
        <button 
          onClick={handleSelectKey}
          className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-md transition duration-300"
        >
          Chọn Khóa API
        </button>
        <p className="text-xs text-gray-500 mt-4">
          Để biết thêm thông tin về thanh toán, vui lòng xem{' '}
          <a 
            href="https://ai.google.dev/gemini-api/docs/billing" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-blue-400 hover:underline"
          >
            tài liệu thanh toán
          </a>
          .
        </p>
      </div>
    </div>
  );
};

export default ApiKeySelector;
