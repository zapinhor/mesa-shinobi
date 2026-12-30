// Regras do Shinobi no Sho 4.1b usadas pela mesa. Sem DOM: roda também nos testes.
export const ATR = { for: 'Força', des: 'Destreza', agi: 'Agilidade', per: 'Percepção', int: 'Inteligência', vig: 'Vigor', esp: 'Espírito' };
export const HC = { cc: 'Combate Corporal', cd: 'Combate à Distância', esq: 'Esquiva', lm: 'Ler Movimento' };
export const EN = { vit: 'Vitalidade', sta: 'Stamina', cha: 'Chakra' };
export const PER = {
  acrobacia: ['Acrobacia', 'agi'], arte: ['Arte', 'int'], atletismo: ['Atletismo', 'for'], ciencias: ['Ciências Naturais', 'int'],
  concentracao: ['Concentração', 'int'], cultura: ['Cultura', 'int'], disfarces: ['Disfarces', 'per'], escapar: ['Escapar', 'des'],
  furtividade: ['Furtividade', 'agi'], animais: ['Lidar com Animais', 'per', 1], mecanismos: ['Mecanismos', 'int', 1], medicina: ['Medicina', 'int', 1],
  ocultismo: ['Ocultismo', 'int', 1], prestidigitacao: ['Prestidigitação', 'des'], procurar: ['Procurar', 'per'], prontidao: ['Prontidão', 'per'],
  rastrear: ['Rastrear', 'per'], veneficio: ['Venefício', 'int', 1],
};
export const SOC = {
  atuacao: ['Atuação', 'car', 'arte'], barganha: ['Barganha', 'car', 'per'], blefar: ['Blefar', 'man', 'int'],
  intimidar: ['Intimidar', 'man', 'per'], atitude: ['Mudar atitude', 'man', 'per'],
};
export const COND = {
  flanqueado: { n: 'Flanqueado', def: -1 }, fintado: { n: 'Fintado', def: -2 }, desprevenido: { n: 'Desprevenido', def: -3, semBonus: 1 },
  caido: { n: 'Caído', cc: -3, defCorpo: -3, defDist: 3 }, impedido: { n: 'Impedido', atk: -1, def: -1, preso: 1 }, agarrado: { n: 'Agarrado', atk: -1, def: -1, preso: 1 },
  debilitado: { n: 'Debilitado', atk: -1, def: -1, teste: -1 }, fatigado: { n: 'Fatigado', atk: -1, def: -1 }, exausto: { n: 'Exausto', atk: -3, def: -3 },
  ofuscado: { n: 'Ofuscado', atk: -1, teste: -1 }, cego: { n: 'Cego' }, lento: { n: 'Lento' }, tonto: { n: 'Tonto' },
  atordoado: { n: 'Atordoado', parado: 1 }, indefeso: { n: 'Indefeso', parado: 1, aberto: 1 }, paralisado: { n: 'Paralisado', parado: 1, aberto: 1 },
};
export const DEFESAS = { esq: 'Esquivar', cc: 'Bloquear', lm: 'Antecipar', tec: 'Usar técnica' };
export const CATS = { arma: 'Arma', armadura: 'Proteção', uso: 'Consumível', outro: 'Outro' };
export const BONUS = { bcc: 'Corporal', bcd: 'Distância', besq: 'Esquiva', blm: 'Ler Mov.', bdur: 'Dureza' };
export const NIVEIS = [[4, 'Genin'], [8, 'Chuunin'], [10, 'Jounin Especial'], [12, 'Jounin'], [16, 'Jounin Elite'], [20, 'Sannin/Kage']];
export const nivelPorNC = nc => NIVEIS.filter(n => n[0] <= nc).pop()?.[1] || 'Estudante';
export const pontosNC = nc => ({
  atr: 12 + 6 * (nc - 4), per: 8 + 4 * (nc - 4), pod: 4 + 2 * (nc - 4) + (nc >= 20 ? 4 : 0),
  min: Math.max(0, Math.floor((nc - 3) / 2)), limite: Math.floor(nc / 2),
});

/** Extras que o mestre libera além do NC. `ryos` é o total com que se começa. */
export const EXTRA = { atr: 'Pontos de atributo', per: 'Pontos de perícia', pod: 'Pontos de poder', apt: 'Aptidões grátis', soc: 'Pontos sociais', latr: 'Atributo máximo', lim: 'Limite de poder e perícia' };
export const normExtra = x => ({ ...Object.fromEntries(Object.keys(EXTRA).map(k => [k, num(x?.[k], 0, -99, 999)])), ryos: num(x?.ryos, 100, 0, 1e6) });
/** Pontos e limites de uma ficha: os do NC mais os extras. */
export const pontosDe = f => { const p = pontosNC(f.nc), x = normExtra(f.extra); return { atr: p.atr + x.atr, per: p.per + x.per, pod: p.pod + x.pod, soc: Math.max(2, 2 * p.min) + x.soc, apt: 3 + x.apt, min: p.min, latr: f.nc + x.latr, limite: p.limite + x.lim }; };
/** O que conta nos pontos de poder. Presente do mestre não conta. */
export const gastoPoder = f => f.poderes.reduce((a, b) => a + Math.max(0, b.nivel - (b.gratis || 0)), 0) + 2 * Math.max(0, f.aptidoes.filter(a => !a.gratis).length - pontosDe(f).apt);

export const uid = () => 'i' + Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(36).padStart(2, '0')).join('').slice(0, 10); // começa com letra: id só de números mudaria a ordem das fichas
export function rolar(faces) { // sem viés
  const teto = Math.floor(4294967296 / faces) * faces, a = new Uint32Array(1);
  do crypto.getRandomValues(a); while (a[0] >= teto);
  return a[0] % faces + 1;
}
const meio = n => Math.ceil(n / 2);

// ---------- ficha ----------
const num = (v, d = 0, min = -9999, max = 99999) => { v = Number(v); return Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : d; };
const txt = (v, d = '', max = 6000) => typeof v === 'string' ? v.slice(0, max) : typeof v === 'number' ? String(v) : d;
const boo = (v, d = false) => typeof v === 'boolean' ? v : d;
const id = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : uid();
const lista = (v, f) => (Array.isArray(v) ? v : []).slice(0, 80).filter(x => x && typeof x === 'object').map(f);
export const NOVO = {
  ataques: x => ({ id: id(x.id), nome: txt(x.nome, 'Novo ataque', 80), hab: x.hab === 'cd' ? 'cd' : 'cc', base: ['for', 'des', 'esp', 'nenhum'].includes(x.base) ? x.base : 'for', dano: num(x.dano), acerto: num(x.acerto), fixo: num(x.fixo), crit: num(x.crit, 15, 4, 17), cha: num(x.cha, 0, 0), sta: num(x.sta, 0, 0), alcance: txt(x.alcance, '', 40), letal: boo(x.letal, true), area: boo(x.area), tecnica: boo(x.tecnica) }),
  poderes: x => ({ id: id(x.id), nome: txt(x.nome, 'Novo poder', 80), nivel: num(x.nivel, 1), gratis: num(x.gratis, 0, 0), desc: txt(x.desc) }),
  aptidoes: x => ({ id: id(x.id), nome: txt(x.nome, 'Nova aptidão', 80), gratis: boo(x.gratis), desc: txt(x.desc) }),
  itens: x => {
    const i = { ...NOVO.ataques(x), id: id(x.id), nome: txt(x.nome, 'Novo item', 80), qtd: num(x.qtd, 1, 0), desc: txt(x.desc), cat: Object.hasOwn(CATS, x.cat) ? x.cat : 'outro', icone: txt(x.icone, '', 8), img: typeof x.img === 'string' && /^[\w-]{1,40}$/.test(x.img) ? x.img : '', equipado: boo(x.equipado), abs: num(x.abs, 0, 0) };
    for (const k in BONUS) i[k] = num(x[k]); for (const k in EN) i['r' + k] = num(x['r' + k]);
    i.absAt = Math.min(num(x.absAt, i.abs, 0), i.abs); if (i.cat !== 'arma' && i.cat !== 'armadura') i.equipado = false; return i;
  },
  extras: x => ({ id: id(x.id), nome: txt(x.nome, 'Novo campo', 80), valor: txt(x.valor) }),
};
export function normalizar(r = {}) {
  r = r && typeof r === 'object' ? r : {};
  const o = (k) => r[k] && typeof r[k] === 'object' ? r[k] : {};
  const f = {
    id: id(r.id), tipo: r.tipo === 'npc' ? 'npc' : 'pj', dono: typeof r.dono === 'string' ? r.dono : null, nome: txt(r.nome, 'Sem nome', 80),
    img: typeof r.img === 'string' && /^[\w-]{1,40}$/.test(r.img) ? r.img : '', nc: num(r.nc, 4, 1, 60), nivel: txt(r.nivel, 'Genin', 40), cla: txt(r.cla, '', 80), vila: txt(r.vila, '', 80),
    idade: txt(r.idade, '', 20), tendencia: txt(r.tendencia, '', 40), capanga: boo(r.capanga), chefe: boo(r.chefe), acuidade: boo(r.acuidade), perAtr: boo(r.perAtr),
    besta: typeof r.besta === 'string' && /^[\w-]{1,40}$/.test(r.besta) ? r.besta : '', dureza: num(r.dureza), absorcao: num(r.absorcao, 0, 0), podeBloquear: boo(r.podeBloquear, true), sangra: num(r.sangra, 0, 0, 50),
    defesa: ['auto', 'perguntar', 'esq', 'cc', 'lm'].includes(r.defesa) ? r.defesa : r.tipo === 'npc' ? 'auto' : 'perguntar',
    ryos: num(r.ryos, 100, 0, 1e9), extra: normExtra(r.extra), notas: txt(r.notas, '', 20000), historia: txt(r.historia, '', 20000), notasMestre: txt(r.notasMestre, '', 20000),
    atr: {}, soc: { car: num(o('soc').car), man: num(o('soc').man) }, hcBase: {}, hcBonus: {}, per: {}, en: {}, cond: {}, desl: num(r.desl),
  };
  for (const k in ATR) f.atr[k] = num(o('atr')[k]);
  for (const k in HC) { f.hcBase[k] = num(o('hcBase')[k], 3); f.hcBonus[k] = num(o('hcBonus')[k]); }
  for (const k in PER) { const p = o('per')[k] || {}; f.per[k] = { pts: num(p.pts, 0, 0), bonus: num(p.bonus) }; }
  for (const k in COND) if (o('cond')[k] === true) f.cond[k] = true;
  for (const k in EN) { const e = o('en')[k] || {}; f.en[k] = { auto: boo(e.auto, true), max: num(e.max, 10, 0), at: 0 }; const m = maxEn(f, k); f.en[k].max = m; f.en[k].at = Math.min(num(e.at, m), m); }
  for (const k in NOVO) f[k] = lista(r[k], NOVO[k]);
  return f;
}
export function maxEn(f, k) {
  if (!f.en[k].auto) return f.en[k].max;
  if (k === 'vit') return 10 + 3 * f.atr.vig + 5 * f.nc;
  return 10 + 3 * (k === 'cha' ? f.atr.esp : f.atr.vig); // stamina é regra da casa
}
const equip = f => f.itens.filter(i => i.equipado);
const somaItem = (f, k) => equip(f).reduce((s, i) => s + i[k], 0);
export const dureza = f => Math.max(f.dureza, ...equip(f).map(i => i.bdur)); // dureza não acumula, vale a maior (p. 275)
export const absorcao = f => f.absorcao + equip(f).reduce((s, i) => s + i.absAt, 0);
export const comoAtaque = i => ({ ...NOVO.ataques(i), id: 'i_' + i.id });
/** Ataques da ficha mais as armas equipadas. */
export const ataquesDe = f => [...f.ataques, ...equip(f).filter(i => i.cat === 'arma').map(comoAtaque)];
export function resumoItem(i, f) {
  const r = [], s = n => (n > 0 ? '+' : '−') + Math.abs(n);
  if (i.cat === 'arma') { const a = comoAtaque(i), jaSoma = i.equipado ? 0 : i['b' + a.hab]; r.push(f ? `Acerto ${s(precAtaque(f, a) + jaSoma)}, dano ${danoBase(f, a)}` : `Dano ${i.dano}${i.base === 'nenhum' ? '' : ` + ½ ${ATR[i.base]}`}`); if (i.acerto && !f) r.push(`acerto ${s(i.acerto)}`); }
  for (const k in BONUS) if (i[k]) r.push(`${BONUS[k]} ${s(i[k])}`);
  if (i.abs) r.push(`absorção ${i.absAt}/${i.abs}`);
  for (const k in EN) if (i['r' + k]) r.push(`${i['r' + k] > 0 ? 'recupera' : 'gasta'} ${Math.abs(i['r' + k])} de ${EN[k]}`);
  return r.join(', ');
}
export const hc = (f, k) => somaItem(f, 'b' + k) + f.atr[{ cc: f.acuidade ? 'des' : 'for', cd: 'des', esq: 'agi', lm: 'per' }[k]] + f.hcBase[k] + f.hcBonus[k];
export const pericia = (f, k) => (f.perAtr ? f.atr[PER[k][1]] : meio(f.atr[PER[k][1]]) + f.per[k].pts) + f.per[k].bonus;
export const treinado = (f, k) => f.perAtr || !PER[k][2] || f.per[k].pts > 0;
export const social = (f, k) => { const [, s, m] = SOC[k]; return f.soc[s] + meio(m === 'arte' ? pericia(f, 'arte') : f.atr[m]); };
export const deslocamento = f => 10 + meio(f.atr.agi) + f.desl;
export const danoBase = (f, a) => (a.base === 'nenhum' ? 0 : meio(f.atr[a.base])) + a.dano;
export function estado(f) {
  const v = f.en.vit.at;
  if (v > 0) return '';
  if (f.capanga) return 'Derrotado';
  return v <= -21 ? 'Morto' : v <= -11 ? 'Morrendo' : v < 0 ? 'Inconsciente' : 'Fora de combate';
}
export const aberto = f => !!estado(f) || Object.keys(f.cond).some(c => COND[c].aberto);
export const parado = f => !!estado(f) || Object.keys(f.cond).some(c => COND[c].parado);

// Penalidades somadas nunca passam de -3 em um mesmo teste (p. 252).
function somaCond(f, chaves) {
  let pen = 0, bon = 0, preso = 0;
  for (const c in f.cond) {
    if (COND[c].preso && preso++) continue;
    for (const k of chaves) { const n = COND[c][k] || 0; if (n < 0) pen += n; else bon += n; }
  }
  return { pen, bon };
}
export function precAtaque(f, a, extraPen = 0) {
  const { pen, bon } = somaCond(f, ['atk', a.hab]);
  return hc(f, a.hab) + a.acerto + Math.max(-3, pen + extraPen) + bon;
}
export function precDefesa(f, tipo, a) {
  if (tipo === 'esq' && a.area && (f.cond.impedido || f.cond.agarrado)) return 0; // defesa fixa 9
  const k = tipo === 'tec' ? 'lm' : tipo;
  const { pen, bon } = somaCond(f, ['def', a.hab === 'cc' || a.area ? 'defCorpo' : 'defDist']);
  let b = hc(f, k);
  const be = f.hcBonus.esq + somaItem(f, 'besq');
  if (k === 'esq' && be > 0 && Object.keys(f.cond).some(c => COND[c].semBonus || COND[c].preso)) b -= be;
  return b + Math.max(-3, pen) + bon;
}
export function defesasValidas(f, a) {
  const r = ['esq'];
  if (f.podeBloquear && !a.area && !a.tecnica) r.push('cc');
  if (!(a.area && (f.cond.impedido || f.cond.agarrado))) r.push('lm');
  return r;
}
export function escolherDefesa(f, a) {
  const v = defesasValidas(f, a);
  if (v.includes(f.defesa)) return f.defesa;
  return v.reduce((m, d) => precDefesa(f, d, a) > precDefesa(f, m, a) ? d : m);
}
export const penTeste = f => Math.max(-3, somaCond(f, ['teste']).pen);
export const grau = s => s <= 8 ? 1 : s <= 11 ? 2 : s <= 14 ? 3 : 4;

/** Quanto os 2d8 precisam somar, já contando que 2-3 sempre falha e crítico sempre acerta. */
export function precisaDados(alvo, prec, crit, podeCrit) {
  const n = Math.max(4, Math.min(alvo - prec, podeCrit ? crit : 99));
  return n > 16 ? 'impossível nos dados' : n === 4 ? 'qualquer soma acima de 3' : `${n} ou mais nos dados`;
}
/** Resolve um ataque contra um alvo. `d` são os 2d8 do ataque; devolve o que aconteceu, sem alterar fichas. */
export function resolver({ f, a, alvo, def, d, mod = 0, modDef = 0, simular = false, colado = 0, dado = () => rolar(8) }) {
  const prec = precAtaque(f, a, colado) + mod;
  const podeCrit = !(f.capanga && !alvo.capanga);
  let soma = d[0] + d[1], dd = d, total, r = { prec, def, d, soma };
  const ehCrit = s => podeCrit && s >= a.crit;
  const livre = aberto(alvo);
  let acerto;
  total = (simular ? 8 : soma) + prec;
  if (!livre && def === 'esq') { r.precDef = precDefesa(alvo, def, a) + modDef; r.dif = 9 + r.precDef; }
  if (livre) { acerto = true; r.motivo = 'alvo indefeso'; }
  else if (!simular && soma <= 3) { acerto = false; r.motivo = 'falha crítica'; }
  else if (!simular && ehCrit(soma)) { acerto = true; r.motivo = 'acerto crítico'; }
  else {
    const pd = precDefesa(alvo, def, a) + modDef;
    r.precDef = pd;
    if (def === 'esq') acerto = total >= r.dif;
    else for (let i = 0; i < 30; i++) {
      const e = [dado(), dado()], s = e[0] + e[1]; r.dDef = e; r.totalDef = s + pd;
      if (s >= 15) { acerto = false; r.motivo = 'defesa crítica'; break; }
      if (s <= 3) { acerto = true; r.motivo = 'defesa falhou feio'; break; }
      if (total !== r.totalDef) { acerto = total > r.totalDef; break; }
      if (prec !== pd) { acerto = prec > pd; r.motivo = 'empate, maior precisão vence'; break; }
      dd = [dado(), dado()]; soma = dd[0] + dd[1]; total = (simular ? 8 : soma) + prec; r.motivo = 'empate, dados refeitos'; r.d = dd; r.soma = soma; // o grau vem do último rolamento
      if (soma <= 3 && !simular) { acerto = false; break; }
      if (ehCrit(soma)) { acerto = true; break; }
    }
  }
  r.total = total; r.acerto = !!acerto;
  r.precisa = r.dif ?? (r.totalDef != null ? r.totalDef + (prec > r.precDef ? 0 : 1) : null);
  if (r.precisa != null && !simular) r.nosDados = precisaDados(r.precisa, prec, a.crit, podeCrit);
  if (acerto) {
    r.crit = ehCrit(soma);
    r.grau = r.crit ? 4 : Math.min(grau(soma), podeCrit ? 4 : 3);
    r.base = danoBase(f, a);
    r.dureza = dureza(alvo);
    r.liquido = Math.max(0, r.base - r.dureza);
    r.dano = r.liquido * r.grau + Math.max(0, a.fixo);
    r.sangra = r.crit && a.letal && r.dano > 0 ? Math.max(1, meio(r.base / 2)) : 0; // 1 nível a cada 4 de dano base
  }
  return r;
}

export function lerExpressao(s) {
  s = String(s).toLowerCase().replace(/\s+/g, '');
  if (!/^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/.test(s) || !s.includes('d') || s.length > 60) return null;
  const partes = []; let dados = 0;
  for (const m of s.matchAll(/([+-]?)(?:(\d*)d(\d+)|(\d+))/g)) {
    const sinal = m[1] === '-' ? -1 : 1;
    if (m[3]) { const q = Number(m[2] || 1), fc = Number(m[3]); dados += q; if (!q || dados > 60 || fc < 2 || fc > 1000) return null; partes.push({ sinal, q, fc }); }
    else partes.push({ sinal, n: Number(m[4]) });
  }
  return partes;
}

// ---------- caminhos ("atr.for", "ataques.<id>.nome") ----------
const PROIBIDO = new Set(['__proto__', 'constructor', 'prototype']);
export function ler(o, p) {
  for (const k of p.split('.')) { if (o == null || PROIBIDO.has(k)) return undefined; o = Array.isArray(o) ? o.find(x => x.id === k) : o[k]; }
  return o;
}
export function gravar(o, p, v) {
  const ks = p.split('.'), u = ks.pop();
  if (PROIBIDO.has(u)) return false;
  const pai = ks.length ? ler(o, ks.join('.')) : o;
  if (!pai || typeof pai !== 'object' || Array.isArray(pai) || !Object.hasOwn(pai, u) || (pai[u] !== null && typeof pai[u] === 'object')) return false;
  pai[u] = v; return true;
}
