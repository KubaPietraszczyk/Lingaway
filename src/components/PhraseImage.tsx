"use client";

import React, { useState, useEffect } from "react";
import { ImageIcon } from "lucide-react";

interface PhraseImageProps {
  phrase: {
    phrase_text: string;
    translated_text: string;
    image_url?: string | null;
    context?: string | null;
  };
  className?: string;
  alt?: string;
  /** When true, renders nothing if no image_url is available or if loading fails. */
  hideIfMissing?: boolean;
}

const PhraseImage: React.FC<PhraseImageProps> = ({
  phrase,
  className = "",
  alt,
  hideIfMissing = false,
}) => {
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    setImageError(false);
    setImageLoaded(false);
  }, [phrase.image_url, phrase.phrase_text]);

  if (!phrase.image_url || imageError) {
    if (hideIfMissing) {
      return null;
    }

    return (
      <div
        aria-hidden="true"
        className={`flex items-center justify-center rounded-2xl bg-surface-container-high border border-outline-variant/40 text-on-surface-variant ${className}`}
      >
        <ImageIcon className="w-8 h-8 opacity-50" />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-2xl ${className}`}>
      <img
        src={phrase.image_url}
        alt={alt || phrase.phrase_text}
        className={`w-full h-full object-cover transition-opacity duration-300 ${
          imageLoaded ? "opacity-100" : "opacity-0"
        }`}
        onLoad={() => {
          setImageLoaded(true);
          setImageError(false);
        }}
        onError={() => {
          setImageError(true);
          setImageLoaded(false);
        }}
      />
      {!imageLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-surface-container-high">
          <div className="w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      )}
    </div>
  );
};

export default PhraseImage;
