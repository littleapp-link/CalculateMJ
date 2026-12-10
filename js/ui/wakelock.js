// Keeps the screen awake on the Table (Wake Lock API); silent when unsupported or refused, and re-acquired when the tab becomes visible again.
let sentinel                          = null;
let wanted = false;

async function acquire()                {
  try {
    if (!wanted || sentinel || !('wakeLock' in navigator)) return;
    sentinel = await navigator.wakeLock.request('screen');
    sentinel.addEventListener('release', () => { sentinel = null; });
  } catch { sentinel = null; }
}

export function setAwake(on         )       {
  wanted = on;
  if (on) void acquire();
  else if (sentinel) { void sentinel.release().catch(() => {}); sentinel = null; }
}

document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void acquire(); });
