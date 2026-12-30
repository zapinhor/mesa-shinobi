// Gerador de NPCs seguindo a tabela de evolução do livro (p. 31) e as regras de capanga (p. 281).
import { normalizar, pontosNC, nivelPorNC, rolar, uid, ATR, PER } from './regras.js';
const um = l => l[rolar(l.length) - 1];
const NOMES = ['Akio', 'Botan', 'Chiyoko', 'Daigo', 'Emi', 'Fumio', 'Genzo', 'Haruka', 'Isao', 'Junko', 'Kanta', 'Mayu', 'Masaru', 'Natsuo', 'Oto', 'Ryota', 'Satsuki', 'Shizue', 'Taiga', 'Tomoe', 'Umeko', 'Yasuo', 'Yori', 'Kohei', 'Nobu', 'Ritsu', 'Suzu', 'Tetsuya', 'Azami', 'Goro'];
const SOBRE = ['Kurosawa', 'Arakawa', 'Minase', 'Tachibana', 'Hayami', 'Onizuka', 'Shirogane', 'Mizuhara', 'Kagami', 'Asagiri', 'Fujimori', 'Tokugetsu', 'Iwamoto', 'Nagisa', 'Higurashi', 'Kitsuragi', 'Amano', 'Yukimura', 'Sakamaki', 'Tsukishiro'];
const VILAS = ['Konoha', 'Suna', 'Kiri', 'Kumo', 'Iwa', 'Nukenin', 'Ame', 'Taki', 'Kusa'];
const ELEM = { Katon: ['Chamas em Leque', 'Esfera Incandescente'], Suiton: ['Lança de Água', 'Onda Cortante'], Raiton: ['Agulha de Raio', 'Descarga em Linha'], Doton: ['Disparo de Pedra', 'Punho da Terra'], Fuuton: ['Lâmina de Ar', 'Rajada Perfurante'] };
const TRACOS = ['fala pouco e observa as mãos dos outros', 'ri quando está em desvantagem', 'nunca ataca primeiro', 'cobra uma dívida antiga', 'protege alguém do próprio grupo', 'tem medo de fogo', 'coleciona bandanas de quem venceu', 'recua assim que o plano falha', 'quer ser reconhecido pela vila', 'segue ordens sem perguntar por quê'];
export const ESTILOS = { taijutsu: 'Taijutsu', ninjutsu: 'Ninjutsu', armas: 'Armas e arremesso', genjutsu: 'Genjutsu' };
export const PAPEIS = { comum: 'Ninja comum', capanga: 'Capanga', chefe: 'Chefe' };

export const DISTRIB = { focada: 'Focada no estilo', equilibrada: 'Equilibrada', caotica: 'Totalmente aleatória' };
export const VIDAS = { formula: 'Fórmula do livro', metade: 'Metade', dobro: 'Dobro', valor: 'Valor que eu escolher' };
export const ELEMENTOS = Object.keys(ELEM);
const APT = [['Ataque em Movimento', 'Move antes e depois de atacar'], ['Diligente', 'Melhora e repete testes de iniciativa'], ['Trabalho Duro', 'Bônus genéricos em combate'], ['Saque Rápido', 'Saca e guarda armas com ação livre'], ['De Pé', 'Levanta como reação ou ação livre'], ['Rolamento', 'Reduz mais o dano de queda'], ['Lutar às Cegas', 'Luta melhor no escuro e contra camuflagem'], ['Perícia Inata', 'Pode repetir testes de uma perícia'], ['Resistência Maior', 'Pode repetir testes de resistência'], ['Mobilidade', 'Esquiva melhor de ataques oportunos'], ['Velocista', 'Aumenta o deslocamento'], ['Duro de Matar', 'Resiste ao golpe que zeraria a Vitalidade'], ['Oportunista', 'Faz mais ataques oportunos'], ['Sensor', 'Rastreia criaturas pelo chakra'], ['Lutador', 'Manobras desarmadas sem penalidade']];
const TEND = ['Leal e Neutro', 'Neutro', 'Caótico e Neutro', 'Leal e Maligno', 'Neutro e Maligno', 'Caótico e Maligno', 'Neutro e Bondoso'];
const TRALHA = [['Bomba de fumaça', '💨'], ['Corda', '🪢'], ['Tarja explosiva', '🏷️'], ['Mapa rasgado', '🗺️'], ['Bilhete cifrado', '📜'], ['Ração de viagem', '🍙'], ['Chave sem dono', '🗝️'], ['Rádio de ouvido', '🎧']];
const embaralhar = l => { l = [...l]; for (let i = l.length; i > 1;) { const j = rolar(i) - 1; i--; [l[i], l[j]] = [l[j], l[i]]; } return l; };

/** livro: capanga pela p. 281 (1 de vida, sem crítico). fixos: atributos escolhidos à mão; o resto é sorteado. */
export function gerarNPC({ nc = 4, estilo = 'aleatorio', papel = 'comum', nome = '', dist = 'focada', vida = 'formula', vidaN = 0, elem = '', fixos = {}, livro = false } = {}) {
  nc = Math.min(20, Math.max(4, nc | 0));
  if (!Object.hasOwn(ESTILOS, estilo)) estilo = um(Object.keys(ESTILOS)); if (!Object.hasOwn(DISTRIB, dist)) dist = 'focada'; if (!ELEMENTOS.includes(elem)) elem = um(ELEMENTOS);
  const pt = pontosNC(nc), lim = pt.limite, fator = papel === 'capanga' ? .75 : 1;
  const f = { tipo: 'npc', nome: nome || `${um(NOMES)} ${um(SOBRE)}`, nc, nivel: papel === 'capanga' ? 'Capanga' : nivelPorNC(nc), vila: um(VILAS), idade: String(12 + nc + rolar(20)), tendencia: um(TEND), perAtr: false, defesa: 'auto', ryos: rolar(8) * nc * 5, atr: {}, hcBase: { cc: 3, cd: 3, esq: 3, lm: 3 }, hcBonus: {}, en: {}, per: {}, soc: { car: 0, man: 0 }, ataques: [], poderes: [], aptidoes: [], itens: [] };
  const atq = (nome, hab, base, dano, x = {}) => f.ataques.push({ id: uid(), nome, hab, base, dano, crit: 15, letal: true, ...x });
  if (papel === 'capanga' && livro) {
    f.capanga = true; f.perAtr = true; for (const k of ['for', 'des', 'agi', 'per']) f.atr[k] = nc; // 3 + NC em ataque e defesa
    f.en = { vit: { auto: false, max: 1, at: 1 } }; const dano = Math.max(lim, nc - 3);
    estilo === 'ninjutsu' || estilo === 'armas' ? atq('Arremesso', 'cd', 'nenhum', dano, { alcance: '15 m' }) : atq('Golpe', 'cc', 'nenhum', dano, { alcance: '1 m' });
    f.notasMestre = `Traço: ${um(TRACOS)}.`; return normalizar(f);
  }
  // ---------- atributos ----------
  const todos = Object.keys(ATR), presos = todos.filter(k => Number.isFinite(fixos[k])), livres = todos.filter(k => !presos.includes(k));
  const defesa = dist === 'caotica' ? um(['agi', 'per']) : estilo === 'taijutsu' || estilo === 'armas' || rolar(2) === 1 ? 'agi' : 'per';
  const fortes = { taijutsu: ['for', 'agi', 'vig'], ninjutsu: ['des', defesa, 'esp'], armas: ['des', 'agi', 'vig'], genjutsu: ['int', defesa, 'esp'] }[estilo].filter(k => livres.includes(k));
  let resta = Math.round(pt.atr * fator); for (const k of presos) { f.atr[k] = Math.min(60, Math.max(0, Math.round(fixos[k]))); resta -= f.atr[k]; }
  for (const k of embaralhar(livres)) { f.atr[k] = Math.min(pt.min, Math.max(0, resta)); resta -= f.atr[k]; }
  const chance = { focada: 8, equilibrada: 3, caotica: 0 }[dist], peso = Object.fromEntries(livres.map(k => [k, dist === 'caotica' ? rolar(8) : 1]));
  while (resta > 0) {
    let op = rolar(10) <= chance ? fortes.filter(k => f.atr[k] < nc) : livres.filter(k => f.atr[k] < nc); if (!op.length) op = livres.filter(k => f.atr[k] < nc); if (!op.length) break;
    if (dist === 'equilibrada') { const m = Math.min(...op.map(k => f.atr[k])); op = op.filter(k => f.atr[k] <= m + 1); }
    f.atr[um(op.flatMap(k => Array(peso[k]).fill(k)))]++; resta--;
  }
  // ---------- habilidades de combate: move até 2 pontos, como na criação normal ----------
  let hab = estilo === 'taijutsu' || estilo === 'armas' && rolar(2) === 1 ? 'cc' : 'cd'; const bom = defesa === 'agi' ? 'esq' : 'lm', ruim = bom === 'esq' ? 'lm' : 'esq';
  if (dist === 'caotica') for (let i = rolar(3) - 1; i > 0; i--) { const [a, b] = embaralhar(Object.keys(f.hcBase)); f.hcBase[a]--; f.hcBase[b]++; }
  else { f.hcBase[ruim] = 1; f.hcBase[hab]++; f.hcBase[bom]++; }
  // ---------- perícias e social ----------
  const ks = Object.keys(PER).filter(k => k !== 'veneficio'); for (const k of ks) f.per[k] = { pts: 0 };
  for (let p = Math.round(pt.per * fator); p > 0; p--) { const ab = ks.filter(k => f.per[k].pts < lim); if (!ab.length) break; const bons = ab.filter(k => fortes.includes(PER[k][1])); f.per[um(bons.length && rolar(10) <= chance ? bons : ab)].pts++; }
  for (let p = Math.max(2, 2 * pt.min); p > 0; p--) { const k = um(['car', 'man']); f.soc[f.soc[k] < lim ? k : k === 'car' ? 'man' : 'car']++; }
  // ---------- aptidões, poderes e ataques ----------
  let pod = Math.round(pt.pod * fator); const tem = new Set(), apt = (n, d, custo = 2) => { if (tem.has(n) || pod < custo) return false; pod -= custo; tem.add(n); f.aptidoes.push({ nome: n, desc: d }); return true; };
  apt(bom === 'esq' ? 'Reflexos' : 'Intuição', `+1 em ${bom === 'esq' ? 'Esquiva' : 'Ler Movimento'} (já somado)`, 0); f.hcBonus[bom] = 1;
  apt(estilo === 'ninjutsu' ? 'Maestria' : 'Especialista', '+1 de acerto nos ataques principais (já somado)', 0);
  const sorte = embaralhar(APT);
  if (estilo === 'armas') { f.acuidade = true; apt('Acuidade', 'Combate Corporal usa Destreza', 0); } else apt(...sorte.pop(), 0);
  if (estilo === 'taijutsu') {
    const forte = apt('Punho de Ferro', 'Dano desarmado letal (já somado)'), d = forte ? Math.min(4, 1 + Math.floor(nc / 5)) : 0; atq('Sequência de golpes', 'cc', 'for', d, { acerto: 1, alcance: '1 m', letal: forte });
    if (rolar(2) === 1 && apt('Ataque Poderoso', 'Menos precisão, mais dano')) atq('Golpe pesado', 'cc', 'for', d + 2, { acerto: -1, sta: 3, alcance: '1 m', letal: forte });
  }
  if (estilo === 'armas') {
    const [n, ic, dn] = um([['Ninja-tō', '⚔️', 3], ['Tantō', '🗡️', 2], ['Lança', '🔱', 3], ['Bastão', '🥢', 2]]); f.itens.push({ id: uid(), nome: n, icone: ic, cat: 'arma', equipado: true, hab: 'cc', base: 'for', dano: dn, acerto: 1, alcance: n === 'Lança' ? '2 m' : '1 m', letal: true, crit: 15 });
    atq('Kunais (3)', 'cd', 'des', 1, { acerto: 1, alcance: '15 m' });
  }
  if (pod > 0 && (estilo === 'ninjutsu' || (estilo === 'armas' || dist === 'caotica') && rolar(2) === 1)) {
    const nv = Math.min(lim, pod, estilo === 'ninjutsu' ? 99 : rolar(lim)), a = estilo === 'ninjutsu' ? 1 : 0, alc = `${10 + 2 * f.atr.esp} m`; pod -= nv;
    f.poderes.push({ nome: elem, nivel: nv, desc: 'Dano: metade do Espírito + nível usado. Custo: 1 de chakra por nível.' });
    atq(`${elem}: ${ELEM[elem][0]}`, 'cd', 'esp', nv, { acerto: a, cha: nv, tecnica: true, alcance: alc });
    if (nv >= 4) atq(`${elem}: ${ELEM[elem][1]} (área)`, 'cd', 'esp', nv - 1, { acerto: a, cha: nv - 1, tecnica: true, area: true, alcance: alc });
  }
  if (estilo === 'genjutsu' && pod > 0) { const nv = Math.min(lim, pod); pod -= nv; f.poderes.push({ nome: 'Magen', nivel: nv, desc: 'Ilusões não usam teste de acerto: o alvo resiste conforme o efeito escolhido no livro (p. 233).' }); }
  if (estilo !== 'armas') atq(...um([['Shurikens (3)', 'cd', 'des', 1, { alcance: '20 m' }], ['Senbon (3)', 'cd', 'des', 1, { alcance: '20 m' }], ['Kunais (3)', 'cd', 'des', 1, { alcance: '15 m' }]]));
  if (estilo === 'genjutsu' || estilo === 'ninjutsu') atq('Kunai na mão', 'cc', 'for', 1, { alcance: '1 m' });
  while (pod >= 2 && sorte.length && f.aptidoes.length < 10) apt(...sorte.pop());
  if (pod > 0) f.poderes.push({ nome: 'Pontos de poder livres', nivel: pod, desc: 'Gaste como quiser em poderes ou aptidões.' });
  for (const [n, ic] of embaralhar(TRALHA).slice(0, rolar(3))) f.itens.push({ id: uid(), nome: n, icone: ic, cat: 'outro', qtd: rolar(3) });
  // ---------- vida ----------
  f.chefe = papel === 'chefe'; f.podeBloquear = estilo !== 'genjutsu';
  const base = 10 + 3 * f.atr.vig + 5 * nc, v = vida === 'valor' && vidaN > 0 ? Math.min(9999, Math.round(vidaN)) : Math.max(1, Math.round(base * ({ metade: .5, dobro: 2 }[vida] || 1) * (f.chefe ? 1.5 : 1)));
  if (v !== base) f.en.vit = { auto: false, max: v, at: v };
  f.notasMestre = `Estilo: ${ESTILOS[estilo]}. Traço: ${um(TRACOS)}.${f.chefe && vida !== 'valor' ? ' Vitalidade 50% acima, por ser chefe.' : ''}`;
  return normalizar(f);
}
