// Estado autoritativo da mesa. Roda só no navegador do mestre; jogadores mandam ações e recebem uma visão filtrada.
import * as R from './regras.js';
import { gerarNPC } from './npc.js';
const { uid, rolar } = R;
const IMG_OK = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
export const imagemValida = (s, max = 6e6) => typeof s === 'string' && s.length <= max && IMG_OK.test(s);
const lim = (n, a, b, d = a) => Number.isFinite(+n) ? Math.min(b, Math.max(a, +n)) : d;
const T = (s, m = 300) => String(s ?? '').slice(0, m);

export const novaCena = (nome = 'Cena 1') => ({ id: uid(), nome, img: '', w: 1980, h: 1210, cel: 110, ox: 0, oy: 0, grade: true, metro: 1 });
export function novoEstado(codigo, mestre) {
  const c = novaCena();
  return { v: 1, codigo, nome: `Mesa de ${mestre}`, mestre, cfg: { numeros: true, colado: true, nc: 4 }, cenas: [c], cena: c.id, tokens: [], fichas: {}, jogadores: {}, ini: { ativa: false, ordem: [], vez: 0, rodada: 1 }, log: [], pend: [] };
}
const normCena = c => ({ id: /^[\w-]{1,40}$/.test(c?.id) ? c.id : uid(), nome: T(c?.nome || 'Cena', 60), img: /^[\w-]{1,40}$/.test(c?.img) ? c.img : '', w: lim(c?.w, 200, 8000, 1960), h: lim(c?.h, 200, 8000, 1260), cel: lim(c?.cel, 16, 400, 70), ox: lim(c?.ox, -400, 400, 0), oy: lim(c?.oy, -400, 400, 0), grade: c?.grade !== false, metro: lim(c?.metro, .5, 100, 1) });
export function lerArquivo(j) {
  if (j?.app !== 'mesa-shinobi' || !j.estado || !Array.isArray(j.estado.cenas)) throw new Error('Este arquivo não é uma mesa salva por este site.');
  const e = j.estado, s = novoEstado(/^[A-Z0-9]{6}$/.test(e.codigo) ? e.codigo : 'AAAAAA', T(e.mestre, 40));
  s.nome = T(e.nome, 80); s.cfg = { numeros: e.cfg?.numeros !== false, colado: e.cfg?.colado !== false, nc: lim(e.cfg?.nc, 1, 60, 4) };
  s.cenas = e.cenas.map(normCena); if (!s.cenas.length) s.cenas = [novaCena()];
  s.cena = s.cenas.some(c => c.id === e.cena) ? e.cena : s.cenas[0].id;
  for (const f of Object.values(e.fichas || {})) { const n = R.normalizar(f); s.fichas[n.id] = n; }
  s.tokens = (e.tokens || []).filter(t => s.fichas[t.ficha] && s.cenas.some(c => c.id === t.cena)).map(t => ({ id: T(t.id, 40), cena: t.cena, ficha: t.ficha, x: lim(t.x, -50, 500, 0), y: lim(t.y, -50, 500, 0), tam: lim(t.tam, 1, 8, 1), oculto: !!t.oculto }));
  for (const [k, p] of Object.entries(e.jogadores || {})) if (Object.hasOwn(e.jogadores, k) && k !== '__proto__') s.jogadores[k] = { nome: T(p.nome, 40), hash: T(p.hash, 80), ficha: s.fichas[p.ficha] ? p.ficha : null };
  s.log = (Array.isArray(e.log) ? e.log : []).slice(-200);
  if (e.ini?.ativa) s.ini = { ativa: true, ordem: (e.ini.ordem || []).filter(o => s.tokens.some(t => t.id === o.token)).map(o => ({ token: o.token, valor: +o.valor || 0 })), vez: e.ini.vez | 0, rodada: Math.max(1, e.ini.rodada | 0) };
  const img = {}; for (const [k, v] of Object.entries(j.imagens || {})) if (/^[\w-]{1,40}$/.test(k) && imagemValida(v)) img[k] = v;
  return { estado: s, imagens: img };
}

export class Mesa {
  /** ev: { mudou(), fx(evento, chaves|null), aviso(quem, texto), move(token, exceto) } */
  constructor(estado, imagens, ev) { this.S = estado; this.img = imagens; this.ev = ev; this.online = new Set(); }
  get cena() { return this.S.cenas.find(c => c.id === this.S.cena); }
  pode(q, f) { return !!f && (q.mestre || (q.key && f.dono === q.key)); }
  exportar() { return { app: 'mesa-shinobi', versao: 1, salvoEm: new Date().toISOString(), estado: this.S, imagens: this.usadas() }; }
  usadas() { const u = {}; for (const i of [...this.S.cenas, ...Object.values(this.S.fichas)].map(x => x.img)) if (i && this.img[i]) u[i] = this.img[i]; return u; }
  guardarImg(data, max) { if (!imagemValida(data, max)) return ''; const i = uid(); this.img[i] = data; return i; }
  soltarImg(i) { if (i && ![...this.S.cenas, ...Object.values(this.S.fichas)].some(x => x.img === i)) delete this.img[i]; }
  registrar(e) { this.S.log.push({ id: uid(), ts: Date.now(), ...e }); if (this.S.log.length > 200) this.S.log.splice(0, this.S.log.length - 200); return this.S.log.at(-1); }
  sis(txt, x = {}) { return this.registrar({ t: 'sis', txt, ...x }); }

  entrar(key, nome, hash, copia, editada) {
    const S = this.S; let p = Object.hasOwn(S.jogadores, key) ? S.jogadores[key] : null;
    if (p && p.hash && p.hash !== hash) return 'Senha errada para esse nome. Se você esqueceu, peça ao mestre para liberar uma nova.';
    if (!p) { if (Object.keys(S.jogadores).length >= 30) return 'A mesa está cheia.'; p = S.jogadores[key] = { nome: T(nome, 40), hash, ficha: null }; this.sis(`${p.nome} entrou na mesa pela primeira vez.`); }
    p.hash = hash;
    const antiga = S.fichas[p.ficha];
    if (!antiga || (editada && copia)) {
      const f = R.normalizar(copia || { nome: p.nome, nc: S.cfg.nc, nivel: R.nivelPorNC(S.cfg.nc), en: {} });
      if (antiga) { f.id = antiga.id; f.img = antiga.img; f.notasMestre = antiga.notasMestre; this.sis(`${p.nome} trouxe mudanças feitas na ficha enquanto a mesa estava fechada.`); }
      else { f.id = uid(); f.notasMestre = ''; f.img = this.guardarImg(copia?.imgData, 1.5e6); if (!copia) f.ataques = [R.NOVO.ataques({ nome: 'Soco', hab: 'cc', base: 'for', dano: 0, letal: false, alcance: '1 m' }), R.NOVO.ataques({ nome: 'Shurikens (3)', hab: 'cd', base: 'des', dano: 1, alcance: '20 m' })]; }
      f.tipo = 'pj'; f.dono = key; f.capanga = false; S.fichas[f.id] = f; p.ficha = f.id;
    }
    this.colocar(p.ficha); this.online.add(key); this.ev.mudou(); return null;
  }
  colocar(fid, xy) {
    const S = this.S; if (S.tokens.some(t => t.cena === S.cena && t.ficha === fid)) return;
    const c = this.cena, cols = Math.max(1, Math.floor(c.w / c.cel)), ocup = new Set(S.tokens.filter(t => t.cena === c.id).map(t => `${Math.round(t.x)},${Math.round(t.y)}`));
    let x = xy?.x, y = xy?.y;
    if (x == null) { const npc = S.fichas[fid].tipo === 'npc'; const l = Math.max(1, Math.floor(c.h / c.cel)); let y0 = npc ? 1 : Math.max(0, l - 3); x = y = 0;
      busca: for (let j = 0; j < l; j++) for (let i = 0; i < cols; i++) { const xx = (i * 2 + 1) % cols, yy = (y0 + j * 2) % l; if (!ocup.has(`${xx},${yy}`)) { x = xx; y = yy; break busca; } } }
    S.tokens.push({ id: uid(), cena: c.id, ficha: fid, x, y, tam: 1, oculto: false });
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
    const at = f.ataques.find(x => x.id === a.ataque); if (!at) return false;
    if (R.parado(f)) return this.ev.aviso(q, `${f.nome} não pode agir agora.`), false;
    const ids = [...new Set(Array.isArray(a.alvos) ? a.alvos : [])].slice(0, at.area ? 40 : 1);
    const alvos = ids.map(i => S.tokens.find(t => t.id === i && t.cena === S.cena && (q.mestre || !t.oculto))).filter(Boolean);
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
      const antes = o.en.vit.at; let h = {}; if (r.acerto) { h = this.ferir(o, r.dano, r.sangra, p.at.letal); desf.push({ ficha: o.id, vit: h.vit, abs: h.abs, sangra: h.sangra }); }
      else this.fx({ t: 'num', token: x.token, k: 'erro', n: 0 }, p.sec);
      if (x.custo) desf.push({ ficha: o.id, cha: x.custo });
      if (p.at.hab === 'cc') delete o.cond.fintado;
      res.push({ alvo: x.nome, ...r, abs: h.abs || 0, estado: h.estado || '', vida: S.cfg.numeros || o.tipo === 'pj' ? [antes, o.en.vit.at, R.maxEn(o, 'vit')] : null });
    }
    if (!res.length) return;
    const g = res[0];
    this.registrar({ t: 'atq', quem: f.nome, golpe: p.at.nome, simular: p.simular, colado: !!p.colado, mod: p.mod, res, desf, sec: p.sec, de: p.de });
    this.fx({ t: 'dados', res, simular: p.simular, quem: f.nome, titulo: p.at.nome, d: g.d, faces: 8, total: g.total, ok: res.some(r => r.acerto), txt: res.length === 1 ? (g.acerto ? `${g.crit ? 'Acerto crítico em' : 'Acertou'} ${g.alvo}: ${g.dano} de dano` : `${g.alvo} escapou`) : `Acertou ${res.filter(r => r.acerto).length} de ${res.length} alvos`, crit: g.crit }, p.sec, p.de);
  }
  sangrar(t) { const f = this.S.fichas[t.ficha]; if (!f?.sangra || R.estado(f) === 'Morto' || f.capanga) return; const h = this.ferir(f, f.sangra * 2, 0); this.sis(`${f.nome} perde ${f.sangra * 2} de Vitalidade por sangramento.${h.estado ? ` ${h.estado}.` : ''}`, { sec: t.oculto }); }

  /** O que cada pessoa pode ver. Fichas alheias, tokens ocultos e rolagens secretas não saem do navegador do mestre. */
  visao(q) {
    const S = this.S, g = q.mestre, fichas = {};
    for (const f of Object.values(S.fichas)) if (this.pode(q, f)) { fichas[f.id] = g ? f : { ...f, notasMestre: '' }; }
    const tokens = S.tokens.filter(t => t.cena === S.cena && (g || !t.oculto || S.fichas[t.ficha].dono === q.key)).map(t => {
      const f = S.fichas[t.ficha], v = g || f.dono === q.key || f.tipo === 'pj' || S.cfg.numeros, en = {};
      for (const k in R.EN) { const m = R.maxEn(f, k), at = f.en[k].at; en[k] = v ? [at, m] : [Math.max(0, Math.ceil(at / Math.max(1, m) * 20) * 5), 100]; }
      return { id: t.id, ficha: this.pode(q, f) ? f.id : '', x: t.x, y: t.y, tam: t.tam, oculto: t.oculto, nome: f.nome, img: f.img, tipo: f.tipo, capanga: f.capanga, chefe: f.chefe, en, num: v, cond: Object.keys(f.cond), sangra: f.sangra, est: R.estado(f) };
    });
    const vis = new Set(tokens.map(t => t.id));
    const meus = x => g || S.fichas[x.ficha]?.dono === q.key;
    return {
      nome: S.nome, codigo: S.codigo, cfg: S.cfg, cena: this.cena, cenas: g ? S.cenas : [], fichas, tokens,
      jogadores: Object.entries(S.jogadores).map(([k, p]) => ({ key: k, nome: p.nome, ficha: g ? p.ficha : null, on: this.online.has(k) })),
      ini: { ...S.ini, ordem: S.ini.ordem.filter(o => vis.has(o.token)), daVez: vis.has(S.ini.ordem[S.ini.vez]?.token) ? S.ini.ordem[S.ini.vez].token : '' },
      log: S.log.filter(e => g || !e.sec || (e.de && e.de === q.key)).slice(-80).map(({ desf, ...e }) => g && desf ? { ...e, desfaz: true } : e),
      pend: S.pend.filter(p => g || p.de === q.key || p.alvos.some(x => !x.def && meus(x))).map(p => ({ id: p.id, nome: p.nome, golpe: p.at.nome, area: p.at.area, alvos: p.alvos.filter(x => !x.def).map(x => { const o = S.fichas[x.ficha]; return { token: x.token, nome: x.nome, ops: meus(x) && o ? [...R.defesasValidas(o, p.at), 'tec'].map(d => [d, R.precDefesa(o, d, p.at)]) : null }; }) })),
    };
  }
}

const editar = fn => (m, q, a) => { const f = m.S.fichas[a.ficha]; return m.pode(q, f) ? fn(m, f, a, q) : false; };
const foraDeJogo = (m, tid) => { const t = m.S.tokens.find(x => x.id === tid), e = t && R.estado(m.S.fichas[t.ficha]); return e === 'Derrotado' || e === 'Morto'; };
const SO_MESTRE = new Set(['tipo', 'dono', 'id', 'img', 'capanga', 'chefe', 'notasMestre']);
const ACOES = {
  set: [0, editar((m, f, a, q) => {
    const p = T(a.p, 120), v = a.v; if (!['string', 'number', 'boolean'].includes(typeof v)) return false;
    if (['id', 'dono', 'tipo', 'img'].includes(p) || (!q.mestre && SO_MESTRE.has(p))) return false;
    const cheio = {}; for (const k in R.EN) cheio[k] = f.en[k].at >= R.maxEn(f, k);
    if (/^cond\.\w+$/.test(p)) { const c = p.slice(5); if (!Object.hasOwn(R.COND, c)) return false; if (v) f.cond[c] = true; else delete f.cond[c]; return; }
    const antes = f.en.vit.at; if (!R.gravar(f, p, v)) return false;
    const n = R.normalizar(f); for (const k in R.EN) if (cheio[k] && p !== `en.${k}.at`) n.en[k].at = R.maxEn(n, k);
    m.S.fichas[f.id] = n; const t = m.tokenDe(f.id); if (t && p === 'en.vit.at' && n.en.vit.at !== antes) m.fx({ t: 'num', token: t.id, k: 'vit', n: n.en.vit.at - antes }, t.oculto);
  })],
  add: [0, editar((m, f, a) => { if (!Object.hasOwn(R.NOVO, a.lista) || f[a.lista].length >= 80) return false; f[a.lista].push(R.NOVO[a.lista]({ ...(a.item && typeof a.item === 'object' ? a.item : {}), id: undefined })); })],
  tirar: [0, editar((m, f, a) => { if (!Object.hasOwn(R.NOVO, a.lista)) return false; f[a.lista] = f[a.lista].filter(x => x.id !== a.id); })],
  energia: [0, editar((m, f, a) => { if (!Object.hasOwn(R.EN, a.k)) return false; m.mexerEnergia(f, a.k, Math.round(lim(a.n, -9999, 9999, 0))); })],
  descansar: [0, editar((m, f) => { // noite de sono: 10 + 2×Vigor e 5 + 2×Espírito (p. 259-260)
    m.mexerEnergia(f, 'vit', 10 + 2 * f.atr.vig); m.mexerEnergia(f, 'cha', 5 + 2 * f.atr.esp); m.mexerEnergia(f, 'sta', 9999); delete f.cond.fatigado; delete f.cond.exausto; m.sis(`${f.nome} dormiu uma noite completa.`, { sec: f.tipo === 'npc' });
  })],
  foto: [0, editar((m, f, a, q) => { const i = m.guardarImg(a.data, q.mestre ? 6e6 : 1.5e6); if (!i) return m.ev.aviso(q, 'Não consegui usar essa imagem.'), false; const v = f.img; f.img = i; m.soltarImg(v); })],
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
    m.fx({ t: 'dados', quem: m.nomeDe(q), titulo: 'Rolagem livre', d, faces: fc, total, ok: null, txt: '' }, sec, q.key);
  }],
  atacar: [0, (m, q, a) => m.iniciarAtaque(q, a)],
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
    for (const d of e.desf) { const f = m.S.fichas[d.ficha]; if (!f) continue; for (const k in R.EN) if (d[k]) m.mexerEnergia(f, k, -d[k]); if (d.abs) f.absorcao -= d.abs; if (d.sangra) f.sangra = Math.max(0, f.sangra - d.sangra); }
    delete e.desf; e.desfeito = true;
  }],
  npc: [1, (m, q, a) => {
    const n = lim(a.qtd, 1, 12, 1) | 0; let ult;
    for (let i = 0; i < n; i++) { const f = a.branco ? R.normalizar({ tipo: 'npc', nome: a.nome || 'Novo NPC', nc: a.nc, nivel: R.nivelPorNC(a.nc), perAtr: true }) : gerarNPC({ nc: a.nc, estilo: a.estilo, papel: a.papel, nome: a.nome ? n > 1 ? `${T(a.nome, 60)} ${i + 1}` : T(a.nome, 60) : a.papel === 'capanga' && n > 1 ? `Capanga ${i + 1}` : '' }); m.S.fichas[f.id] = f; ult = f; if (a.mapa) { m.colocar(f.id); if (a.oculto) m.tokenDe(f.id).oculto = true; } }
    m.ev.criada?.(ult.id);
  }],
  duplicar: [1, editar((m, f) => { const n = R.normalizar({ ...structuredClone(f), id: undefined, dono: null, tipo: 'npc' }); n.nome = `${f.nome} (cópia)`; m.S.fichas[n.id] = n; const t = m.tokenDe(f.id); if (t) { m.colocar(n.id); m.tokenDe(n.id).tam = t.tam; m.tokenDe(n.id).oculto = t.oculto; } m.ev.criada?.(n.id); })],
  apagarFicha: [1, editar((m, f) => {
    delete m.S.fichas[f.id]; m.S.tokens = m.S.tokens.filter(t => t.ficha !== f.id); m.limparIni(); m.S.pend = m.S.pend.filter(p => p.ficha !== f.id && !p.alvos.some(x => x.ficha === f.id)); m.soltarImg(f.img);
    if (f.dono) { delete m.S.jogadores[f.dono]; m.ev.expulsar?.(f.dono); }
  })],
  novaSenha: [1, (m, q, a) => { const p = Object.hasOwn(m.S.jogadores, a.key) && m.S.jogadores[a.key]; if (!p) return false; p.hash = ''; m.ev.aviso(q, `${p.nome} pode entrar com uma senha nova.`); }],
  porNoMapa: [1, editar((m, f) => m.colocar(f.id))],
  token: [1, (m, q, a) => { const t = m.S.tokens.find(x => x.id === a.id); if (!t) return false; if (a.tam) t.tam = lim(a.tam, 1, 8, 1); if (typeof a.oculto === 'boolean') t.oculto = a.oculto; }],
  tirarToken: [1, (m, q, a) => { m.S.tokens = m.S.tokens.filter(t => t.id !== a.id); m.limparIni(); }],
  cenaNova: [1, (m) => { const c = novaCena(`Cena ${m.S.cenas.length + 1}`); m.S.cenas.push(c); ACOES.cenaIr[1](m, null, { id: c.id }); }],
  cenaIr: [1, (m, q, a) => { if (!m.S.cenas.some(c => c.id === a.id)) return false; m.S.cena = a.id; m.S.ini = { ativa: false, ordem: [], vez: 0, rodada: 1 }; m.S.pend = []; for (const p of Object.values(m.S.jogadores)) if (p.ficha) m.colocar(p.ficha); }],
  cenaSet: [1, (m, q, a) => { const c = m.cena; for (const k of ['nome', 'cel', 'ox', 'oy', 'grade', 'metro']) if (a[k] !== undefined) c[k] = a[k]; Object.assign(c, normCena(c)); }],
  cenaApagar: [1, (m, q, a) => { if (m.S.cenas.length < 2) return m.ev.aviso(q, 'A mesa precisa de pelo menos uma cena.'), false; const c = m.S.cenas.find(x => x.id === a.id); if (!c) return false; m.S.cenas = m.S.cenas.filter(x => x !== c); m.S.tokens = m.S.tokens.filter(t => t.cena !== c.id); m.soltarImg(c.img); if (m.S.cena === c.id) ACOES.cenaIr[1](m, q, { id: m.S.cenas[0].id }); }],
  mapa: [1, (m, q, a) => { const i = m.guardarImg(a.data); if (!i) return m.ev.aviso(q, 'Não consegui usar essa imagem.'), false; const c = m.cena, v = c.img; c.img = i; c.w = lim(a.w, 200, 8000, c.w); c.h = lim(a.h, 200, 8000, c.h); c.cel = Math.max(24, Math.round(Math.max(c.w, c.h) / 18)); c.ox = c.oy = 0; m.soltarImg(v); const mx = c.w / c.cel - 1, my = c.h / c.cel - 1; for (const t of m.S.tokens) if (t.cena === c.id) { t.x = Math.max(0, Math.min(t.x, Math.floor(mx))); t.y = Math.max(0, Math.min(t.y, Math.floor(my))); } }],
  cfg: [1, (m, q, a) => { if (typeof a.numeros === 'boolean') m.S.cfg.numeros = a.numeros; if (typeof a.colado === 'boolean') m.S.cfg.colado = a.colado; if (a.nc) m.S.cfg.nc = lim(a.nc, 1, 60, 4) | 0; if (typeof a.nome === 'string') m.S.nome = T(a.nome, 80) || m.S.nome; }],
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
