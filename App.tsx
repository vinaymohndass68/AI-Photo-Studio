
import React, { useState, useCallback } from 'react';
import { editImage } from './services/geminiService';
import ImageUploader from './components/ImageUploader';
import ResultDisplay from './components/ResultDisplay';
import { SparklesIcon } from './components/Icons';

const App: React.FC = () => {
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);
  const [editedImageUrl, setEditedImageUrl] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleImageUpload = useCallback((file: File) => {
    setOriginalFile(file);
    setOriginalImageUrl(URL.createObjectURL(file));
    setEditedImageUrl(null);
    setError(null);
  }, []);

  const handleSubmit = async () => {
    if (!originalFile || !prompt) {
      setError('Please upload an image and provide an editing prompt.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setEditedImageUrl(null);

    try {
      const generatedImageUrl = await editImage(originalFile, prompt);
      setEditedImageUrl(generatedImageUrl);
    } catch (e) {
      console.error(e);
      setError('Failed to edit image. Please check the console for details and try again.');
    } finally {
      setIsLoading(false);
    }
  };
  
  const examplePrompts = [
    "Make the sky look like a vibrant sunset.",
    "Add a cute, fluffy cat wearing a wizard hat.",
    "Turn this into a watercolor painting.",
    "Change the background to a futuristic city.",
    "Give the image a vintage, sepia tone.",
  ];

  const handleExamplePrompt = (p: string) => {
    setPrompt(p);
  };


  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-600">
            AI Photo Studio
          </h1>
          <p className="mt-2 text-lg text-gray-400">Powered by Gemini Nano Banana</p>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Controls Panel */}
          <div className="lg:col-span-4 bg-gray-800/50 p-6 rounded-2xl shadow-lg border border-gray-700 flex flex-col gap-6 h-fit">
            <div>
              <label className="text-lg font-semibold text-gray-300 mb-2 block">1. Upload Image</label>
              <ImageUploader onImageUpload={handleImageUpload} />
            </div>

            <div>
              <label htmlFor="prompt-input" className="text-lg font-semibold text-gray-300 mb-2 block">2. Describe Your Edit</label>
              <textarea
                id="prompt-input"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g., 'Add a pirate hat' or 'Make it look like a pop art poster'"
                className="w-full h-32 p-3 bg-gray-900 border border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-200 resize-none"
                disabled={isLoading}
              />
            </div>
            
            <div>
              <h3 className="text-sm font-semibold text-gray-400 mb-2">Or try an example:</h3>
              <div className="flex flex-wrap gap-2">
                {examplePrompts.map((p) => (
                   <button key={p} onClick={() => handleExamplePrompt(p)} disabled={isLoading} className="text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 px-3 py-1 rounded-full transition-colors duration-200">
                     {p}
                   </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleSubmit}
              disabled={isLoading || !originalFile || !prompt}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-indigo-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105 disabled:scale-100 shadow-lg"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Generating...
                </>
              ) : (
                <>
                  <SparklesIcon className="h-5 w-5" />
                  Generate
                </>
              )}
            </button>
            {error && <p className="text-red-400 text-sm mt-2">{error}</p>}
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-8">
             <ResultDisplay 
                originalImageUrl={originalImageUrl} 
                editedImageUrl={editedImageUrl}
                isLoading={isLoading}
              />
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;
