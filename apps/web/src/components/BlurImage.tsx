import { useEffect, useMemo, useRef, useState } from "react";

interface BlurImageProps {
    src: string;
    alt: string;
    previewSrc?: string;
    className?: string;
    containerClassName?: string;
    referrerPolicy?: React.HTMLAttributeReferrerPolicy;
}

/**
 * Derives a lightweight low-resolution preview URL when the host supports
 * width/quality query parameters (e.g. Unsplash), returning null otherwise.
 */
function deriveLowResPreview(src: string): string | null {
    try {
        const url = new URL(src);
        if (url.hostname.includes("images.unsplash.com")) {
            url.searchParams.set("w", "48");
            url.searchParams.set("q", "20");
            return url.toString();
        }
    } catch {
        // Ignore invalid or relative URLs
    }
    return null;
}

export default function BlurImage({
    src,
    alt,
    previewSrc,
    className = "w-full h-full object-cover",
    containerClassName = "relative w-full h-full overflow-hidden",
    referrerPolicy,
}: BlurImageProps) {
    const imgRef = useRef<HTMLImageElement | null>(null);
    const [loaded, setLoaded] = useState(false);

    const lowResSrc = useMemo(
        () => previewSrc ?? deriveLowResPreview(src),
        [previewSrc, src],
    );

    useEffect(() => {
        const img = imgRef.current;
        if (img && img.complete && img.naturalWidth > 0) {
            setLoaded(true);
        } else {
            setLoaded(false);
        }
    }, [src]);

    return (
        <div className={containerClassName}>
            {/* Blurred ambient/low-res preview layer visible while the full image loads */}
            <div
                aria-hidden="true"
                className={`absolute inset-0 transition-opacity duration-500 ease-out pointer-events-none ${
                    loaded ? "opacity-0" : "opacity-100"
                }`}
            >
                <div className="absolute inset-0 bg-gradient-to-br from-zinc-200 via-amber-100/60 to-zinc-300 dark:from-zinc-800 dark:via-amber-950/40 dark:to-zinc-900 animate-pulse" />
                {lowResSrc && (
                    <img
                        src={lowResSrc}
                        alt=""
                        aria-hidden="true"
                        className="w-full h-full object-cover blur-xl scale-110"
                    />
                )}
            </div>

            {/* Full-detail image */}
            <img
                ref={imgRef}
                src={src}
                alt={alt}
                decoding="async"
                referrerPolicy={referrerPolicy}
                onLoad={() => setLoaded(true)}
                onError={() => setLoaded(true)}
                className={`${className} transition-[opacity,filter,transform] duration-700 ease-out ${
                    loaded
                        ? "opacity-100 blur-0"
                        : "opacity-0 blur-md scale-105"
                }`}
            />
        </div>
    );
}
