// Desenho da ficha. Cada campo tem data-p (caminho) e cada número calculado tem data-c.
import * as R from './regras.js';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const ABAS = { combate: 'Combate', atributos: 'Atributos', pericias: 'Perícias', jutsus: 'Jutsus', itens: 'Itens', notas: 'Notas' };
const gastos = (f, k) => { const p = R.pontosDe(f); return k === 'atr' ? [Object.values(f.atr).reduce((a, b) => a + b, 0), p.atr] : k === 'per' ? [Object.values(f.per).reduce((a, b) => a + b.pts, 0), p.per] : k === 'hc' ? [Object.values(f.hcBase).reduce((a, b) => a + b, 0), 12] : [R.gastoPoder(f), p.pod]; };
export function calc(f, c) {
  const [a, b] = c.split('.');
  if (a === 'hc') return R.hc(f, b); if (a === 'per') return R.pericia(f, b); if (a === 'soc') return R.social(f, b);
  if (a === 'max') return R.maxEn(f, b); if (a === 'pts') { const [x, y] = gastos(f, b); return `${x} de ${y}`; }
  if (a === 'desl') return `${R.deslocamento(f)} m`; if (a === 'ini') return `1d8 + ${f.atr.agi + R.pericia(f, 'prontidao')}`; if (a === 'est') return R.estado(f);
  if (a === 'item') { const i = f.itens.find(x => x.id === b); return i ? R.resumoItem(i, f) : ''; }
  if (a === 'dano') { const t = f.ataques.find(x => x.id === b); return t ? R.danoBase(f, t) + (t.fixo ? ` + ${t.fixo}` : '') : ''; }
  if (a === 'ac') { const t = f.ataques.find(x => x.id === b); return t ? R.precAtaque(f, t) : ''; }
  return '';
}
const C = (c, f) => `<b data-c="${c}">${esc(calc(f, c))}</b>`;
const num = (f, p, rot, x = '') => `<label class="cp n"><span>${rot}</span><input type="number" inputmode="numeric" data-p="${p}" value="${esc(R.ler(f, p))}" ${x}></label>`;
const tx = (f, p, rot, cls = '', x = '') => `<label class="cp ${cls}"><span>${rot}</span><input data-p="${p}" value="${esc(R.ler(f, p))}" ${x}></label>`;
const ar = (f, p, rot, l = 3) => `<label class="cp larga"><span>${rot}</span><textarea data-p="${p}" rows="${l}">${esc(R.ler(f, p))}</textarea></label>`;
const ck = (f, p, rot) => `<label class="ck"><input type="checkbox" data-p="${p}" ${R.ler(f, p) ? 'checked' : ''}><span>${rot}</span></label>`;
const sel = (f, p, rot, ops, cls = '') => `<label class="cp ${cls}"><span>${rot}</span><select data-p="${p}">${Object.entries(ops).map(([v, n]) => `<option value="${v}" ${String(R.ler(f, p)) === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
const rola = (tipo, k, nome) => `<button class="rola" data-do="testar" data-tipo="${tipo}" data-k="${k}" title="Rolar ${esc(nome)}">${esc(nome)}</button>`;
const tirar = (l, i, n) => `<button class="bt mini fantasma" data-do="tirar" data-lista="${l}" data-id="${i}">Excluir ${n}</button>`;
const mais = (l, n) => `<button class="bt mini" data-do="add" data-lista="${l}">Adicionar ${n}</button>`;

/** Campos de um item. `p` é o caminho até ele: "itens.<id>." na ficha ou "item." no acervo. */
export function camposItem(o, p) {
  const c = R.ler(o, p + 'cat'), n = (k, r) => num(o, p + k, r), bon = Object.entries(R.BONUS).map(([k, r]) => n(k, r)).join('');
  return `<div class="campos">${tx(o, p + 'nome', 'Nome', 'dois')}${tx(o, p + 'icone', 'Emoji', '', 'maxlength="8"')}${sel(o, p + 'cat', 'Tipo', R.CATS)}${n('qtd', 'Quantidade')}
  ${c === 'arma' ? `${sel(o, p + 'hab', 'Teste', { cc: 'Corporal', cd: 'À distância' })}${sel(o, p + 'base', 'Dano usa', { for: '½ Força', des: '½ Destreza', esp: '½ Espírito', nenhum: 'Só o valor' })}${n('dano', 'Dano da arma')}${n('acerto', 'Bônus acerto')}${n('fixo', 'Dano fixo')}${n('crit', 'Crítico em')}${n('cha', 'Gasta chakra')}${n('sta', 'Gasta stamina')}${tx(o, p + 'alcance', 'Alcance')}<div class="cks larga">${ck(o, p + 'area', 'Atinge vários alvos')}${ck(o, p + 'tecnica', 'Não dá para bloquear')}${ck(o, p + 'letal', 'Dano letal')}</div>` : ''}
  ${c === 'arma' || c === 'armadura' ? `<p class="larga nota">Bônus enquanto estiver equipado:</p>${bon}${n('abs', 'Absorção')}` : ''}
  ${c === 'uso' ? `<p class="larga nota">Ao usar, recupera (negativo gasta):</p>${Object.entries(R.EN).map(([k, r]) => n('r' + k, r)).join('')}` : ''}${ar(o, p + 'desc', 'Detalhes', 2)}</div>`;
}
export { tx, num, ck, ar };
const T = {
  combate: f => `
    <div class="grade4">${Object.keys(R.HC).map(k => `<div class="hc">${rola('hc', k, { cc: 'Corporal', cd: 'Distância', esq: 'Esquiva', lm: 'Ler Mov.' }[k])}${C('hc.' + k, f)}</div>`).join('')}</div>
    <p class="linha">Deslocamento ${C('desl', f)}. Iniciativa ${C('ini', f)}.</p>
    <h4>Ataques</h4>
    <div class="ataques">${f.ataques.map(a => `<details class="item" data-item="${a.id}"><summary><span class="nm" data-t="ataques.${a.id}.nome">${esc(a.nome)}</span><span class="res">acerto +${C('ac.' + a.id, f)}, dano ${C('dano.' + a.id, f)}</span><button class="bt atk" data-do="mirar" data-id="${a.id}">Atacar</button></summary>
      <div class="campos">${tx(f, `ataques.${a.id}.nome`, 'Nome', 'larga')}
      ${sel(f, `ataques.${a.id}.hab`, 'Teste', { cc: 'Corporal', cd: 'À distância' })}${sel(f, `ataques.${a.id}.base`, 'Dano usa', { for: '½ Força', des: '½ Destreza', esp: '½ Espírito', nenhum: 'Só o valor' })}
      ${num(f, `ataques.${a.id}.dano`, 'Arma ou nível')}${num(f, `ataques.${a.id}.acerto`, 'Bônus acerto')}${num(f, `ataques.${a.id}.fixo`, 'Dano fixo')}${num(f, `ataques.${a.id}.crit`, 'Crítico em')}
      ${num(f, `ataques.${a.id}.cha`, 'Chakra')}${num(f, `ataques.${a.id}.sta`, 'Stamina')}${tx(f, `ataques.${a.id}.alcance`, 'Alcance')}
      <div class="cks larga">${ck(f, `ataques.${a.id}.area`, 'Atinge vários alvos')}${ck(f, `ataques.${a.id}.tecnica`, 'É técnica (não dá para bloquear)')}${ck(f, `ataques.${a.id}.letal`, 'Dano letal')}</div>${tirar('ataques', a.id, 'ataque')}</div></details>`).join('') || '<p class="vazio">Nenhum ataque ainda. Adicione um para atacar pelo mapa.</p>'}</div>
    ${f.itens.filter(i => i.equipado && i.cat === 'arma').map(i => `<div class="item arma-eq"><span class="nm">${esc(i.icone)} <span data-t="itens.${i.id}.nome">${esc(i.nome)}</span></span><span class="res">${C('item.' + i.id, f)}</span><button class="bt atk" data-do="mirar" data-id="i_${i.id}">Atacar</button></div>`).join('')}
    ${mais('ataques', 'ataque')}
    <h4>Defesa</h4>
    <div class="campos">${num(f, 'dureza', 'Dureza de corpo')}${num(f, 'absorcao', 'Absorção')}${num(f, 'sangra', 'Sangramento')}
    ${sel(f, 'defesa', 'Ao ser atacado', { perguntar: 'Perguntar', auto: 'Usar a melhor', esq: 'Esquivar', cc: 'Bloquear', lm: 'Antecipar' }, 'dois')}
    <div class="cks larga">${ck(f, 'podeBloquear', 'Tem com o que bloquear')}</div></div>
    <h4>Condições</h4><div class="conds">${Object.entries(R.COND).map(([k, c]) => `<label class="cond"><input type="checkbox" data-p="cond.${k}" ${f.cond[k] ? 'checked' : ''}><span>${c.n}</span></label>`).join('')}</div>
    <button class="bt mini" data-do="descansar">Dormir uma noite</button>`,
  atributos: f => `
    <p class="linha">Pontos de atributo usados: ${C('pts.atr', f)}.</p>
    <div class="tab">${Object.entries(R.ATR).map(([k, n]) => `<div class="lin">${rola('atr', k, n)}<input type="number" aria-label="${n}" data-p="atr.${k}" value="${f.atr[k]}"></div>`).join('')}</div>
    <h4>Habilidades de combate</h4><p class="linha">Valores base usados: ${C('pts.hc', f)}. ${ck(f, 'acuidade', 'Acuidade: Corporal usa Destreza')}</p>
    <div class="tab tres"><div class="cab"><span></span><span>Base</span><span>Bônus</span><span>Total</span></div>${Object.entries(R.HC).map(([k, n]) => `<div class="lin">${rola('hc', k, n)}<input type="number" aria-label="Base de ${n}" data-p="hcBase.${k}" value="${f.hcBase[k]}"><input type="number" aria-label="Bônus de ${n}" data-p="hcBonus.${k}" value="${f.hcBonus[k]}">${C('hc.' + k, f)}</div>`).join('')}</div>
    <h4>Energias</h4><div class="tab tres"><div class="cab"><span></span><span>Atual</span><span>Máximo</span><span>Fórmula</span></div>${Object.entries(R.EN).map(([k, n]) => `<div class="lin"><span>${n}</span><input type="number" aria-label="${n} atual" data-p="en.${k}.at" value="${f.en[k].at}"><input type="number" aria-label="${n} máxima" data-p="en.${k}.max" value="${R.maxEn(f, k)}" ${f.en[k].auto ? 'disabled' : ''}><input type="checkbox" aria-label="Calcular ${n} pela fórmula" data-p="en.${k}.auto" ${f.en[k].auto ? 'checked' : ''}></div>`).join('')}</div>
    <p class="nota">Stamina não existe no livro. Aqui ela usa 10 + 3×Vigor; desmarque a fórmula para usar outro valor.</p>
    <h4>Social</h4><div class="campos">${num(f, 'soc.car', 'Carisma')}${num(f, 'soc.man', 'Manipulação')}</div>
    <div class="tab">${Object.entries(R.SOC).map(([k, s]) => `<div class="lin">${rola('soc', k, s[0])}${C('soc.' + k, f)}</div>`).join('')}</div>`,
  pericias: f => `
    <p class="linha">${f.perAtr ? 'Este NPC usa o nível inteiro do atributo.' : `Pontos de perícia usados: ${C('pts.per', f)}. Limite por perícia: ${R.pontosDe(f).limite}.`}</p>${f.tipo === 'npc' ? ck(f, 'perAtr', 'Usar o atributo inteiro como perícia') : ''}
    <div class="tab tres"><div class="cab"><span></span><span>Pontos</span><span>Bônus</span><span>Total</span></div>${Object.entries(R.PER).map(([k, p]) => `<div class="lin">${rola('per', k, p[0])}<input type="number" min="0" aria-label="Pontos de ${p[0]}" data-p="per.${k}.pts" value="${f.per[k].pts}"><input type="number" aria-label="Bônus de ${p[0]}" data-p="per.${k}.bonus" value="${f.per[k].bonus}">${C('per.' + k, f)}</div>`).join('')}</div>
    <p class="nota">Lidar com Animais, Mecanismos, Medicina, Ocultismo e Venefício só rolam com pelo menos 1 ponto.</p>`,
  jutsus: (f, gm) => `<p class="linha">Pontos de poder usados: ${C('pts.pod', f)}, contando ${R.pontosDe(f).apt} aptidões grátis.</p><h4>Poderes</h4>
    ${f.poderes.map(x => `<div class="item aberto"><div class="campos">${tx(f, `poderes.${x.id}.nome`, 'Nome', 'dois')}${num(f, `poderes.${x.id}.nivel`, 'Nível')}${ar(f, `poderes.${x.id}.desc`, 'Efeitos', 2)}${gm ? num(f, `poderes.${x.id}.gratis`, 'Níveis de graça', 'min="0"') : x.gratis ? `<p class="nota larga">${x.gratis >= x.nivel ? 'Presente do mestre: não gasta pontos.' : `${x.gratis} ${x.gratis === 1 ? 'nível é presente' : 'níveis são presente'} do mestre.`}</p>` : ''}${tirar('poderes', x.id, 'poder')}</div></div>`).join('')}${mais('poderes', 'poder')}
    <h4>Aptidões</h4>${f.aptidoes.map(x => `<div class="item aberto"><div class="campos">${tx(f, `aptidoes.${x.id}.nome`, 'Nome', 'larga')}${ar(f, `aptidoes.${x.id}.desc`, 'O que faz', 2)}${gm ? `<div class="cks larga">${ck(f, `aptidoes.${x.id}.gratis`, 'Presente: não gasta pontos')}</div>` : x.gratis ? '<p class="nota larga">Presente do mestre: não gasta pontos.</p>' : ''}${tirar('aptidoes', x.id, 'aptidão')}</div></div>`).join('')}${mais('aptidoes', 'aptidão')}`,
  itens: f => `<div class="campos">${num(f, 'ryos', 'Ryos')}</div><h4>Equipamento</h4>${f.itens.map(x => `<details class="item it" data-item="${x.id}"><summary><span class="ic" data-ic="${x.id}">${esc(x.icone || '🎒')}</span><span class="nm"><span data-t="itens.${x.id}.nome">${esc(x.nome)}</span>${x.qtd !== 1 ? ` ×${x.qtd}` : ''}</span><span class="res">${C('item.' + x.id, f)}</span>${x.cat === 'arma' || x.cat === 'armadura' ? `<button class="bt mini atk ${x.equipado ? 'forte' : ''}" data-do="equipar" data-id="${x.id}">${x.equipado ? 'Equipado' : 'Equipar'}</button>` : x.cat === 'uso' ? `<button class="bt mini atk" data-do="usar" data-id="${x.id}">Usar</button>` : ''}</summary>
      ${camposItem(f, `itens.${x.id}.`)}<div class="fila dentro">${x.cat === 'arma' || x.cat === 'armadura' ? num(f, `itens.${x.id}.absAt`, 'Absorção atual') : ''}<button class="bt mini" data-do="fotoItem" data-id="${x.id}">Trocar imagem</button><button class="bt mini" data-do="largar" data-id="${x.id}">Largar no mapa</button>${tirar('itens', x.id, 'item')}</div></details>`).join('') || '<p class="vazio">Inventário vazio. Itens pegos no mapa aparecem aqui.</p>'}${mais('itens', 'item')}
    <h4>Campos extras</h4><p class="nota">Crie qualquer campo que faltar na ficha.</p>${f.extras.map(x => `<div class="item aberto"><div class="campos">${tx(f, `extras.${x.id}.nome`, 'Nome do campo')}${tx(f, `extras.${x.id}.valor`, 'Valor', 'dois')}${tirar('extras', x.id, 'campo')}</div></div>`).join('')}${mais('extras', 'campo')}`,
  notas: (f, gm) => `<div class="campos">${num(f, 'nc', 'NC', 'min="1"')}${tx(f, 'nivel', 'Nível shinobi')}${tx(f, 'idade', 'Idade')}${tx(f, 'cla', 'Clã ou hijutsu')}${tx(f, 'vila', 'Vila')}${tx(f, 'tendencia', 'Tendência')}${num(f, 'desl', 'Bônus desloc.')}
    ${ar(f, 'historia', 'História e personalidade', 5)}${ar(f, 'notas', 'Anotações', 6)}${gm ? ar(f, 'notasMestre', 'Só o mestre vê', 4) : ''}</div>${gm && f.dono ? `<h4>Extras além do NC</h4><div class="campos">${Object.entries(R.EXTRA).map(([k, n]) => num(f, 'extra.' + k, n)).join('')}</div>` : ''}
    ${gm ? `<div class="cks">${f.tipo === 'npc' ? ck(f, 'capanga', 'Capanga') + ck(f, 'chefe', 'Chefe') : ''}</div><div class="fila">${f.besta ? '<button class="bt mini forte" data-do="puxar">Puxar para o mapa</button>' : `<button class="bt mini" data-do="porNoMapa">Colocar no mapa</button><button class="bt mini" data-do="duplicar">Duplicar como NPC</button><button class="bt mini" data-do="guardarBesta">Guardar no bestiário</button>`}${f.dono ? '' : '<button class="bt mini" data-do="sortear">Sortear ficha de novo</button>'}${f.dono ? '<button class="bt mini forte" data-do="dar">Dar algo</button><button class="bt mini" data-do="novaSenha">Liberar senha nova</button>' : ''}<button class="bt mini perigo" data-do="apagarFicha">${f.dono ? 'Remover jogador' : f.besta ? 'Excluir do bestiário' : 'Excluir NPC'}</button></div>` : ''}`,
};
export const barra = (k, at, max, txt) => `<div class="barra ${k}" role="img" aria-label="${R.EN[k]} ${txt}"><i style="width:${Math.max(0, Math.min(100, at / Math.max(1, max) * 100))}%"></i><span>${txt}</span></div>`;
export const energias = f => Object.keys(R.EN).map(k => `<div class="en"><button data-do="energia" data-k="${k}" data-n="-1" aria-label="Tirar 1 de ${R.EN[k]}">−</button><button class="valor" data-do="energiaPedir" data-k="${k}" title="Clique para somar ou tirar um valor">${barra(k, f.en[k].at, R.maxEn(f, k), `${R.EN[k]} ${f.en[k].at}/${R.maxEn(f, k)}`)}</button><button data-do="energia" data-k="${k}" data-n="1" aria-label="Somar 1 de ${R.EN[k]}">+</button></div>`).join('');
export const corpo = (f, aba, gm) => `<div class="abas" role="tablist">${Object.entries(ABAS).map(([k, n]) => `<button role="tab" aria-selected="${k === aba}" data-do="aba" data-aba="${k}">${n}</button>`).join('')}</div><div class="folha">${T[aba](f, gm)}</div>`;
/** Muda só quando a estrutura muda; valores são atualizados sem redesenhar, para não roubar o foco. */
export const estrutura = (f, aba) => aba + Object.keys(R.NOVO).map(k => f[k].map(x => x.id).join()).join('|') + f.itens.map(i => i.cat + i.equipado + i.icone + i.qtd).join() + f.perAtr + (f.besta ? 1 : 0) + R.pontosDe(f).limite + f.extra?.apt + f.poderes.map(x => x.gratis).join() + f.aptidoes.map(x => +x.gratis).join() + f.tipo;
