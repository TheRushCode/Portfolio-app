import { useEffect, useState, type ComponentPropsWithoutRef } from 'react';
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { mobile, site } from './mobile';

type ImageProps = ComponentPropsWithoutRef<'img'>;

export function PortfolioImage({ src, ...props }: ImageProps) {
  const media =
    mobile && Capacitor.isNativePlatform() && src?.startsWith(site + '/api/v1/media/')
      ? src
      : undefined;
  const [image, setImage] = useState<{ media: string; url: string }>();

  useEffect(() => {
    if (!media) return;
    let active = true;
    let objectUrl: string | undefined;
    void CapacitorHttp.get({
      url: media,
      responseType: 'blob',
      connectTimeout: 8000,
      readTimeout: 15000,
    })
      .then((response) => {
        if (!active || response.status !== 200 || typeof response.data !== 'string') return;
        const contentType = Object.entries(response.headers).find(
          ([name]) => name.toLowerCase() === 'content-type',
        )?.[1];
        if (!contentType?.startsWith('image/')) return;
        const bytes = Uint8Array.from(atob(response.data), (character) => character.charCodeAt(0));
        objectUrl = URL.createObjectURL(new Blob([bytes], { type: contentType }));
        setImage({ media, url: objectUrl });
      })
      .catch(() => {
        // Keep the image alt text visible when published media cannot be loaded.
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [media]);

  return <img {...props} src={media ? (image?.media === media ? image.url : undefined) : src} />;
}
