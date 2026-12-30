import test from 'node:test'; import assert from 'node:assert/strict';
import * as R from '../js/regras.js'; import { gerarNPC } from '../js/npc.js'; import { Mesa, novoEstado, lerArquivo } from '../js/mesa.js';
const sasuke = () => R.normalizar({ nc: 4, atr: { des: 4, agi: 3, int: 2, vig: 1, esp: 2 }, hcBase: { cc: 3, cd: 4, esq: 4, lm: 1 }, hcBonus: { esq: 1 }, acuidade: true, per: { prontidao: { pts: 2 }, acrobacia: { pts: 1 } } });
const at = x => R.NOVO.ataques({ hab: 'cd', base: 'des', dano: 1, ...x });
const mesa = () => { const ev = { fx() { }, avisos: [], mudou() { }, aviso(q, t) { this.avisos.push(t); }, move() { } }; const m = new Mesa(novoEstado('ABC234', 'Dan'), {}, ev); m.entrar('ana', 'Ana', 'hash-ana'); m.entrar('bia', 'Bia', 'hash-bia'); return m; };
const G = { mestre: true };

test('ficha de exemplo do livro (p. 22-24)', () => { const f = sasuke(); assert.equal(f.en.vit.max, 33); assert.equal(f.en.cha.max, 16); assert.deepEqual(['cc', 'cd', 'esq', 'lm'].map(k => R.hc(f, k)), [7, 8, 8, 1]); assert.equal(R.pericia(f, 'acrobacia'), 3); });
test('exemplo: 12 nos dados, dano 3, grau 3 = 9', () => {
  const r = R.resolver({ f: sasuke(), a: at({ acerto: 1 }), alvo: R.normalizar({ atr: { agi: 4 } }), def: 'esq', d: [5, 7] });
  assert.equal(r.total, 21); assert.equal(r.dif, 16); assert.equal(r.dano, 9); });
test('críticos, falhas, graus e dureza', () => {
  const f = sasuke(), alvo = R.normalizar({ atr: { agi: 40 }, dureza: 1 });
  let r = R.resolver({ f, a: at(), alvo, def: 'esq', d: [8, 7] }); assert.ok(r.crit); assert.equal(r.dano, 8); assert.equal(r.sangra, 1);
  r = R.resolver({ f, a: at({ acerto: 90 }), alvo, def: 'esq', d: [1, 2] }); assert.equal(r.acerto, false);
  assert.deepEqual([4, 8, 9, 11, 12, 14, 15].map(R.grau), [1, 1, 2, 2, 3, 3, 4]);
  r = R.resolver({ f, a: at({ crit: 14 }), alvo, def: 'esq', d: [7, 7] }); assert.equal(r.grau, 4); });
test('capanga não crita contra herói; simular vale 8', () => {
  const c = gerarNPC({ nc: 4, papel: 'capanga', livro: true }); assert.equal(c.en.vit.max, 1); assert.equal(R.hc(c, 'esq'), 7); assert.equal(R.danoBase(c, c.ataques[0]), 2);
  const r = R.resolver({ f: c, a: c.ataques[0], alvo: sasuke(), def: 'esq', d: [8, 8] }); assert.ok(!r.crit); assert.equal(r.grau, 3);
  const s = R.resolver({ f: sasuke(), a: at(), alvo: c, def: 'esq', d: [1, 1], simular: true }); assert.equal(s.total, 16); assert.ok(s.acerto); assert.equal(s.grau, 1); });
test('teste contra teste: empate vai para a maior precisão', () => {
  const r = R.resolver({ f: R.normalizar({ atr: { des: 4 } }), a: at(), alvo: R.normalizar({ atr: { per: 3 } }), def: 'lm', d: [4, 4], dado: (() => { const v = [4, 5]; return () => v.shift(); })() }); assert.ok(r.acerto); });
test('condições: teto de -3, desprevenido perde bônus', () => {
  const f = sasuke(); f.cond = { desprevenido: true, flanqueado: true, fintado: true }; assert.equal(R.precDefesa(f, 'esq', at()), 7 - 3);
  f.cond = { caido: true }; assert.equal(R.precDefesa(f, 'esq', at()), 11); assert.equal(R.precDefesa(f, 'esq', at({ hab: 'cc' })), 5);
  f.cond = { impedido: true }; assert.equal(R.precDefesa(f, 'esq', at({ area: true })), 0); });
test('gerador respeita pontos e limites em todos os NCs', () => { for (let nc = 4; nc <= 20; nc++) for (const e of ['taijutsu', 'ninjutsu', 'armas', 'genjutsu']) for (let i = 0; i < 5; i++) {
  const f = gerarNPC({ nc, estilo: e }), p = R.pontosNC(nc), v = Object.values(f.atr); assert.equal(v.reduce((a, b) => a + b), p.atr); assert.ok(Math.max(...v) <= nc && Math.min(...v) >= p.min); assert.equal(Object.values(f.hcBase).reduce((a, b) => a + b), 12);
  assert.ok(f.poderes.filter(x => !/livres/.test(x.nome)).every(x => x.nivel <= p.limite)); assert.ok(f.ataques.length); } });
test('expressões', () => { assert.ok(R.lerExpressao('2d8+3')); assert.ok(R.lerExpressao('d20 - 1')); for (const x of ['oi', '3', '999d8', '2d8+', '1d1']) assert.equal(R.lerExpressao(x), null); });
test('permissões e filtro da visão', () => {
  const m = mesa(), a = m.S.jogadores.ana.ficha, b = m.S.jogadores.bia.ficha;
  m.acao({ key: 'ana' }, { t: 'set', ficha: b, p: 'nome', v: 'hack' }); assert.equal(m.S.fichas[b].nome, 'Bia');
  m.acao({ key: 'ana' }, { t: 'set', ficha: a, p: 'atr.vig', v: 4 }); assert.equal(m.S.fichas[a].en.vit.at, 42);
  for (const p of ['__proto__.x', 'constructor.prototype.x', 'dono', 'notasMestre', 'atr']) m.acao({ key: 'ana' }, { t: 'set', ficha: a, p, v: 'x' }); assert.equal(m.S.fichas[a].dono, 'ana'); assert.equal(({}).x, undefined);
  m.acao({ key: 'ana' }, { t: 'npc', nc: 20 }); assert.equal(Object.keys(m.S.fichas).length, 2);
  m.acao(G, { t: 'npc', nc: 8, papel: 'chefe', mapa: true, oculto: true, qtd: 1 }); m.acao(G, { t: 'falar', txt: '2d8', sec: true });
  const v = m.visao({ key: 'ana' }), s = JSON.stringify(v); assert.deepEqual(Object.keys(v.fichas), [a]); assert.equal(v.tokens.length, 2); assert.ok(!s.includes('Traço')); assert.ok(!s.includes('hash-ana')); assert.ok(!v.log.some(e => e.sec));
  assert.equal(Object.keys(m.visao(G).fichas).length, 3); assert.match(m.entrar('ana', 'Ana', 'errada'), /Senha/); });
test('ataque automático desconta vida, chakra e desfaz', () => {
  const m = mesa(), a = m.S.jogadores.ana.ficha; m.acao(G, { t: 'npc', nc: 4, estilo: 'taijutsu', mapa: true }); const n = Object.values(m.S.fichas).find(f => f.tipo === 'npc'), t = m.tokenDe(n.id);
  m.S.fichas[a].ataques = [at({ id: 'x', acerto: 50, cha: 3 })]; n.cond.indefeso = true; m.acao({ key: 'ana' }, { t: 'atacar', ficha: a, ataque: 'x', alvos: [t.id] });
  assert.ok(n.en.vit.at < n.en.vit.max); assert.equal(m.S.fichas[a].en.cha.at, 7); const e = m.S.log.at(-1); assert.equal(e.t, 'atq'); m.acao(G, { t: 'desfazer', id: e.id }); assert.equal(n.en.vit.at, n.en.vit.max); assert.equal(m.S.fichas[a].en.cha.at, 10); assert.equal(n.sangra, 0);
  m.S.fichas[a].ataques[0].cha = 99; m.acao({ key: 'ana' }, { t: 'atacar', ficha: a, ataque: 'x', alvos: [t.id] }); assert.match(m.ev.avisos.at(-1), /insuficiente/); });
test('jogador escolhe a defesa antes de rolar', () => {
  const m = mesa(), a = m.S.jogadores.ana.ficha; m.acao(G, { t: 'npc', nc: 4, estilo: 'taijutsu', mapa: true }); const n = Object.values(m.S.fichas).find(f => f.tipo === 'npc');
  m.acao(G, { t: 'atacar', ficha: n.id, ataque: n.ataques[0].id, alvos: [m.tokenDe(a).id] }); assert.equal(m.S.pend.length, 1); assert.ok(m.visao({ key: 'ana' }).pend[0].alvos[0].ops); assert.equal(m.visao({ key: 'bia' }).pend.length, 0);
  const p = m.S.pend[0]; m.acao({ key: 'bia' }, { t: 'defender', id: p.id, token: p.alvos[0].token, def: 'esq' }); assert.equal(m.S.pend.length, 1); m.acao({ key: 'ana' }, { t: 'defender', id: p.id, token: p.alvos[0].token, def: 'esq' }); assert.equal(m.S.pend.length, 0); assert.equal(m.S.log.at(-1).t, 'atq'); });
test('iniciativa, sangramento e morte', () => {
  const m = mesa(), f = m.S.fichas[m.S.jogadores.ana.ficha]; f.sangra = 2; m.acao(G, { t: 'iniRolar' }); m.acao(G, { t: 'iniProximo' }); m.acao(G, { t: 'iniProximo' }); assert.equal(m.S.ini.rodada, 2); assert.ok(f.en.vit.at <= f.en.vit.max - 4);
  f.sangra = 0; f.en.vit.at = 1; m.ferir(f, 13, 0); assert.equal(R.estado(f), 'Morrendo'); assert.equal(f.sangra, 1); m.ferir(f, 20, 0); assert.equal(R.estado(f), 'Morto'); });
test('arquivo json: ida e volta completa, lixo recusado', () => {
  const m = mesa(); m.acao(G, { t: 'mapa', data: 'data:image/png;base64,AAAA', w: 900, h: 700 }); m.acao(G, { t: 'npc', nc: 10, papel: 'chefe', mapa: true }); m.acao(G, { t: 'cenaNova' });
  const r = lerArquivo(JSON.parse(JSON.stringify(m.exportar()))); assert.deepEqual(r.estado, { ...m.S, pend: [] }); assert.deepEqual(r.imagens, m.img); assert.throws(() => lerArquivo({ a: 1 })); assert.equal(m.guardarImg('data:image/svg+xml;base64,AAAA'), ''); });
test('ficha editada com a mesa fechada volta para o mestre', () => {
  const m = mesa(), id = m.S.jogadores.ana.ficha; m.S.fichas[id].notasMestre = 'segredo'; m.entrar('ana', 'Ana', 'hash-ana', { ...m.S.fichas[id], nome: 'Ana Nova', dono: 'bia', notasMestre: '' }, true); const f = m.S.fichas[id]; assert.equal(f.nome, 'Ana Nova'); assert.equal(f.dono, 'ana'); assert.equal(f.notasMestre, 'segredo'); });

test('mostra quanto precisava e aceita defesa escolhida pelo mestre', () => {
  let r = R.resolver({ f: sasuke(), a: at(), alvo: R.normalizar({ atr: { agi: 4 } }), def: 'esq', d: [1, 1] }); assert.equal(r.precisa, 16); assert.equal(r.nosDados, '8 ou mais nos dados');
  assert.equal(R.precisaDados(40, 2, 15, true), '15 ou mais nos dados'); assert.equal(R.precisaDados(40, 2, 15, false), 'impossível nos dados'); assert.equal(R.precisaDados(9, 9, 15, true), 'qualquer soma acima de 3');
  for (let i = 0; i < 300; i++) { const d = [R.rolar(8), R.rolar(8)]; r = R.resolver({ f: sasuke(), a: at(), alvo: R.normalizar({ atr: { per: 5 } }), def: 'lm', d }); if (r.precisa != null && !r.motivo) assert.equal(r.acerto, r.total >= r.precisa); }
  const m = mesa(), a = m.S.jogadores.ana.ficha, b = m.S.jogadores.bia.ficha, q = m.S.fichas[a].ataques[1].id, al = [m.tokenDe(b).id];
  m.acao({ key: 'ana' }, { t: 'atacar', ficha: a, ataque: q, alvos: al, def: 'esq' }); assert.equal(m.S.pend.length, 1); m.S.pend = [];
  m.acao(G, { t: 'atacar', ficha: a, ataque: q, alvos: al, def: 'esq' }); assert.equal(m.S.pend.length, 0); const e = m.S.log.at(-1).res[0]; assert.equal(e.precisa, 12); assert.equal(e.vida[0] - e.vida[1], e.acerto ? e.dano : 0); });

test('item equipado soma ataque, defesa, dureza e absorção; desfazer devolve', () => {
  const m = mesa(), id = m.S.jogadores.ana.ficha, f = () => m.S.fichas[id], base = R.hc(f(), 'esq');
  m.acao(G, { t: 'acNovo', tipo: 'item', nome: 'Espada', cat: 'arma', de: { item: { dano: 3, base: 'for', acerto: 1 } } }); m.acao(G, { t: 'acNovo', tipo: 'item', nome: 'Colete', cat: 'armadura', de: { item: { besq: 1, bdur: 2, abs: 10 } } });
  for (const o of m.S.acervo) m.acao(G, { t: 'objPor', id: o.id, trancado: true, x: 3, y: 3 }); const [e, c] = m.S.objs;
  assert.equal(m.visao({ key: 'ana' }).objs[0].item, null); m.acao({ key: 'ana' }, { t: 'pegar', id: e.id, ficha: id }); assert.equal(f().itens.length, 0); assert.match(m.ev.avisos.at(-1), /trancado/);
  for (const o of [e, c]) m.acao(G, { t: 'objSet', id: o.id, p: 'trancado', v: false }); m.acao({ key: 'ana' }, { t: 'pegar', id: e.id, ficha: m.S.jogadores.bia.ficha }); assert.equal(m.S.objs.length, 2);
  for (const o of [e, c]) m.acao({ key: 'ana' }, { t: 'pegar', id: o.id, ficha: id }); m.acao({ key: 'bia' }, { t: 'pegar', id: e.id, ficha: m.S.jogadores.bia.ficha }); assert.equal(m.S.objs.length, 0); assert.equal(f().itens.length, 2);
  for (const i of f().itens.map(i => i.id)) m.acao({ key: 'ana' }, { t: 'set', ficha: id, p: `itens.${i}.equipado`, v: true });
  assert.equal(R.hc(f(), 'esq'), base + 1); assert.equal(R.dureza(f()), 2); assert.equal(R.absorcao(f()), 10); assert.ok(R.ataquesDe(f()).some(a => a.nome === 'Espada' && R.danoBase(f(), a) === 3));
  const h = m.ferir(f(), 14, 0); assert.equal(h.vit, -4); assert.equal(R.absorcao(f()), 0); m.S.log.push({ id: 'z', desf: [h] }); m.acao(G, { t: 'desfazer', id: 'z' }); assert.equal(R.absorcao(f()), 10); assert.equal(f().en.vit.at, f().en.vit.max);
  m.acao({ key: 'ana' }, { t: 'largar', ficha: id, id: f().itens[0].id }); assert.equal(m.S.objs.length, 1); assert.equal(f().itens.length, 1); });
test('consumível cura e acaba', () => { const m = mesa(), f = m.S.fichas[m.S.jogadores.ana.ficha]; f.en.vit.at = 5; f.itens = [R.NOVO.itens({ id: 'p', cat: 'uso', qtd: 1, rvit: 10 })]; m.acao({ key: 'ana' }, { t: 'usar', ficha: f.id, id: 'p' }); assert.equal(f.en.vit.at, 15); assert.equal(f.itens.length, 0); });
test('névoa esconde do jogador e só o mestre mexe', () => {
  const m = mesa(); m.acao(G, { t: 'npc', nc: 4, mapa: true }); m.acao(G, { t: 'acNovo', tipo: 'prop', nome: 'Porta' }); m.acao(G, { t: 'objPor', id: m.S.acervo[0].id, x: 5, y: 5 }); const v = () => m.visao({ key: 'ana' }); assert.equal(v().tokens.length, 3); assert.equal(v().objs.length, 1);
  m.acao({ key: 'ana' }, { t: 'fog', op: 'on', v: true }); assert.equal(m.cena.fog, null); m.acao(G, { t: 'fog', op: 'on', v: true }); assert.equal(v().tokens.length, 1); assert.equal(v().objs.length, 0); assert.equal(m.visao(G).tokens.length, 3);
  const f = m.cena.fog, k = f.t; m.acao(G, { t: 'fog', op: 'area', v: 1, x0: 5 * m.cena.cel / k, y0: 5 * m.cena.cel / k, x1: 6 * m.cena.cel / k, y1: 6 * m.cena.cel / k }); assert.equal(v().objs.length, 1); assert.equal(v().tokens.length, 1);
  const n = m.S.tokens.find(t => m.S.fichas[t.ficha].tipo === 'npc'); m.acao({ key: 'ana' }, { t: 'atacar', ficha: m.S.jogadores.ana.ficha, ataque: m.S.fichas[m.S.jogadores.ana.ficha].ataques[0].id, alvos: [n.id] }); assert.match(m.ev.avisos.at(-1), /alvo/);
  m.acao(G, { t: 'fog', op: 'tudo', v: 1 }); assert.equal(v().tokens.length, 3); });
test('bestiário: sets, puxar cópias, notas e ida e volta no arquivo', () => {
  const m = mesa(); m.acao(G, { t: 'setNovo', nome: 'Labirinto' }); const s = m.S.sets[0].id; m.acao(G, { t: 'npc', nc: 6, nome: 'Guardião', besta: s, mapa: true }); assert.equal(m.S.tokens.length, 2); const b = Object.values(m.S.fichas).find(f => f.besta);
  m.acao(G, { t: 'puxar', ficha: b.id, qtd: 2, x: 4, y: 4 }); m.acao(G, { t: 'puxar', set: s }); assert.equal(m.S.tokens.length, 5); assert.deepEqual(Object.values(m.S.fichas).filter(f => f.tipo === 'npc' && !f.besta).map(f => f.nome), ['Guardião', 'Guardião 2', 'Guardião 3']);
  m.acao(G, { t: 'notaNova' }); m.acao(G, { t: 'notaSet', id: m.S.notas[0].id, p: 'texto', v: 'segredo' }); assert.equal(m.visao({ key: 'ana' }).notas.length, 0); m.acao(G, { t: 'notaSet', id: m.S.notas[0].id, p: 'pub', v: true }); assert.equal(m.visao({ key: 'ana' }).notas.length, 1);
  m.acao(G, { t: 'fog', op: 'on', v: true }); m.acao(G, { t: 'acNovo', tipo: 'item', nome: 'X' }); m.acao(G, { t: 'objPor', id: m.S.acervo[0].id }); assert.ok(!JSON.stringify(m.visao({ key: 'ana' })).includes('Guardião'));
  const r = lerArquivo(JSON.parse(JSON.stringify(m.exportar()))); assert.deepEqual(r.estado, { ...m.S, pend: [] }); m.acao(G, { t: 'setTirar', id: s }); assert.equal(m.S.fichas[b.id].besta, 'geral'); });

test('capanga normal tem ficha completa; opções do sorteio valem', () => {
  for (let i = 0; i < 40; i++) for (const dist of ['focada', 'equilibrada', 'caotica']) for (const nc of [4, 9, 20]) {
    const f = gerarNPC({ nc, papel: 'capanga', dist }), p = R.pontosNC(nc), so = o => Object.values(o).reduce((a, b) => a + (b.pts ?? b), 0);
    assert.equal(f.capanga, false); assert.equal(f.en.vit.at, 10 + 3 * f.atr.vig + 5 * nc); assert.equal(so(f.atr), Math.round(p.atr * .75)); assert.equal(so(f.per), Math.round(p.per * .75)); assert.ok(Object.values(f.per).every(x => x.pts <= p.limite)); assert.ok(R.ataquesDe(f).length > 0); assert.equal(so(f.hcBase), 12); assert.ok(so(f.soc) >= 2);
  }
  const f = gerarNPC({ nc: 8, fixos: { for: 8, vig: 0 }, vida: 'valor', vidaN: 77, estilo: 'ninjutsu', elem: 'Raiton' }); assert.equal(f.atr.for, 8); assert.equal(f.atr.vig, 0); assert.equal(f.en.vit.at, 77); assert.ok(f.poderes.some(p => p.nome === 'Raiton')); assert.equal(Object.values(f.atr).reduce((a, b) => a + b), 36);
  const m = mesa(); m.acao(G, { t: 'npc', nc: 4, papel: 'capanga', livro: true, nome: 'Zé', mapa: true }); const z = Object.values(m.S.fichas).find(x => x.nome === 'Zé'); assert.equal(z.en.vit.at, 1); m.acao(G, { t: 'npc', ficha: z.id, nc: 6, papel: 'capanga' }); const n = m.S.fichas[z.id]; assert.equal(n.nome, 'Zé'); assert.ok(n.en.vit.at >= 40); assert.equal(m.S.tokens.filter(t => t.ficha === z.id).length, 1);
  const a = m.S.jogadores.ana.ficha, antes = m.S.fichas[a]; m.acao(G, { t: 'npc', ficha: a, nc: 4 }); assert.equal(m.S.fichas[a], antes); });

import { novoRascunho, acertar, revisar, pontos } from '../js/criador.js';
import { tema, conferir, temaDoCampo, buscar, LIVROS } from '../js/ajuda.js';
import { APT, CLAS, EFEITOS } from '../js/indice.js';
test('criador: a ficha de exemplo do livro (p. 22) fecha certinho', () => {
  const D = novoRascunho(), f = D.ficha; Object.assign(f, { nome: 'Exemplo', cla: 'Uchiha' });
  Object.assign(f.atr, { des: 4, agi: 3, int: 2, vig: 1, esp: 2 }); Object.assign(f.hcBase, { cc: 3, cd: 4, esq: 4, lm: 1 }); f.soc.car = 2;
  for (const k of ['acrobacia', 'escapar', 'furtividade', 'prestidigitacao']) f.per[k].pts = 2;
  acertar(D); assert.deepEqual([R.maxEn(f, 'vit'), R.maxEn(f, 'cha'), R.hc(f, 'cd'), R.hc(f, 'esq'), R.hc(f, 'lm')], [33, 16, 8, 7, 1]);
  for (const nome of ['Elemento Natural: Katon', 'Acuidade', 'Reflexos', 'Velocista', 'Especialista (arremesso)']) f.aptidoes.push(R.NOVO.aptidoes({ nome }));
  acertar(D); acertar(D); assert.equal(R.hc(f, 'cc'), 7); assert.equal(R.hc(f, 'esq'), 8); assert.equal(R.deslocamento(f), 13); assert.deepEqual(pontos(f).poderes, [4, 4]); assert.deepEqual(revisar(D), []);
  f.aptidoes = []; acertar(D); assert.equal(R.hc(f, 'esq'), 7); assert.equal(R.deslocamento(f), 12); assert.ok(revisar(D).length);
});
test('criador: efeito escolhido vira ataque e some junto com o poder', () => {
  const D = novoRascunho(), f = D.ficha; f.atr.esp = 4; f.poderes = [R.NOVO.poderes({ nome: 'Katon', nivel: 2, desc: 'minha nota' })]; D.ef[f.poderes[0].id] = { 1: 'Canhão', 2: 'Orbe' }; acertar(D); acertar(D);
  const a = f.ataques.filter(x => x.id.startsWith('ef_')); assert.deepEqual(a.map(x => R.danoBase(f, x)), [6, 6]); assert.match(f.poderes[0].desc, /Nível 2: Orbe\nminha nota$/); assert.equal(f.poderes[0].desc.match(/Efeitos escolhidos/g).length, 1);
  f.poderes = []; acertar(D); assert.equal(f.ataques.length, 1);
});
test('ajuda: tudo do índice tem página dentro do livro e abre um tema', () => {
  const max = { b: 285, g: 110, 1: 100, 2: 145 }, ids = [...APT.map(a => 'apt:' + a[0]), ...EFEITOS.map(e => 'ef:' + e[0]), ...CLAS.flatMap(c => ['cla:' + c[0], ...c[5].map(o => `opc:${c[0]}|${o[0]}`)])];
  for (const i of ids) { const t = tema(i); assert.ok(t && LIVROS[t.b] && t.p > 0 && t.p <= max[t.b] && t.x.length > 10, i); for (const r of t.rel) assert.ok(tema(r), r); }
  for (const k of ['atr.for', 'hcBase.cc', 'per.arte.pts', 'soc.car', 'soc.blefar', 'en.vit.at', 'ryos', 'cond.caido', 'nc', 'max.sta']) assert.ok(tema(temaDoCampo(k, R.normalizar({}))), k);
  const f = R.normalizar({ atr: { des: 3 } }); assert.deepEqual(conferir('Destreza 3', f).falta, []); assert.deepEqual(conferir('Força ou Destreza 10', f).falta, ['Força ou Destreza 10']); assert.equal(buscar('sharingan')[0].t.includes('Sharingan'), true);
});
test('descartar: só NPC derrotado da mesa sai, bestiário e jogador ficam, e dá para voltar', () => {
  const m = new Mesa(novoEstado('ABCDEF', 'M'), {}, { mudou() {}, fx() {}, aviso() {}, move() {} }), G = { mestre: true };
  m.entrar('j_ana', 'Ana', 'a'.repeat(64)); const ana = Object.values(m.S.fichas)[0];
  m.acao(G, { t: 'npc', nc: 4, estilo: 'taijutsu', papel: 'comum', nome: 'Lobo', besta: 'geral' }); const b = Object.values(m.S.fichas).find(f => f.besta); b.img = 'foto1'; m.img.foto1 = 'x';
  m.acao(G, { t: 'puxar', ficha: b.id, qtd: 3 }); const cs = Object.values(m.S.fichas).filter(f => !f.dono && !f.besta); assert.equal(cs.length, 3);
  for (const f of [ana, b, cs[0], cs[1]]) f.en.vit.at = -5; const tk = m.S.tokens.length;
  m.acao({ key: 'j_ana' }, { t: 'descartar' }); m.acao(G, { t: 'descartar', ficha: cs[2].id }); m.acao(G, { t: 'descartar', ficha: b.id }); assert.equal(m.S.tokens.length, tk);
  m.acao(G, { t: 'descartar' }); assert.deepEqual(Object.keys(m.S.fichas).sort(), [ana.id, b.id, cs[2].id].sort()); assert.equal(m.S.tokens.length, tk - 2); assert.equal(m.img.foto1, 'x');
  m.acao(G, { t: 'voltarDescarte' }); assert.equal(Object.keys(m.S.fichas).length, 5); assert.equal(m.S.tokens.length, tk);
});
test('tabuleiro: forma, ordem e espelho de objeto e token, só para o mestre', () => {
  const m = mesa(); m.acao(G, { t: 'acNovo', tipo: 'prop', nome: 'Portal' }); m.acao(G, { t: 'objPor', id: m.S.acervo[0].id }); const o = m.S.objs[0], t = m.S.tokens[0];
  delete o.fx; m.acao(G, { t: 'objSet', id: o.id, p: 'fx', v: true }); assert.equal(m.S.objs[0].fx, true); m.acao({ key: 'ana' }, { t: 'objForma', id: o.id, w: 9 }); assert.equal(m.S.objs[0].w, 1);
  m.acao(G, { t: 'objForma', id: o.id, x: 2.5, y: 1, w: 9, h: 1e9, rot: 30, estica: true }); assert.deepEqual([o.x, o.w, o.h, o.rot, o.estica], [2.5, 9, 60, 30, true]);
  m.acao(G, { t: 'objDuplicar', id: o.id }); m.acao(G, { t: 'objOrdem', id: o.id, frente: true }); assert.equal(m.S.objs.length, 2); assert.equal(m.S.objs[1].id, o.id);
  m.acao(G, { t: 'token', id: t.id, tam: 2.25, rot: 405, fx: true, livre: true }); assert.deepEqual([t.tam, t.rot, t.fx, t.livre], [2.25, 45, true, true]); assert.deepEqual(lerArquivo(JSON.parse(JSON.stringify(m.exportar()))).estado, { ...m.S, pend: [] });
});
test('jogador removido ou fora do mapa volta com a mesma ficha', () => {
  const m = new Mesa(novoEstado('ABCDEF', 'M'), {}, { mudou() {}, fx() {}, aviso() {}, move() {} }), h = 'a'.repeat(64); m.entrar('j_ana', 'Ana', h); const f = Object.values(m.S.fichas)[0]; f.nome = 'Rin'; f.ryos = 77;
  m.acao(G, { t: 'tirarToken', id: m.S.tokens[0].id }); assert.equal(m.S.tokens.length, 0); m.acao(G, { t: 'todosNoMapa' }); assert.equal(m.S.tokens.length, 1);
  m.acao(G, { t: 'apagarFicha', ficha: f.id }); assert.equal(Object.keys(m.S.jogadores).length, 0); assert.ok(!JSON.stringify(m.visao({ key: 'j_leo' })).includes('Rin'));
  const r = lerArquivo(JSON.parse(JSON.stringify(m.exportar()))); assert.deepEqual(r.estado.fora, m.S.fora);
  assert.equal(m.entrar('j_ana', 'Ana', h), null); assert.equal(Object.values(m.S.fichas)[0].ryos, 100); m.acao({ key: 'j_ana' }, { t: 'voltarJogador', key: 'j_ana' }); assert.equal(m.S.fora.length, 1);
  m.acao(G, { t: 'voltarJogador', key: 'j_ana' }); assert.deepEqual(Object.values(m.S.fichas).map(x => x.ryos), [77]); assert.equal(m.S.jogadores.j_ana.ficha, f.id); assert.equal(m.S.tokens.length, 1); assert.equal(m.S.tokens[0].ficha, f.id); assert.equal(m.entrar('j_ana', 'Ana', h), null); assert.equal(m.S.fora.length, 0);
});
test('preparo de ataque aparece para a mesa, sem vazar token oculto, e o mestre rola pelo jogador', () => {
  const fim = [], m = new Mesa(novoEstado('ABCDEF', 'M'), {}, { mudou() {}, fx() {}, aviso() {}, move() {}, fimDuelo: k => fim.push(k) }), h = 'a'.repeat(64); m.entrar('j_ana', 'Ana', h); m.entrar('j_leo', 'Leo', h);
  const [a, l] = m.S.tokens, fa = m.S.fichas[a.ficha], Q = k => ({ key: k }), at = fa.ataques[0].id;
  m.acao(Q('j_ana'), { t: 'preparar', atk: l.id, defs: [a.id] }); assert.equal(m.visao(G).duelos[0].atk, ''); // não ataca com token alheio
  m.acao(Q('j_ana'), { t: 'preparar', atk: a.id, defs: [l.id], ataque: at, mod: 2 }); const d = m.visao(G).duelos[0]; assert.deepEqual([d.quem, d.atk, d.defs, d.golpe, d.mod, d.meu], ['Ana', a.id, [l.id], 'Soco', 2, false]); assert.equal(m.visao(Q('j_leo')).duelos.length, 1); assert.equal(m.visao(Q('j_ana')).duelos[0].meu, true);
  m.acao(Q('j_leo'), { t: 'largarDuelo', de: 'j_ana' }); assert.equal(m.duelos.size, 1);
  m.acao(G, { t: 'npc', nc: 4, mapa: true, oculto: true }); const n = m.S.tokens[2]; m.acao(G, { t: 'preparar', atk: n.id, defs: [a.id] }); assert.equal(m.visao(Q('j_ana')).duelos.length, 1); assert.equal(m.visao(G).duelos.length, 2);
  m.acao(G, { t: 'atacar', ficha: fa.id, ataque: at, alvos: [l.id], por: 'j_ana' }); assert.deepEqual(fim, ['j_ana']); assert.ok(!m.duelos.has('j_ana'));
  if (m.S.pend.length) assert.equal(m.visao(Q('j_leo')).duelos.find(x => x.pend).atk, a.id); assert.ok(!JSON.stringify(m.exportar()).includes('duelos'));
});
import { linkRegras, lerRegras, aplicarRegras } from '../js/criador.js';
test('mestre dá além do NC: presentes não gastam pontos e o convite leva as regras', () => {
  const av = [], m = new Mesa(novoEstado('ABCDEF', 'M'), {}, { mudou() {}, fx() {}, aviso(q, t) { av.push(t); }, move() {} }), h = 'a'.repeat(64);
  m.entrar('j_ana', 'Ana', h); const id = Object.keys(m.S.fichas)[0], f = () => m.S.fichas[id]; f().atr.esp = 4; f().poderes = [R.NOVO.poderes({ nome: 'Katon', nivel: 2, desc: 'nota' })];
  m.acao({ key: 'j_ana' }, { t: 'dar', para: [id], ryos: 999 }); m.acao({ key: 'j_ana' }, { t: 'set', ficha: id, p: 'extra.atr', v: 50 }); m.acao({ key: 'j_ana' }, { t: 'set', ficha: id, p: `poderes.${f().poderes[0].id}.gratis`, v: 9 }); assert.deepEqual([f().ryos, f().extra.atr, f().poderes[0].gratis], [100, 0, 0]);
  m.acao(G, { t: 'dar', para: [id], poder: { nome: 'Katon', nivel: 5, efeitos: [{ nome: 'Orbe', nivel: 2 }] } }); let p = f().poderes[0]; assert.deepEqual([f().poderes.length, p.nivel, p.gratis, R.gastoPoder(f())], [1, 5, 3, 2]); assert.match(p.desc, /Nível 2: Orbe\nnota$/); assert.equal(R.danoBase(f(), f().ataques.at(-1)), 9);
  m.acao(G, { t: 'dar', para: [id], poder: { nome: 'Katon', nivel: 6 } }); assert.equal(f().ataques.filter(a => a.nome === 'Katon: Orbe').length, 1); assert.equal(R.danoBase(f(), f().ataques.at(-1)), 10);
  const e0 = R.hc(f(), 'esq'); for (let i = 0; i < 2; i++) m.acao(G, { t: 'dar', para: [id], aptidao: { nome: 'Reflexos' } }); assert.equal(R.hc(f(), 'esq'), e0 + 1); assert.equal(f().aptidoes.length, 1); assert.match(av.at(-1), /já tem/);
  m.acao(G, { t: 'dar', para: [id], jutsu: { nome: 'Raio Azul', ataque: { dano: 7, base: 'nenhum' } }, contar: true }); assert.equal(f().ataques.at(-1).nome, 'Raio Azul'); m.acao(G, { t: 'dar', para: [id], item: { nome: 'Espada', cat: 'arma', dano: 9, equipado: true } }); assert.equal(R.ataquesDe(f()).at(-1).dano, 9); assert.equal(R.gastoPoder(f()), 2);
  m.acao(G, { t: 'cfg', extra: { atr: 6, lim: 2, ryos: 400 }, todos: true }); assert.deepEqual([f().extra.atr, f().ryos, R.pontosDe(f()).atr, R.pontosDe(f()).limite], [6, 400, 18, 4]);
  const D = aplicarRegras(novoRascunho(), lerRegras('?r=' + linkRegras(m.S.cfg))); aplicarRegras(D, lerRegras('?r=' + linkRegras(m.S.cfg))); assert.deepEqual([D.ficha.ryos, pontos(D.ficha).atributos[1]], [400, 18]); D.ficha.ryos = 350; m.entrar('j_leo', 'Leo', h, D.ficha, true, true); assert.equal(m.S.fichas[m.S.jogadores.j_leo.ficha].ryos, 350);
  m.entrar('j_bia', 'Bia', h, novoRascunho().ficha, true, true); const b = m.S.fichas[m.S.jogadores.j_bia.ficha]; assert.deepEqual([b.ryos, b.extra.atr], [400, 6]); const v = lerArquivo(JSON.parse(JSON.stringify(m.exportar()))).estado; assert.deepEqual([v.cfg, v.fichas[id].extra, v.fichas[id].poderes, v.fichas[id].aptidoes], [m.S.cfg, f().extra, f().poderes, f().aptidoes]); assert.equal(linkRegras(novoEstado('A', 'b').cfg), ''); assert.equal(lerRegras('?r=1.2'), null);
});
