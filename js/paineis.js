// Painéis do mestre: bestiário, cenário (itens e props) e notas. Só desenham; as ações ficam em app.js.
import * as R from './regras.js';
import { esc, camposItem, tx, num, ck, ar } from './ficha.js';

export const PROPS = [['🚪', 'Porta'], ['📦', 'Caixa'], ['🧰', 'Baú'], ['🪨', 'Pedra'], ['🌳', 'Árvore'], ['🔥', 'Fogueira'], ['🪤', 'Armadilha'], ['🕯️', 'Vela'], ['⛩️', 'Portal'], ['🪵', 'Tronco'], ['🏮', 'Lanterna'], ['🕸️', 'Teia'], ['💧', 'Água'], ['🪦', 'Lápide'], ['⚙️', 'Mecanismo'], ['🪜', 'Escada']];
export const MODELOS = [
  ['Kunai', { icone: '🗡️', cat: 'arma', hab: 'cc', base: 'for', dano: 1, alcance: '1 m' }], ['Shurikens (3)', { icone: '✴️', cat: 'arma', hab: 'cd', base: 'des', dano: 1, alcance: '20 m' }],
  ['Ninja-tō', { icone: '⚔️', cat: 'arma', hab: 'cc', base: 'for', dano: 3, alcance: '1 m' }], ['Bastão', { icone: '🥢', cat: 'arma', hab: 'cc', base: 'for', dano: 2, alcance: '2 m' }],
  ['Proteção', { icone: '🛡️', cat: 'armadura' }], ['Curativo', { icone: '🩹', cat: 'uso', rvit: 10 }], ['Pílula energética', { icone: '💊', cat: 'uso', rcha: 5 }], ['Pergaminho', { icone: '📜', cat: 'outro' }], ['Chave', { icone: '🗝️', cat: 'outro' }],
];
export const figura = (o, url) => { const u = o.img && url(o.img); return u ? `<img src="${u}" alt="" draggable="false">` : `<span class="emoji" aria-hidden="true">${esc(o.icone || (o.tipo === 'item' ? '🎒' : '📦'))}</span>`; };

export function besta(V, A, foto, conta) {
  const sets = [...V.sets, { id: 'geral', nome: 'Sem set' }], todas = Object.values(V.fichas).filter(f => f.besta), s = sets.find(x => x.id === A.set) || sets[0], l = todas.filter(f => f.besta === s.id);
  return `<p class="nota">Suas criaturas guardadas. Arraste uma figurinha para o mapa ou abra para puxar várias.</p>
  <div class="paginas">${sets.map(x => `<button data-do="verSet" data-id="${x.id}" aria-pressed="${x === s}">${esc(x.nome)} <small>${todas.filter(f => f.besta === x.id).length}</small></button>`).join('')}<button data-do="setNovo">+ Novo set</button></div>
  <div class="album">${l.map(f => `<button class="figurinha ${A.bestaSel === f.id ? 'sel' : ''}" draggable="true" data-arrasta="besta" data-id="${f.id}" data-do="verBesta">${foto(f.img, f.nome)}<b>${esc(f.nome)}</b><small>NC ${f.nc}${f.chefe ? ' Chefe' : f.capanga ? ' Capanga' : ''}</small></button>`).join('')}<button class="figurinha nova" data-do="gerarBesta"><span>+</span>Nova criatura</button></div>
  <div class="fila">${l.length ? `<button class="bt mini" data-do="puxarSet" data-id="${s.id}">Puxar o set inteiro</button>` : ''}${s.id !== 'geral' ? `<button class="bt mini fantasma" data-do="setNome" data-id="${s.id}">Renomear set</button><button class="bt mini fantasma" data-do="setTirar" data-id="${s.id}">Excluir set</button>` : ''}</div>`;
}
const quadro = (o, url) => `<button class="figurinha obj" draggable="true" data-arrasta="ac" data-id="${o.id}" data-do="verAcervo">${figura(o, url)}<b>${esc(o.nome)}</b>${o.item ? `<small>${esc(R.resumoItem(o.item) || R.CATS[o.item.cat])}</small>` : ''}</button>`;
/** Formulário de um prop ou item, no acervo ou já no mapa. */
export function formObj(o, noMapa, url) {
  return `<div class="cx-obj" data-${noMapa ? 'obj' : 'acervo'}="${o.id}"><div class="obj-topo"><button class="retrato" data-do="fotoObj" title="Trocar imagem">${figura(o, url)}</button><div><b>${esc(o.nome)}</b><small>${noMapa ? 'No mapa agora' : 'No acervo'}</small></div><button class="bt mini" data-do="fecharObj">Fechar</button></div>
  ${o.item ? camposItem(o, 'item.') : `<div class="campos">${tx(o, 'nome', 'Nome', 'dois')}${tx(o, 'icone', 'Emoji', '', 'maxlength="8"')}</div>`}
  <div class="campos medidas">${num(o, 'w', 'Largura', 'step="any" min="0.25"')}${num(o, 'h', 'Altura', 'step="any" min="0.25"')}${noMapa ? num(o, 'rot', 'Girar (graus)', 'step="any"') : ''}</div><div class="cks">${ck(o, 'fx', 'Espelhado')}${ck(o, 'fy', 'De cabeça para baixo')}${ck(o, 'estica', 'Esticar a imagem')}</div>
  ${noMapa ? `<div class="cks">${o.item ? ck(o, 'trancado', 'Trancado') : ''}${ck(o, 'oculto', 'Oculto dos jogadores')}${ck(o, 'preso', 'Preso no lugar')}</div>` : ''}
  <div class="fila">${noMapa ? '<button class="bt mini" data-do="objGuardar">Salvar no acervo</button><button class="bt mini perigo" data-do="objTirar">Tirar do mapa</button>' : `<button class="bt mini forte" data-do="objPor">Pôr no mapa</button>${o.item ? '<button class="bt mini" data-do="objPor" data-trancado="1">Pôr trancado</button>' : ''}<button class="bt mini perigo" data-do="acTirar">Excluir</button>`}</div></div>`;
}
export function cenario(V, A, url) {
  const itens = V.acervo.filter(o => o.item), props = V.acervo.filter(o => !o.item);
  return `<h2>Itens para pegar</h2><p class="nota">Arraste para o mapa. Destrancado, o jogador clica e o item vai para o inventário dele.</p><div class="album">${itens.map(o => quadro(o, url)).join('')}<button class="figurinha nova" data-do="novoItem"><span>+</span>Novo item</button></div>
  <h2>Props</h2><p class="nota">Portas, móveis, árvores: só cenário.</p><div class="album">${props.map(o => quadro(o, url)).join('')}<button class="figurinha nova" data-do="novoProp"><span>+</span>Novo prop</button></div>`;
}
export const nota = (n, gm) => gm ? `<details class="item nota-m" data-nota="${n.id}" data-item="${n.id}"><summary><span class="nm" data-t="titulo">${esc(n.titulo)}</span><span class="res">${n.pub ? 'Jogadores veem' : 'Só você vê'}</span></summary><div class="campos">${tx(n, 'titulo', 'Título', 'larga')}${ar(n, 'texto', 'Texto', 9)}<div class="cks larga">${ck(n, 'pub', 'Mostrar aos jogadores')}</div><button class="bt mini fantasma" data-do="notaTirar">Excluir nota</button></div></details>`
  : `<article class="item lida"><h3>${esc(n.titulo)}</h3><p>${esc(n.texto)}</p></article>`;
