// Ajuda da ficha: resumo de cada campo com a página do livro. Serve ao criador de ficha e à aba Livro da mesa.
import * as R from './regras.js';
import { APT, CLAS, EFEITOS } from './indice.js';
import { esc } from './ficha.js';

export const LIVROS = {
  b: { n: 'Livro Básico', u: 'livros/basico.pdf', d: 0 }, g: { n: 'Guia Avançado', u: 'livros/guia-avancado.pdf', d: 1 },
  1: { n: 'Livro de Hijutsus', u: 'livros/hijutsus-1.pdf', d: 0 }, 2: { n: 'Livro de Hijutsus Vol. 2', u: 'livros/hijutsus-2.pdf', d: 1 },
};
export const link = (b, p) => `${LIVROS[b].u}#page=${p}`;
export const fonte = (b, p) => `${LIVROS[b].n}, página ${p - LIVROS[b].d}`; // número impresso na folha

// id: [título, texto, página no Livro Básico]
const REGRAS = {
  comeco: ['Como criar a ficha', 'Siga os passos na ordem: conceito, atributos, combate, perícias, poderes e aptidões, equipamento e social. Clique em qualquer nome da ficha para ver aqui o que ele faz e em que página do livro está. Você pode parar e voltar depois, tudo fica salvo neste navegador.', 19],
  nome: ['Conceito', 'Antes dos números, decida quem é o personagem: jeito de lutar, personalidade, família e objetivo. Isso ajuda a escolher onde gastar os pontos.', 21],
  nc: ['Nível de Campanha (NC)', 'O NC é escolhido pelo mestre e define tudo: quantos pontos você tem, o atributo máximo (igual ao NC) e o limite de perícias e poderes (metade do NC). Um Genin começa em NC 4, com 12 pontos de atributo, 8 de perícia, 4 de poder e 2 sociais.', 27],
  nivel: ['Níveis shinobi', 'Estudante, Genin, Chuunin, Jounin e Kage são faixas de NC. A patente muda o tipo de missão e a responsabilidade do personagem.', 28],
  cla: ['Clã ou hijutsu', 'Escolha um clã ou um hijutsu, não os dois. A escolha não custa pontos: ela libera as aptidões e os poderes exclusivos, que você compra depois. Também dá para jogar sem nenhum.', 29],
  evolucao: ['Evolução', 'Com experiência, o personagem ganha novos pontos e o mestre sobe o NC da mesa. O que faltar agora dá para comprar depois.', 30],
  tendencia: ['Tendência', 'É a bússola moral do personagem. Serve de guia para interpretar, não dá bônus.', 282],
  historia: ['Toques finais', 'Personalidade, família, manias e objetivos não mudam os dados, mas dão ao mestre material para criar histórias com você.', 21],
  atr: ['Atributos', 'São sete. Cada ponto custa 1, o máximo é igual ao NC, e em NC alto existe também um mínimo para todos. Eles alimentam o resto da ficha: combate, perícias, vitalidade e chakra.', 33],
  'atr.for': ['Força', 'Potência muscular. Soma no Combate Corporal e metade dela entra no dano dos golpes e armas de corpo a corpo. Também ajuda em Atletismo e a carregar peso.', 33],
  'atr.des': ['Destreza', 'Mãos rápidas e precisas. Soma no Combate à Distância, e metade dela entra no dano de armas arremessadas e arcos. Vale também para Escapar e Prestidigitação.', 34],
  'atr.agi': ['Agilidade', 'Reação e velocidade. Soma na Esquiva, na iniciativa e no deslocamento, e ajuda em Acrobacia e Furtividade.', 34],
  'atr.per': ['Percepção', 'Sentidos apurados. Soma em Ler Movimento e ajuda em Procurar, Prontidão, Rastrear, Disfarces e Lidar com Animais.', 34],
  'atr.int': ['Inteligência', 'Raciocínio e conhecimento. É a base da maioria das perícias e das ilusões, e resiste a blefes, intimidação e genjutsu.', 34],
  'atr.vig': ['Vigor', 'Resistência do corpo. Cada ponto vale 3 de Vitalidade. Na sua mesa, também vale 3 de Stamina, que é regra da casa.', 34],
  'atr.esp': ['Espírito', 'Controle do chakra. Cada ponto vale 3 de Chakra, e metade dele entra no dano, na dureza e na dificuldade dos seus poderes.', 34],
  hc: ['Habilidades de combate', 'São quatro, e cada uma é o valor base mais um atributo. A base começa em 3. Você pode tirar até 2 pontos de umas e pôr em outras, agora na criação. Depois a base não muda mais.', 35],
  'hc.cc': ['Combate Corporal', 'Acertar e bloquear de perto. Base mais Força. Com a aptidão Acuidade, usa Destreza no lugar.', 35],
  'hc.cd': ['Combate à Distância', 'Acertar de longe, com armas ou com técnicas. Base mais Destreza.', 35],
  'hc.esq': ['Esquiva', 'Desviar de ataques, sua defesa mais usada. Base mais Agilidade.', 35],
  'hc.lm': ['Ler Movimento', 'Prever o golpe e reagir de um jeito melhor, inclusive usando uma técnica como defesa. Base mais Percepção.', 35],
  per: ['Perícias', 'O nível é metade do atributo ligado a ela, arredondado para cima, mais os pontos que você gastar. O máximo de pontos em cada uma é metade do NC. As marcadas com treino só funcionam com pelo menos 1 ponto.', 35],
  'per.acrobacia': ['Acrobacia', 'Saltos, equilíbrio, quedas e passar por inimigos sem ser atingido.', 37], 'per.arte': ['Arte', 'Tocar, desenhar, atuar. Também entra no teste social de Atuação.', 38], 'per.atletismo': ['Atletismo', 'Correr, escalar, nadar e saltar longe.', 38],
  'per.ciencias': ['Ciências Naturais', 'Plantas, animais, clima e terreno.', 39], 'per.cultura': ['Cultura', 'História, política, vilas e costumes.', 39], 'per.ocultismo': ['Ocultismo', 'Chakra, selos, técnicas raras e o sobrenatural. Exige treino.', 39],
  'per.concentracao': ['Concentração', 'Manter uma técnica mesmo levando dano ou com alguém colado em você.', 40], 'per.disfarces': ['Disfarces', 'Passar por outra pessoa, inclusive com Henge.', 41], 'per.escapar': ['Escapar', 'Soltar-se de cordas, algemas e agarrões.', 41],
  'per.furtividade': ['Furtividade', 'Andar e se esconder sem ser notado.', 41], 'per.animais': ['Lidar com Animais', 'Acalmar, treinar e comandar animais. Exige treino.', 42], 'per.mecanismos': ['Mecanismos', 'Armadilhas, fechaduras e engenhocas. Exige treino.', 43],
  'per.medicina': ['Medicina', 'Tratar feridas, doenças e venenos. Exige treino.', 44], 'per.prestidigitacao': ['Prestidigitação', 'Truques de mão: furtar, esconder objetos e fingir selos.', 44], 'per.procurar': ['Procurar', 'Achar pistas, armadilhas e coisas escondidas quando você está olhando.', 45],
  'per.prontidao': ['Prontidão', 'Notar o perigo sem estar procurando. Também soma na iniciativa.', 45], 'per.rastrear': ['Rastrear', 'Seguir rastros e, com a aptidão certa, sentir chakra.', 46], 'per.veneficio': ['Venefício', 'Preparar e aplicar venenos. Exige treino e a aptidão Químico.', 46],
  soc: ['Atributos sociais', 'Um Genin tem 2 pontos para dividir entre Carisma e Manipulação. Cada um vai no máximo até metade do NC. Se a sua mesa prefere só interpretar, tudo bem deixar em zero.', 53],
  'soc.car': ['Carisma', 'Charme e simpatia. Usado para atuar e barganhar.', 53], 'soc.man': ['Manipulação', 'Lábia e pressão. Usado para blefar, intimidar e mudar a atitude de alguém.', 53],
  testesSociais: ['Testes sociais', 'Some Carisma ou Manipulação com metade do atributo ou da perícia pedida.', 54],
  aptidoes: ['Aptidões', 'São truques e talentos especiais. Você escolhe 3 de graça, entre as marcadas como gratuitas. As outras, ou além das 3, custam 2 pontos de poder cada. Confira sempre o pré-requisito.', 56],
  listaApt: ['Lista resumida de aptidões', 'As páginas 58 a 60 trazem todas as aptidões comuns em uma tabela, com as que podem ser gratuitas.', 58],
  poderes: ['Poderes', 'Cada nível custa 1 ponto de poder, e o nível máximo é metade do NC. Usar gasta chakra igual ao nível usado. Só dá para ter um elemento básico até Espírito 10.', 86],
  efeitos: ['Efeitos dos poderes', 'Em Ninpou e nos elementos, cada nível comprado dá um efeito, de nível igual ou menor. O dano comum é o nível usado mais metade do Espírito.', 92],
  jutsus: ['Jutsus básicos', 'Todo ninja formado já sabe Bunshin, Henge, Kawarimi e outros. Não custam pontos.', 123],
  itens: ['Equipamento', 'Genin começa com 100 Ryos. Kunais, shurikens, senbons, tarjas e bombas costumam ser dados pela vila. Você carrega 3 compartimentos sem penalidade.', 126],
  armas: ['Armas', 'Armas simples qualquer um usa. As marciais pedem a aptidão Usar Arma. Leves pedem Força ou Destreza 8, medianas e longas 10, e pesadas Força 12. Armas de arremesso não pedem nada.', 128],
  tabelaArmas: ['Tabela de armas', 'Preço, dano, alcance e crítico de cada arma.', 137],
  armaduras: ['Armaduras', 'Dão pontos de absorção, que seguram dano antes da Vitalidade. As pesadas atrapalham os movimentos.', 139],
  tabelaItens: ['Itens e serviços', 'Preço de bolsas, kits, pergaminhos, comida e transporte.', 140],
  ryos: ['Ryos', 'O dinheiro do jogo. Genin começa com 100.', 126],
  ataques: ['Ataques', 'Quem ataca rola 2d8 e soma Combate Corporal ou à Distância. O alvo reage com uma defesa. Se o ataque alcançar a defesa, entra o dano.', 252],
  dano: ['Dano', 'Dano de arma é o valor dela mais metade da Força, ou da Destreza se for à distância. A diferença entre ataque e defesa aumenta o dano.', 257],
  'en.vit': ['Vitalidade', 'É a vida: 10, mais 3 vezes o Vigor, mais 5 vezes o NC. Em 0 o personagem sai de combate, e abaixo disso começa a correr risco de morrer.', 258],
  'en.cha': ['Chakra', 'Energia das técnicas: 10 mais 3 vezes o Espírito.', 260], 'en.sta': ['Stamina', 'Não existe no livro. É regra desta mesa: 10 mais 3 vezes o Vigor.', 258],
  desl: ['Deslocamento', 'Quantos metros você anda em um turno: 10 mais metade da Agilidade.', 262],
  dureza: ['Dureza', 'Reduz cada dano recebido. Não acumula: vale a maior.', 275], cond: ['Condições', 'Caído, impedido, atordoado e outras. Cada uma muda ataques e defesas por um tempo.', 277], testes: ['Testes', 'Role 2d8, some o nível e compare com a dificuldade.', 248],
};
// nome: [página, texto, pré-requisito, efeitos permitidos (null = todos os de Ninpou), bônus de dano]
const NIN = ['Canhão', 'Criar Arma', 'Orbe', 'Raio', 'Restringente', 'Barreira', 'Flechas', 'Lança', 'Ricochete', 'Coluna', 'Energizar', 'Nuvem', 'Sopro Destrutivo', 'Correnteza', 'Míssil', 'Algemar', 'Onda Explosiva'];
export const PODERES = {
  Ninpou: [91, 'Uma arte ninja sua, sem elemento. Invente o visual (cabelo, papel, tinta) e escolha um efeito por nível.', '', NIN, 0, 1],
  Doton: [103, 'Terra. Alcance curto, mas as criações têm 2 de dureza a mais. Bom para defender.', '', [...NIN, 'Imergir', 'Tremor', 'Pele de Pedra'], 0, 1],
  Fuuton: [105, 'Vento. Todo efeito recebe +2 de dano.', '', ['Canhão', 'Orbe', 'Barreira', 'Coluna', 'Flechas', 'Sopro Destrutivo', 'Raio', 'Nuvem', 'Energizar', 'Míssil', 'Onda Explosiva', 'Ricochete', 'Correnteza', 'Inflamável', 'Venenoso', 'Afiar', 'Lâmina de Vento'], 2, 1],
  Katon: [107, 'Fogo. Todo efeito recebe +2 de dano.', '', ['Canhão', 'Orbe', 'Flechas', 'Coluna', 'Sopro Destrutivo', 'Raio', 'Energizar', 'Míssil', 'Onda Explosiva', 'Ricochete', 'Inflamável', 'Meteoros'], 2, 1],
  Raiton: [109, 'Raio. Todo efeito recebe +1 de dano e o alcance é longo.', '', ['Canhão', 'Orbe', 'Coluna', 'Flechas', 'Sopro Destrutivo', 'Raio', 'Energizar', 'Míssil', 'Onda Explosiva', 'Ricochete', 'Meteoros', 'Lâmina de Raios', 'Arma Elétrica', 'Descarga'], 1, 1],
  Suiton: [111, 'Água. O segundo elemento mais versátil, com quase todos os efeitos.', '', [...NIN, 'Inflamável', 'Venenoso', 'Imergir', 'Névoa', 'Prisão de Água', 'Colisão de Ondas'], 0, 1],
  Fuuinjutsu: [114, 'Selamentos: guardar objetos e jutsus em pergaminhos e, mais tarde, prender coisas muito maiores.', 'Inteligência 6', null, 0],
  'Iryou Ninjutsu': [120, 'Ninjutsu médico: cura quem você toca.', 'Ninja Médico; Espírito 6', null, 0],
  Rasengan: [121, 'Esfera de chakra na palma da mão, sem selos.', 'Espírito 8', null, 0],
};
export const apt = n => APT.find(a => a[0] === n), cla = n => CLAS.find(c => c[0] === n), efeito = n => EFEITOS.find(e => e[0] === n);
// Clãs que o livro monta em cima do hijutsu Tensai: também compram o que é dele.
const COM_TENSAI = ['Hatake', 'Sarutobi', 'Fuuma', 'Yotsuki', 'Kakuran Tensai'];
/** Opções restritas que a ficha pode comprar: [clã, opção]. */
export const opcoesDe = c => c ? [...c[5].map(o => [c, o]), ...(COM_TENSAI.includes(c[0]) ? cla('Tensai')[5].map(o => [cla('Tensai'), o]) : [])] : [];
export const semDetalhe = n => n.replace(/\s*\([^()]*\)\s*$/, '').trim();
export const claDaFicha = f => f?.cla ? CLAS.find(c => c[0].toLowerCase() === f.cla.trim().toLowerCase().replace(/^clã /, '')) : null;

/** Transforma um id em { t, x, b, p, pre, rel }. */
export function tema(id) {
  const i = id.indexOf(':'), tipo = i < 0 ? '' : id.slice(0, i), n = id.slice(i + 1);
  if (REGRAS[id]) {
    const [t, x, p] = REGRAS[id], pai = id.split('.')[0], fam = Object.keys(REGRAS).filter(k => k.startsWith(pai + '.') && k !== id);
    const rel = { cla: CLAS.map(c => 'cla:' + c[0]), poderes: ['efeitos', 'jutsus', ...Object.keys(PODERES).map(k => 'pod:' + k)], aptidoes: ['listaApt'], itens: ['armas', 'tabelaArmas', 'armaduras', 'tabelaItens'], comeco: ['nc', 'cla', 'atr', 'hc', 'per', 'aptidoes', 'poderes', 'itens', 'soc'], efeitos: EFEITOS.map(e => 'ef:' + e[0]), soc: ['soc.car', 'soc.man', 'testesSociais'], ataques: ['dano', 'armas'], nc: ['nivel', 'evolucao'] }[id] || (id === pai ? fam : []);
    return { id, t, x, b: 'b', p, rel };
  }
  if (tipo === 'apt') { const a = apt(n); return a && { id, t: a[0], x: a[5], b: a[2], p: a[3], pre: a[4], sub: `Aptidão, ${a[1].toLowerCase()}. ${a[6] ? 'Pode ser uma das 3 gratuitas.' : 'Não entra nas 3 gratuitas.'}`, rel: [] }; }
  if (tipo === 'pod') { const a = PODERES[n]; return a && { id, t: n, x: a[1], b: 'b', p: a[0], pre: a[2], sub: 'Poder comum', rel: (a[3] || []).map(e => 'ef:' + e) }; }
  if (tipo === 'ef') { const a = efeito(n); return a && { id, t: a[0], x: a[3], b: 'b', p: a[2], sub: `Efeito de nível ${a[1]}`, rel: ['efeitos'] }; }
  if (tipo === 'cla') { const c = cla(n); return c && { id, t: c[0], x: c[4], b: c[1], p: c[2], sub: c[3] === 'cla' ? 'Clã' : 'Hijutsu', rel: opcoesDe(c).map(([k, o]) => `opc:${k[0]}|${o[0]}`) }; }
  if (tipo === 'opc') { const [k, o] = n.split('|'), c = cla(k), a = c?.[5].find(x => x[0] === o); return a && { id, t: a[0], x: a[4], b: c[1], p: a[2], pre: a[3], sub: `${a[1] === 'pod' ? 'Poder' : 'Aptidão'} de ${c[0]}`, rel: ['cla:' + c[0]] }; }
  return null;
}
/** Descobre o tema de um campo da ficha pelo caminho (data-p) dele. */
export function temaDoCampo(p, f) {
  const [a, b] = p.split('.'), opc = n => { const x = opcoesDe(claDaFicha(f)).find(([, o]) => o[0].toLowerCase() === n.toLowerCase()); return x && `opc:${x[0][0]}|${x[1][0]}`; };
  const item = l => semDetalhe(f?.[l]?.find(x => x.id === b)?.nome || '');
  if (a === 'aptidoes') { const n = item(a), k = opc(n) || 'apt:' + n; return tema(k) ? k : 'aptidoes'; }
  if (a === 'poderes') { const n = item(a), k = opc(n) || Object.keys(PODERES).map(x => 'pod:' + x).find(x => n.toLowerCase().startsWith(x.slice(4).toLowerCase())); return k || 'poderes'; }
  if (a === 'cla') { const c = claDaFicha(f); return c ? 'cla:' + c[0] : 'cla'; }
  if (a === 'hcBase' || a === 'hcBonus' || a === 'hc') return 'hc.' + b; if (a === 'max' || a === 'en') return 'en.' + b;
  if (a === 'soc' && !REGRAS[`soc.${b}`]) return 'testesSociais';
  const m = { acuidade: 'apt:Acuidade', itens: 'itens', absorcao: 'armaduras', podeBloquear: 'hc.cc', nivel: 'nivel', ini: 'per.prontidao', ac: 'ataques', item: 'itens', perAtr: 'per', idade: 'nome', vila: 'nome', notas: 'historia' };
  return REGRAS[`${a}.${b}`] ? `${a}.${b}` : m[a] || (REGRAS[a] ? a : 'comeco');
}

const limpo = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const TUDO = [...Object.keys(REGRAS), ...Object.keys(PODERES).map(n => 'pod:' + n), ...APT.map(a => 'apt:' + a[0]), ...CLAS.flatMap(c => ['cla:' + c[0], ...c[5].map(o => `opc:${c[0]}|${o[0]}`)]), ...EFEITOS.map(e => 'ef:' + e[0])];
let achaveis;
export function buscar(q) {
  achaveis ||= TUDO.map(id => { const t = tema(id); return { id, t, a: limpo(t.t), b: limpo(`${t.t} ${t.sub || ''} ${t.x}`) }; }); const ps = limpo(q).trim().split(/\s+/);
  return achaveis.filter(o => ps.every(p => o.b.includes(p))).sort((x, y) => y.a.startsWith(ps[0]) - x.a.startsWith(ps[0]) || y.a.includes(ps[0]) - x.a.includes(ps[0])).slice(0, 30).map(o => o.t);
}

const NUM = { ...Object.fromEntries(Object.entries(R.ATR).map(([k, n]) => [limpo(n), f => f.atr[k]])), ...Object.fromEntries(Object.entries(R.HC).map(([k, n]) => [limpo(n), f => R.hc(f, k)])), ...Object.fromEntries(Object.entries(R.PER).map(([k, [n]]) => [limpo(n), f => R.treinado(f, k) ? R.pericia(f, k) : 0])), combate: f => Math.max(R.hc(f, 'cc'), R.hc(f, 'cd')), mecanismo: f => R.pericia(f, 'mecanismos'), disfarce: f => R.pericia(f, 'disfarces') };
/** Confere um pré-requisito escrito como no livro. Devolve o que falta e o que só dá para ver no livro. */
export function conferir(pre, f) {
  const falta = [], ver = []; if (!pre) return { falta, ver };
  const tem = n => { n = limpo(semDetalhe(n)); return f.aptidoes.some(a => limpo(semDetalhe(a.nome)) === n) || (n && limpo(f.cla).includes(n)) || (n === 'tensai' && COM_TENSAI.includes(claDaFicha(f)?.[0])); };
  const conhecidas = new Set(TUDO.filter(i => /^(apt|opc)/.test(i)).map(i => limpo(tema(i).t)));
  if (/^Não possuir Clã/.test(pre)) return { falta: f.cla.trim() ? ['não ter clã nem hijutsu'] : [], ver };
  for (const parte of pre.split(/\s*[;,]\s*|\s+e\s+(?=[A-ZÀ-Ú])/).filter(Boolean)) {
    const ops = parte.replace(/\.$/, '').split(/\s+ou\s+/), ult = ops.at(-1).match(/(\d+)\s*$/)?.[1]; let ok = false, sei = true;
    for (const o of ops) {
      const m = o.match(/^(.*?)(?:\s+(?:n[ií]vel|nv))?\s*(\d+)?$/i), nome = limpo(semDetalhe(m[1])), n = +(m[2] ?? ult ?? 0);
      if (NUM[nome]) ok ||= NUM[nome](f) >= n;
      else if (f.poderes.some(p => limpo(p.nome).startsWith(nome))) ok ||= f.poderes.some(p => limpo(p.nome).startsWith(nome) && p.nivel >= n);
      else if (tem(m[1])) ok = true; else if (!conhecidas.has(nome) && !(m[2] && /^[a-z -]+$/.test(nome))) sei = false;
    }
    if (!ok) (sei ? falta : ver).push(parte);
  }
  return { falta, ver };
}

/** Painel de ajuda dentro de `el`. */
export function painelAjuda(el, ficha = () => null) {
  let atual = 'comeco', aberto = false, hist = [];
  el.classList.add('ajuda');
  el.innerHTML = '<label class="cp"><span>Procurar nos livros</span><input type="search" class="aj-q" placeholder="Ex.: esquiva, Katon, Sharingan" autocomplete="off"></label><div class="aj-r" hidden></div><div class="aj-t"></div>';
  const q = el.querySelector('.aj-q'), r = el.querySelector('.aj-r'), alvo = el.querySelector('.aj-t');
  const bot = t => `<button type="button" class="aj-i" data-tema="${esc(t.id)}"><b>${esc(t.t)}</b><small>${esc(t.sub ? t.sub.replace(/\.?$/, '. ') : '')}${esc(fonte(t.b, t.p))}</small></button>`;
  function desenhar() {
    const t = tema(atual), f = ficha(), c = t.pre && f ? conferir(t.pre, f) : null;
    alvo.innerHTML = `${hist.length ? '<button type="button" class="bt mini fantasma aj-volta">Voltar</button>' : ''}<h2>${esc(t.t)}</h2>${t.sub ? `<p class="sub">${esc(t.sub)}</p>` : ''}
    ${t.pre ? `<p class="aj-pre"><b>Precisa de:</b> ${esc(t.pre)}${c ? c.falta.length ? `<span class="no"> Falta: ${esc(c.falta.join('; '))}.</span>` : c.ver.length ? '<span> Confira no livro.</span>' : '<span class="ok"> Você já cumpre.</span>' : ''}</p>` : ''}<p>${esc(t.x)}</p>
    <div class="fila"><a class="bt forte" href="${link(t.b, t.p)}" target="_blank" rel="noopener">Abrir o livro nesta página</a><button type="button" class="bt aj-ler" aria-pressed="${aberto}">${aberto ? 'Fechar leitura' : 'Ler aqui'}</button></div><p class="nota">${esc(fonte(t.b, t.p))}</p>
    ${aberto ? `<iframe class="aj-pdf" title="${esc(fonte(t.b, t.p))}" src="${link(t.b, t.p)}&navpanes=0&view=FitH"></iframe>` : ''}
    ${t.rel?.length ? `<h4>${t.id.startsWith('cla:') ? 'O que ele libera' : 'Veja também'}</h4><div class="aj-l">${t.rel.map(tema).filter(Boolean).map(bot).join('')}</div>` : ''}`;
  }
  const api = {
    mostrar(id, volta = true) { if (!id || !tema(id)) return; if (q.value) { q.value = ''; r.hidden = true; alvo.hidden = false; } if (id === atual) return desenhar(); if (volta) hist = [...hist.slice(-20), atual]; atual = id; desenhar(); el.scrollTop = 0; },
    zerar() { hist = []; }, atual: () => tema(atual), desenhar() { if (!aberto) desenhar(); },
  };
  q.addEventListener('input', () => { const v = q.value.trim(); r.hidden = !v; alvo.hidden = !!v; if (v) { const l = buscar(v); r.innerHTML = l.length ? l.map(bot).join('') : '<p class="vazio">Nada com esse nome. Tente uma palavra mais curta.</p>'; } });
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tema) api.mostrar(b.dataset.tema); else if (b.classList.contains('aj-volta')) { atual = hist.pop(); desenhar(); } else if (b.classList.contains('aj-ler')) { aberto = !aberto; desenhar(); } });
  desenhar(); return api;
}
