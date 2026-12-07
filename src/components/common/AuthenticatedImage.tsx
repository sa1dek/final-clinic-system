import { useEffect, useState, type ImgHTMLAttributes } from "react";

type AuthenticatedImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  src: string | null | undefined;
};

export function AuthenticatedImage({ src, ...imageProps }: AuthenticatedImageProps) {
  const [resolvedSrc, setResolvedSrc] = useState<string>();

  useEffect(() => {
    if (!src) {
      setResolvedSrc(undefined);
      return;
    }
    if (!src.startsWith("/uploads/")) {
      setResolvedSrc(src);
      return;
    }

    const controller = new AbortController();
    let objectUrl: string | undefined;
    const token = localStorage.getItem("access_token");

    fetch(src, {
      signal: controller.signal,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
      .then((response) => {
        if (!response.ok) throw new Error("Could not load protected image");
        return response.blob();
      })
      .then((image) => {
        objectUrl = URL.createObjectURL(image);
        setResolvedSrc(objectUrl);
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name !== "AbortError") {
          setResolvedSrc(undefined);
        }
      });

    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  return <img {...imageProps} src={resolvedSrc} />;
}
