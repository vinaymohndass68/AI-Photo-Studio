import { Part } from "@google/genai";

export const fileToGenerativePart = (file: File): Promise<Part> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        return reject(new Error("Failed to read file as data URL."));
      }
      // The result is "data:[mime/type];base64,[base64_data]"
      // We need to strip the prefix to get just the base64 data.
      const base64EncodedData = reader.result.substring(reader.result.indexOf(',') + 1);
      resolve({
        inlineData: {
          data: base64EncodedData,
          mimeType: file.type,
        },
      });
    };
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
};
