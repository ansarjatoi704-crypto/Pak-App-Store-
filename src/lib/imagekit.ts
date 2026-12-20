// ImageKit.io client upload helper (Public Key ONLY — NO Private Key exposed on frontend)
export const IMAGEKIT_URL_ENDPOINT = 'https://imagekit.io';
export const IMAGEKIT_PUBLIC_KEY = 'public_D6JeUgbcioR3J5bdcWPU+nb7Vyo=';

interface ImageKitAuthParams {
  configured: boolean;
  token?: string;
  expire?: number;
  signature?: string;
  publicKey?: string;
  urlEndpoint?: string;
}

/**
 * Compresses an image File in-browser to a crisp JPEG/WebP data URL
 * so screenshots and icons stay lightweight even when falling back to local/Firestore previews.
 */
async function compressImageToDataUrl(file: File, maxDimension = 1280, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Could not decode selected image.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads an image via ImageKit.io when server-side IMAGEKIT_PRIVATE_KEY signature is active;
 * otherwise gracefully compresses and returns a client data URL so uploads always work cleanly
 * without ever requiring Firebase Storage Blaze billing or exposing a Private Key.
 */
export async function uploadMediaFile(
  file: File,
  folder = '/pak-app-store'
): Promise<{ url: string; provider: 'imagekit' | 'inline_compressed' }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please upload a valid PNG, JPG, or WebP image file.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image must be smaller than 10 MB.');
  }

  try {
    const authRes = await fetch('/api/imagekit/auth');
    const isJson = authRes.headers.get('content-type')?.includes('application/json');
    if (authRes.ok && isJson) {
      const authData = (await authRes.json()) as ImageKitAuthParams;
      if (authData.configured && authData.token && authData.expire && authData.signature) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('fileName', `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`);
        formData.append('publicKey', authData.publicKey || IMAGEKIT_PUBLIC_KEY);
        formData.append('signature', authData.signature);
        formData.append('expire', String(authData.expire));
        formData.append('token', authData.token);
        formData.append('folder', folder);

        const uploadRes = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
          method: 'POST',
          body: formData,
        });
        if (uploadRes.ok) {
          const uploaded = (await uploadRes.json()) as { url: string };
          if (uploaded.url) {
            return { url: uploaded.url, provider: 'imagekit' };
          }
        }
      }
    }
  } catch {
    // Fall back to compressed inline image below
  }

  const compressedUrl = await compressImageToDataUrl(file, 960, 0.72);
  return { url: compressedUrl, provider: 'inline_compressed' };
}
