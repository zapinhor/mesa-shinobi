// Criador de ficha para usar antes de entrar na mesa. O rascunho fica no localStorage deste navegador.
import * as R from './regras.js';
import { APT, CLAS } from './indice.js';
import { local, lerImagem, baixar } from './guarda.js';
import { esc } from './ficha.js';
import { painelAjuda, tema, conferir, apt, cla, efeito, PODERES, semDetalhe, claDaFicha, opcoesDe } from './ajuda.js';

const PASSOS = { conceito: 'Conceito', atributos: 'Atributos', combate: 'Combate', pericias: 'Perícias', poderes: 'Poderes', aptidoes: 'Aptidões', itens: 'Equipamento', social: 'Social', revisao: 'Revisão' };
const TEMA = { conceito: 'nome', atributos: 'atr', combate: 'hc', pericias: 'per', poderes: 'poderes', aptidoes: 'aptidoes', itens: 'itens', social: 'soc', revisao: 'comeco' };
// nome: [grupo, preço, quantidade, da vila, campos do item, observação]
const L = (d, x = {}) => ({ cat: 'arma', hab: 'cc', base: 'for', dano: d, ...x }), T = (d, al, x = {}) => ({ cat: 'arma', hab: 'cd', base: 'des', dano: d, alcance: al, ...x }), PAR = 'Com Ambidestria, some mais 1 de dano.';
export const LOJA = {
  Kunai: ['Arremesso', 2, 10, 1, T(1, '15 m', { icone: '🗡️' }), 'Lance 3 por ataque. Também serve de perto.'], Shuriken: ['Arremesso', 3, 18, 1, T(1, '20 m', { icone: '✴️' }), 'Lance 3 por ataque.'], Senbon: ['Arremesso', 3, 15, 1, T(1, '20 m', { icone: '📍' }), 'Lance 3 por ataque. Também serve de perto.'],
  'Tarja Explosiva': ['Explosivos', 10, 1, 1, { cat: 'outro', icone: '🧨' }, 'Dano 4 em 5 m de diâmetro.'], 'Bomba de Fumaça': ['Explosivos', 10, 1, 1, { cat: 'outro', icone: '💨' }, 'Fumaça em 10 m de diâmetro.'], 'Bomba Luminosa': ['Explosivos', 10, 1, 0, { cat: 'outro', icone: '💡' }, 'Clarão em 10 m de diâmetro.'],
  'Espada Curta': ['Simples', 8, 1, 0, L(2), 'Leve. Pede Força ou Destreza 8.'], Tantō: ['Simples', 10, 1, 0, L(2), 'Leve. Pede Força ou Destreza 8.'], 'Tonfa (par)': ['Simples', 8, 1, 0, L(1), 'Leve. Pede Força ou Destreza 8. ' + PAR], Lança: ['Simples', 2, 1, 0, L(3, { alcance: '10 m' }), 'Mediana. Pede Força ou Destreza 10.'], Maça: ['Simples', 12, 1, 0, L(3), 'Mediana. Pede Força ou Destreza 10.'], 'Ninja-tō': ['Simples', 20, 1, 0, L(3), 'Mediana. Pede Força ou Destreza 10.'], Bastão: ['Simples', 0, 1, 0, L(2, { alcance: '2 m' }), 'Longa. Pede Força ou Destreza 10. Com Ambidestria, some mais 2 de dano.'], Pique: ['Simples', 2, 1, 0, L(3, { alcance: '2 m' }), 'Longa. Pede Força ou Destreza 10.'], Tacape: ['Simples', 0, 1, 0, L(4), 'Pesada. Pede Força 12.'],
  'Arco Curto': ['Simples', 30, 1, 0, T(1, '25 m', { icone: '🏹' }), 'Pede Destreza 8 e flechas.'], 'Besta Leve': ['Simples', 35, 1, 0, T(2, '25 m', { icone: '🏹' }), 'Pede Destreza 8 e virotes.'], 'Flechas (20)': ['Simples', 20, 1, 0, { cat: 'outro', icone: '➶' }, 'Munição para arcos.'],
  Nunchaku: ['Marciais', 2, 1, 0, L(2), 'Leve. Pede Usar Arma e Força ou Destreza 8.'], 'Sai (par)': ['Marciais', 5, 1, 0, L(1), 'Leve. Pede Usar Arma e Força ou Destreza 8. ' + PAR], Wakizashi: ['Marciais', 15, 1, 0, L(2), 'Leve. Pede Usar Arma e Força ou Destreza 8.'], Chicote: ['Marciais', 1, 1, 0, L(0), 'Mediana. Pede Usar Arma e Força ou Destreza 10.'], Katana: ['Marciais', 20, 1, 0, L(3), 'Mediana. Pede Usar Arma e Força ou Destreza 10.'], Chokutō: ['Marciais', 20, 1, 0, L(4), 'Mediana. Pede Usar Arma e Força ou Destreza 10.'], Cimitarra: ['Marciais', 20, 1, 0, L(2, { crit: 14 }), 'Mediana. Pede Usar Arma e Força ou Destreza 10. Crítico em 14.'], Machado: ['Marciais', 10, 1, 0, L(3), 'Mediana. Pede Usar Arma e Força ou Destreza 10.'], Foice: ['Marciais', 18, 1, 0, L(4, { alcance: '2 m' }), 'Longa. Pede Usar Arma e Força ou Destreza 10.'], 'Leque Gigante': ['Marciais', 100, 1, 0, L(2, { alcance: '2 m' }), 'Longa. Pede Usar Arma e Força ou Destreza 10.'], 'Espada Grande': ['Marciais', 20, 1, 0, L(5), 'Pesada. Pede Usar Arma e Força 12.'], 'Fuuma Shuriken': ['Marciais', 10, 1, 0, T(5, '20 m', { icone: '✴️' }), 'Pede Usar Arma.'],
  Manopla: ['Proteção', 5, 1, 0, { cat: 'armadura', icone: '🧤' }, 'Deixa bloquear armas com as mãos.'], 'Colete Ninja': ['Proteção', 100, 1, 0, { cat: 'armadura', icone: '🦺' }, 'Dá 1 compartimento a mais.'], 'Colete Ninja Resistente': ['Proteção', 150, 1, 0, { cat: 'armadura', icone: '🦺', abs: 10 }, 'Absorção 10. Tira 1 compartimento.'],
  'Bolsa com cinto': ['Geral', 1, 1, 0, { icone: '👝' }, 'Dá 1 compartimento.'], Mochila: ['Geral', 2, 1, 0, { icone: '🎒' }, 'Dá 4 compartimentos.'], 'Corda (15 m)': ['Geral', 1, 1, 0, { icone: '🪢' }, ''], Kousen: ['Geral', 2, 1, 0, { icone: '🧵' }, 'Fio de aço, 15 m.'], Lanterna: ['Geral', 7, 1, 0, { icone: '🔦' }, ''], Algemas: ['Geral', 15, 1, 0, { icone: '⛓️' }, ''], 'Kit de medicamentos': ['Geral', 50, 1, 0, { icone: '🩹' }, '5 usos.'], 'Kit de ferramentas': ['Geral', 30, 1, 0, { icone: '🧰' }, '5 usos.'], 'Pergaminho para jutsus': ['Geral', 10, 1, 0, { icone: '📜' }, 'Usado em Fuuinjutsu.'], 'Tarja especial (selos)': ['Geral', 10, 1, 0, { icone: '🔖' }, ''], 'Ração de viagem': ['Geral', 1, 1, 0, { icone: '🍙' }, 'Vale um dia.'],
};
const PAG = { Arremesso: 137, Explosivos: 138, Simples: 137, Marciais: 138, Proteção: 139, Geral: 140 };
const VARIAS = { Especialista: 'Com qual arma?', 'Usar Arma': 'Qual arma?', Maestria: 'Qual poder?', 'Crítico Aprimorado': 'Com qual arma?', Atirador: 'Arcos ou arremesso?', Guerreiro: 'Longas ou pesadas?', 'Resistência Maior': R.ATR, Perito: 1, 'Perícia Inata': 1 };
// efeito: [dano por nível em vez do dano comum, área, corpo a corpo]
const GOLPE = { Canhão: [2], Raio: [2], Flechas: [2], Orbe: [], Lança: [], Ricochete: [], Coluna: [2, 1], 'Sopro Destrutivo': [0, 1], Correnteza: [0, 1], Míssil: [0, 1], 'Onda Explosiva': [0, 1] };
const DO_LIVRO = /^Efeitos escolhidos:\n(?:- .*\n?)*/;

export function pontos(f) {
  const p = R.pontosDe(f), so = o => Object.values(o).reduce((a, b) => a + b, 0);
  return { atributos: [so(f.atr), p.atr], combate: [so(f.hcBase), 12], pericias: [Object.values(f.per).reduce((a, b) => a + b.pts, 0), p.per], poderes: [R.gastoPoder(f), p.pod], social: [f.soc.car + f.soc.man, p.soc] };
}
/** Bônus que algumas aptidões dão direto na ficha. */
export function bonusApt(f) {
  const b = { esq: 0, lm: 0, desl: 0, per: {} };
  for (const { nome } of f.aptidoes) {
    const n = semDetalhe(nome), d = nome.match(/\(([^()]*)\)\s*$/)?.[1];
    if (n === 'Reflexos') b.esq = 1; if (n === 'Intuição') b.lm = 1; if (n === 'Velocista') b.desl = Math.floor(f.atr.agi / 2);
    if (n === 'Perito') { const k = Object.keys(R.PER).find(k => R.PER[k][0] === d); if (k) b.per[k] = 2; }
  }
  return b;
}
/** Ataque pronto para um efeito de dano de Ninpou ou elemento, ou null. */
export function ataqueDoEfeito(p, e, f, id) {
  const base = PODERES[p.nome.split(':')[0].trim()], g = base?.[5] && GOLPE[e]; if (!g) return null;
  return R.NOVO.ataques({ id, nome: `${p.nome}: ${e}`, hab: 'cd', base: g[0] ? 'nenhum' : 'esp', dano: (g[0] || 1) * p.nivel + base[4], cha: p.nivel, tecnica: true, area: !!g[1], alcance: `${p.nome.startsWith('Doton') ? 5 + f.atr.esp : p.nome.startsWith('Raiton') ? 15 + 3 * f.atr.esp : 10 + 2 * f.atr.esp} m` });
}
/** Regras da mesa que vieram no link do convite: ?r=nc.atr.per.pod.apt.soc.latr.lim.ryos */
export const linkRegras = c => { const x = R.normExtra(c.extra), l = [c.nc, ...Object.keys(R.EXTRA).map(k => x[k]), x.ryos].join('.'); return l === '4.0.0.0.0.0.0.0.100' ? '' : l; };
export function lerRegras(q) { const v = (new URLSearchParams(q).get('r') || '').split('.').map(Number); return v.length === 9 && v.every(Number.isFinite) ? { nc: Math.min(60, Math.max(1, v[0] | 0)), extra: R.normExtra({ ...Object.fromEntries(Object.keys(R.EXTRA).map((k, i) => [k, v[i + 1]])), ryos: v[8] }) } : null; }
/** Encaixa as regras do convite no rascunho, uma vez por convite diferente. */
export function aplicarRegras(D, r) { const s = r && JSON.stringify(r); if (!r || D.regras === s) return D; const f = D.ficha; f.ryos = Math.max(0, f.ryos + r.extra.ryos - f.extra.ryos); f.extra = r.extra; f.nc = r.nc; f.nivel = R.nivelPorNC(r.nc); D.regras = s; return acertar(D); }
const textoRegras = f => { const l = Object.entries(R.EXTRA).filter(([k]) => f.extra[k]).map(([k, n]) => `${n}: ${f.extra[k] > 0 ? '+' : ''}${f.extra[k]}`); if (f.extra.ryos !== 100) l.push(`Ryos iniciais: ${f.extra.ryos}`); return l.length ? `<p class="cr-regras"><b>O mestre desta mesa liberou:</b> ${esc(l.join('. '))}. Já está na conta dos pontos.</p>` : ''; };
/** Refaz o que depende de escolhas: bônus de aptidão, textos dos poderes e ataques dos efeitos. */
export function acertar(D) {
  const f = D.ficha, a = D.auto || { esq: 0, lm: 0, desl: 0, per: {} }, n = bonusApt(f);
  f.hcBonus.esq += n.esq - a.esq; f.hcBonus.lm += n.lm - a.lm; f.desl += n.desl - a.desl;
  for (const k in R.PER) f.per[k].bonus += (n.per[k] || 0) - (a.per[k] || 0);
  f.acuidade = f.aptidoes.some(x => semDetalhe(x.nome) === 'Acuidade'); D.auto = n;
  f.ataques = f.ataques.filter(x => !x.id.startsWith('ef_')); const idEf = (p, e) => `ef_${p.id}_${e.length}${e[0]}`.replace(/[^\w-]/g, 'x');
  for (const p of f.poderes) {
    const base = PODERES[p.nome.split(':')[0].trim()], ef = D.ef[p.id] ||= {}; if (!base?.[5]) continue;
    for (const k in ef) if (+k > p.nivel) delete ef[k];
    const l = []; for (let i = 1; i <= p.nivel; i++) if (ef[i]) { l.push(`- Nível ${i}: ${ef[i]}`); const id = idEf(p, ef[i]), a = f.ataques.some(x => x.id === id) ? null : ataqueDoEfeito(p, ef[i], f, id); if (a) f.ataques.push(a); }
    p.desc = (l.length ? `Efeitos escolhidos:\n${l.join('\n')}\n` : '') + p.desc.replace(DO_LIVRO, '');
  }
  const cheio = {}; for (const k in R.EN) cheio[k] = f.en[k].at >= f.en[k].max;
  for (const k in R.EN) { f.en[k].max = R.maxEn(f, k); f.en[k].at = cheio[k] ? f.en[k].max : Math.min(f.en[k].at, f.en[k].max); }
  return D;
}
export function novoRascunho() {
  return acertar({ v: 1, ficha: R.normalizar({ nome: '', nc: 4, nivel: 'Genin', ryos: 100, ataques: [{ nome: 'Soco', hab: 'cc', base: 'for', dano: 0, letal: false, alcance: '1 m' }] }), img: '', ef: {}, passo: 'conceito', vila: true, usada: {}, quando: Date.now() });
}
export function lerRascunho() {
  const d = local.ler('rascunho'); if (!d?.ficha) return null;
  const o = x => x && typeof x === 'object' ? x : {}; return { ...novoRascunho(), ...d, ficha: Object.assign(R.normalizar(d.ficha), { nome: String(d.ficha.nome ?? '').slice(0, 80) }), ef: o(d.ef), usada: o(d.usada), img: /^data:image\/(png|jpeg|webp|gif);base64,/.test(d.img) ? d.img : '' };
}
export const guardarRascunho = d => local.gravar('rascunho', d);
/** Lista do que ainda precisa de atenção: [passo, texto, grave]. */
export function revisar(D) {
  const f = D.ficha, r = [], p = pontos(f), lim = R.pontosDe(f), nomes = { atributos: 'de atributo', combate: 'de combate', pericias: 'de perícia', poderes: 'de poder', social: 'sociais' };
  if (!f.nome.trim()) r.push(['conceito', 'Dê um nome ao personagem.', 1]);
  for (const k in p) { const s = p[k][1] - p[k][0]; if (s > 0) r.push([k, `${s === 1 ? 'Sobra 1 ponto' : `Sobram ${s} pontos`} ${nomes[k].replace(/ais$/, s === 1 ? 'al' : 'ais')}.`]); if (s < 0) r.push([k, `Você gastou ${-s} a mais nos pontos ${nomes[k]}.`, 1]); }
  for (const k in R.ATR) { if (f.atr[k] > lim.latr) r.push(['atributos', `${R.ATR[k]} passa do máximo, que é ${lim.latr}.`, 1]); if (f.atr[k] < lim.min) r.push(['atributos', `${R.ATR[k]} precisa de pelo menos ${lim.min}.`, 1]); }
  if (Object.values(f.hcBase).reduce((a, v) => a + Math.max(0, 3 - v), 0) > 2) r.push(['combate', 'Só dá para mover 2 pontos entre as habilidades de combate.', 1]);
  for (const k in R.PER) { if (f.per[k].pts > lim.limite) r.push(['pericias', `${R.PER[k][0]} passa do limite de ${lim.limite} pontos.`, 1]); if (k === 'veneficio' && f.per[k].pts && !f.aptidoes.some(a => a.nome === 'Químico')) r.push(['aptidoes', 'Venefício precisa da aptidão Químico.', 1]); }
  for (const o of f.poderes) {
    if (o.nivel > lim.limite) r.push(['poderes', `${o.nome} passa do nível ${lim.limite}, o limite deste NC.`, 1]);
    const b = PODERES[o.nome.split(':')[0].trim()], q = b?.[5] ? o.nivel - Object.keys(D.ef[o.id] || {}).length : 0; if (q > 0) r.push(['poderes', `Escolha ${q === 1 ? 'o efeito que falta' : `os ${q} efeitos que faltam`} em ${o.nome}.`]);
    const c = b?.[2] ? b[2] : opcoesDe(claDaFicha(f)).find(x => x[1][0] === o.nome)?.[1][3]; if (c) { const t = conferir(c, f); if (t.falta.length) r.push(['poderes', `${o.nome} precisa de ${t.falta.join('; ')}.`, 1]); }
  }
  const el = f.poderes.filter(o => ['Doton', 'Fuuton', 'Katon', 'Raiton', 'Suiton'].some(e => o.nome.startsWith(e))); if (el.length > 1 && f.atr.esp < 10) r.push(['poderes', 'Dois elementos básicos só com Espírito 10.', 1]);
  let gratis = 0; for (const a of f.aptidoes) {
    const n = semDetalhe(a.nome), i = apt(n), o = opcoesDe(claDaFicha(f)).find(x => x[1][0] === a.nome)?.[1]; if (i?.[6] || o) gratis++;
    const t = conferir(o ? o[3] : i?.[4], f); if (t.falta.length) r.push(['aptidoes', `${a.nome} precisa de ${t.falta.join('; ')}.`, 1]);
    if (VARIAS[n] && a.nome === n) r.push(['aptidoes', `Complete a escolha de ${n}.`]);
  }
  const ap = lim.apt; if (f.aptidoes.length < ap) r.push(['aptidoes', `Você ainda pode pegar ${ap - f.aptidoes.length === 1 ? '1 aptidão' : `${ap - f.aptidoes.length} aptidões`} de graça.`]); else if (gratis < 3) r.push(['aptidoes', 'Pelo menos 3 das suas aptidões precisam estar entre as gratuitas.', 1]);
  if (f.ryos < 0) r.push(['itens', 'Você gastou mais Ryos do que tem.', 1]);
  return r;
}

let D, aj, raiz, sair, filtro = { q: '', so: 'todas', grupo: 'Arremesso', cla: '' }, salvou = true;
const faltam = k => { const p = k === 'aptidoes' ? [Math.min(R.pontosDe(D.ficha).apt, D.ficha.aptidoes.length), R.pontosDe(D.ficha).apt] : pontos(D.ficha)[k]; if (!p || (k === 'combate' && p[0] === p[1])) return ''; const s = p[1] - p[0]; return s > 0 ? `<i>${s}</i>` : s < 0 ? `<i class="passou">${s}</i>` : '<i class="feito">ok</i>'; };
const conta = k => { const [a, b] = pontos(D.ficha)[k], s = b - a; return `<p class="cr-conta ${s < 0 ? 'no' : ''}"><strong>${Math.abs(s)}</strong> ${s < 0 ? 'a mais do que pode' : s === 1 ? 'ponto para gastar' : 'pontos para gastar'}<small>${a} de ${b} usados</small></p>`; };
const q = (id, t) => `<button type="button" class="cr-q" data-aj="${esc(id)}">${t}</button>`;
const passo = (p, v, menos, mais, nome) => `<span class="cr-n"><button type="button" data-cr="n" data-p="${p}" data-d="-1" ${menos ? '' : 'disabled'} aria-label="Menos ${esc(nome)}">−</button><output>${v}</output><button type="button" data-cr="n" data-p="${p}" data-d="1" ${mais ? '' : 'disabled'} aria-label="Mais ${esc(nome)}">+</button></span>`;
const texto = (p, rot, aju, cls = '') => `<label class="cp ${cls}" data-aj="${aju}"><span>${rot}</span><input data-c="${p}" value="${esc(R.ler(D.ficha, p))}" maxlength="80"></label>`;
const precisa = (pre, f) => { if (!pre) return ''; const c = conferir(pre, f); return `<small class="${c.falta.length ? 'no' : ''}">Precisa de ${esc(pre)}</small>`; };

const TELA = {
  conceito: f => {
    const c = claDaFicha(f), ls = filtro.cla === 'x' ? [] : CLAS.filter(x => !filtro.cla || x[3] === filtro.cla);
    return `<div class="cr-id"><button type="button" class="cr-foto" data-cr="foto">${D.img ? `<img src="${D.img}" alt="Foto do personagem">` : '<span>Escolher foto</span>'}</button><div class="campos">${texto('nome', 'Nome do personagem', 'nome', 'larga')}${texto('idade', 'Idade', 'nome')}${texto('vila', 'Vila', 'nome')}${texto('tendencia', 'Tendência', 'tendencia')}
    <label class="cp" data-aj="nc"><span>NC da mesa</span><input type="number" min="1" max="60" data-c="nc" value="${f.nc}"></label>${texto('nivel', 'Patente', 'nivel')}</div></div><p class="nota">Pergunte ao mestre o NC da mesa. Se ele não disse nada, deixe 4, que é Genin.</p>${textoRegras(f)}
    <h3>${q('cla', 'Clã ou hijutsu')}</h3><div class="cr-cla-atual">${c ? `<b>${esc(c[0])}</b> <button type="button" class="bt mini" data-cr="cla" data-n="">Tirar</button>` : `<label class="cp"><span>Escolha abaixo ou escreva um seu. Pode ficar sem.</span><input data-c="cla" maxlength="80" value="${esc(f.cla)}"></label>`}</div>
    <div class="fila cr-filtro">${[['', 'Todos'], ['cla', 'Clãs'], ['hijutsu', 'Hijutsus']].map(([k, n]) => `<button type="button" class="bt mini ${filtro.cla === k ? 'ativo' : ''}" data-cr="fcla" data-n="${k}">${n}</button>`).join('')}</div>
    <div class="cr-clas">${ls.map(x => `<button type="button" data-cr="cla" data-n="${esc(x[0])}" data-aj="cla:${esc(x[0])}" aria-pressed="${c === x}"><b>${esc(x[0])}</b><small>${esc(x[4])}</small></button>`).join('')}</div>
    <h3>${q('historia', 'História e personalidade')}</h3><textarea data-c="historia" rows="5" aria-label="História e personalidade" data-aj="historia">${esc(f.historia)}</textarea>`;
  },
  atributos: f => {
    const lim = R.pontosDe(f), d = { for: `Combate Corporal ${R.hc(f, 'cc')}`, des: `Combate à Distância ${R.hc(f, 'cd')}`, agi: `Esquiva ${R.hc(f, 'esq')}, anda ${R.deslocamento(f)} m`, per: `Ler Movimento ${R.hc(f, 'lm')}`, int: 'Perícias e ilusões', vig: `Vitalidade ${R.maxEn(f, 'vit')}, Stamina ${R.maxEn(f, 'sta')}`, esp: `Chakra ${R.maxEn(f, 'cha')}` };
    return `${conta('atributos')}<p class="nota">Cada atributo vai até ${lim.latr}${lim.min ? ` e precisa de pelo menos ${lim.min}` : ''}.</p><div class="cr-l">${Object.entries(R.ATR).map(([k, n]) => `<div class="cr-li" data-aj="atr.${k}">${q('atr.' + k, n)}<small>${d[k]}</small>${passo('atr.' + k, f.atr[k], f.atr[k] > 0, f.atr[k] < lim.latr, n)}</div>`).join('')}</div>`;
  },
  combate: f => {
    const tirou = Object.values(f.hcBase).reduce((a, v) => a + Math.max(0, 3 - v), 0), soma = Object.values(f.hcBase).reduce((a, b) => a + b, 0), at = { cc: f.acuidade ? 'des' : 'for', cd: 'des', esq: 'agi', lm: 'per' };
    return `<p class="cr-conta"><strong>${12 - soma}</strong> ${soma === 12 ? 'para colocar' : 'ainda sem lugar'}<small>${tirou} de 2 movidos</small></p><p class="nota">Tire de uma habilidade para pôr em outra. É opcional.</p>
    <div class="cr-l">${Object.entries(R.HC).map(([k, n]) => `<div class="cr-li" data-aj="hc.${k}">${q('hc.' + k, n)}<small>Base ${f.hcBase[k]} + ${R.ATR[at[k]]} ${f.atr[at[k]]}${f.hcBonus[k] ? ` + ${f.hcBonus[k]} de aptidão` : ''} = <b>${R.hc(f, k)}</b></small>${passo('hcBase.' + k, f.hcBase[k], f.hcBase[k] > 3 || (f.hcBase[k] > 0 && tirou < 2), soma < 12, n)}</div>`).join('')}</div>`;
  },
  pericias: f => { const lim = R.pontosDe(f).limite, sobra = pontos(f).pericias; return `${conta('pericias')}<p class="nota">Até ${lim} em cada uma. O nível já soma metade do atributo.</p><div class="cr-l">${Object.entries(R.PER).map(([k, [n, a, t]]) => `<div class="cr-li" data-aj="per.${k}">${q('per.' + k, n)}<small>${R.ATR[a]}${t ? ', exige treino' : ''}. ${R.treinado(f, k) ? `Nível <b>${R.pericia(f, k)}</b>` : 'Ainda não usa'}</small>${passo(`per.${k}.pts`, f.per[k].pts, f.per[k].pts > 0, f.per[k].pts < lim && sobra[0] < sobra[1], n)}</div>`).join('')}</div>`; },
  poderes: f => {
    const lim = R.pontosDe(f).limite, p = pontos(f).poderes, sobra = p[1] - p[0], c = claDaFicha(f), tem = n => f.poderes.some(x => x.nome === n), ops = opcoesDe(c).filter(([, o]) => o[1] === 'pod');
    const cartao = o => {
      const nome = o.nome.split(':')[0].trim(), b = PODERES[nome], k = opcoesDe(c).find(x => x[1][0] === o.nome), id = b ? 'pod:' + nome : k ? `opc:${k[0][0]}|${k[1][0]}` : 'poderes', ef = D.ef[o.id] || {};
      return `<section class="cr-pod" data-aj="${esc(id)}"><div class="cr-li">${q(id, esc(o.nome))}${precisa(b ? b[2] : k?.[1][3], f) || '<small></small>'}${passo(`poderes.${o.id}.nivel`, o.nivel, o.nivel > 1, o.nivel < lim && sobra > 0, o.nome)}</div>
      ${b?.[5] ? Array.from({ length: o.nivel }, (_, i) => i + 1).map(n => `<label class="cr-ef"><span>Efeito do nível ${n}</span><select data-cr-ef="${o.id}" data-n="${n}"><option value="">Escolha</option>${b[3].map(efeito).filter(e => e && e[1] <= n).map(e => `<option ${ef[n] === e[0] ? 'selected' : ''} value="${esc(e[0])}">${esc(e[0])} (nível ${e[1]})</option>`).join('')}</select>${ef[n] ? q('ef:' + ef[n], 'Ver efeito') : ''}</label>`).join('') : ''}
      <label class="cp"><span>Suas anotações do poder</span><textarea data-c="poderes.${o.id}.desc" rows="2">${esc(o.desc)}</textarea></label><button type="button" class="bt mini fantasma" data-cr="tira" data-l="poderes" data-id="${o.id}">Tirar ${esc(o.nome)}</button></section>`;
    };
    const add = (n, id, res, pre) => `<div class="cr-op" data-aj="${esc(id)}">${q(id, esc(n))}<small>${esc(res)}</small>${precisa(pre, f)}<button type="button" class="bt mini" data-cr="poder" data-n="${esc(n)}" ${tem(n) || sobra < 1 || lim < 1 ? 'disabled' : ''}>${tem(n) ? 'Escolhido' : 'Escolher'}</button></div>`;
    return `${conta('poderes')}<p class="nota">Nível máximo ${lim}. Estes pontos também compram aptidões extras, 2 pontos cada. Não é obrigatório ter um poder.</p>${f.poderes.map(cartao).join('')}
    ${ops.length ? `<h3>De ${esc(c[0])}</h3><div class="cr-ops">${ops.map(([k, o]) => add(o[0], `opc:${k[0]}|${o[0]}`, o[4].length > 120 ? o[4].slice(0, 117).replace(/\s\S*$/, '') + '…' : o[4], o[3])).join('')}</div>` : ''}<h3>Para qualquer um</h3><div class="cr-ops">${Object.entries(PODERES).map(([n, x]) => add(n, 'pod:' + n, x[1], x[2])).join('')}</div>
    <div class="fila"><button type="button" class="bt" data-cr="poder" data-n="Novo poder" ${sobra < 1 ? 'disabled' : ''}>Criar outro poder</button>${q('jutsus', 'Jutsus que todo ninja já sabe')}</div>`;
  },
  aptidoes: f => {
    const p = pontos(f).poderes, sobra = p[1] - p[0], n = f.aptidoes.length, ap = R.pontosDe(f).apt, pode = n < ap || sobra >= 2, c = claDaFicha(f), tem = x => f.aptidoes.some(a => semDetalhe(a.nome) === x || a.nome === x), cheio = x => tem(x) && !VARIAS[x];
    return `<p class="cr-conta"><strong>${Math.max(0, ap - n)}</strong> ${ap - n === 1 ? 'aptidão grátis' : 'aptidões grátis'} para escolher<small>${n > ap ? `${n - ap} compradas com ponto de poder. ` : ''}${sobra} ${sobra === 1 ? 'ponto' : 'pontos'} de poder livres</small></p>
    ${f.aptidoes.map(a => { const b = semDetalhe(a.nome), o = opcoesDe(c).find(x => x[1][0] === a.nome), id = o ? `opc:${o[0][0]}|${o[1][0]}` : 'apt:' + b, v = !o && VARIAS[b], d = a.nome.slice(b.length).replace(/^\s*\(|\)$/g, ''), per = v === 1 ? Object.values(R.PER).map(x => x[0]) : typeof v === 'object' ? Object.values(v) : null;
      return `<div class="cr-tem" data-aj="${esc(id)}">${tema(id) ? q(id, esc(a.nome)) : `<input data-c="aptidoes.${a.id}.nome" aria-label="Nome da aptidão" value="${esc(a.nome)}">`}${v ? `<label class="cp"><span>${typeof v === 'string' ? v : v === 1 ? 'Qual perícia?' : 'Qual atributo?'}</span>${per ? `<select data-cr-det="${a.id}"><option value="">Escolha</option>${per.map(x => `<option ${x === d ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>` : `<input data-cr-det="${a.id}" maxlength="40" value="${esc(d)}">`}</label>` : ''}<button type="button" class="bt mini fantasma" data-cr="tira" data-l="aptidoes" data-id="${a.id}" aria-label="Tirar ${esc(a.nome)}">Tirar</button></div>`; }).join('')}
    <div class="cr-busca"><label class="cp"><span>Procurar aptidão</span><input type="search" id="cr-q" value="${esc(filtro.q)}" autocomplete="off"></label><label class="cp"><span>Mostrar</span><select id="cr-so"><option value="todas">Todas</option><option value="posso" ${filtro.so === 'posso' ? 'selected' : ''}>Só as que já posso ter</option><option value="gratis" ${filtro.so === 'gratis' ? 'selected' : ''}>Só as gratuitas</option></select></label></div><div id="cr-lista">${listaApt(f, pode, cheio)}</div>
    <button type="button" class="bt" data-cr="apt" data-n="Nova aptidão" ${pode ? '' : 'disabled'}>Escrever outra aptidão</button>`;
  },
  itens: f => {
    const g = filtro.grupo;
    return `<p class="cr-conta ${f.ryos < 0 ? 'no' : ''}"><strong>${f.ryos}</strong> Ryos<small>Você começa com ${f.extra.ryos}</small></p><label class="ck"><input type="checkbox" id="cr-vila" ${D.vila ? 'checked' : ''}><span>A vila dá kunais, shurikens, senbons, tarjas e bombas de fumaça</span></label>
    <h3>O que você leva</h3>${f.itens.length ? f.itens.map(i => `<div class="cr-tem"><span class="ic">${esc(i.icone || '⚔️')}</span><span><b>${esc(i.nome)}</b>${i.qtd > 1 ? ` (${i.qtd})` : ''}<small>${esc(R.resumoItem(i, f) || i.desc)}</small></span><button type="button" class="bt mini fantasma" data-cr="devolve" data-id="${i.id}" aria-label="Devolver ${esc(i.nome)}">Devolver</button></div>`).join('') : '<p class="vazio">Nada ainda. Kunais e shurikens são um bom começo.</p>'}
    <h3>Loja</h3><div class="paginas">${Object.keys(PAG).map(k => `<button type="button" data-cr="grupo" data-n="${k}" aria-pressed="${k === g}">${k}</button>`).join('')}</div><div class="cr-ops">${Object.entries(LOJA).filter(([, x]) => x[0] === g).map(([n, x]) => { const pr = preco(x); return `<div class="cr-op">${`<b>${esc(n)}${x[2] > 1 ? ` (${x[2]})` : ''}</b>`}<small>${x[4].cat === 'arma' ? `Dano ${x[4].dano}${x[4].alcance ? `, alcance ${x[4].alcance}` : ''}. ` : ''}${esc(x[5])}</small><button type="button" class="bt mini" data-cr="compra" data-n="${esc(n)}" ${pr > f.ryos ? 'disabled' : ''}>${pr ? `Comprar por ${pr}` : 'Pegar de graça'}</button></div>`; }).join('')}</div>
    <div class="fila">${q('tabelaArmas', 'Tabela de armas')}${q('armas', 'Quem pode usar cada arma')}${q('armaduras', 'Armaduras')}${q('tabelaItens', 'Outros itens')}</div>`;
  },
  social: f => { const p = pontos(f).social, lim = Math.max(2, R.pontosDe(f).limite); return `${conta('social')}<div class="cr-l">${[['car', 'Carisma'], ['man', 'Manipulação']].map(([k, n]) => `<div class="cr-li" data-aj="soc.${k}">${q('soc.' + k, n)}<small>${k === 'car' ? 'Atuar e barganhar' : 'Blefar, intimidar e convencer'}</small>${passo('soc.' + k, f.soc[k], f.soc[k] > 0, f.soc[k] < lim && p[0] < p[1], n)}</div>`).join('')}</div><h3>${q('testesSociais', 'Seus testes sociais')}</h3><div class="cr-res">${Object.entries(R.SOC).map(([k, [n]]) => `<span>${n} <b>${R.social(f, k)}</b></span>`).join('')}</div>`; },
  revisao: f => {
    const r = revisar(D), g = r.filter(x => x[2]), l = r.filter(x => !x[2]), li = x => `<li><span>${esc(x[1])}</span><button type="button" class="bt mini" data-cr="ir" data-n="${x[0]}">Ir para ${PASSOS[x[0]]}</button></li>`;
    return `<div class="cr-fim">${D.img ? `<img src="${D.img}" alt="">` : ''}<div><h2>${esc(f.nome || 'Sem nome')}</h2><p>${esc([f.nivel, `NC ${f.nc}`, f.cla, f.vila].filter(Boolean).join(', '))}</p><p class="cr-res">${Object.entries(R.EN).map(([k, n]) => `<span>${n} <b>${f.en[k].max}</b></span>`).join('')}${Object.entries(R.HC).map(([k, n]) => `<span>${n} <b>${R.hc(f, k)}</b></span>`).join('')}</p></div></div>
    ${g.length ? `<h3>Fora das regras</h3><ul class="cr-av">${g.map(li).join('')}</ul>` : ''}${l.length ? `<h3>Ainda dá para completar</h3><ul class="cr-av">${l.map(li).join('')}</ul>` : ''}${r.length ? '<p class="nota">Nada disso impede você de entrar. O mestre vê a ficha e pode ajustar com você.</p>' : '<p class="ok">Tudo certo com as regras do livro.</p>'}
    ${f.ataques.length + f.itens.length ? `<h3>Ataques prontos</h3><ul class="cr-atq">${R.ataquesDe(f).map(a => `<li><b>${esc(a.nome)}</b> <span>acerto ${R.precAtaque(f, a)}, dano ${R.danoBase(f, a)}${a.cha ? `, gasta ${a.cha} de chakra` : ''}</span></li>`).join('')}</ul>` : ''}
    <div class="fila"><button type="button" class="bt forte" data-cr="sair">Pronto, ir para a mesa</button><button type="button" class="bt" data-cr="baixar">Baixar ficha em .json</button><button type="button" class="bt perigo" data-cr="zerar">Começar do zero</button></div>`;
  },
};
const preco = x => D.vila && x[3] ? 0 : x[1] * x[2];
function listaApt(f, pode, cheio) {
  const n = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), b = n(filtro.q), c = claDaFicha(f);
  const tudo = [...opcoesDe(c).filter(([, o]) => o[1] === 'apt').map(([k, o]) => ({ n: o[0], g: `De ${k[0]}`, id: `opc:${k[0]}|${o[0]}`, pre: o[3], x: o[4], livre: 1 })), ...APT.map(a => ({ n: a[0], g: a[1] === 'Técnica' ? 'De técnica' : a[1] === 'Manobra' ? 'Manobras' : a[1] === 'Geral' ? 'Gerais' : a[1], id: 'apt:' + a[0], pre: a[4], x: a[5], livre: a[6] }))];
  const l = tudo.filter(o => (!b || n(`${o.n} ${o.x}`).includes(b)) && (filtro.so !== 'gratis' || o.livre) && (filtro.so !== 'posso' || !conferir(o.pre, f).falta.length)), gs = [...new Set(l.map(o => o.g))];
  return gs.length ? gs.map(g => `<h3>${esc(g)}</h3><div class="cr-ops">${l.filter(o => o.g === g).map(o => { const falta = conferir(o.pre, f).falta.length; return `<div class="cr-op" data-aj="${esc(o.id)}">${q(o.id, esc(o.n))}<small>${esc(o.x.length > 110 ? o.x.slice(0, 107).replace(/\s\S*$/, '') + '…' : o.x)}</small>${precisa(o.pre, f)}<button type="button" class="bt mini" data-cr="apt" data-n="${esc(o.n)}" ${cheio(o.n) || !pode ? 'disabled' : ''}>${cheio(o.n) ? 'Escolhida' : falta ? 'Pegar mesmo assim' : f.aptidoes.length >= R.pontosDe(f).apt ? 'Comprar por 2' : o.livre ? 'Pegar grátis' : 'Pegar'}</button></div>`; }).join('')}</div>`).join('') : '<p class="vazio">Nenhuma aptidão com esse filtro.</p>';
}

const $ = s => raiz.querySelector(s);
function salvar() { D.quando = Date.now(); salvou = guardarRascunho(D); const e = $('#cr-salvo'); if (e) { e.textContent = salvou ? 'Salva neste navegador' : 'Não consegui salvar. Baixe o .json para não perder.'; e.className = 'sub' + (salvou ? '' : ' no'); } }
function nav() { $('#cr-nav').innerHTML = Object.entries(PASSOS).map(([k, n]) => `<button type="button" data-cr="ir" data-n="${k}" ${k === D.passo ? 'aria-current="step"' : ''}>${n}${faltam(k)}</button>`).join(''); }
function desenhar(topo) {
  const m = $('#cr-meio'), y = m.scrollTop, at = document.activeElement, foco = m.contains(at) && at.dataset ? ['data-cr', 'data-p', 'data-d', 'data-n', 'data-c', 'data-id', 'data-cr-ef', 'data-cr-det'].map(k => at.hasAttribute(k) ? `[${k}="${CSS.escape(at.getAttribute(k))}"]` : '').join('') : '';
  const i = Object.keys(PASSOS).indexOf(D.passo), ks = Object.keys(PASSOS);
  m.innerHTML = `<h2>${PASSOS[D.passo]}</h2>${TELA[D.passo](D.ficha)}<div class="cr-pe">${i ? `<button type="button" class="bt" data-cr="ir" data-n="${ks[i - 1]}">Voltar para ${PASSOS[ks[i - 1]]}</button>` : '<span></span>'}${ks[i + 1] ? `<button type="button" class="bt forte" data-cr="ir" data-n="${ks[i + 1]}">Continuar para ${PASSOS[ks[i + 1]]}</button>` : ''}</div>`;
  nav(); $('#cr-tit').textContent = D.ficha.nome || 'Nova ficha'; m.scrollTop = topo ? 0 : y; if (foco && !topo) m.querySelector(foco)?.focus({ preventScroll: true });
}
const mudou = () => { acertar(D); salvar(); desenhar(); aj.desenhar(); };
const ACAO = {
  ir: b => { D.passo = b.dataset.n; salvar(); desenhar(true); aj.mostrar(TEMA[D.passo]); aj.zerar(); titulo(); },
  n: b => { const v = R.ler(D.ficha, b.dataset.p); R.gravar(D.ficha, b.dataset.p, v + +b.dataset.d); mudou(); },
  fcla: b => { filtro.cla = b.dataset.n; desenhar(); }, grupo: b => { filtro.grupo = b.dataset.n; desenhar(); },
  cla: b => { const novo = b.dataset.n === D.ficha.cla ? '' : b.dataset.n, ant = opcoesDe(claDaFicha(D.ficha)).map(x => x[1][0]), agora = opcoesDe(cla(novo)).map(x => x[1][0]), sai = x => ant.includes(x.nome) && !agora.includes(x.nome); D.ficha.cla = novo; D.ficha.aptidoes = D.ficha.aptidoes.filter(x => !sai(x)); D.ficha.poderes = D.ficha.poderes.filter(x => !sai(x)); mudou(); },
  poder: b => { D.ficha.poderes.push(R.NOVO.poderes({ nome: b.dataset.n, nivel: 1 })); mudou(); }, apt: b => { const n = b.dataset.n, t = apt(n), o = opcoesDe(claDaFicha(D.ficha)).find(x => x[1][0] === n && x[1][1] === 'apt'); D.ficha.aptidoes.push(R.NOVO.aptidoes({ nome: n, desc: b.closest('[data-aj^="opc:"]') && o ? o[1][4] : t ? t[5] : '' })); mudou(); },
  tira: b => { const l = b.dataset.l; D.ficha[l] = D.ficha[l].filter(x => x.id !== b.dataset.id); if (l === 'poderes') delete D.ef[b.dataset.id]; mudou(); },
  compra: b => { const n = b.dataset.n, x = LOJA[n], pr = preco(x), ja = D.ficha.itens.find(i => i.nome === n); if (ja && x[4].cat !== 'armadura') ja.qtd += x[2]; else D.ficha.itens.push(R.NOVO.itens({ icone: x[4].cat === 'arma' ? '⚔️' : '📦', cat: 'outro', letal: true, ...x[4], nome: n, qtd: x[2], desc: x[5], equipado: x[4].cat === 'arma' || x[4].cat === 'armadura' })); D.pago ||= {}; (D.pago[n] ||= []).push(pr); D.ficha.ryos -= pr; mudou(); },
  devolve: b => { const i = D.ficha.itens.find(x => x.id === b.dataset.id), x = LOJA[i.nome], q = x?.[2] || i.qtd; D.ficha.ryos += D.pago?.[i.nome]?.pop() ?? 0; i.qtd -= q; if (i.qtd <= 0) D.ficha.itens = D.ficha.itens.filter(x => x !== i); mudou(); },
  foto: () => $('#cr-arq-foto').click(), abrir: () => $('#cr-arq').click(), sair: () => fechar(), baixar: () => baixar(`ficha-${(D.ficha.nome || 'shinobi').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')}.json`, { tipo: 'mesa-shinobi-ficha', ...D, usada: {} }),
  zerar: b => { if (!b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = 'Apagar tudo mesmo?'; return; } D = aplicarRegras(novoRascunho(), lerRegras(location.search)); mudou(); desenhar(true); },
  ajuda: () => { const a = $('#cr-ajuda'), v = a.classList.toggle('aberta'); $('#cr-aj-bt').setAttribute('aria-expanded', v); titulo(); },
};
function titulo() { const a = $('#cr-ajuda').classList.contains('aberta'); $('#cr-aj-bt').textContent = a ? 'Fechar ajuda' : `Ajuda: ${aj.atual().t}`; }
function fechar() { salvar(); raiz.hidden = true; raiz.innerHTML = ''; sair(); }

/** Abre o criador na tela inteira. `aoSair` volta para a entrada. */
export function abrirCriador(el, aoSair) {
  raiz = el; sair = aoSair; D = aplicarRegras(lerRascunho() || novoRascunho(), lerRegras(location.search)); raiz.hidden = false;
  raiz.innerHTML = `<header><button type="button" class="bt" data-cr="sair">Voltar para a entrada</button><b id="cr-tit" class="titulo"></b><span id="cr-salvo" class="sub">Salva neste navegador</span><span class="vao"></span><button type="button" class="bt" data-cr="abrir">Abrir ficha .json</button><button type="button" class="bt" data-cr="baixar">Baixar .json</button></header>
  <nav id="cr-nav" aria-label="Passos da ficha"></nav><div id="cr-meio"></div><aside id="cr-ajuda" aria-label="Ajuda do livro"></aside><button type="button" id="cr-aj-bt" class="bt forte" data-cr="ajuda" aria-expanded="false"></button><input type="file" id="cr-arq-foto" accept="image/*" hidden><input type="file" id="cr-arq" accept=".json,application/json" hidden>`;
  aj = painelAjuda($('#cr-ajuda'), () => D.ficha); aj.mostrar(TEMA[D.passo]); aj.zerar(); aj.desenhar(); titulo(); desenhar(true);
  if (raiz.dataset.pronto) return; raiz.dataset.pronto = 1;
  const mostra = e => { const t = e.target.closest('[data-aj]'); if (t && raiz.contains(t) && (e.type === 'click' || e.target.matches('input,select,textarea'))) { aj.mostrar(t.dataset.aj); if (e.target.closest('.cr-q') && e.type === 'click' && matchMedia('(max-width:1000px)').matches && !$('#cr-ajuda').classList.contains('aberta')) ACAO.ajuda(); titulo(); } };
  raiz.addEventListener('focusin', mostra);
  raiz.addEventListener('click', e => { if (!e.target.closest('[data-cr=n],[data-cr=tira]') || e.target.closest('[data-aj]')) mostra(e); const b = e.target.closest('[data-cr]'); if (b && !b.disabled) ACAO[b.dataset.cr]?.(b); });
  raiz.addEventListener('input', e => {
    const i = e.target, p = i.dataset.c; if (i.id === 'cr-q') { filtro.q = i.value; return lista(); } if (!p) return;
    if (p === 'nc') { const v = Math.round(+i.value); if (!(v >= 1 && v <= 60)) return; D.ficha.nc = v; D.ficha.nivel = R.nivelPorNC(v); const n = $('[data-c=nivel]'); if (n) n.value = D.ficha.nivel; } else R.gravar(D.ficha, p, i.value);
    acertar(D); salvar(); nav(); if (p === 'nome') $('#cr-tit').textContent = i.value || 'Nova ficha';
  });
  raiz.addEventListener('change', async e => {
    const i = e.target, f = D.ficha;
    if (i.id === 'cr-so') { filtro.so = i.value; lista(); } if (i.id === 'cr-vila') { D.vila = i.checked; mudou(); }
    if (i.dataset.crEf) { const m = D.ef[i.dataset.crEf] ||= {}; if (i.value) m[i.dataset.n] = i.value; else delete m[i.dataset.n]; mudou(); if (i.value) { aj.mostrar('ef:' + i.value); titulo(); } }
    if (i.dataset.crDet) { const a = f.aptidoes.find(x => x.id === i.dataset.crDet), b = semDetalhe(a.nome), v = i.value.replace(/[()]/g, '').trim(); a.nome = v ? `${b} (${v})` : b; mudou(); }
    if (i.type !== 'file' || !i.files[0]) return; const arq = i.files[0]; i.value = '';
    const erro = t => { const s = $('#cr-salvo'); s.textContent = t; s.className = 'sub no'; };
    if (i.id === 'cr-arq-foto') { try { D.img = (await lerImagem(arq, 512, .84, 1.5e6)).data; mudou(); } catch (e) { erro(e?.amigo || 'Não consegui abrir essa imagem. Tente um JPG, PNG ou GIF.'); } }
    else try { const d = JSON.parse(await arq.text()); if (d.tipo !== 'mesa-shinobi-ficha' || !d.ficha) throw 0; const ant = local.ler('rascunho'); local.gravar('rascunho', { ...d, usada: {} }); const n = lerRascunho(); if (!n) { local.gravar('rascunho', ant); throw 0; } D = n; mudou(); desenhar(true); } catch { erro('Esse arquivo não é uma ficha feita aqui.'); }
  });
}
function lista() { const f = D.ficha, p = pontos(f).poderes, tem = x => f.aptidoes.some(a => semDetalhe(a.nome) === x || a.nome === x); $('#cr-lista').innerHTML = listaApt(f, f.aptidoes.length < R.pontosDe(f).apt || p[1] - p[0] >= 2, x => tem(x) && !VARIAS[x]); }
