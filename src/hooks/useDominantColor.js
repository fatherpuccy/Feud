import { useState, useEffect } from 'react';

export function useDominantColor(imageUrl) {
  const [color, setColor] = useState(null);

  useEffect(() => {
    if (!imageUrl) {
        // Don't reset immediately to avoid flashing if switching between similar images, 
        // but finding null means we might want to fallback. 
        // For now, let's allow it to be null.
        return;
    }

    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.src = imageUrl;

    let active = true;

    img.onload = () => {
      if (!active) return;
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, 1, 1);
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
        setColor({ r, g, b });
      } catch (e) {
        console.warn("Color extraction failed (likely CORS)", e);
        // Keep previous color or set null?
        // If we set null, the component can decide fallback.
      }
    };

    img.onerror = () => {
        if (!active) return;
        // Don't change color on error?
    };

    return () => {
        active = false;
    };
  }, [imageUrl]);

  return color;
}
