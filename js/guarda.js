// Salvamento no navegador: IndexedDB para a mesa (tem imagens), localStorage para contas e cópia da ficha.
const abrir = () => new Promise((ok, no) => { const r = indexedDB.open('mesa-shinobi', 1); r.onupgradeneeded = () => r.result.createObjectStore('mesas'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let db; const tx = async (modo, fn) => { db ||= await abrir(); return new Promise((ok, no) => { const t = db.transaction('mesas', modo), r = fn(t.objectStore('mesas')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
export const lerMesa = k => tx('readonly', s => s.get(k));
export const salvarMesa = (k, v) => tx('readwrite', s => s.put(v, k));
export const local = {
  ler(k, d = null) { try { return JSON.parse(localStorage.getItem('ms.' + k)) ?? d; } catch { return d; } },
  gravar(k, v) { try { v == null ? localStorage.removeItem('ms.' + k) : localStorage.setItem('ms.' + k, JSON.stringify(v)); return true; } catch { return false; } },
};
export const chave = nome => 'j_' + nome.trim().toLowerCase().normalize('NFKC').slice(0, 40);
export async function resumo(nome, senha) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveBits']);
  const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('mesa-shinobi:' + chave(nome)), iterations: 120000 }, k, 256);
  return Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
}
export function novoCodigo() { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return Array.from(crypto.getRandomValues(new Uint8Array(6)), b => a[b % 32]).join(''); }
/** GIF, WebP animado e APNG perdem o movimento se passarem pelo canvas, então vão inteiros. */
const animada = async file => { const s = String.fromCharCode(...new Uint8Array(await file.slice(0, 4096).arrayBuffer())); return s.startsWith('GIF8') ? 'gif' : /^RIFF.{4}WEBP/s.test(s) && s.slice(0, 80).includes('ANIM') ? 'webp' : s.startsWith('\x89PNG') && s.includes('acTL') ? 'png' : ''; };
export async function lerImagem(file, lado, q = .84, max = 9e6) {
  const an = await animada(file);
  if (an) {
    if (file.size > max) throw { amigo: `Imagem animada pesada demais: ${(file.size / 1e6).toFixed(1)} MB. O limite é ${(max / 1e6).toFixed(1).replace('.0', '')} MB.` };
    const m = await createImageBitmap(file), data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(new Blob([file], { type: 'image/' + an })); });
    return { data, w: m.width, h: m.height, animada: true };
  }
  const b = await createImageBitmap(file), e = Math.min(1, lado / Math.max(b.width, b.height)), w = Math.max(1, Math.round(b.width * e)), h = Math.max(1, Math.round(b.height * e));
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(b, 0, 0, w, h);
  let d = c.toDataURL('image/webp', q); if (!d.startsWith('data:image/webp')) d = /jpe?g/.test(file.type) ? c.toDataURL('image/jpeg', q) : c.toDataURL('image/png'); // sem WebP, só o PNG guarda a transparência
  return { data: d, w: b.width, h: b.height };
}
export function baixar(nome, obj) { const u = URL.createObjectURL(new Blob([JSON.stringify(obj)], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000); }
