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
  const c = gerarNPC({ nc: 4, papel: 'capanga' }); assert.equal(c.en.vit.max, 1); assert.equal(R.hc(c, 'esq'), 7); assert.equal(R.danoBase(c, c.ataques[0]), 2);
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
