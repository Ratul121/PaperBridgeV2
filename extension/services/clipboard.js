export async function copyImageToClipboard(imageUrl) {
  const res = await fetch(imageUrl);
  if (!res.ok) {
    throw new Error('Failed to fetch original image.');
  }
  const blob = await res.blob();
  const pngBlob = blob.type === 'image/png' ? blob : await convertBlobToPng(blob);

  await navigator.clipboard.write([
    new ClipboardItem({ 'image/png': pngBlob }),
  ]);
}

export async function copyTextToClipboard(text) {
  await navigator.clipboard.writeText(text);
}

async function convertBlobToPng(blob) {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob((png) => {
      if (png) resolve(png);
      else reject(new Error('PNG conversion failed.'));
    }, 'image/png');
  });
}
