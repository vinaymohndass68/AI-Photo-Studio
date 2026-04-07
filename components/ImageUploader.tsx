import React, { useState, useCallback, useRef, useEffect } from 'react';
import { UploadIcon, ClipboardIcon } from './Icons';

interface ImageUploaderProps {
  onImageUpload: (file: File) => void;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ onImageUpload }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [clipboardPermission, setClipboardPermission] = useState<PermissionState>('prompt');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File | null) => {
    if (file && file.type.startsWith('image/')) {
      onImageUpload(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      setPasteError(null);
    }
  }, [onImageUpload]);

  useEffect(() => {
    if (navigator.permissions?.query) {
      // The name 'clipboard-read' is a valid but not fully standardized permission name.
      // It might not be in default TS libs, so we cast to any.
      navigator.permissions.query({ name: 'clipboard-read' as any })
        .then(permissionStatus => {
          setClipboardPermission(permissionStatus.state);
          permissionStatus.onchange = () => {
            setClipboardPermission(permissionStatus.state);
          };
        })
        .catch(err => {
          console.warn("Clipboard permission query failed:", err);
          // Fallback for browsers that might not support this query (e.g., Firefox).
          // We will have to rely on the try/catch in the paste handler.
          setClipboardPermission('prompt');
        });
    } else {
      // Fallback for older browsers without the Permissions API.
      setClipboardPermission('prompt');
    }
  }, []);

  // Legacy paste event listener for desktop
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;

      for (const item of items) {
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            handleFile(file);
            event.preventDefault();
            return;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);

    return () => {
      window.removeEventListener('paste', handlePaste);
    };
  }, [handleFile]);

  const handlePasteClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation(); // Prevent the file picker from opening
    setPasteError(null);

    if (clipboardPermission === 'denied') {
      // The UI already shows a persistent message, so no need to do anything.
      return;
    }
    
    if (!navigator.clipboard?.read) {
      setPasteError('Your browser does not support this paste action. Please try Ctrl+V or the upload button.');
      return;
    }

    try {
      const clipboardItems = await navigator.clipboard.read();
      let imageFound = false;
      for (const item of clipboardItems) {
        for (const type of item.types) {
          if (type.startsWith("image/")) {
            const blob = await item.getType(type);
            const file = new File([blob], `pasted-image.${blob.type.split('/')[1] || 'png'}`, { type: blob.type });
            handleFile(file);
            imageFound = true;
            break;
          }
        }
        if (imageFound) break;
      }
      if (!imageFound) {
        setPasteError("No image found on clipboard.");
      }
    } catch (err) {
      console.error("Failed to read from clipboard:", err);
      if (err instanceof Error && err.name === 'NotAllowedError') {
        // Permission was denied by the user or by browser policy.
        // Update the state to reflect this, which will show a persistent message.
        setClipboardPermission('denied');
      } else {
        let message = "Could not paste image from clipboard.";
        if (err instanceof Error) {
            message += ` (${err.message})`
        }
        setPasteError(message);
      }
    }
  };


  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };
  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };
  
  const handleClick = () => {
    fileInputRef.current?.click();
  };
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFile(e.target.files?.[0] || null);
  };

  return (
    <div
      onClick={handleClick}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className={`relative w-full h-48 border-2 border-dashed rounded-lg flex items-center justify-center text-center p-4 cursor-pointer transition-all duration-300 ${isDragging ? 'border-indigo-500 bg-gray-700/50' : 'border-gray-600 hover:border-gray-500'}`}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        className="hidden"
        aria-label="Image uploader"
      />
      {imagePreview ? (
        <img src={imagePreview} alt="Preview" className="max-h-full max-w-full object-contain rounded-md" />
      ) : (
        <>
            <div className="flex flex-col items-center text-gray-400 pointer-events-none">
                <UploadIcon className="w-8 h-8 mb-2" />
                <p className="font-semibold">Drag &amp; drop or click to upload</p>
                <p className="text-xs mt-1">PNG, JPG, WEBP, etc.</p>
            </div>
            <div className="absolute bottom-2 right-2 flex flex-col items-end gap-2 max-w-xs">
                <button
                    onClick={handlePasteClick}
                    className={`pointer-events-auto bg-gray-700 text-gray-300 px-3 py-2 rounded-lg flex items-center gap-2 transition-colors text-sm shadow-md ${clipboardPermission === 'denied' ? 'opacity-60 cursor-not-allowed' : 'hover:bg-gray-600'}`}
                    aria-label="Paste image from clipboard"
                    title={clipboardPermission === 'denied' ? "Clipboard access is denied. Please update browser settings." : "Paste image from clipboard"}
                >
                    <ClipboardIcon className="w-5 h-5" />
                    <span>Paste</span>
                </button>
                {clipboardPermission === 'denied' ? (
                    <p className="text-red-400 text-xs p-2 bg-gray-800 border border-red-500/50 rounded-lg shadow-lg text-right">
                        Clipboard access denied. Please update your browser settings to allow pasting images.
                    </p>
                ) : pasteError ? (
                    <p className="text-red-400 text-xs p-2 bg-gray-800 border border-red-500/50 rounded-lg shadow-lg text-right">
                        {pasteError}
                    </p>
                ) : null}
            </div>
        </>
      )}
    </div>
  );
};

export default ImageUploader;