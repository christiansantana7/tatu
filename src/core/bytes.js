// Base64 para bytes, no servidor e no navegador.
export const bytes = (t) => (typeof Buffer === 'function' ? Buffer.from(t, 'base64') : Uint8Array.from(atob(t), (c) => c.charCodeAt(0))); export const u64de = (b, i) => new DataView(b.buffer, b.byteOffset, b.byteLength).getBigUint64(i, true);
