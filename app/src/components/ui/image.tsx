import { forwardRef, useEffect, useRef, useState, type ImgHTMLAttributes } from "react";
import { cn } from "./cn";

export interface ImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> {
  src?: string | File | Blob;
  quality?: number;
  placeholder?: boolean;
  blurRadius?: number;
}

function parseWidth(val?: number | string): number | undefined {
  if (typeof val === "number") return val > 0 ? val : undefined;
  if (typeof val === "string") {
    const num = parseInt(val, 10);
    return !Number.isNaN(num) && num > 0 ? num : undefined;
  }
  return undefined;
}

export function buildImageUrl(src?: string, options?: { w?: number; q?: number }): string | undefined {
  if (!src) return undefined;
  if (src.startsWith("data:") || src.startsWith("blob:")) {
    return src;
  }

  try {
    const [pathPart, queryPart] = src.split("?");
    const searchParams = new URLSearchParams(queryPart || "");

    if (options?.w !== undefined && options.w > 0) {
      searchParams.set("w", String(Math.round(options.w)));
    }
    if (options?.q !== undefined && options.q > 0) {
      searchParams.set("q", String(Math.round(options.q)));
    }

    const qs = searchParams.toString();
    return qs ? `${pathPart}?${qs}` : pathPart;
  } catch {
    return src;
  }
}

/**
 * Measures the rendered width of an image element using ResizeObserver.
 */
function useAutoWidth(ref: React.RefObject<HTMLImageElement | null>, explicitWidth?: number) {
  const [autoWidth, setAutoWidth] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (explicitWidth) return;
    const el = ref.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      const measured = Math.round(rect.width);
      if (measured > 16) {
        const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
        setAutoWidth(Math.round(measured * Math.min(dpr, 2)));
      }
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, explicitWidth]);

  return explicitWidth ?? autoWidth;
}

/**
 * Handles progressive loading with a blurred placeholder and background preloading.
 */
function useProgressiveImage(mainSrc?: string, placeholderSrc?: string) {
  const [isLoaded, setIsLoaded] = useState(() => !placeholderSrc || mainSrc === placeholderSrc);
  const [currentSrc, setCurrentSrc] = useState<string | undefined>(() => placeholderSrc || mainSrc);

  useEffect(() => {
    if (!mainSrc) {
      setCurrentSrc(undefined);
      setIsLoaded(false);
      return;
    }

    if (!placeholderSrc || mainSrc === placeholderSrc) {
      setCurrentSrc(mainSrc);
      setIsLoaded(true);
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    const img = new window.Image();

    const handleDone = () => {
      if (signal.aborted) return;
      setCurrentSrc(mainSrc);
      setIsLoaded(true);
    };

    img.addEventListener("load", handleDone, { signal, once: true });
    img.addEventListener("error", handleDone, { signal, once: true });
    img.src = mainSrc;

    if (img.complete && img.naturalWidth > 0) {
      handleDone();
    }

    return () => {
      controller.abort();
    };
  }, [mainSrc, placeholderSrc]);

  return { currentSrc, isLoaded, setIsLoaded };
}

interface FileImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> {
  file: Blob;
}

/**
 * Internal component for rendering local File / Blob images directly.
 */
const FileImage = forwardRef<HTMLImageElement, FileImageProps>(function FileImage(
  { file, className, ...props },
  ref,
) {
  const [url, setUrl] = useState(() => URL.createObjectURL(file));

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  return <img ref={ref} src={url} className={className} {...props} />;
});

interface OptimizedImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> {
  src?: string;
  quality?: number;
  placeholder?: boolean;
  blurRadius?: number;
}

/**
 * Internal component for on-demand image optimization and progressive blur placeholder.
 */
const OptimizedImage = forwardRef<HTMLImageElement, OptimizedImageProps>(function OptimizedImage(
  {
    src,
    alt = "",
    width,
    height,
    quality,
    placeholder = true,
    blurRadius = 8,
    className,
    style,
    onLoad,
    ...rest
  },
  ref,
) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const explicitWidth = parseWidth(width);
  const targetWidth = useAutoWidth(imgRef, explicitWidth);

  const mainSrc = buildImageUrl(src, { w: targetWidth, q: quality });
  const placeholderSrc = placeholder && src ? buildImageUrl(src, { w: 16, q: 1 }) : undefined;

  const { currentSrc, isLoaded, setIsLoaded } = useProgressiveImage(mainSrc, placeholderSrc);

  const handleRef = (node: HTMLImageElement | null) => {
    imgRef.current = node;
    if (typeof ref === "function") {
      ref(node);
    } else if (ref) {
      (ref as React.MutableRefObject<HTMLImageElement | null>).current = node;
    }
  };

  const isBlurring = Boolean(placeholder && !isLoaded && placeholderSrc && currentSrc === placeholderSrc);

  return (
    <img
      ref={handleRef}
      src={currentSrc}
      alt={alt}
      width={width}
      height={height}
      onLoad={(e) => {
        if (currentSrc === mainSrc) {
          setIsLoaded(true);
        }
        onLoad?.(e);
      }}
      className={cn("transition-[filter] duration-300", className)}
      style={{
        ...style,
        ...(isBlurring
          ? {
              filter: style?.filter ? `${style.filter} blur(${blurRadius}px)` : `blur(${blurRadius}px)`,
            }
          : undefined),
      }}
      {...rest}
    />
  );
});


export const Image = forwardRef<HTMLImageElement, ImageProps>(function Image(
  { src, ...props },
  ref,
) {
  if (!src) return <img ref={ref} src={src} {...props} />;
  if (src instanceof Blob) {
    return <FileImage ref={ref} file={src} {...props} />;
  }
  if (src.startsWith("data:") || src.startsWith("blob:")) {
    return <img ref={ref} src={src} {...props} />;
  }
  return <OptimizedImage ref={ref} src={src} {...props} />;
});
