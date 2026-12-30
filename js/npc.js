// Gerador de NPCs seguindo a tabela de evolução do livro (p. 31) e as regras de capanga (p. 281).
import { normalizar, pontosNC, nivelPorNC, rolar, uid } from './regras.js';
const um = l => l[rolar(l.length) - 1];
const NOMES = ['Akio', 'Botan', 'Chiyoko', 'Daigo', 'Emi', 'Fumio', 'Genzo', 'Haruka', 'Isao', 'Junko', 'Kanta', 'Mayu', 'Masaru', 'Natsuo', 'Oto', 'Ryota', 'Satsuki', 'Shizue', 'Taiga', 'Tomoe', 'Umeko', 'Yasuo', 'Yori', 'Kohei', 'Nobu', 'Ritsu', 'Suzu', 'Tetsuya', 'Azami', 'Goro'];
const SOBRE = ['Kurosawa', 'Arakawa', 'Minase', 'Tachibana', 'Hayami', 'Onizuka', 'Shirogane', 'Mizuhara', 'Kagami', 'Asagiri', 'Fujimori', 'Tokugetsu', 'Iwamoto', 'Nagisa', 'Higurashi', 'Kitsuragi', 'Amano', 'Yukimura', 'Sakamaki', 'Tsukishiro'];
const VILAS = ['Konoha', 'Suna', 'Kiri', 'Kumo', 'Iwa', 'Nukenin', 'Ame', 'Taki', 'Kusa'];
const ELEM = { Katon: ['Chamas em Leque', 'Esfera Incandescente'], Suiton: ['Lança de Água', 'Onda Cortante'], Raiton: ['Agulha de Raio', 'Descarga em Linha'], Doton: ['Disparo de Pedra', 'Punho da Terra'], Fuuton: ['Lâmina de Ar', 'Rajada Perfurante'] };
const TRACOS = ['fala pouco e observa as mãos dos outros', 'ri quando está em desvantagem', 'nunca ataca primeiro', 'cobra uma dívida antiga', 'protege alguém do próprio grupo', 'tem medo de fogo', 'coleciona bandanas de quem venceu', 'recua assim que o plano falha', 'quer ser reconhecido pela vila', 'segue ordens sem perguntar por quê'];
export const ESTILOS = { taijutsu: 'Taijutsu', ninjutsu: 'Ninjutsu', armas: 'Armas e arremesso', genjutsu: 'Genjutsu' };
export const PAPEIS = { comum: 'Ninja comum', capanga: 'Capanga', chefe: 'Chefe' };

export function gerarNPC({ nc = 4, estilo = 'aleatorio', papel = 'comum', nome = '' } = {}) {
  nc = Math.min(20, Math.max(4, nc | 0));
  if (!ESTILOS[estilo]) estilo = um(Object.keys(ESTILOS));
  const pt = pontosNC(nc), elem = um(Object.keys(ELEM)), lim = pt.limite;
  const f = { tipo: 'npc', nome: nome || `${um(NOMES)} ${um(SOBRE)}`, nc, nivel: nivelPorNC(nc), vila: um(VILAS), idade: String(12 + nc + rolar(8)), perAtr: true, defesa: 'auto', ryos: rolar(8) * nc * 5, atr: {}, hcBase: { cc: 3, cd: 3, esq: 3, lm: 3 }, hcBonus: {}, en: {}, ataques: [], poderes: [], aptidoes: [], itens: [] };
  const atq = (nome, hab, base, dano, x = {}) => f.ataques.push({ id: uid(), nome, hab, base, dano, crit: 15, letal: true, ...x });

  if (papel === 'capanga') {
    f.capanga = true;
    for (const k of ['for', 'des', 'agi', 'per']) f.atr[k] = nc; // 3 + NC em ataque e defesa
    f.en = { vit: { auto: false, max: 1, at: 1 } };
    const dano = Math.max(lim, nc - 3);
    estilo === 'ninjutsu' || estilo === 'armas' ? atq('Arremesso', 'cd', 'nenhum', dano, { alcance: '15 m' }) : atq('Golpe', 'cc', 'nenhum', dano, { alcance: '1 m' });
    f.notasMestre = `Traço: ${um(TRACOS)}.`;
    return normalizar(f);
  }
  const defesa = estilo === 'taijutsu' || estilo === 'armas' || rolar(2) === 1 ? 'agi' : 'per';
  const fortes = { taijutsu: ['for', 'agi', 'vig'], ninjutsu: ['des', defesa, 'esp'], armas: ['des', 'agi', 'vig'], genjutsu: ['int', defesa, 'esp'] }[estilo];
  const todos = ['for', 'des', 'agi', 'per', 'int', 'vig', 'esp'];
  let resta = pt.atr; for (const k of todos) { f.atr[k] = pt.min; resta -= pt.min; }
  while (resta > 0) {
    let op = (rolar(10) <= 8 ? fortes : todos).filter(k => f.atr[k] < nc);
    if (!op.length) op = todos.filter(k => f.atr[k] < nc);
    f.atr[um(op)]++; resta--;
  }
  const hab = estilo === 'taijutsu' || estilo === 'armas' && rolar(2) === 1 ? 'cc' : 'cd', bom = defesa === 'agi' ? 'esq' : 'lm', ruim = bom === 'esq' ? 'lm' : 'esq';
  f.hcBase[ruim] = 1; f.hcBase[hab]++; f.hcBase[bom]++;
  let pod = pt.pod; const apt = (n, d, custo = 2) => { if (pod >= custo || custo === 0) { pod -= custo; f.aptidoes.push({ nome: n, desc: d }); return true; } return false; };
  // três aptidões gratuitas
  apt(bom === 'esq' ? 'Reflexos' : 'Intuição', `+1 em ${bom === 'esq' ? 'Esquiva' : 'Ler Movimento'} (já somado)`, 0); f.hcBonus[bom] = 1;
  const esp = estilo === 'ninjutsu' ? 'Maestria' : 'Especialista'; apt(esp, '+1 de acerto nos ataques principais (já somado)', 0);
  if (estilo === 'armas') { f.acuidade = true; apt('Acuidade', 'Combate Corporal usa Destreza', 0); } else apt(papel === 'chefe' ? 'Duro de Matar' : 'Velocista', '', 0);

  if (estilo === 'taijutsu') {
    atq('Sequência de golpes', 'cc', 'for', Math.min(4, 1 + Math.floor(nc / 5)), { acerto: 1, alcance: '1 m' }); f.aptidoes.push({ nome: 'Punho de Ferro', desc: 'Dano desarmado letal (já somado)' }); pod -= 2;
    if (apt('Ataque Poderoso', 'Menos precisão, mais dano')) atq('Golpe pesado', 'cc', 'for', Math.min(4, 1 + Math.floor(nc / 5)) + 2, { acerto: -1, sta: 3, alcance: '1 m' });
  }
  if (estilo === 'armas') {
    atq('Ninja-tō', 'cc', 'for', 3, { acerto: 1, alcance: '1 m' }); atq('Kunais (3)', 'cd', 'des', 1, { acerto: 1, alcance: '15 m' });
    f.itens.push({ nome: 'Ninja-tō', qtd: 1 }, { nome: 'Kunai', qtd: 10 }); apt('Saque Rápido', '');
  }
  if (estilo === 'ninjutsu' || estilo === 'armas' && pod >= 4) {
    const nv = Math.min(lim, Math.max(1, pod)); pod -= nv;
    f.poderes.push({ nome: elem, nivel: nv, desc: 'Dano: metade do Espírito + nível usado. Custo: 1 de chakra por nível.' });
    atq(`${elem}: ${ELEM[elem][0]}`, 'cd', 'esp', nv, { acerto: estilo === 'ninjutsu' ? 1 : 0, cha: nv, tecnica: true, alcance: `${10 + 2 * f.atr.esp} m` });
    if (nv >= 4) atq(`${elem}: ${ELEM[elem][1]} (área)`, 'cd', 'esp', nv - 1, { acerto: estilo === 'ninjutsu' ? 1 : 0, cha: nv - 1, tecnica: true, area: true, alcance: `${10 + 2 * f.atr.esp} m` });
  }
  if (estilo === 'genjutsu') { const nv = Math.min(lim, Math.max(1, pod)); pod -= nv; f.poderes.push({ nome: 'Magen', nivel: nv, desc: 'Ilusões não usam teste de acerto: o alvo resiste conforme o efeito escolhido no livro (p. 233).' }); }
  if (estilo !== 'armas') { atq('Shurikens (3)', 'cd', 'des', 1, { alcance: '20 m' }); f.itens.push({ nome: 'Shuriken', qtd: 18 }); }
  if (estilo === 'genjutsu' || estilo === 'ninjutsu') atq('Kunai na mão', 'cc', 'for', 1, { alcance: '1 m' });
  for (const [n, d] of [['Ataque em Movimento', 'Move antes e depois de atacar'], ['Diligente', 'Melhora a iniciativa'], ['Trabalho Duro', 'Bônus genéricos em combate']]) if (pod >= 2) apt(n, d);
  if (pod > 0) f.poderes.push({ nome: 'Pontos de poder livres', nivel: pod, desc: 'Gaste como quiser em poderes ou aptidões.' });
  if (papel === 'chefe') { f.chefe = true; const v = Math.round((10 + 3 * f.atr.vig + 5 * nc) * 1.5); f.en.vit = { auto: false, max: v, at: v }; }
  f.podeBloquear = estilo !== 'genjutsu';
  f.notasMestre = `Estilo: ${ESTILOS[estilo]}. Traço: ${um(TRACOS)}.${papel === 'chefe' ? ' Vitalidade 50% acima da fórmula, por ser chefe.' : ''}`;
  return normalizar(f);
}
