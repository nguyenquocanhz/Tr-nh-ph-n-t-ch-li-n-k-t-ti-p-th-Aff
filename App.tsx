import React, { useState } from 'react';
import { ProductAnalysis } from './types';
import { analyzeProduct, generateVideoScript, generateVideo } from './services/geminiService';
import Loader from './components/Loader';
import ApiKeySelector from './components/ApiKeySelector';

const App: React.FC = () => {
  const [productUrl, setProductUrl] = useState<string>('');
  const [analysis, setAnalysis] = useState<ProductAnalysis | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  
  const [apiKeySelected, setApiKeySelected] = useState(false);
  const [videoScript, setVideoScript] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoLoading, setVideoLoading] = useState<boolean>(false);
  const [videoError, setVideoError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      const imagePromises = files.map(file => {
        return new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            resolve(reader.result as string);
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      });
      Promise.all(imagePromises).then(base64Images => {
        setImages(base64Images);
      }).catch(err => {
        console.error("Error reading files:", err);
        setError("Đã xảy ra lỗi khi đọc file ảnh.");
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productUrl.trim()) {
      setError('Vui lòng nhập liên kết sản phẩm.');
      return;
    }
    if (images.length === 0) {
      setError('Vui lòng tải lên ít nhất một hình ảnh sản phẩm.');
      return;
    }
    // Reset results
    setLoading(true);
    setError(null);
    setAnalysis(null);
    setVideoScript(null);
    setVideoUrl(null);
    setVideoError(null);

    try {
      const productAnalysis = await analyzeProduct(productUrl);
      setAnalysis(productAnalysis);
    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : 'Lỗi không xác định';
      if (errorMessage.includes('429') || errorMessage.includes('RESOURCE_EXHAUSTED') || errorMessage.includes('Quota exceeded')) {
        setError('Bạn đã vượt quá hạn ngạch sử dụng API. Vui lòng kiểm tra gói cước của bạn hoặc thử lại sau ít phút.');
      } else {
        setError('Đã xảy ra lỗi khi phân tích sản phẩm. Vui lòng thử lại.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateVideo = async () => {
    if (!analysis || images.length === 0) {
      setVideoError("Phải có phân tích và hình ảnh trước khi tạo video.");
      return;
    }
    setVideoLoading(true);
    setVideoError(null);
    setVideoScript(null);
    setVideoUrl(null);

    try {
      const script = await generateVideoScript(analysis);
      setVideoScript(script);
      
      const url = await generateVideo(script, images[0]);
      setVideoUrl(url);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Lỗi không xác định';
      console.error(err);
      
      if (errorMessage.includes("Requested entity was not found")) {
        setVideoError("Khóa API không hợp lệ hoặc đã hết hạn. Vui lòng chọn lại khóa API.");
        setApiKeySelected(false); // Force re-selection of the API key
      } else {
        setVideoError(`Đã xảy ra lỗi khi tạo video: ${errorMessage}`);
      }
    } finally {
      setVideoLoading(false);
    }
  };

  if (!apiKeySelected) {
    return <ApiKeySelector onApiKeySelected={() => setApiKeySelected(true)} />;
  }

  return (
    <div className="bg-gray-900 text-white min-h-screen font-sans">
      <div className="container mx-auto p-4 md:p-8 max-w-4xl">
        <header className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">
            Trình Tạo Video Marketing AI
          </h1>
          <p className="text-gray-400 mt-2">
            Phân tích liên kết, sử dụng hình ảnh thật và tạo video quảng cáo!
          </p>
        </header>
        
        <main>
          <form onSubmit={handleSubmit} className="bg-gray-800 p-6 rounded-lg shadow-lg mb-8 space-y-4">
            <div>
              <label htmlFor="product-url" className="block text-sm font-medium text-gray-300 mb-2">Liên kết sản phẩm</label>
              <input
                id="product-url"
                type="url"
                className="w-full p-3 bg-gray-700 rounded-md border border-gray-600 focus:ring-2 focus:ring-blue-500 focus:outline-none transition duration-300 text-white placeholder-gray-400"
                value={productUrl}
                onChange={(e) => setProductUrl(e.target.value)}
                placeholder="https://example.com/san-pham-cua-ban"
                disabled={loading || videoLoading}
              />
            </div>
            <div>
              <label htmlFor="product-images" className="block text-sm font-medium text-gray-300 mb-2">Hình ảnh sản phẩm</label>
              <input
                id="product-images"
                type="file"
                multiple
                accept="image/*"
                onChange={handleFileChange}
                className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-500 file:text-white hover:file:bg-blue-600"
                disabled={loading || videoLoading}
              />
               {images.length > 0 && <p className="text-xs text-gray-400 mt-2">{images.length} ảnh đã được chọn.</p>}
            </div>
            <button 
              type="submit" 
              className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-md transition duration-300 disabled:bg-gray-500 disabled:cursor-not-allowed"
              disabled={loading || videoLoading}
            >
              {loading ? 'Đang phân tích...' : 'Phân Tích Liên Kết'}
            </button>
          </form>

          {loading && <Loader message="Đang phân tích liên kết sản phẩm..." />}
          {error && <p className="text-red-400 bg-red-900/50 p-4 rounded-md text-center">{error}</p>}

          {analysis && (
            <div className="space-y-8">
              <div className="bg-gray-800 p-6 rounded-lg shadow-lg animate-fade-in">
                <section className="mb-6">
                  <h2 className="text-3xl font-bold mb-2 text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">{analysis.productName}</h2>
                  <p className="text-gray-300">{analysis.description}</p>
                </section>

                <section className="mb-6">
                  <h3 className="text-2xl font-semibold border-b-2 border-gray-700 pb-2 mb-3">Tính Năng Chính</h3>
                  <ul className="list-disc list-inside space-y-2 text-gray-300">
                    {analysis.keyFeatures.map((feature, index) => (
                      <li key={index}>{feature}</li>
                    ))}
                  </ul>
                </section>

                <section>
                  <h3 className="text-2xl font-semibold border-b-2 border-gray-700 pb-2 mb-4">Hình Ảnh Sản Phẩm</h3>
                  {images.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      {images.map((imgSrc, index) => (
                        <img 
                          key={index} 
                          src={imgSrc} 
                          alt={`Hình ảnh sản phẩm ${index + 1}`} 
                          className="w-full h-auto rounded-lg shadow-md object-cover aspect-square" 
                        />
                      ))}
                    </div>
                  ) : <p className="text-gray-400">Chưa có hình ảnh nào được tải lên.</p> }
                </section>
                
                {images.length > 0 && (
                  <div className="mt-8 text-center">
                    <button
                      onClick={handleGenerateVideo}
                      disabled={videoLoading || loading}
                      className="px-8 py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-md transition duration-300 disabled:bg-gray-500 disabled:cursor-not-allowed"
                    >
                      {videoLoading ? 'Đang tạo video...' : 'Tạo Video Tiếp Thị'}
                    </button>
                  </div>
                )}
              </div>

              {videoLoading && <Loader message="Đang tạo kịch bản và video... Quá trình này có thể mất vài phút." />}
              {videoError && <p className="text-red-400 bg-red-900/50 p-4 rounded-md text-center mt-4">{videoError}</p>}
              
              {videoUrl && videoScript && (
                <div className="bg-gray-800 p-6 rounded-lg shadow-lg animate-fade-in">
                  <h3 className="text-3xl font-bold mb-4 text-center text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500">Video Của Bạn Đã Sẵn Sàng!</h3>
                  <div className="grid md:grid-cols-2 gap-6 items-center">
                    <div className="order-2 md:order-1">
                      <h4 className="text-xl font-semibold mb-2">Kịch bản</h4>
                      <blockquote className="text-gray-300 italic border-l-4 border-purple-500 pl-4 py-2">
                        "{videoScript}"
                      </blockquote>
                    </div>
                    <div className="order-1 md:order-2">
                      <video
                        src={videoUrl}
                        controls
                        autoPlay
                        loop
                        className="w-full rounded-lg shadow-lg"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default App;
