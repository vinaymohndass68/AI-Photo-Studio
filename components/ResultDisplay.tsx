import React, { useState, useRef, useCallback, useEffect } from 'react';
import { DownloadIcon, FitToScreenIcon } from './Icons';

interface ResultDisplayProps {
  originalImageUrl: string | null;
  editedImageUrl: string | null;
  isLoading: boolean;
}

const ImageBox: React.FC<{
  title: string;
  imageUrl: string | null;
  isLoading?: boolean;
  isEditable?: boolean;
  children?: React.ReactNode;
}> = ({ title, imageUrl, isLoading, isEditable = false, children }) => {
  // State for pan and zoom
  const [transform, setTransform] = useState({ scale: 1, x: 0, y: 0 });
  const panStart = useRef({ x: 0, y: 0 });
  const isPanning = useRef(false);

  // State for filters (only for editable image)
  const [filters, setFilters] = useState({ brightness: 100, contrast: 100 });

  const containerRef = useRef<HTMLDivElement>(null);

  const resetView = useCallback(() => {
    setTransform({ scale: 1, x: 0, y: 0 });
  }, []);

  const resetFilters = useCallback(() => {
    setFilters({ brightness: 100, contrast: 100 });
  }, []);

  // Reset view and filters when image URL changes
  useEffect(() => {
    resetView();
    if (isEditable) {
      resetFilters();
    }
  }, [imageUrl, resetView, isEditable, resetFilters]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!imageUrl || !containerRef.current) return;
    e.preventDefault();

    const scaleAmount = e.deltaY > 0 ? 0.9 : 1.1;
    const newScale = Math.min(Math.max(0.5, transform.scale * scaleAmount), 5);

    const rect = containerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const newX = mouseX - (mouseX - transform.x) * (newScale / transform.scale);
    const newY = mouseY - (mouseY - transform.y) * (newScale / transform.scale);

    setTransform({ scale: newScale, x: newX, y: newY });
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (transform.scale <= 1 || !imageUrl) return;
    e.preventDefault();
    isPanning.current = true;
    panStart.current = {
      x: e.clientX - transform.x,
      y: e.clientY - transform.y,
    };
    e.currentTarget.style.cursor = 'grabbing';
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isPanning.current || !imageUrl) return;
    e.preventDefault();
    setTransform(prev => ({
      ...prev,
      x: e.clientX - panStart.current.x,
      y: e.clientY - panStart.current.y,
    }));
  };

  const handleMouseUpOrLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isPanning.current) {
      isPanning.current = false;
      e.currentTarget.style.cursor = transform.scale > 1 ? 'grab' : 'default';
    }
  };

  const isViewResettable = transform.scale !== 1 || transform.x !== 0 || transform.y !== 0;

  return (
    <div className="bg-gray-800/50 p-4 rounded-xl border border-gray-700 flex flex-col">
      <div className="flex justify-between items-center mb-3 min-h-[32px]">
        <h2 className="text-lg font-bold text-gray-300">{title}</h2>
        <div className="flex items-center gap-2">
          {imageUrl && !isLoading && isViewResettable && (
            <button
              onClick={resetView}
              className="p-1 text-gray-400 hover:text-white transition-colors"
              title="Reset view"
              aria-label="Reset image view to default"
            >
              <FitToScreenIcon className="w-5 h-5" />
            </button>
          )}
          {children}
        </div>
      </div>
      <div
        ref={containerRef}
        className="relative flex-grow bg-gray-900/50 rounded-lg flex items-center justify-center overflow-hidden h-[400px] sm:h-[500px]"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUpOrLeave}
        onMouseLeave={handleMouseUpOrLeave}
        style={{ cursor: transform.scale > 1 ? 'grab' : 'default', touchAction: 'none' }}
      >
        {isLoading ? (
          <div className="w-full h-full bg-gray-700 animate-pulse"></div>
        ) : imageUrl ? (
          <img
            src={imageUrl}
            alt={title}
            className="object-contain max-h-full max-w-full"
            style={{
              transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
              filter: isEditable ? `brightness(${filters.brightness}%) contrast(${filters.contrast}%)` : 'none',
              transition: isPanning.current ? 'none' : 'transform 0.1s ease-out',
            }}
            draggable="false"
          />
        ) : (
          <p className="text-gray-500">
            {title === 'Original' ? 'Upload an image to start' : 'Your result will appear here'}
          </p>
        )}
      </div>
      {isEditable && imageUrl && !isLoading && (
        <div className="pt-4 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-x-4 gap-y-2">
            <label htmlFor="brightness" className="text-sm font-medium text-gray-400 flex justify-between">
              <span>Brightness</span>
              <span>{filters.brightness}%</span>
            </label>
            <label htmlFor="contrast" className="text-sm font-medium text-gray-400 flex justify-between">
              <span>Contrast</span>
              <span>{filters.contrast}%</span>
            </label>
            <input
              id="brightness"
              type="range"
              min="50"
              max="150"
              value={filters.brightness}
              onChange={(e) => setFilters(f => ({ ...f, brightness: Number(e.target.value) }))}
              className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              aria-label="Brightness slider"
            />
            <input
              id="contrast"
              type="range"
              min="50"
              max="150"
              value={filters.contrast}
              onChange={(e) => setFilters(f => ({ ...f, contrast: Number(e.target.value) }))}
              className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              aria-label="Contrast slider"
            />
          </div>
          <div className="flex justify-end mt-1">
            <button
              onClick={resetFilters}
              className="text-xs text-gray-400 hover:text-white hover:bg-gray-700 px-3 py-1 rounded-md transition-colors"
            >
              Reset Adjustments
            </button>
          </div>
        </div>
      )}
    </div>
  );
};


const ResultDisplay: React.FC<ResultDisplayProps> = ({ originalImageUrl, editedImageUrl, isLoading }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
      <ImageBox title="Original" imageUrl={originalImageUrl} />
      <ImageBox title="Edited" imageUrl={editedImageUrl} isLoading={isLoading} isEditable={true}>
        {editedImageUrl && !isLoading && (
            <a
                href={editedImageUrl}
                download="ai-edited-image.png"
                className="flex items-center gap-2 text-sm bg-indigo-600 text-white font-semibold py-1.5 px-3 rounded-md hover:bg-indigo-700 transition-colors duration-200"
            >
                <DownloadIcon className="w-4 h-4" />
                Download
            </a>
        )}
      </ImageBox>
    </div>
  );
};

export default ResultDisplay;
