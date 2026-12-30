// Janela do mestre para dar itens, poderes, jutsus, aptidões, Ryos e pontos além da ficha.
import * as R from './regras.js';
import { APT, CLAS } from './indice.js';
import { esc } from './ficha.js';
import { PODERES, efeito, tema, link, fonte, semDetalhe } from './ajuda.js';
import { LOJA } from './criador.js';

const TIPOS = { item: 'Item', poder: 'Poder', jutsu: 'Jutsu próprio', apt: 'Aptidão', ryos: 'Ryos', extra: 'Pontos' };
const cp = (n, rot, x = '', cls = '') => `<label class="cp ${cls}"><span>${rot}</span><input name="${n}" ${x}></label>`, nu = (n, rot, v = 0, x = '') => cp(n, rot, `type="number" value="${v}" ${x}`);
const ck = (n, rot, on) => `<label class="ck"><input type="checkbox" name="${n}" ${on ? 'checked' : ''}><span>${rot}</span></label>`;
const sel = (n, rot, ops, cls = '') => `<label class="cp ${cls}"><span>${rot}</span><select name="${n}">${ops}</select></label>`, op = (v, n) => `<option value="${esc(v)}">${esc(n)}</option>`;
const APTS = new Map([...APT.map(a => [a[0], 'apt:' + a[0]]), ...CLAS.flatMap(c => c[5].filter(o => o[1] === 'apt').map(o => [`${o[0]} [${c[0]}]`, `opc:${c[0]}|${o[0]}`]))]);
const explica = id => { const t = tema(id); return t ? `<p class="nota dar-x">${esc(t.x)}${t.pre ? ` <b>No livro precisa de ${esc(t.pre)}.</b>` : ''} <a href="${link(t.b, t.p)}" target="_blank" rel="noopener">${esc(fonte(t.b, t.p))}</a></p>` : ''; };
let ult = 'item';

export function abrirDar({ V, J, janela, enviar, para }) {
  const pjs = Object.values(V.fichas).filter(f => f.dono), npcs = Object.values(V.fichas).filter(f => !f.dono && !f.besta && f.id === para), itens = V.acervo.filter(o => o.item);
  const F = {
    item: () => `<div class="campos">${sel('it', 'Qual item', `${itens.length ? `<optgroup label="Do seu acervo">${itens.map(o => op('a:' + o.id, o.nome)).join('')}</optgroup>` : ''}${[...new Set(Object.values(LOJA).map(x => x[0]))].map(g => `<optgroup label="${g}">${Object.entries(LOJA).filter(([, x]) => x[0] === g).map(([n]) => op('l:' + n, n)).join('')}</optgroup>`).join('')}`, 'dois')}${nu('qtd', 'Quantidade', 1, 'min="1"')}${cp('nome', 'Dar outro nome (opcional)', 'maxlength="80"', 'dois')}<span></span>${nu('mdano', 'Dano a mais')}${nu('macerto', 'Acerto a mais')}${nu('mdef', 'Absorção a mais')}</div><div class="cks">${ck('eq', 'Já entregar equipado', 1)}</div><p class="nota">Para um item todo seu, com foto, crie em Itens e props. Ele aparece aqui no topo da lista.</p>`,
    poder: () => `<div class="campos">${sel('pod', 'Qual poder', `<optgroup label="Para qualquer um">${Object.keys(PODERES).map(n => op('pod:' + n, n)).join('')}</optgroup>${CLAS.map(c => [c, c[5].filter(o => o[1] === 'pod')]).filter(x => x[1].length).map(([c, l]) => `<optgroup label="${esc(c[0])}">${l.map(o => op(`opc:${c[0]}|${o[0]}`, o[0])).join('')}</optgroup>`).join('')}`, 'dois')}${nu('nv', 'Nível', 3, 'min="1" max="60"')}</div><div id="dar-ef"></div><p class="nota">Pode passar do limite do NC e não gasta pontos. Se a pessoa já tem o poder, ele sobe até este nível.</p>`,
    jutsu: () => `<div class="campos">${cp('nome', 'Nome do jutsu', 'required maxlength="80"', 'larga')}<label class="cp larga"><span>O que ele faz</span><textarea name="desc" rows="3" maxlength="3000"></textarea></label></div><div class="cks">${ck('atk', 'Criar botão de ataque', 1)}</div><div class="campos">${sel('hab', 'Teste', op('cd', 'À distância') + op('cc', 'Corporal'))}${sel('base', 'Dano soma', op('esp', '½ Espírito') + op('for', '½ Força') + op('des', '½ Destreza') + op('nenhum', 'Só o valor'))}${nu('dano', 'Dano', 4)}${nu('acerto', 'Bônus acerto')}${nu('cha', 'Gasta chakra', 3, 'min="0"')}${nu('sta', 'Gasta stamina', 0, 'min="0"')}${cp('alcance', 'Alcance', 'maxlength="40" value="20 m"')}</div><div class="cks">${ck('area', 'Atinge vários alvos')}${ck('tecnica', 'Não dá para bloquear', 1)}</div>`,
    apt: () => `<label class="cp"><span>Qual aptidão</span><input name="apt" required list="dar-l" maxlength="80" autocomplete="off" placeholder="Digite para procurar, ex.: Sharingan"></label><datalist id="dar-l">${[...APTS.keys()].map(n => `<option value="${esc(n)}">`).join('')}</datalist><div id="dar-ap"></div><label class="cp"><span>Texto na ficha (vazio usa o do livro)</span><textarea name="desc" rows="2" maxlength="3000"></textarea></label><p class="nota">Não precisa cumprir o pré-requisito e não gasta pontos. Também dá para inventar uma.</p>`,
    ryos: () => `<div class="campos">${nu('ryos', 'Quantos Ryos', 100)}</div><p class="nota">Número negativo tira.</p>`,
    extra: () => `<div class="campos">${Object.entries(R.EXTRA).map(([k, n]) => nu('x_' + k, n + ' (+)')).join('')}</div><p class="nota">O jogador distribui na ficha. Para mudar para a mesa toda de uma vez, use Opções.</p>`,
  };
  const $ = s => J.querySelector(s), val = n => J.querySelector(`[name="${n}"]`)?.value ?? '', on = n => !!J.querySelector(`[name="${n}"]`)?.checked;
  const efs = () => { const n = val('pod').slice(4), b = val('pod').startsWith('pod:') && PODERES[n], nv = +val('nv') || 1, ja = new Set([...J.querySelectorAll('[name=ef]:checked')].map(i => i.value)); $('#dar-ef').innerHTML = explica(val('pod')) + (b?.[5] ? `<p>Efeitos que ele aprende. Os de dano já viram ataque.</p><div class="conds">${b[3].map(efeito).filter(e => e && e[1] <= nv).map(e => `<label class="cond"><input type="checkbox" name="ef" value="${esc(e[0])}" ${ja.has(e[0]) ? 'checked' : ''}><span>${esc(e[0])} ${e[1]}</span></label>`).join('')}</div>` : '<p class="nota">Se ele causa dano, dê também um jutsu próprio com o ataque.</p>'); };
  const troca = t => { ult = t; $('#dar-c').innerHTML = F[t](); for (const b of J.querySelectorAll('[data-dar]')) b.setAttribute('aria-pressed', b.dataset.dar === t); if (t === 'poder') efs(); };
  janela('Dar aos jogadores', `<p>Para quem</p><div class="conds">${[...pjs, ...npcs].map(f => `<label class="cond"><input type="checkbox" name="p" value="${f.id}" ${!para || f.id === para ? 'checked' : ''}><span>${esc(f.nome)}</span></label>`).join('')}</div><div class="paginas">${Object.entries(TIPOS).map(([k, n]) => `<button type="button" data-dar="${k}">${n}</button>`).join('')}</div><div id="dar-c"></div><div class="cks coluna">${ck('contar', 'Contar para a mesa no registro')}</div>`, 'Dar', () => {
    const a = { t: 'dar', para: [...J.querySelectorAll('[name=p]:checked')].map(i => i.value), contar: on('contar') };
    if (ult === 'item') {
      const [q, n] = [val('it').slice(0, 1), val('it').slice(2)], x = LOJA[n], b = q === 'a' ? itens.find(o => o.id === n)?.item : { cat: 'outro', letal: true, icone: x[4].cat === 'arma' ? '⚔️' : '📦', ...x[4], nome: n, desc: x[5] }; if (!b) return;
      const abs = (b.abs || 0) + (+val('mdef') || 0); a.item = { ...b, nome: val('nome').trim() || b.nome, qtd: Math.max(1, +val('qtd') || 1), dano: (b.dano || 0) + (+val('mdano') || 0), acerto: (b.acerto || 0) + (+val('macerto') || 0), abs, absAt: abs, equipado: on('eq') };
    }
    if (ult === 'poder') { const id = val('pod'); a.poder = { nome: id.startsWith('pod:') ? id.slice(4) : id.split('|')[1], nivel: +val('nv') || 1, desc: id.startsWith('opc:') ? tema(id).x : '', efeitos: [...J.querySelectorAll('[name=ef]:checked')].map(i => ({ nome: i.value, nivel: efeito(i.value)[1] })) }; }
    if (ult === 'jutsu') a.jutsu = { nome: val('nome').trim() || 'Jutsu', desc: val('desc'), ataque: on('atk') ? { hab: val('hab'), base: val('base'), dano: +val('dano'), acerto: +val('acerto'), cha: +val('cha'), sta: +val('sta'), alcance: val('alcance'), area: on('area'), tecnica: on('tecnica'), letal: true } : null };
    if (ult === 'apt') { const v = val('apt').trim(), id = APTS.get(v) || APTS.get(semDetalhe(v)); a.aptidao = { nome: v.replace(/ \[[^\]]*\]$/, ''), desc: val('desc').trim() || (id ? tema(id).x : '') }; }
    if (ult === 'ryos') a.ryos = +val('ryos'); if (ult === 'extra') a.extra = Object.fromEntries(Object.keys(R.EXTRA).map(k => [k, +val('x_' + k) || 0]));
    enviar(a);
  });
  const form = J.querySelector('form');
  form.addEventListener('click', e => { const b = e.target.closest('[data-dar]'); if (b) troca(b.dataset.dar); });
  form.addEventListener('input', e => { if (['pod', 'nv'].includes(e.target.name)) efs(); if (e.target.name === 'apt') { const v = e.target.value.trim(), id = APTS.get(v) || APTS.get(semDetalhe(v)); $('#dar-ap').innerHTML = id ? explica(id) : ''; } });
  form.addEventListener('submit', e => { if (e.submitter?.value === 'sim' && !J.querySelector('[name=p]:checked')) { e.preventDefault(); $('.conds').previousElementSibling.innerHTML = '<span class="no">Escolha pelo menos uma pessoa.</span>'; } });
  troca(ult);
}
