// Sharing the result: plain text for WhatsApp, a PNG drawn on a canvas (colours from the design tokens), and a file download fallback.

export function download(blob      , name        )       {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const token = (name        )         => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** One line per entry; the first is the heading. Long lines shrink to fit. */
export function resultImage(lines          )                {
  const width = 720, row = 56, pad = 40;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = pad * 2 + row * lines.length;
  const g = canvas.getContext('2d');
  if (!g) return Promise.reject(new Error('no canvas'));
  g.fillStyle = token('--c-surface');
  g.fillRect(0, 0, width, canvas.height);
  g.textBaseline = 'middle';
  lines.forEach((line, i) => {
    g.fillStyle = token(i === 0 ? '--c-card-primary' : '--c-card-text');
    g.font = `${i === 0 ? 'bold 36px' : '30px'} ${token('--font')}`;
    g.fillText(line, pad, pad + row * i + row / 2, width - pad * 2);
  });
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('no image'))), 'image/png'));
}

/** The phone's share sheet when it takes files, else a download. Cancelling the sheet is not an error. */
export async function shareImage(lines          )                {
  const blob = await resultImage(lines);
  const file = new File([blob], 'mahjong-result.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] }).catch((e       ) => { if (e.name !== 'AbortError') download(blob, file.name); });
  } else download(blob, file.name);
}
