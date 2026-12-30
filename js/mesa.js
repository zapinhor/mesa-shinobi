// Estado autoritativo da mesa. Roda só no navegador do mestre; jogadores mandam ações e recebem uma visão filtrada.
import * as R from './regras.js';
import { gerarNPC } from './npc.js';
import { bonusApt, ataqueDoEfeito } from './criador.js';
const { uid, rolar } = R;
const IMG_OK = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
export const imagemValida = (s, max = 12e6) => typeof s === 'string' && s.length <= max && IMG_OK.test(s);
const lim = (n, a, b, d = a) => Number.isFinite(+n) ? Math.min(b, Math.max(a, +n)) : d;
const T = (s, m = 300) => String(s ?? '').slice(0, m);

export const novaCena = (nome = 'Cena 1') => ({ id: uid(), nome, img: '', w: 1980, h: 1210, cel: 110, ox: 0, oy: 0, grade: true, metro: 1, fog: null });
export function novoEstado(codigo, mestre) {
  const c = novaCena();
  return { v: 1, codigo, nome: `Mesa de ${mestre}`, mestre, cfg: { numeros: true, colado: true, nc: 4, extra: R.normExtra() }, cenas: [c], cena: c.id, tokens: [], fichas: {}, jogadores: {}, ini: { ativa: false, ordem: [], vez: 0, rodada: 1 }, log: [], pend: [], objs: [], acervo: [], sets: [], notas: [], fora: [] };
}
const ID = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v);
// Névoa: grade própria de '0' (coberto) e '1' (revelado), mais fina que a do mapa.
export function novaFog(c) { const t = Math.max(c.cel / 2, Math.max(c.w, c.h) / 160), n = Math.ceil(c.w / t), m = Math.ceil(c.h / t); return { on: true, t, n, m, d: '0'.repeat(n * m) }; }
const normFog = f => f && Number.isInteger(f.n) && Number.isInteger(f.m) && f.n > 0 && f.m > 0 && f.n * f.m <= 30000 && f.t > 0 && typeof f.d === 'string' && f.d.length === f.n * f.m && /^[01]+$/.test(f.d) ? { on: !!f.on, t: +f.t, n: f.n, m: f.m, d: f.d } : null;
/** Alguma parte desse retângulo (em quadrados do mapa) está revelada? */
export function revelado(c, x, y, w = 1, h = 1) {
  const f = c.fog; if (!f?.on) return true;
  const a = v => v / f.t, x0 = Math.max(0, Math.floor(a(c.ox + (x + .25) * c.cel))), x1 = Math.min(f.n - 1, Math.floor(a(c.ox + (x + w - .25) * c.cel))), y0 = Math.max(0, Math.floor(a(c.oy + (y + .25) * c.cel))), y1 = Math.min(f.m - 1, Math.floor(a(c.oy + (y + h - .25) * c.cel)));
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (f.d[j * f.n + i] === '1') return true;
  return false;
}
/** Aparência do token no mapa: giro, espelho e moldura. */
const visual = t => ({ rot: lim(t?.rot, -360, 360, 0), fx: !!t?.fx, fy: !!t?.fy, livre: !!t?.livre });
/** Prop ou item: tanto no acervo do mestre quanto colocado em uma cena. */
const normObj = (o, noMapa) => {
  const r = { id: ID(o?.id) ? o.id : uid(), tipo: o?.tipo === 'item' ? 'item' : 'prop', nome: T(o?.nome ?? 'Objeto', 80), icone: T(o?.icone, 8), img: ID(o?.img) ? o.img : '', w: lim(o?.w, .25, 60, 1), h: lim(o?.h, .25, 60, 1), fx: !!o?.fx, fy: !!o?.fy, estica: !!o?.estica };
  if (noMapa) Object.assign(r, { cena: T(o.cena, 40), x: lim(o.x, -50, 500, 0), y: lim(o.y, -50, 500, 0), rot: lim(o.rot, -360, 360, 0), oculto: !!o.oculto, preso: !!o.preso, trancado: !!o.trancado });
  if (r.tipo === 'item') { r.item = R.NOVO.itens({ ...(o.item || {}), equipado: false }); r.nome = r.item.nome; r.icone = r.item.icone; r.img = r.item.img; }
  return r;
};
const normNota = n => ({ id: ID(n?.id) ? n.id : uid(), titulo: T(n?.titulo ?? 'Nova nota', 120), texto: T(n?.texto, 20000), pub: !!n?.pub });
const normCena = c => ({ id: /^[\w-]{1,40}$/.test(c?.id) ? c.id : uid(), nome: T(c?.nome || 'Cena', 60), img: /^[\w-]{1,40}$/.test(c?.img) ? c.img : '', w: lim(c?.w, 200, 8000, 1960), h: lim(c?.h, 200, 8000, 1260), cel: lim(c?.cel, 16, 400, 70), ox: lim(c?.ox, -400, 400, 0), oy: lim(c?.oy, -400, 400, 0), grade: c?.grade !== false, metro: lim(c?.metro, .5, 100, 1), fog: normFog(c?.fog) });
export function lerArquivo(j) {
  if (j?.app !== 'mesa-shinobi' || !j.estado || !Array.isArray(j.estado.cenas)) throw new Error('Este arquivo não é uma mesa salva por este site.');
  const e = j.estado, s = novoEstado(/^[A-Z0-9]{6}$/.test(e.codigo) ? e.codigo : 'AAAAAA', T(e.mestre, 40));
  s.nome = T(e.nome, 80); s.cfg = { numeros: e.cfg?.numeros !== false, colado: e.cfg?.colado !== false, nc: lim(e.cfg?.nc, 1, 60, 4), extra: R.normExtra(e.cfg?.extra) };
  s.cenas = e.cenas.map(normCena); if (!s.cenas.length) s.cenas = [novaCena()];
  s.cena = s.cenas.some(c => c.id === e.cena) ? e.cena : s.cenas[0].id;
  for (const f of Object.values(e.fichas || {})) { const n = R.normalizar(f); s.fichas[n.id] = n; }
  s.tokens = (e.tokens || []).filter(t => s.fichas[t.ficha] && s.cenas.some(c => c.id === t.cena)).map(t => ({ id: T(t.id, 40), cena: t.cena, ficha: t.ficha, x: lim(t.x, -50, 500, 0), y: lim(t.y, -50, 500, 0), tam: lim(t.tam, .5, 20, 1), oculto: !!t.oculto, ...visual(t) }));
  for (const [k, p] of Object.entries(e.jogadores || {})) if (Object.hasOwn(e.jogadores, k) && k !== '__proto__') s.jogadores[k] = { nome: T(p.nome, 40), hash: T(p.hash, 80), ficha: s.fichas[p.ficha] ? p.ficha : null };
  s.fora = (Array.isArray(e.fora) ? e.fora : []).slice(-30).filter(x => typeof x?.key === 'string' && x.key !== '__proto__' && x.ficha).map(x => ({ key: T(x.key, 60), nome: T(x.nome, 40), hash: T(x.hash, 80), ficha: R.normalizar(x.ficha) }));
  s.sets = (e.sets || []).slice(0, 100).filter(x => ID(x?.id)).map(x => ({ id: x.id, nome: T(x.nome, 60) }));
  s.objs = (e.objs || []).slice(0, 1000).map(o => normObj(o, true)).filter(o => s.cenas.some(c => c.id === o.cena));
  s.acervo = (e.acervo || []).slice(0, 500).map(o => normObj(o)); s.notas = (e.notas || []).slice(0, 300).map(normNota);
  s.log = (Array.isArray(e.log) ? e.log : []).slice(-200);
  if (e.ini?.ativa) s.ini = { ativa: true, ordem: (e.ini.ordem || []).filter(o => s.tokens.some(t => t.id === o.token)).map(o => ({ token: o.token, valor: +o.valor || 0 })), vez: e.ini.vez | 0, rodada: Math.max(1, e.ini.rodada | 0) };
  const img = {}; for (const [k, v] of Object.entries(j.imagens || {})) if (/^[\w-]{1,40}$/.test(k) && imagemValida(v)) img[k] = v;
  return { estado: s, imagens: img };
}

export class Mesa {
  /** ev: { mudou(), fx(evento, chaves|null), aviso(quem, texto), move(token, exceto) } */
  constructor(estado, imagens, ev) { this.S = estado; this.img = imagens; this.ev = ev; this.online = new Set(); this.duelos = new Map(); /* quem está preparando ataque; não é salvo */ }
  get cena() { return this.S.cenas.find(c => c.id === this.S.cena); }
  pode(q, f) { return !!f && (q.mestre || (q.key && f.dono === q.key)); }
  exportar() { return { app: 'mesa-shinobi', versao: 1, salvoEm: new Date().toISOString(), estado: this.S, imagens: this.usadas() }; }
  imgs() { const S = this.S, fs = [...Object.values(S.fichas), ...(S.fora || []).map(x => x.ficha)]; return new Set([...S.cenas, ...fs, ...fs.flatMap(f => f.itens), ...S.objs, ...S.acervo].map(x => x.img)); }
  usadas() { const u = {}; for (const i of this.imgs()) if (i && this.img[i]) u[i] = this.img[i]; return u; }
  guardarImg(data, max) { if (!imagemValida(data, max)) return ''; const i = uid(); this.img[i] = data; return i; }
  soltarImg(i) { if (i && !this.imgs().has(i)) delete this.img[i]; }
  registrar(e) { this.S.log.push({ id: uid(), ts: Date.now(), ...e }); if (this.S.log.length > 200) this.S.log.splice(0, this.S.log.length - 200); return this.S.log.at(-1); }
  sis(txt, x = {}) { return this.registrar({ t: 'sis', txt, ...x }); }

  entrar(key, nome, hash, copia, editada, nova) {
    const S = this.S; let p = Object.hasOwn(S.jogadores, key) ? S.jogadores[key] : null;
    if (p && p.hash && p.hash !== hash) return 'Senha errada para esse nome. Se você esqueceu, peça ao mestre para liberar uma nova.';
    if (!p) { if (Object.keys(S.jogadores).length >= 30) return 'A mesa está cheia.'; p = S.jogadores[key] = { nome: T(nome, 40), hash, ficha: null }; this.sis(`${p.nome} entrou na mesa pela primeira vez.`); }
    p.hash = hash;
    const antiga = S.fichas[p.ficha];
    if (!antiga || (editada && copia)) {
      const f = R.normalizar(copia || { nome: p.nome, nc: S.cfg.nc, nivel: R.nivelPorNC(S.cfg.nc), en: {}, ryos: S.cfg.extra.ryos, extra: S.cfg.extra });
      if (!antiga || nova) { const x = antiga?.extra || S.cfg.extra; if (copia) f.ryos = Math.max(0, f.ryos + S.cfg.extra.ryos - f.extra.ryos); f.extra = { ...x }; for (const l of [f.poderes, f.aptidoes]) for (const y of l) y.gratis = l === f.poderes ? 0 : false; } else f.extra = antiga.extra;
      if (antiga) { f.id = antiga.id; f.notasMestre = antiga.notasMestre; f.img = (nova && this.guardarImg(copia.imgData, 3e6)) || antiga.img; this.sis(nova ? `${p.nome} trocou a ficha por outra que criou antes da mesa.` : `${p.nome} trouxe mudanças feitas na ficha enquanto a mesa estava fechada.`); }
      else { f.id = uid(); f.notasMestre = ''; f.img = this.guardarImg(copia?.imgData, 3e6); if (!copia) f.ataques = [R.NOVO.ataques({ nome: 'Soco', hab: 'cc', base: 'for', dano: 0, letal: false, alcance: '1 m' }), R.NOVO.ataques({ nome: 'Shurikens (3)', hab: 'cd', base: 'des', dano: 1, alcance: '20 m' })]; }
      f.tipo = 'pj'; f.dono = key; f.capanga = false; S.fichas[f.id] = f; p.ficha = f.id; if (antiga) this.soltarImg(antiga.img);
    }
    this.colocar(p.ficha); this.online.add(key); this.ev.mudou(); return null;
  }
  colocar(fid, xy) {
    const S = this.S; if (S.tokens.some(t => t.cena === S.cena && t.ficha === fid)) return;
    const c = this.cena, cols = Math.max(1, Math.floor(c.w / c.cel)), ocup = new Set(S.tokens.filter(t => t.cena === c.id).map(t => `${Math.round(t.x)},${Math.round(t.y)}`));
    let x = xy?.x, y = xy?.y;
    if (x == null) { const npc = S.fichas[fid].tipo === 'npc'; const l = Math.max(1, Math.floor(c.h / c.cel)); let y0 = npc ? 1 : Math.max(0, l - 3); x = y = 0;
      busca: for (let j = 0; j < l; j++) for (let i = 0; i < cols; i++) { const xx = (i * 2 + 1) % cols, yy = (y0 + j * 2) % l; if (!ocup.has(`${xx},${yy}`)) { x = xx; y = yy; break busca; } } }
    if (S.fichas[fid].besta) return;
    S.tokens.push({ id: uid(), cena: c.id, ficha: fid, x, y, tam: 1, oculto: false, ...visual() });
  }

  acao(q, a) {
    if (!a || typeof a !== 'object' || typeof a.t !== 'string' || !Object.hasOwn(ACOES, a.t)) return;
    const [gm, fn] = ACOES[a.t]; if (gm && !q.mestre) return;
    const r = fn(this, q, a); if (r !== false) this.ev.mudou();
  }
  nomeDe(q) { return q.mestre ? 'Mestre' : this.S.jogadores[q.key]?.nome || '?'; }
  tokenDe(fid) { return this.S.tokens.find(t => t.ficha === fid && t.cena === this.S.cena); }
  fx(e, sec, de) { this.ev.fx(e, sec ? [de].filter(Boolean) : null); }

  mexerEnergia(f, k, d) { const e = f.en[k], antes = e.at; e.at = Math.max(k === 'vit' && !f.capanga ? -99 : 0, Math.min(R.maxEn(f, k), e.at + d)); const t = this.tokenDe(f.id); if (t && e.at !== antes) this.fx({ t: 'num', token: t.id, k, n: e.at - antes }, t.oculto); return e.at - antes; }
  ferir(f, dano, sangra, letal = true) {
    const r = { ficha: f.id, abs: 0, vit: 0, sangra: 0 }, antes = R.estado(f);
    r.itens = []; for (const i of f.itens) if (i.equipado && i.absAt > 0 && dano > 0) { const n = Math.min(i.absAt, dano); i.absAt -= n; dano -= n; r.itens.push([i.id, n]); if (!i.absAt) this.sis(`${i.nome} de ${f.nome} ficou sem absorção.`); }
    r.abs = -Math.min(f.absorcao, dano); f.absorcao += r.abs; dano += r.abs;
    if (dano > 0) { const d = letal ? dano : Math.min(dano, Math.max(0, f.en.vit.at + 10)); r.vit = this.mexerEnergia(f, 'vit', -d); }
    if (sangra && r.vit < 0 && !f.capanga) { f.sangra += sangra; r.sangra = sangra; }
    const dep = R.estado(f); if (dep === 'Morrendo' && !f.sangra) { f.sangra = 1; r.sangra++; }
    r.estado = dep !== antes ? dep : ''; return r;
  }
  colado(f, at) {
    const S = this.S, eu = this.tokenDe(f.id);
    return !!(eu && at.hab === 'cd' && S.cfg.colado && S.tokens.some(t => { const o = S.fichas[t.ficha]; return t.cena === S.cena && t.id !== eu.id && !t.oculto && o.tipo !== f.tipo && !R.parado(o) && t.x - eu.x < eu.tam + .6 && eu.x - t.x < t.tam + .6 && t.y - eu.y < eu.tam + .6 && eu.y - t.y < t.tam + .6; }));
  }
  iniciarAtaque(q, a) {
    const S = this.S, f = S.fichas[a.ficha]; if (!this.pode(q, f)) return false;
    const at = R.ataquesDe(f).find(x => x.id === a.ataque); if (!at) return false;
    if (f.besta) return this.ev.aviso(q, 'Essa criatura está no bestiário. Puxe para o mapa antes de atacar.'), false;
    if (R.parado(f)) return this.ev.aviso(q, `${f.nome} não pode agir agora.`), false;
    const ids = [...new Set(Array.isArray(a.alvos) ? a.alvos : [])].slice(0, at.area ? 40 : 1);
    const alvos = ids.map(i => S.tokens.find(t => t.id === i && t.cena === S.cena && this.enxerga(q, t))).filter(Boolean);
    if (!alvos.length) return this.ev.aviso(q, 'Escolha um alvo no mapa.'), false;
    for (const k of ['cha', 'sta']) if (at[k] > f.en[k].at) return this.ev.aviso(q, `${R.EN[k]} insuficiente: precisa de ${at[k]}, tem ${f.en[k].at}.`), false;
    const custo = {}; for (const k of ['cha', 'sta']) if (at[k]) custo[k] = this.mexerEnergia(f, k, -at[k]);
    const eu = this.tokenDe(f.id);
    const perto = this.colado(f, at);
    const p = { id: uid(), ficha: f.id, nome: f.nome, de: q.key || null, at: structuredClone(at), mod: lim(a.mod, -30, 30, 0), simular: !!a.simular, colado: perto ? -3 : 0, custo, sec: !!(eu?.oculto),
      alvos: alvos.map(t => { const o = S.fichas[t.ficha]; return { token: t.id, ficha: o.id, nome: o.nome, mod: 0, def: R.aberto(o) ? 'nada' : q.mestre && R.defesasValidas(o, at).includes(a.def) ? a.def : o.defesa === 'perguntar' && !(q.mestre && a.def === 'auto') ? null : R.escolherDefesa(o, at) }; }) };
    if (p.simular && !alvos.every(t => S.fichas[t.ficha].capanga)) p.simular = false;
    S.pend.push(p); this.tentarResolver(p);
  }
  tentarResolver(p) {
    if (p.alvos.some(x => !x.def)) return;
    const S = this.S, f = S.fichas[p.ficha]; S.pend = S.pend.filter(x => x !== p); if (!f) return;
    const d = [rolar(8), rolar(8)], desf = [{ ficha: f.id, ...p.custo }], res = [];
    for (const x of p.alvos) {
      const o = S.fichas[x.ficha]; if (!o) continue;
      const r = R.resolver({ f, a: p.at, alvo: o, def: x.def, d, mod: p.mod, modDef: x.mod, simular: p.simular, colado: p.colado });
      const antes = o.en.vit.at; let h = {}; if (r.acerto) { h = this.ferir(o, r.dano, r.sangra, p.at.letal); desf.push({ ficha: o.id, vit: h.vit, abs: h.abs, itens: h.itens, sangra: h.sangra }); }
      else this.fx({ t: 'num', token: x.token, k: 'erro', n: 0 }, p.sec);
      if (x.custo) desf.push({ ficha: o.id, cha: x.custo });
      if (p.at.hab === 'cc') delete o.cond.fintado;
      res.push({ alvo: x.nome, ...r, abs: (h.abs || 0) - (h.itens || []).reduce((s, x) => s + x[1], 0), estado: h.estado || '', vida: S.cfg.numeros || o.tipo === 'pj' ? [antes, o.en.vit.at, R.maxEn(o, 'vit')] : null });
    }
    if (!res.length) return;
    const g = res[0];
    this.registrar({ t: 'atq', quem: f.nome, golpe: p.at.nome, simular: p.simular, colado: !!p.colado, mod: p.mod, res, desf, sec: p.sec, de: p.de });
    this.fx({ t: 'dados', res, simular: p.simular, quem: f.nome, titulo: p.at.nome, d: g.d, faces: 8, total: g.total, ok: res.some(r => r.acerto), txt: res.length === 1 ? (g.acerto ? `${g.crit ? 'Acerto crítico em' : 'Acertou'} ${g.alvo}: ${g.dano} de dano` : `${g.alvo} escapou`) : `Acertou ${res.filter(r => r.acerto).length} de ${res.length} alvos`, crit: g.crit }, p.sec, p.de);
  }
  sangrar(t) { const f = this.S.fichas[t.ficha]; if (!f?.sangra || R.estado(f) === 'Morto' || f.capanga) return; const h = this.ferir(f, f.sangra * 2, 0); this.sis(`${f.nome} perde ${f.sangra * 2} de Vitalidade por sangramento.${h.estado ? ` ${h.estado}.` : ''}`, { sec: t.oculto }); }

  /** Token visível: o próprio sempre; os outros, só se não estiverem ocultos nem sob a névoa. */
  enxerga(q, t) { if (q.mestre || this.S.fichas[t.ficha]?.dono === q.key) return true; const c = this.S.cenas.find(c => c.id === t.cena); return !t.oculto && revelado(c, t.x, t.y, t.tam, t.tam); }
  enxergaObj(q, o) { return q.mestre || !o.oculto && revelado(this.S.cenas.find(c => c.id === o.cena), o.x, o.y, o.w, o.h); }
  /** O que cada pessoa pode ver. Fichas alheias, tokens ocultos e rolagens secretas não saem do navegador do mestre. */
  /** Ataques em preparo ou esperando defesa, só com o que `q` enxerga. */
  confrontos(q, vis) {
    const S = this.S, r = [], quem = k => k === 'gm' ? 'Mestre' : S.jogadores[k]?.nome || '?', eu = q.mestre ? 'gm' : q.key, tk = i => S.tokens.find(t => t.id === i);
    for (const [k, d] of this.duelos) {
      const f = S.fichas[tk(d.atk)?.ficha], a = f && R.ataquesDe(f).find(x => x.id === d.ataque), defs = d.defs.filter(i => vis.has(i)); if (d.atk && !vis.has(d.atk) || !d.atk && !defs.length) continue;
      r.push({ de: k, meu: k === eu, quem: quem(k), atk: d.atk, defs, golpe: k === 'gm' && !q.mestre ? '' : a?.nome || '', ...(q.mestre ? { mod: d.mod } : {}) });
    }
    for (const p of S.pend) { const t = this.tokenDe(p.ficha), defs = p.alvos.map(x => x.token).filter(i => vis.has(i)); if (t && vis.has(t.id) && defs.length) r.push({ de: 'p' + p.id, meu: false, quem: '', atk: t.id, defs, golpe: p.at.nome, pend: true }); }
    return r;
  }
  visao(q) {
    const S = this.S, g = q.mestre, fichas = {};
    for (const f of Object.values(S.fichas)) if (this.pode(q, f)) { fichas[f.id] = g ? f : { ...f, notasMestre: '' }; }
    const tokens = S.tokens.filter(t => t.cena === S.cena && this.enxerga(q, t)).map(t => {
      const f = S.fichas[t.ficha], v = g || f.dono === q.key || f.tipo === 'pj' || S.cfg.numeros, en = {};
      for (const k in R.EN) { const m = R.maxEn(f, k), at = f.en[k].at; en[k] = v ? [at, m] : [Math.max(0, Math.ceil(at / Math.max(1, m) * 20) * 5), 100]; }
      return { id: t.id, ficha: this.pode(q, f) ? f.id : '', x: t.x, y: t.y, tam: t.tam, oculto: t.oculto, ...visual(t), nome: f.nome, img: f.img, tipo: f.tipo, capanga: f.capanga, chefe: f.chefe, en, num: v, cond: Object.keys(f.cond), sangra: f.sangra, est: R.estado(f) };
    });
    const vis = new Set(tokens.map(t => t.id));
    const meus = x => g || S.fichas[x.ficha]?.dono === q.key;
    return {
      nome: S.nome, codigo: S.codigo, cfg: S.cfg, cena: this.cena, cenas: g ? S.cenas.map(c => ({ id: c.id, nome: c.nome })) : [],
      objs: S.objs.filter(o => o.cena === S.cena && this.enxergaObj(q, o)).map(o => g || !o.trancado || !o.item ? o : { ...o, item: null }),
      notas: g ? S.notas : S.notas.filter(n => n.pub), ...(g ? { acervo: S.acervo, sets: S.sets } : {}), fichas, tokens, duelos: this.confrontos(q, vis),
      jogadores: Object.entries(S.jogadores).map(([k, p]) => ({ key: k, nome: p.nome, ficha: g ? p.ficha : null, on: this.online.has(k) })),
      ini: { ...S.ini, ordem: S.ini.ordem.filter(o => vis.has(o.token)), daVez: vis.has(S.ini.ordem[S.ini.vez]?.token) ? S.ini.ordem[S.ini.vez].token : '' },
      log: S.log.filter(e => g || !e.sec || (e.de && e.de === q.key)).slice(-80).map(({ desf, ...e }) => g && desf ? { ...e, desfaz: true } : e),
      pend: S.pend.filter(p => g || p.de === q.key || p.alvos.some(x => !x.def && meus(x))).map(p => ({ id: p.id, nome: p.nome, golpe: p.at.nome, area: p.at.area, alvos: p.alvos.filter(x => !x.def).map(x => { const o = S.fichas[x.ficha]; return { token: x.token, nome: x.nome, ops: meus(x) && o ? [...R.defesasValidas(o, p.at), 'tec'].map(d => [d, R.precDefesa(o, d, p.at)]) : null }; }) })),
    };
  }
}

function editarObj(m, l, a, noMapa) {
  const o = l.find(x => x.id === a.id), p = T(a.p, 60), v = a.v; if (!o || !['string', 'number', 'boolean'].includes(typeof v) || ['id', 'tipo', 'cena', 'img', 'item.id', 'item.img'].includes(p)) return false;
  Object.assign(o, normObj(o, noMapa)); if (!R.gravar(o, p, v)) return false; if (p === 'item.abs') o.item.absAt = Number(v) || 0;
  Object.assign(o, normObj(o, noMapa));
}
const editar = fn => (m, q, a) => { const f = m.S.fichas[a.ficha]; return m.pode(q, f) ? fn(m, f, a, q) : false; };
const foraDeJogo = (m, tid) => { const t = m.S.tokens.find(x => x.id === tid), e = t && R.estado(m.S.fichas[t.ficha]); return e === 'Derrotado' || e === 'Morto'; };
const SO_MESTRE = new Set(['besta', 'tipo', 'dono', 'id', 'img', 'capanga', 'chefe', 'notasMestre']);
const ACOES = {
  set: [0, editar((m, f, a, q) => {
    const p = T(a.p, 120), v = a.v; if (!['string', 'number', 'boolean'].includes(typeof v)) return false;
    if (['id', 'dono', 'tipo', 'img'].includes(p) || (!q.mestre && (SO_MESTRE.has(p) || /^extra\.|\.gratis$/.test(p)))) return false;
    const cheio = {}; for (const k in R.EN) cheio[k] = f.en[k].at >= R.maxEn(f, k);
    if (/^cond\.\w+$/.test(p)) { const c = p.slice(5); if (!Object.hasOwn(R.COND, c)) return false; if (v) f.cond[c] = true; else delete f.cond[c]; return; }
    const antes = f.en.vit.at, intacta = f.itens.filter(i => i.absAt >= i.abs).map(i => i.id); if (!R.gravar(f, p, v)) return false;
    if (/\.abs$/.test(p)) for (const i of f.itens) if (intacta.includes(i.id)) i.absAt = Math.max(0, Number(i.abs) || 0);
    const n = R.normalizar(f); for (const k in R.EN) if (cheio[k] && p !== `en.${k}.at`) n.en[k].at = R.maxEn(n, k);
    m.S.fichas[f.id] = n; const t = m.tokenDe(f.id); if (t && p === 'en.vit.at' && n.en.vit.at !== antes) m.fx({ t: 'num', token: t.id, k: 'vit', n: n.en.vit.at - antes }, t.oculto);
  })],
  add: [0, editar((m, f, a) => { if (!Object.hasOwn(R.NOVO, a.lista) || f[a.lista].length >= 80) return false; f[a.lista].push(R.NOVO[a.lista]({ ...(a.item && typeof a.item === 'object' ? a.item : {}), id: undefined })); })],
  tirar: [0, editar((m, f, a) => { if (!Object.hasOwn(R.NOVO, a.lista)) return false; f[a.lista] = f[a.lista].filter(x => x.id !== a.id); })],
  energia: [0, editar((m, f, a) => { if (!Object.hasOwn(R.EN, a.k)) return false; m.mexerEnergia(f, a.k, Math.round(lim(a.n, -9999, 9999, 0))); })],
  descansar: [0, editar((m, f) => { // noite de sono: 10 + 2×Vigor e 5 + 2×Espírito (p. 259-260)
    m.mexerEnergia(f, 'vit', 10 + 2 * f.atr.vig); m.mexerEnergia(f, 'cha', 5 + 2 * f.atr.esp); m.mexerEnergia(f, 'sta', 9999); delete f.cond.fatigado; delete f.cond.exausto; m.sis(`${f.nome} dormiu uma noite completa.`, { sec: f.tipo === 'npc' });
  })],
  foto: [0, editar((m, f, a, q) => { const i = m.guardarImg(a.data, q.mestre ? 12e6 : 3e6); if (!i) return m.ev.aviso(q, 'Não consegui usar essa imagem.'), false; const v = f.img; f.img = i; m.soltarImg(v); })],
  mover: [0, (m, q, a) => {
    const t = m.S.tokens.find(x => x.id === a.id); if (!t || !m.pode(q, m.S.fichas[t.ficha])) return false;
    t.x = lim(a.x, -20, 500, t.x); t.y = lim(a.y, -20, 500, t.y); m.ev.move(t, q); return a.fim ? undefined : false;
  }],
  teste: [0, editar((m, f, a, q) => {
    let n, nome; const k = a.k;
    if (a.tipo === 'atr' && Object.hasOwn(R.ATR, k)) { n = f.atr[k]; nome = R.ATR[k]; }
    else if (a.tipo === 'hc' && Object.hasOwn(R.HC, k)) { n = R.hc(f, k); nome = R.HC[k]; }
    else if (a.tipo === 'soc' && Object.hasOwn(R.SOC, k)) { n = R.social(f, k); nome = R.SOC[k][0]; }
    else if (a.tipo === 'per' && Object.hasOwn(R.PER, k)) { if (!R.treinado(f, k)) return m.ev.aviso(q, `${R.PER[k][0]} exige treino: gaste pelo menos 1 ponto.`), false; n = R.pericia(f, k); nome = R.PER[k][0]; }
    else return false;
    const mod = Math.round(lim(a.mod, -30, 30, 0)), d = [rolar(8), rolar(8)], s = d[0] + d[1], prec = n + R.penTeste(f) + mod, total = s + prec, dif = a.dif > 0 ? Math.round(lim(a.dif, 1, 99)) : null;
    const ok = f.capanga ? false : s >= 15 ? true : s <= 3 ? false : dif ? total >= dif : null;
    const sec = !!(q.mestre && a.sec);
    m.registrar({ t: 'teste', quem: f.nome, nome, d, prec, total, dif, ok, crit: s >= 15 ? 1 : s <= 3 ? -1 : 0, sec, de: q.key });
    m.fx({ t: 'dados', quem: f.nome, titulo: nome, d, faces: 8, total, ok, txt: ok === null ? '' : `${ok ? 'Sucesso' : 'Falha'}${s >= 15 ? ' automático' : s <= 3 ? ' automática' : ''}${dif ? ` contra ${dif}` : ''}` }, sec, q.key);
  })],
  falar: [0, (m, q, a) => {
    const s = T(a.txt, 500).trim(); if (!s) return false; const sec = !!(q.mestre && a.sec), ex = R.lerExpressao(s.replace(/^\/r(oll)?\s*/i, ''));
    if (!ex) { m.registrar({ t: 'fala', quem: m.nomeDe(q), txt: s, sec, de: q.key }); return; }
    const d = []; let total = 0, fc = 8; for (const p of ex) if (p.fc) { fc = p.fc; for (let i = 0; i < p.q; i++) { const r = rolar(p.fc); d.push(r); total += p.sinal * r; } } else total += p.sinal * p.n;
    m.registrar({ t: 'livre', quem: m.nomeDe(q), exp: s.replace(/^\/r(oll)?\s*/i, ''), d, total, sec, de: q.key });
    m.fx({ t: 'dados', quem: m.nomeDe(q), titulo: ex.length === 1 && ex[0].fc ? (ex[0].q > 1 ? ex[0].q : '') + 'd' + ex[0].fc : 'Rolagem livre', sec, d, faces: fc, total, ok: null, txt: '' }, sec, q.key);
  }],
  atacar: [0, (m, q, a) => { const r = m.iniciarAtaque(q, a); if (r !== false) { m.duelos.delete(q.mestre ? 'gm' : q.key); if (q.mestre && a.por && m.duelos.delete(a.por)) m.ev.fimDuelo?.(a.por); } return r; }],
  /** Conta para a mesa quem está marcado para atacar e defender, antes de rolar. */
  preparar: [0, (m, q, a) => {
    const k = q.mestre ? 'gm' : q.key, tk = i => m.S.tokens.find(t => t.id === i && t.cena === m.S.cena && m.enxerga(q, t)); if (!k) return false;
    const t = tk(a.atk), atk = t && m.pode(q, m.S.fichas[t.ficha]) ? t.id : '', defs = (Array.isArray(a.defs) ? a.defs : []).slice(0, 20).filter(tk);
    if (!atk && !defs.length) return m.duelos.delete(k); m.duelos.set(k, { atk, defs, ataque: T(a.ataque, 40), mod: Math.round(lim(a.mod, -30, 30, 0)), def: T(a.def, 10) });
  }],
  largarDuelo: [1, (m, q, a) => { if (!m.duelos.delete(a.de)) return false; m.ev.fimDuelo?.(a.de); }],
  defender: [0, (m, q, a) => {
    const p = m.S.pend.find(x => x.id === a.id), x = p?.alvos.find(x => x.token === a.token && !x.def), o = x && m.S.fichas[x.ficha]; if (!m.pode(q, o)) return false;
    if (![...R.defesasValidas(o, p.at), 'tec'].includes(a.def)) return false;
    x.mod = Math.round(lim(a.mod, -30, 30, 0));
    if (a.def === 'tec') { const c = Math.round(lim(a.cha, 0, 999, 0)); if (c > o.en.cha.at) return m.ev.aviso(q, 'Chakra insuficiente para essa técnica.'), false; x.custo = m.mexerEnergia(o, 'cha', -c); }
    x.def = a.def; m.tentarResolver(p);
  }],
  cancelar: [1, (m, q, a) => { const p = m.S.pend.find(x => x.id === a.id); if (!p) return false; m.S.pend = m.S.pend.filter(x => x !== p); const f = m.S.fichas[p.ficha]; if (f) for (const k in p.custo) m.mexerEnergia(f, k, -p.custo[k]); for (const x of p.alvos) if (x.custo && m.S.fichas[x.ficha]) m.mexerEnergia(m.S.fichas[x.ficha], 'cha', -x.custo); }],
  desfazer: [1, (m, q, a) => {
    const e = m.S.log.find(x => x.id === a.id); if (!e?.desf) return false;
    for (const d of e.desf) { const f = m.S.fichas[d.ficha]; if (!f) continue; for (const k in R.EN) if (d[k]) m.mexerEnergia(f, k, -d[k]); if (d.abs) f.absorcao -= d.abs; for (const [i, n] of d.itens || []) { const x = f.itens.find(x => x.id === i); if (x) x.absAt = Math.min(x.abs, x.absAt + n); } if (d.sangra) f.sangra = Math.max(0, f.sangra - d.sangra); }
    delete e.desf; e.desfeito = true;
  }],
  npc: [1, (m, q, a) => {
    const op = { nc: a.nc, estilo: a.estilo, papel: a.papel, dist: a.dist, vida: a.vida, vidaN: +a.vidaN || 0, elem: a.elem, fixos: a.fixos && typeof a.fixos === 'object' ? a.fixos : {}, livro: !!a.livro };
    if (a.ficha) { // sortear de novo: troca tudo, menos quem ele é
      const v = m.S.fichas[a.ficha]; if (!v || v.dono) return false; const n = gerarNPC({ ...op, nome: v.nome }); Object.assign(n, { id: v.id, img: v.img, besta: v.besta, historia: v.historia, notas: v.notas }); m.S.fichas[v.id] = n; for (const i of v.itens) m.soltarImg(i.img); return;
    }
    const n = lim(a.qtd, 1, 12, 1) | 0; let ult;
    for (let i = 0; i < n; i++) { const f = a.branco ? R.normalizar({ tipo: 'npc', nome: a.nome || 'Novo NPC', nc: a.nc, nivel: R.nivelPorNC(a.nc), perAtr: true }) : gerarNPC({ ...op, nome: a.nome ? n > 1 ? `${T(a.nome, 60)} ${i + 1}` : T(a.nome, 60) : a.papel === 'capanga' && n > 1 ? `Capanga ${i + 1}` : '' }); if (m.S.sets.some(s => s.id === a.besta) || a.besta === 'geral') f.besta = a.besta; m.S.fichas[f.id] = f; ult = f; if (a.mapa && !f.besta) { m.colocar(f.id); if (a.oculto) m.tokenDe(f.id).oculto = true; } }
    m.ev.criada?.(ult.id);
  }],
  duplicar: [1, editar((m, f) => { const n = R.normalizar({ ...structuredClone(f), id: undefined, dono: null, tipo: 'npc', besta: '' }); n.nome = `${f.nome} (cópia)`; m.S.fichas[n.id] = n; const t = m.tokenDe(f.id); if (t) { m.colocar(n.id); Object.assign(m.tokenDe(n.id), { tam: t.tam, ...visual(t) }); m.tokenDe(n.id).oculto = t.oculto; } m.ev.criada?.(n.id); })],
  apagarFicha: [1, editar((m, f) => {
    const p = f.dono && m.S.jogadores[f.dono]; if (p) m.S.fora = [...(m.S.fora || []).filter(x => x.key !== f.dono), { key: f.dono, nome: p.nome, hash: p.hash, ficha: f }].slice(-30);
    delete m.S.fichas[f.id]; m.S.tokens = m.S.tokens.filter(t => t.ficha !== f.id); m.limparIni(); m.S.pend = m.S.pend.filter(p => p.ficha !== f.id && !p.alvos.some(x => x.ficha === f.id)); m.soltarImg(f.img);
    if (f.dono) { delete m.S.jogadores[f.dono]; m.ev.expulsar?.(f.dono); }
  })],
  /** Devolve um jogador removido, com a mesma ficha e a mesma senha. Se ele já entrou de novo com ficha nova, a antiga volta no lugar. */
  voltarJogador: [1, (m, q, a) => {
    const x = m.S.fora?.find(x => x.key === a.key); if (!x) return false; m.S.fora = m.S.fora.filter(y => y !== x); const p = Object.hasOwn(m.S.jogadores, x.key) ? m.S.jogadores[x.key] : null, nova = p && m.S.fichas[p.ficha];
    if (nova) { delete m.S.fichas[nova.id]; for (const t of m.S.tokens) if (t.ficha === nova.id) t.ficha = x.ficha.id; m.S.pend = m.S.pend.filter(d => d.ficha !== nova.id && !d.alvos.some(y => y.ficha === nova.id)); m.soltarImg(nova.img); }
    m.S.jogadores[x.key] = { nome: x.nome, hash: p?.hash || x.hash, ficha: x.ficha.id }; m.S.fichas[x.ficha.id] = x.ficha; m.colocar(x.ficha.id); m.ev.criada?.(x.ficha.id);
  }],
  esquecerJogador: [1, (m, q, a) => { const x = m.S.fora?.find(x => x.key === a.key); if (!x) return false; m.S.fora = m.S.fora.filter(y => y !== x); m.soltarImg(x.ficha.img); for (const i of x.ficha.itens) m.soltarImg(i.img); }],
  /** Joga fora NPCs derrotados. Nunca mexe em jogador nem no bestiário. Só o último descarte pode voltar. */
  descartar: [1, (m, q, a) => {
    const l = Object.values(m.S.fichas).filter(f => !f.dono && !f.besta && R.estado(f) && (!a.ficha || f.id === a.ficha)); if (!l.length) return false;
    const ids = new Set(l.map(f => f.id)), tokens = m.S.tokens.filter(t => ids.has(t.ficha)), tk = new Set(tokens.map(t => t.id)), img = {};
    for (const i of l.flatMap(f => [f.img, ...f.itens.map(x => x.img)])) if (i && m.img[i]) img[i] = m.img[i];
    m.descarte = { fichas: l, tokens, img, ini: m.S.ini.ordem.filter(o => tk.has(o.token)) };
    for (const i of ids) delete m.S.fichas[i]; m.S.tokens = m.S.tokens.filter(t => !tk.has(t.id)); m.limparIni(); m.S.pend = m.S.pend.filter(p => !ids.has(p.ficha) && !p.alvos.some(x => ids.has(x.ficha))); for (const i in img) m.soltarImg(i);
  }],
  voltarDescarte: [1, m => {
    const d = m.descarte; if (!d) return false; m.descarte = null; Object.assign(m.img, d.img); for (const f of d.fichas) m.S.fichas[f.id] = f;
    m.S.tokens.push(...d.tokens.filter(t => m.S.cenas.some(c => c.id === t.cena))); const n = m.S.ini, vez = n.ordem[n.vez];
    if (n.ativa) { n.ordem.push(...d.ini.filter(o => m.S.tokens.some(t => t.id === o.token))); n.ordem.sort((x, y) => y.valor - x.valor); n.vez = Math.max(0, n.ordem.indexOf(vez)); }
  }],
  // ---------- névoa ----------
  fog: [1, (m, q, a) => {
    const c = m.cena; if (a.op === 'on') { if (a.v && !c.fog) c.fog = novaFog(c); else if (c.fog) c.fog.on = !!a.v; return; }
    const f = c.fog; if (!f) return false; const v = a.v ? '1' : '0';
    if (a.op === 'tudo') { f.d = v.repeat(f.n * f.m); return; }
    const d = f.d.split('');
    if (a.op === 'pintar' && Array.isArray(a.cels)) for (const i of a.cels) if (Number.isInteger(i) && i >= 0 && i < d.length) d[i] = v;
    if (a.op === 'area') for (let j = Math.max(0, a.y0 | 0); j <= Math.min(f.m - 1, a.y1 | 0); j++) for (let i = Math.max(0, a.x0 | 0); i <= Math.min(f.n - 1, a.x1 | 0); i++) d[j * f.n + i] = v;
    const s = d.join(''); if (s === f.d) return false; f.d = s;
  }],
  // ---------- acervo e objetos no mapa ----------
  acNovo: [1, (m, q, a) => { const o = normObj({ ...(a.de || {}), id: undefined, tipo: a.tipo, nome: T(a.nome || (a.tipo === 'item' ? 'Novo item' : 'Novo prop'), 80), icone: a.icone, item: { nome: T(a.nome || 'Novo item', 80), icone: a.icone || '🎒', cat: a.cat || 'arma', ...(a.de?.item || {}) } }); m.S.acervo.push(o); m.ev.acervo?.(o.id); }],
  acSet: [1, (m, q, a) => editarObj(m, m.S.acervo, a, false)],
  objSet: [1, (m, q, a) => editarObj(m, m.S.objs, a, true)],
  acTirar: [1, (m, q, a) => { const o = m.S.acervo.find(x => x.id === a.id); if (!o) return false; m.S.acervo = m.S.acervo.filter(x => x !== o); m.soltarImg(o.img); }],
  objPor: [1, (m, q, a) => {
    const o = m.S.acervo.find(x => x.id === a.id); if (!o || m.S.objs.length >= 1000) return false; const c = m.cena;
    let x = lim(a.x, 0, 500), y = lim(a.y, 0, 500);
    if (a.x == null) { // sem lugar escolhido: o quadrado livre mais perto do centro
      const L = Math.max(1, Math.floor(c.w / c.cel)), A = Math.max(1, Math.floor(c.h / c.cel)), cx = L >> 1, cy = A >> 1, cheio = [...m.S.tokens, ...m.S.objs].filter(t => t.cena === c.id); let md = 1e9; x = cx; y = cy;
      for (let j = 0; j < A; j++) for (let i = 0; i < L; i++) { const d = Math.hypot(i - cx, j - cy); if (d < md && !cheio.some(t => Math.abs(t.x - i) < 1 && t.y - j < 1 && j - t.y < 2)) { md = d; x = i; y = j; } }
    }
    const n = normObj({ ...structuredClone(o), id: undefined, cena: c.id, x, y, oculto: a.oculto, trancado: a.trancado }, true);
    if (n.item) n.item.id = uid(); m.S.objs.push(n); m.ev.objeto?.(n.id);
  }],
  objMover: [1, (m, q, a) => { const o = m.S.objs.find(x => x.id === a.id); if (!o) return false; o.x = lim(a.x, -20, 500, o.x); o.y = lim(a.y, -20, 500, o.y); }],
  objForma: [1, (m, q, a) => { const o = m.S.objs.find(x => x.id === a.id); if (!o) return false; for (const k of ['x', 'y', 'w', 'h', 'rot']) if (Number.isFinite(a[k])) o[k] = a[k]; if (a.estica) o.estica = true; Object.assign(o, normObj(o, true)); }],
  objOrdem: [1, (m, q, a) => { const o = m.S.objs.find(x => x.id === a.id); if (!o) return false; const l = m.S.objs.filter(x => x !== o); m.S.objs = a.frente ? [...l, o] : [o, ...l]; }],
  objDuplicar: [1, (m, q, a) => { const o = m.S.objs.find(x => x.id === a.id); if (!o || m.S.objs.length >= 1000) return false; const n = normObj({ ...structuredClone(o), id: undefined, x: o.x + .5, y: o.y + .5, preso: false }, true); if (n.item) n.item.id = uid(); m.S.objs.push(n); m.ev.objeto?.(n.id); }],
  objTirar: [1, (m, q, a) => { const o = m.S.objs.find(x => x.id === a.id); if (!o) return false; m.S.objs = m.S.objs.filter(x => x !== o); m.soltarImg(o.img); }],
  objGuardar: [1, (m, q, a) => { const o = m.S.objs.find(x => x.id === a.id); if (!o) return false; const n = normObj({ ...structuredClone(o), id: undefined }); m.S.acervo.push(n); m.ev.aviso(q, `${n.nome} foi para o acervo.`); }],
  fotoDe: [0, (m, q, a) => {
    let o; if (a.onde === 'item') { const f = m.S.fichas[a.ficha]; if (!m.pode(q, f)) return false; o = f.itens.find(i => i.id === a.id); } else if (q.mestre) o = (a.onde === 'obj' ? m.S.objs : m.S.acervo).find(x => x.id === a.id);
    if (!o) return false; const i = m.guardarImg(a.data, q.mestre ? 12e6 : 3e6); if (!i) return m.ev.aviso(q, 'Não consegui usar essa imagem.'), false;
    const v = o.img; o.img = i; if (o.item) o.item.img = i; if (o.tipo === 'prop' && a.prop > 0) o.h = Math.max(.25, Math.min(60, Math.round(o.w * a.prop * 100) / 100)); m.soltarImg(v);
  }],
  pegar: [0, (m, q, a) => {
    const f = m.S.fichas[a.ficha], o = m.S.objs.find(x => x.id === a.id && x.cena === m.S.cena); if (!m.pode(q, f) || f.besta || !o?.item || !m.enxergaObj(q, o)) return false;
    if (o.trancado && !q.mestre) return m.ev.aviso(q, `${o.nome} está trancado.`), false; if (!q.mestre && R.parado(f)) return m.ev.aviso(q, `${f.nome} não pode agir agora.`), false;
    const igual = f.itens.find(i => i.nome === o.item.nome && i.cat === o.item.cat && ['uso', 'outro'].includes(i.cat)); if (!igual && f.itens.length >= 80) return m.ev.aviso(q, 'O inventário está cheio.'), false;
    m.S.objs = m.S.objs.filter(x => x !== o); if (igual) igual.qtd += o.item.qtd; else f.itens.push({ ...o.item, id: uid(), equipado: false }); m.sis(`${f.nome} pegou ${o.nome}${o.item.qtd > 1 ? ` (${o.item.qtd})` : ''}.`);
  }],
  largar: [0, editar((m, f, a, q) => {
    const i = f.itens.find(x => x.id === a.id), t = m.tokenDe(f.id); if (!i || m.S.objs.length >= 1000) return false; if (!t) return m.ev.aviso(q, `${f.nome} não está no mapa.`), false;
    f.itens = f.itens.filter(x => x !== i); m.S.objs.push(normObj({ tipo: 'item', item: i, cena: m.S.cena, x: Math.round(t.x), y: Math.round(t.y) + t.tam }, true)); m.sis(`${f.nome} largou ${i.nome}.`, { sec: t.oculto });
  })],
  usar: [0, editar((m, f, a, q) => {
    const i = f.itens.find(x => x.id === a.id); if (!i || i.cat !== 'uso' || i.qtd < 1) return false; if (['Morto', 'Derrotado'].includes(R.estado(f))) return m.ev.aviso(q, `${f.nome} não pode usar itens agora.`), false;
    const r = []; for (const k in R.EN) if (i['r' + k]) { const n = m.mexerEnergia(f, k, i['r' + k]); r.push(`${n < 0 ? '−' : '+'}${Math.abs(n)} de ${R.EN[k]}`); }
    if (--i.qtd <= 0) f.itens = f.itens.filter(x => x !== i); m.sis(`${f.nome} usou ${i.nome}${r.length ? `: ${r.join(', ')}` : ''}.`, { sec: !!m.tokenDe(f.id)?.oculto });
  })],
  // ---------- bestiário ----------
  setNovo: [1, (m, q, a) => { const s = { id: uid(), nome: T(a.nome || 'Novo set', 60) }; m.S.sets.push(s); m.ev.set?.(s.id); }],
  setNome: [1, (m, q, a) => { const s = m.S.sets.find(x => x.id === a.id); if (!s) return false; s.nome = T(a.nome, 60) || s.nome; }],
  setTirar: [1, (m, q, a) => { m.S.sets = m.S.sets.filter(s => s.id !== a.id); for (const f of Object.values(m.S.fichas)) if (f.besta === a.id) f.besta = 'geral'; }],
  guardarBesta: [1, editar((m, f, a) => {
    const b = m.S.sets.some(s => s.id === a.set) ? a.set : 'geral'; if (f.besta) { f.besta = b; return; }
    const n = R.normalizar({ ...structuredClone(f), id: undefined, dono: null, tipo: 'npc', besta: b, cond: {}, sangra: 0 }); for (const k in R.EN) n.en[k].at = R.maxEn(n, k); for (const i of n.itens) i.absAt = i.abs; m.S.fichas[n.id] = n; m.ev.aviso({ mestre: true }, `${f.nome} foi para o bestiário.`);
  })],
  puxar: [1, (m, q, a) => {
    const l = a.set ? Object.values(m.S.fichas).filter(f => f.besta === a.set) : [m.S.fichas[a.ficha]].filter(f => f?.besta), n = a.set ? 1 : lim(a.qtd, 1, 12, 1) | 0; if (!l.length) return false; let ult, k = 0;
    for (const f of l) for (let i = 0; i < n; i++) {
      const c = R.normalizar({ ...structuredClone(f), id: undefined, besta: '' }), nomes = new Set(Object.values(m.S.fichas).filter(x => !x.besta).map(x => x.nome)); let j = 1; while (nomes.has(c.nome)) c.nome = `${f.nome} ${++j}`;
      m.S.fichas[c.id] = c; m.colocar(c.id, a.x != null ? { x: lim(a.x, 0, 500, 0) + k % 4, y: lim(a.y, 0, 500, 0) + (k >> 2) } : null); if (a.oculto) m.tokenDe(c.id).oculto = true; ult = c; k++;
    }
    m.ev.criada?.(ult.id);
  }],
  // ---------- notas ----------
  notaNova: [1, (m, q, a) => { if (m.S.notas.length >= 300) return false; m.S.notas.unshift(normNota({})); m.ev.nota?.(m.S.notas[0].id); }],
  notaSet: [1, (m, q, a) => { const n = m.S.notas.find(x => x.id === a.id); if (!n || !['titulo', 'texto', 'pub'].includes(a.p)) return false; n[a.p] = a.v; Object.assign(n, normNota(n)); }],
  notaTirar: [1, (m, q, a) => { m.S.notas = m.S.notas.filter(n => n.id !== a.id); }],
  novaSenha: [1, (m, q, a) => { const p = Object.hasOwn(m.S.jogadores, a.key) && m.S.jogadores[a.key]; if (!p) return false; p.hash = ''; m.ev.aviso(q, `${p.nome} pode entrar com uma senha nova.`); }],
  porNoMapa: [1, editar((m, f) => m.colocar(f.id))],
  todosNoMapa: [1, m => { for (const p of Object.values(m.S.jogadores)) if (m.S.fichas[p.ficha]) m.colocar(p.ficha); }],
  token: [1, (m, q, a) => { const t = m.S.tokens.find(x => x.id === a.id); if (!t) return false; if (a.tam) t.tam = lim(a.tam, .5, 20, 1); for (const k of ['fx', 'fy', 'livre']) if (typeof a[k] === 'boolean') t[k] = a[k]; if (Number.isFinite(a.rot)) t.rot = a.rot % 360; if (typeof a.oculto === 'boolean') t.oculto = a.oculto; }],
  tirarToken: [1, (m, q, a) => { m.S.tokens = m.S.tokens.filter(t => t.id !== a.id); m.limparIni(); }],
  cenaNova: [1, (m) => { const c = novaCena(`Cena ${m.S.cenas.length + 1}`); m.S.cenas.push(c); ACOES.cenaIr[1](m, null, { id: c.id }); }],
  cenaIr: [1, (m, q, a) => { if (!m.S.cenas.some(c => c.id === a.id)) return false; m.S.cena = a.id; m.S.ini = { ativa: false, ordem: [], vez: 0, rodada: 1 }; m.S.pend = []; for (const p of Object.values(m.S.jogadores)) if (p.ficha) m.colocar(p.ficha); }],
  cenaSet: [1, (m, q, a) => { const c = m.cena; for (const k of ['nome', 'cel', 'ox', 'oy', 'grade', 'metro']) if (a[k] !== undefined) c[k] = a[k]; Object.assign(c, normCena(c)); }],
  cenaApagar: [1, (m, q, a) => { if (m.S.cenas.length < 2) return m.ev.aviso(q, 'A mesa precisa de pelo menos uma cena.'), false; const c = m.S.cenas.find(x => x.id === a.id); if (!c) return false; m.S.cenas = m.S.cenas.filter(x => x !== c); m.S.tokens = m.S.tokens.filter(t => t.cena !== c.id); m.S.objs = m.S.objs.filter(o => o.cena !== c.id); m.soltarImg(c.img); if (m.S.cena === c.id) ACOES.cenaIr[1](m, q, { id: m.S.cenas[0].id }); }],
  mapa: [1, (m, q, a) => { const i = m.guardarImg(a.data); if (!i) return m.ev.aviso(q, 'Não consegui usar essa imagem.'), false; const c = m.cena, v = c.img; c.img = i; c.w = lim(a.w, 200, 8000, c.w); c.h = lim(a.h, 200, 8000, c.h); c.cel = Math.max(24, Math.round(Math.max(c.w, c.h) / 18)); c.ox = c.oy = 0; if (c.fog) c.fog = { ...novaFog(c), on: c.fog.on }; m.soltarImg(v); const mx = c.w / c.cel - 1, my = c.h / c.cel - 1; for (const t of m.S.tokens) if (t.cena === c.id) { t.x = Math.max(0, Math.min(t.x, Math.floor(mx))); t.y = Math.max(0, Math.min(t.y, Math.floor(my))); } }],
  /** O mestre dá coisas além da ficha. Poder e aptidão dados não gastam pontos. */
  dar: [1, (m, q, a) => {
    const fs = (Array.isArray(a.para) ? a.para : []).map(i => m.S.fichas[i]).filter(f => f && !f.besta), o = x => x && typeof x === 'object' ? x : null; if (!fs.length) return false; let que = '', falta = [];
    for (const f of fs) {
      const it = o(a.item), po = o(a.poder), ju = o(a.jutsu), ap = o(a.aptidao), ex = o(a.extra), n0 = que; que = '';
      if (it) { const n = R.NOVO.itens({ ...it, id: undefined }), ig = f.itens.find(i => i.nome === n.nome && i.cat === n.cat && ['uso', 'outro'].includes(i.cat)); if (ig) ig.qtd += n.qtd; else if (f.itens.length < 80) f.itens.push(n); else { falta.push(f.nome); continue; } que = `${n.nome}${n.qtd > 1 ? ` (${n.qtd})` : ''}`; }
      if (po) {
        const nv = Math.round(lim(po.nivel, 1, 60, 1)), nome = T(po.nome, 80) || 'Poder'; let p = f.poderes.find(p => p.nome.toLowerCase() === nome.toLowerCase());
        if (p) { p.gratis += Math.max(0, nv - p.nivel); p.nivel = Math.max(p.nivel, nv); } else if (f.poderes.length < 80) f.poderes.push(p = R.NOVO.poderes({ nome, nivel: nv, gratis: nv, desc: T(po.desc, 3000) })); else { falta.push(f.nome); continue; }
        const linhas = [...p.desc.matchAll(/^- Nível (\d+): (.+)$/gm)].map(x => [+x[1], x[2]]); for (const e of Array.isArray(po.efeitos) ? po.efeitos.slice(0, 30) : []) if (o(e) && !linhas.some(l => l[1] === e.nome)) linhas.push([e.nivel | 0, T(e.nome, 40)]);
        if (linhas.length) { p.desc = `Efeitos escolhidos:\n${linhas.map(l => `- Nível ${l[0]}: ${l[1]}`).join('\n')}\n${p.desc.replace(/^Efeitos escolhidos:\n(?:- .*\n?)*/, '')}`; for (const [, e] of linhas) { const n = ataqueDoEfeito(p, e, f), i = f.ataques.findIndex(x => x.nome === n?.nome); if (n && i >= 0) f.ataques[i] = { ...n, id: f.ataques[i].id, acerto: f.ataques[i].acerto }; else if (n && f.ataques.length < 80) f.ataques.push(n); } }
        que = `${p.nome} nível ${p.nivel}`;
      }
      if (ju) { if (f.poderes.length >= 80 || f.ataques.length >= 80) { falta.push(f.nome); continue; } const p = R.NOVO.poderes({ nome: ju.nome, nivel: 1, gratis: 1, desc: T(ju.desc, 3000) }); f.poderes.push(p); if (o(ju.ataque)) f.ataques.push(R.NOVO.ataques({ ...ju.ataque, id: undefined, nome: p.nome })); que = p.nome; }
      if (ap) {
        const n = R.NOVO.aptidoes({ nome: ap.nome, desc: ap.desc, gratis: true }); if (f.aptidoes.some(x => x.nome.toLowerCase() === n.nome.toLowerCase()) || f.aptidoes.length >= 80) { falta.push(f.nome); continue; }
        const v = bonusApt(f); f.aptidoes.push(n); const d = bonusApt(f); f.hcBonus.esq += d.esq - v.esq; f.hcBonus.lm += d.lm - v.lm; f.desl += d.desl - v.desl; for (const k in d.per) f.per[k].bonus += d.per[k] - (v.per[k] || 0); if (/^acuidade$/i.test(n.nome)) f.acuidade = true; que = n.nome;
      }
      if (a.ryos) { const r = Math.round(lim(a.ryos, -1e6, 1e6, 0)); f.ryos = Math.max(0, f.ryos + r); que = `${r} Ryos`; }
      if (ex) { const l = []; for (const k in R.EXTRA) { const n = Math.round(lim(ex[k], -99, 999, 0)); if (n) { f.extra[k] += n; l.push(`${R.EXTRA[k]} ${n > 0 ? '+' : '−'}${Math.abs(n)}`); } } que = l.join(', '); }
      if (!que) { que = n0; continue; } if (f.dono) m.ev.aviso({ key: f.dono }, `O mestre te deu: ${que}.`);
    }
    const quem = fs.filter(f => !falta.includes(f.nome)).map(f => f.nome).join(', '); if (falta.length) m.ev.aviso(q, `${falta.join(', ')} já tem isso ou está com a ficha cheia.`); if (!que || !quem) return false;
    if (a.contar) m.sis(`${quem} recebeu ${que}.`); m.ev.aviso(q, `${quem} recebeu ${que}.`);
  }],
  cfg: [1, (m, q, a) => {
    if (a.extra && typeof a.extra === 'object') { const v = m.S.cfg.extra, n = R.normExtra(a.extra); m.S.cfg.extra = n; if (a.todos) for (const f of Object.values(m.S.fichas)) if (f.dono) { for (const k in R.EXTRA) f.extra[k] += n[k] - v[k]; f.ryos = Math.max(0, f.ryos + n.ryos - v.ryos); f.extra.ryos = n.ryos; } }
     if (typeof a.numeros === 'boolean') m.S.cfg.numeros = a.numeros; if (typeof a.colado === 'boolean') m.S.cfg.colado = a.colado; if (a.nc) m.S.cfg.nc = lim(a.nc, 1, 60, 4) | 0; if (typeof a.nome === 'string') m.S.nome = T(a.nome, 80) || m.S.nome; }],
  iniRolar: [1, (m) => {
    const o = m.S.tokens.filter(t => t.cena === m.S.cena && !foraDeJogo(m, t.id)).map(t => { const f = m.S.fichas[t.ficha], d = rolar(8); return { token: t.id, d, p: f.atr.agi + R.pericia(f, 'prontidao'), r: rolar(1000) }; }).map(x => ({ ...x, valor: x.d + x.p })).sort((a, b) => b.valor - a.valor || b.p - a.p || b.r - a.r);
    if (!o.length) return false; m.S.ini = { ativa: true, ordem: o.map(({ token, valor }) => ({ token, valor })), vez: 0, rodada: 1 }; m.sis('Iniciativa rolada. Começa a rodada 1.'); m.sangrar(m.S.tokens.find(t => t.id === o[0].token));
  }],
  iniProximo: [1, (m, q, a) => { const i = m.S.ini; if (!i.ativa || !i.ordem.length) return false; if (a.volta) { if (i.vez > 0) i.vez--; else if (i.rodada > 1) { i.rodada--; i.vez = i.ordem.length - 1; } return; } for (let n = i.ordem.length; n--;) { if (++i.vez >= i.ordem.length) { i.vez = 0; i.rodada++; m.sis(`Rodada ${i.rodada}.`); } if (!foraDeJogo(m, i.ordem[i.vez].token)) break; } const t = m.S.tokens.find(t => t.id === i.ordem[i.vez].token); if (t) m.sangrar(t); }],
  iniValor: [1, (m, q, a) => { const i = m.S.ini, vez = i.ordem[i.vez]?.token, o = i.ordem.find(x => x.token === a.token); if (!o) return false; o.valor = lim(a.valor, -99, 999, 0); i.ordem.sort((x, y) => y.valor - x.valor); i.vez = Math.max(0, i.ordem.findIndex(x => x.token === vez)); }],
  iniFim: [1, m => { m.S.ini = { ativa: false, ordem: [], vez: 0, rodada: 1 }; m.sis('Combate encerrado.'); }],
  limparLog: [1, m => { m.S.log = []; }],
};
Mesa.prototype.limparIni = function () { const i = this.S.ini, vez = i.ordem[i.vez]?.token, antes = i.vez; i.ordem = i.ordem.filter(o => this.S.tokens.some(t => t.id === o.token)); const n = i.ordem.findIndex(o => o.token === vez); i.vez = n >= 0 ? n : Math.min(antes, Math.max(0, i.ordem.length - 1)); if (!i.ordem.length) i.ativa = false; };
