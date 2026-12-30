import * as R from './regras.js';
import { Mesa, novoEstado, lerArquivo } from './mesa.js';
import { Anfitriao, Convidado } from './rede.js';
import { lerMesa, salvarMesa, local, chave, resumo, novoCodigo, lerImagem, baixar } from './guarda.js';
import { esc, corpo, energias, barra, calc, estrutura } from './ficha.js';
import { ESTILOS, PAPEIS, DISTRIB, VIDAS, ELEMENTOS } from './npc.js';
import * as P from './paineis.js';
import { painelAjuda, temaDoCampo } from './ajuda.js';
import { abrirCriador, lerRascunho, guardarRascunho, linkRegras } from './criador.js';
import { abrirDar } from './dar.js';

const $ = s => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const A = { papel: '', key: '', cod: '', V: null, img: new Map(), sel: '', abertas: new Set(), aba: {}, mira: null, rede: '', duelo: { atk: '', defs: [], ataque: '', def: '', mod: 0 }, doca: 'fichas', set: '', bestaSel: '', selO: '', acSel: '', nv: null, vista: { x: 0, y: 0, z: 1 }, cenaVista: '' };
const gm = () => A.papel === 'mestre';
let mesa, host, guest, livro;

// ---------- entrada ----------
function telaEntrada(erro = '', modo) {
  const cod = (location.hash.slice(1).match(/^[A-Za-z0-9]{6}$/) || [''])[0].toUpperCase();
  modo ||= $('#entrada').dataset.modo || (cod ? 'jogador' : 'mestre'); const m = $('#entrada'); m.dataset.modo = modo; m.hidden = false; $('#mesa').hidden = true;
  const ant = Object.fromEntries($$('input:not([type=checkbox])', m).map(i => [i.name, i.value])), ras = modo === 'jogador' ? lerRascunho() : null, nomeR = ras && (ras.ficha.nome || 'sem nome');
  m.innerHTML = `<div class="ceu" aria-hidden="true"><svg viewBox="0 0 800 900" preserveAspectRatio="xMidYMax slice"><circle cx="520" cy="300" r="170" fill="#f0c24b"/><g fill="#1f2c52"><path d="M0 640 180 470 300 580 430 430 590 600 700 520 800 610V900H0Z"/></g><g fill="#141e38"><path d="M0 760h70v-50l-20-6 80-54 80 54-20 6v50h90v-90l-26-8 116-76 116 76-26 8v90h110v-40l-18-6 74-48 74 48-18 6v40H800V900H0Z"/></g></svg></div>
  <div class="porta"><h1>Mesa Shinobi</h1><p>Fichas, mapa e dados ao vivo para a sua mesa de Shinobi no Sho.</p>
  <div class="quem" role="tablist"><button role="tab" aria-selected="${modo === 'jogador'}" data-do="modo" data-modo="jogador">Sou jogador</button><button role="tab" aria-selected="${modo === 'mestre'}" data-do="modo" data-modo="mestre">Sou o mestre</button></div>
  <form id="login">${modo === 'jogador' ? `<label class="cp"><span>Código da mesa</span><input name="cod" required maxlength="6" minlength="6" autocapitalize="characters" autocomplete="off" value="${esc(ant.cod || cod)}"></label>` : ''}
  <label class="cp"><span>Nome</span><input name="nome" required maxlength="30" autocomplete="username" value="${esc(ant.nome || '')}"></label><label class="cp"><span>Senha</span><input name="senha" type="password" required minlength="3" maxlength="60" autocomplete="current-password"></label>
  ${ras ? `<label class="ck"><input type="checkbox" name="levar" ${ras.usada[ant.cod || cod] ? '' : 'checked'}><span>Entrar com a ficha que criei: <b>${esc(nomeR)}</b></span></label>` : ''}
  <p class="erro" role="alert">${esc(erro)}</p><button class="bt forte">${modo === 'jogador' ? 'Entrar na mesa' : 'Abrir minha mesa'}</button></form>
  ${modo === 'jogador' ? `<div class="antes"><button class="bt larga" data-do="criador">${ras ? 'Continuar minha ficha' : 'Criar minha ficha antes de entrar'}</button><p class="nota">${ras ? 'Se você já tem uma ficha nessa mesa, a que você criou aqui entra no lugar dela.' : 'Monte tudo com calma, com ajuda dos livros ao lado. A mesa não precisa estar aberta.'}</p></div>` : ''}
  <p class="nota">${modo === 'jogador' ? 'Primeira vez na mesa? O nome e a senha que você digitar ficam sendo os seus. Não use uma senha que você usa em outro lugar.' : 'Primeira vez? O nome e a senha que você digitar criam a mesa. Ela fica salva neste navegador, então abra sempre no mesmo.'}</p>
  ${modo === 'mestre' ? '<button class="bt fantasma" data-do="abrirArquivo">Abrir mesa salva em .json</button>' : ''}</div>`;
}
async function entrar(e) {
  e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), nome = d.nome.trim(); if (!nome) return;
  const b = $('#login button'); b.disabled = true; const h = await resumo(nome, d.senha);
  if ($('#entrada').dataset.modo === 'mestre') {
    const contas = local.ler('mestres', {}), k = chave(nome); if (Object.hasOwn(contas, k) && contas[k].hash !== h) return telaEntrada('Senha errada para esse mestre.');
    if (!Object.hasOwn(contas, k)) { contas[k] = { nome, hash: h, cod: novoCodigo() }; local.gravar('mestres', contas); }
    abrirMestre(k);
  } else abrirJogador(d.cod.toUpperCase(), nome, h, true, d.levar ? lerRascunho() : null);
}
function sessao(s) { local.gravar('sessao', s); }
function mostrarMesa() { $('#entrada').hidden = true; $('#entrada').textContent = ''; $('#mesa').hidden = false; $('#mesa').className = gm() ? 'gm' : 'pj'; $('#mesa').dataset.painel = 'quadro'; const w = local.ler('doca'); if (w) $('#mesa').style.setProperty('--doca', w + 'px'); $('#fala-sec').hidden = !gm(); }

// ---------- mestre ----------
async function abrirMestre(k) {
  const c = local.ler('mestres', {})[k]; if (!c) { sessao(null); return telaEntrada(); }
  let s; try { s = await lerMesa(c.cod); } catch (e) { return telaEntrada('Este navegador não deixou abrir o salvamento. Saia do modo anônimo e tente de novo.'); }
  if (s) { try { s = lerArquivo({ app: 'mesa-shinobi', ...s }); } catch { s = null; } } s ||= { estado: novoEstado(c.cod, c.nome), imagens: {} }; s.estado.codigo = c.cod;
  Object.assign(A, { papel: 'mestre', key: k, cod: c.cod, rede: 'ligando' }); sessao({ papel: 'mestre', k }); navigator.storage?.persist?.();
  const visivel = (con, t) => mesa.S.fichas[t.ficha] && mesa.enxerga({ key: con.key }, t);
  mesa = new Mesa(s.estado, s.imagens, {
    mudou() { salvar(); transmitir(); },
    fx(e, chaves) { mostrarFx(e); for (const x of host.conns) if (x.key && (!chaves || chaves.includes(x.key))) host.mandar(x, { t: 'fx', e }); },
    aviso(q, t) { if (q?.mestre) torrada(t); else for (const x of host.conns) if (x.key === q?.key) host.mandar(x, { t: 'av', txt: t }); },
    move(t, q) { moverEl(t.id, t.x, t.y); for (const x of host.conns) if (x.key && x.key !== q.key && visivel(x, t) && t.cena === mesa.S.cena) host.mandar(x, { t: 'mv', id: t.id, x: t.x, y: t.y }); },
    acervo(id) { A.acSel = id; A.selO = ''; A.rolarForm = true; }, objeto(id) { A.selO = id; A.sel = ''; A.acSel = ''; }, set(id) { A.set = id; }, nota(id) { A.notaNova = id; },
    criada(id) { if (mesa.S.fichas[id]?.besta) { A.bestaSel = id; return; } A.selO = ''; if (A.doca !== 'besta') { A.doca = 'fichas'; A.abertas.add(id); A.rolarPara = id; } const t = mesa.tokenDe(id); if (t) A.sel = t.id; },
    fimDuelo(key) { for (const x of host.conns) if (x.key === key) host.mandar(x, { t: 'du0' }); },
    expulsar(key) { for (const x of host.conns) if (x.key === key) { host.mandar(x, { t: 'no', txt: 'O mestre removeu você desta mesa.', fim: 1 }); setTimeout(() => x.close(), 500); } },
  });
  host = new Anfitriao(c.cod, {
    estado(e) { A.rede = e; desenharTopo(); },
    dado(con, d) {
      if (d.t === 'oi') {
        if (typeof d.nome !== 'string' || !d.nome.trim() || typeof d.hash !== 'string' || !/^[0-9a-f]{64}$/.test(d.hash)) return;
        const key = chave(d.nome), agora = Date.now(); con.erros = (con.erros || 0); if (con.erros > 5) return con.close();
        const err = mesa.entrar(key, d.nome.trim(), d.hash, d.copia, !!d.editada, !!d.nova); if (err) { con.erros++; return host.mandar(con, { t: 'no', txt: err }); }
        con.key = key; con.imgs = new Set(); host.mandar(con, { t: 'ok' }); transmitir();
      } else if (d.t === 'a' && con.key) mesa.acao({ key: con.key }, d.a);
      else if (d.t === 'img?' && con.key) con.imgs.delete(d.id);
    },
    saiu(con) { if (con.key && ![...host.conns].some(x => x.key === con.key)) { mesa.online.delete(con.key); mesa.duelos.delete(con.key); transmitir(); desenhar(); } },
  });
  mostrarMesa(); transmitir();
}
let tSalvar, tMax; const persistir = async () => { clearTimeout(tSalvar); clearTimeout(tMax); tMax = 0; if (!mesa) return; try { await salvarMesa(mesa.S.codigo, { estado: JSON.parse(JSON.stringify(mesa.S)), imagens: { ...mesa.usadas() } }); A.erroSalvar = false; } catch (e) { console.error(e); if (!A.erroSalvar) torrada('O navegador não conseguiu salvar. Baixe a mesa em .json para não perder nada.'); A.erroSalvar = true; } };
function salvar() { clearTimeout(tSalvar); tSalvar = setTimeout(persistir, 500); tMax ||= setTimeout(persistir, 3000); }
let tTx; function transmitir() {
  if (tTx) return; tTx = setTimeout(() => {
    tTx = 0; if (!mesa || !host) return;
    A.V = mesa.visao({ mestre: true }); A.img = { get: i => mesa.img[i] }; desenhar();
    const cache = {};
    for (const c of host.conns) if (c.key) {
      const v = cache[c.key] ||= mesa.visao({ key: c.key }); host.mandar(c, { t: 'v', v });
      for (const i of new Set([v.cena.img, ...v.tokens.map(t => t.img), ...Object.values(v.fichas).flatMap(f => [f.img, ...f.itens.map(i => i.img)]), ...v.objs.map(o => o.img)])) if (i && !c.imgs.has(i) && mesa.img[i]) { c.imgs.add(i); host.mandar(c, { t: 'as', id: i, d: mesa.img[i] }); }
    }
  }, 40);
}

// ---------- jogador ----------
const kCopia = () => `copia.${A.cod}.${A.key}`;
function abrirJogador(cod, nome, hash, novo, levar) {
  const key = chave(nome); Object.assign(A, { papel: 'jogador', key, cod, nome, hash, rede: 'ligando', img: new Map(), V: null, dentro: false });
  const s = { papel: 'jogador', cod, nome, hash }; history.replaceState(null, '', location.pathname + location.search + '#' + cod);
  const copia = local.ler(kCopia());
  if (copia && copia.hash === hash) { offline(copia.ficha); mostrarMesa(); desenhar(); } else if (novo) { $('#login button').textContent = 'Procurando a mesa…'; } else { telaEntrada(); }
  guest = new Convidado(cod, {
    aberto() { const c = local.ler(kCopia()), b = c && c.hash === hash ? c : null; guest.mandar(levar ? { t: 'oi', nome, hash, copia: { ...levar.ficha, nome: levar.ficha.nome.trim() || nome, imgData: levar.img }, editada: true, nova: true } : { t: 'oi', nome, hash, copia: b ? { ...b.ficha, imgData: b.img } : null, editada: !!b?.editada }); },
    estado(e, m) {
      A.rede = 'fora'; A.motivo = m; A.dentro = false; fecharDefesa(); if (A.V) { const f = Object.values(A.V.fichas)[0]; if (f) offline(f); desenhar(); }
      else { guest.fechar(); telaEntrada(m === 'ausente' ? 'Não achei essa mesa aberta. Confira o código e veja se o mestre já abriu o site.' : 'Não consegui conectar ao mestre. Tente de novo ou troque de rede (Wi-Fi ou dados móveis).'); }
    },
    dado(d) {
      if (d.t === 'v') { A.V = d.v; if (!A.dentro) return; guardarCopia(false); if ($('#mesa').hidden) mostrarMesa(); desenhar(); }
      else if (d.t === 'as') { if (/^data:image\//.test(d.d)) { A.img.set(d.id, d.d); guardarCopia(false); desenhar(true); } }
      else if (d.t === 'mv') moverEl(d.id, d.x, d.y); else if (d.t === 'fx') mostrarFx(d.e); else if (d.t === 'av') torrada(d.txt); else if (d.t === 'du0') { A.duEnv = ''; FAZ.dueloFim(); }
      else if (d.t === 'ok') { A.rede = 'ok'; A.dentro = true; A.duEnv = ''; sessao(s); if (levar) { const r = lerRascunho(); if (r) { r.usada[cod] = true; guardarRascunho(r); } levar = null; } }
      else if (d.t === 'no') { guest.fechar(); sessao(null); if (d.fim) local.gravar(kCopia(), null); A.V = null; telaEntrada(d.txt, 'jogador'); }
    },
  });
}
function guardarCopia(editada) { const f = Object.values(A.V?.fichas || {})[0]; if (!f) return; const c = { hash: A.hash, ficha: f, editada, img: A.img.get(f.img) || '' }; if (!local.gravar(kCopia(), c)) local.gravar(kCopia(), { ...c, img: '' }); if (c.img) A.img.set(f.img, c.img); }
function offline(f) { const c = local.ler(kCopia()); if (c?.img && f.img) A.img.set(f.img, c.img); A.V = { nome: 'Mesa fechada', codigo: A.cod, cfg: {}, cena: { id: 'off', nome: '', img: '', w: 1400, h: 900, cel: 70, ox: 0, oy: 0, grade: true, metro: 1 }, cenas: [], fichas: { [f.id]: f }, tokens: [], jogadores: [], ini: { ativa: false, ordem: [] }, objs: [], notas: [], log: A.V?.log || [], pend: [], off: true }; A.abertas.add(f.id); }

function enviar(a) {
  if (gm()) return mesa.acao({ mestre: true }, a);
  if (A.dentro && guest.mandar({ t: 'a', a })) return;
  const f = A.V?.fichas[a.ficha]; if (!f) return torrada('A mesa está fechada. Espere o mestre abrir.');
  if (!['set', 'add', 'tirar', 'energia', 'usar'].includes(a.t)) return torrada('Isso só funciona com o mestre conectado. A ficha você pode editar à vontade.');
  const S = { ...novoEstado('OFFLIN', ''), fichas: { [f.id]: f }, jogadores: { [A.key]: { nome: A.nome, ficha: f.id } } }, m = new Mesa(S, {}, { mudou() { }, fx() { }, aviso(q, t) { torrada(t); }, move() { } });
  m.acao({ key: A.key }, a); A.V.fichas = { [f.id]: S.fichas[f.id] }; guardarCopia(true); desenhar();
}

// ---------- desenho ----------
let ped; function desenhar(so) { if (ped) return; ped = requestAnimationFrame(() => { ped = 0; if (!A.V || $('#mesa').hidden) return; desenharTopo(); desenharDoca(); desenharQuadro(); desenharObjs(); desenharNevoa(); desenharAcoes(); desenharDadoGM(); desenharDuelo(); contarDuelo(); desenharPreparos(); desenharLinhas(); desenharIni(); desenharLog(); desenharDefesa(); }); }
const html = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; return true; } return false; };
// Imagem grande vira endereço blob: o navegador não relê megabytes a cada redesenho e o GIF não recomeça.
const blobs = new Map(), ERRO_IMG = e => e?.amigo || 'Não consegui abrir essa imagem.';
function verImg(i) {
  const d = i && A.img.get(i); if (!d || d.length < 60000) return d || ''; const b = blobs.get(i); if (b?.d === d) return b.u; if (b) URL.revokeObjectURL(b.u);
  const [, tipo, b64] = d.match(/^data:(image\/\w+);base64,([^]*)$/) || []; if (!tipo) return d; const s = atob(b64), a = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) a[k] = s.charCodeAt(k);
  const u = URL.createObjectURL(new Blob([a], { type: tipo })); blobs.set(i, { d, u }); return u;
}
const foto = (i, nome, cls = '') => { const u = verImg(i); return u ? `<img class="foto ${cls}" src="${u}" alt="" draggable="false">` : `<span class="foto letra ${cls}" aria-hidden="true">${esc((nome || '?').trim().slice(0, 1).toUpperCase())}</span>`; };

function desenharTopo() {
  const V = A.V; if (!V) return; const est = { ok: ['ok', 'Ao vivo'], ligando: ['espera', 'Conectando'], religando: ['espera', 'Reconectando'], ocupado: ['ruim', 'Mesa aberta em outra aba ou aparelho'], fora: ['ruim', 'Mestre fora do ar'] }[A.rede] || ['espera', 'Conectando'];
  html($('#topo'), `<strong class="titulo">${esc(V.nome)}</strong><span class="sinal ${est[0]}">${est[1]}</span>
  ${gm() ? `<button class="bt" data-do="convidar">Convidar <b>${esc(V.codigo)}</b></button><label class="cenas"><span class="so-leitor">Cena</span><select id="cena-sel">${V.cenas.map(c => `<option value="${c.id}" ${c.id === V.cena.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}<option value="+">Nova cena…</option></select></label>
  <button class="bt" data-do="escolherMapa">Trocar mapa</button><button class="bt" data-do="ajustarMapa">Ajustar grade</button><button class="bt ${A.nv ? 'ativo' : ''}" data-do="nevoa">Névoa</button><button class="bt forte" data-do="gerarNPC">Criar NPC</button><span class="vao"></span><button class="bt" data-do="salvarArquivo">Baixar mesa .json</button><button class="bt" data-do="abrirArquivo">Carregar .json</button><button class="bt" data-do="config">Opções</button>` : `<span class="online">${V.jogadores.filter(j => j.on).map(j => esc(j.nome)).join(', ')}</span><span class="vao"></span><button class="bt" data-do="salvarFicha">Baixar ficha .json</button>`}<button class="bt fantasma" data-do="sair">Sair</button>`);
}

const recentes = new Map();
function desenharDoca() {
  const V = A.V, abas = gm() ? { fichas: 'Fichas', besta: 'Bestiário', cena: 'Itens e props', notas: 'Notas', livro: 'Livro' } : { fichas: 'Ficha', notas: 'Notas', livro: 'Livro' }; if (!abas[A.doca]) A.doca = 'fichas';
  html($('#abas-doca'), Object.entries(abas).map(([k, n]) => `<button data-do="doca" data-aba="${k}" aria-pressed="${k === A.doca}">${n}</button>`).join('')); for (const k of ['fichas', 'besta', 'cena', 'notas', 'livro']) $('#d-' + k).hidden = k !== A.doca;
  if (A.doca === 'livro') { livro ||= painelAjuda($('#d-livro'), () => A.V?.fichas[A.temaF] || (gm() ? null : Object.values(A.V?.fichas || {})[0])); if (A.tema) { livro.mostrar(A.tema); A.tema = ''; } }
  const url = verImg, fs = Object.values(V.fichas).filter(f => !f.besta);
  if (A.doca === 'fichas') desenharCartas($('#d-fichas'), gm() ? [['Jogadores', fs.filter(f => f.dono), 'Mande o convite para os jogadores. Cada um que entrar aparece aqui com a ficha completa.', barraJogadores(fs)], ['NPCs', fs.filter(f => !f.dono), 'Use Criar NPC ou puxe alguém do bestiário.', barraDescarte(fs)]] : [['', fs, '']]);
  if (A.doca === 'besta') { const d = $('#d-besta'); if (!d.children.length) d.innerHTML = '<div></div><div class="besta-ficha"></div>'; html(d.children[0], P.besta(V, A, foto)); const f = V.fichas[A.bestaSel]; if (f?.besta) A.abertas.add(f.id); desenharCartas(d.children[1], [['', f?.besta ? [f] : [], '']]); }
  if (A.doca === 'cena') {
    const d = $('#d-cena'), o = V.objs.find(o => o.id === A.selO), a = !o && V.acervo.find(o => o.id === A.acSel), x = o || a; if (!d.children.length) d.innerHTML = '<div></div><div></div>';
    const c = d.children[0], e = x ? x.id + (x.item?.cat || '') + x.tipo + x.img + (x.img && url(x.img) ? 1 : 0) + x.icone + x.nome : ''; if (c._e !== e && !(c._id === x?.id && c.contains(document.activeElement) && document.activeElement.type !== 'checkbox' && document.activeElement.tagName !== 'SELECT' && document.activeElement.tagName !== 'BUTTON')) { c._e = e; c._id = x?.id; c.innerHTML = x ? P.formObj(x, !!o, url) : ''; } if (x) suave(c, x);
    if (A.rolarForm) { A.rolarForm = false; $('#doca').scrollTop = 0; } html(d.children[1], P.cenario(V, A, url));
  }
  if (A.doca === 'notas') {
    const d = $('#d-notas'); if (!d.children.length) d.innerHTML = gm() ? '<p class="nota">Tudo aqui é só seu, a menos que você marque para mostrar.</p><button class="bt" data-do="notaNova">Nova nota</button><div class="lista"></div>' : '<div class="lista"></div><p class="nota">As suas anotações ficam na aba Notas da ficha.</p>';
    const l = d.querySelector('.lista'); if (!gm()) return html(l, V.notas.map(n => P.nota(n)).join('') || '<p class="vazio">O mestre ainda não compartilhou nenhuma nota.</p>');
    const e = V.notas.map(n => n.id + n.pub).join(); if (l._e !== e) { const ab = $$('details[open]', l).map(x => x.dataset.item); l._e = e; l.innerHTML = V.notas.map(n => P.nota(n, true)).join('') || '<p class="vazio">Crie notas para segredos, pistas e roteiro da sessão.</p>'; for (const x of $$('details', l)) if (ab.includes(x.dataset.item) || x.dataset.item === A.notaNova) x.open = true; A.notaNova = ''; }
    for (const x of $$('[data-nota]', l)) suave(x, V.notas.find(n => n.id === x.dataset.nota));
  }
}
const noMapaJa = id => A.V.tokens.some(t => t.ficha === id);
function barraJogadores(fs) {
  const n = fs.filter(f => f.dono && !noMapaJa(f.id)).length, fora = mesa.S.fora || [];
  return `${fs.some(f => f.dono) ? '<button class="bt mini forte" data-do="dar">Dar aos jogadores</button>' : ''}${n > 1 ? '<button class="bt mini" data-do="todosNoMapa">Colocar todos no mapa</button>' : ''}${fora.map(x => `<span class="fora"><button class="bt mini" data-do="voltarJogador" data-key="${esc(x.key)}">Trazer ${esc(x.ficha.nome)} de volta</button><button class="bt mini fantasma" data-do="esquecerJogador" data-key="${esc(x.key)}" aria-label="Apagar ${esc(x.ficha.nome)} de vez">Apagar</button></span>`).join('')}`;
}
function barraDescarte(fs) {
  const n = fs.filter(f => !f.dono && R.estado(f)).length, v = mesa.descarte?.fichas;
  return `${n > 1 ? `<button class="bt mini" data-do="descartarTodos">Descartar os ${n} derrotados</button>` : ''}${v ? `<button class="bt mini fantasma" data-do="voltarDescarte">Trazer de volta ${v.length > 1 ? `os ${v.length} descartados` : esc(v[0].nome)}</button>` : ''}`;
}
function desenharCartas(d, grupos) {
  const V = A.V, on = new Set(V.jogadores.filter(j => j.on).map(j => j.key));
  const ids = grupos.map(g => g[0] + g[1].map(f => f.id).join()).join('|');
  if (d._ids !== ids) {
    const vivos = new Map($$('.carta', d).map(e => [e.dataset.ficha, e])), dc = $('#doca'); d._ids = ids; const y = dc.scrollTop; d.textContent = '';
    for (const [n, l, vazio] of grupos) { if (n) d.insertAdjacentHTML('beforeend', `<h2>${n}</h2><div class="fila extra"></div>`); if (!l.length && vazio) d.insertAdjacentHTML('beforeend', `<p class="vazio">${vazio}</p>`); for (const f of l) { let e = vivos.get(f.id); if (!e) { e = document.createElement('article'); e.className = 'carta'; e.dataset.ficha = f.id; e.innerHTML = '<div class="capa"></div><div class="ens"></div><div class="corpo"></div>'; } d.append(e); } }
    dc.scrollTop = y;
  }
  const nomeados = grupos.filter(g => g[0]); $$('.extra', d).forEach((e, i) => { html(e, nomeados[i]?.[3] || ''); e.hidden = !nomeados[i]?.[3]; });
  const selF = V.tokens.find(t => t.id === A.sel)?.ficha;
  for (const e of $$('.carta', d)) {
    const f = V.fichas[e.dataset.ficha], ab = !gm() || A.abertas.has(f.id), aba = A.aba[f.id] || 'combate'; e.classList.toggle('aberta', ab); e.classList.toggle('sel', f.id === selF && gm());
    const semTk = gm() && !f.besta && !noMapaJa(f.id), fora = gm() && !f.dono && !f.besta && R.estado(f), capa = e.children[0], u = f.img + (A.img.get(f.img) ? 1 : 0) + ab + f.nome[0] + (fora ? 'x' : '') + (semTk ? 't' : '');
    if (capa._u !== u) { capa._u = u; capa.innerHTML = `<button class="retrato" data-do="trocarFoto" title="Trocar foto">${foto(f.img, f.nome)}</button><div class="quem-e"><input class="nome" data-p="nome" aria-label="Nome do personagem" value="${esc(f.nome)}"><div class="sub"></div></div>${fora ? '<button class="bt mini perigo" data-do="descartar">Descartar</button>' : ''}${semTk && !fora ? '<button class="bt mini forte" data-do="porNoMapa">Pôr no mapa</button>' : ''}${gm() ? `<button class="bt mini abre" data-do="abrir" aria-expanded="${ab}">${ab ? 'Fechar' : 'Ver ficha'}</button>` : ''}`; }
    const j = f.dono && V.jogadores.find(j => j.key === f.dono);
    html(capa.querySelector('.sub'), `${gm() && f.dono ? `<i class="ponto ${on.has(f.dono) ? 'on' : ''}" title="${on.has(f.dono) ? 'Conectado' : 'Desconectado'}"></i>${esc(j?.nome)}, ` : ''}NC ${f.nc} ${esc(f.capanga ? 'Capanga' : f.chefe ? 'Chefe' : f.nivel)}${R.estado(f) ? ` <b class="est">${R.estado(f)}</b>` : ''}${gm() ? `<span class="hcs">CC ${R.hc(f, 'cc')} &nbsp;CD ${R.hc(f, 'cd')} &nbsp;ESQ ${R.hc(f, 'esq')} &nbsp;LM ${R.hc(f, 'lm')}</span>` : ''}`);
    html(e.children[1], energias(f));
    const c = e.children[2]; if (!ab) { c.textContent = ''; c._e = ''; suave(e, f); continue; }
    const es = estrutura(f, aba) + gm(); if (c._e !== es) { const abertos = $$('details[open]', c).map(x => x.dataset.item), novo = c._a === aba; c._e = es; c._a = aba; c.innerHTML = corpo(f, aba, gm()); if (novo) for (const x of $$('details', c)) if (abertos.includes(x.dataset.item)) x.open = true; }
    suave(e, f);
  }
  if (A.rolarPara) { const e = d.querySelector(`[data-ficha="${CSS.escape(A.rolarPara)}"]`); if (e) { A.rolarPara = ''; const dc = $('#doca'); dc.scrollTo({ top: dc.scrollTop + e.getBoundingClientRect().top - dc.getBoundingClientRect().top - 52, behavior: calmo ? 'auto' : 'smooth' }); } }
}
function suave(e, f) {
  for (const i of $$('[data-p]', e)) {
    const p = i.dataset.p, r = recentes.get(f.id + p); if (i === document.activeElement && i.type !== 'checkbox' && i.tagName !== 'SELECT' || r && Date.now() - r < 900) continue;
    let v = R.ler(f, p); if (/^en\.\w+\.max$/.test(p)) { const k = p.split('.')[1]; v = R.maxEn(f, k); i.disabled = f.en[k].auto; }
    if (i.type === 'checkbox') i.checked = !!v; else if (i.value !== String(v ?? '')) i.value = v ?? '';
  }
  for (const i of $$('[data-ic]', e)) { const it = f.itens.find(x => x.id === i.dataset.ic); if (it) html(i, P.figura({ ...it, tipo: 'item' }, verImg)); }
  for (const i of $$('[data-c]', e)) { const v = String(calc(f, i.dataset.c)); if (i.textContent !== v) i.textContent = v; }
  for (const i of $$('[data-t]', e)) { const v = R.ler(f, i.dataset.t); if (i.textContent !== v) i.textContent = v; }
}

// ---------- mapa ----------
const els = new Map();
function desenharQuadro() {
  const V = A.V, c = V.cena, p = $('#palco'), m = $('#mapa'), g = $('#malha');
  p.style.width = c.w + 'px'; p.style.height = c.h + 'px'; const u = c.img && verImg(c.img); m.hidden = !u; if (u && m._i !== c.img) { m._i = c.img; m.src = u; }
  g.style.cssText = `background-size:${c.cel}px ${c.cel}px;background-position:${c.ox}px ${c.oy}px;${c.grade ? '' : 'display:none'}`; p.classList.toggle('sem-mapa', !c.img);
  html($('#convite'), V.off ? '<p><b>A mesa está fechada.</b> Assim que o mestre abrir, você entra sozinho. Enquanto isso, pode editar a sua ficha: as mudanças vão junto.</p>' : ''); $('#convite').hidden = !V.off;
  const k = c.id + c.w + 'x' + c.h; if (A.cenaVista !== k) { A.cenaVista = k; enquadrar(); }
  const vivos = new Set(), vez = V.ini.daVez, lados = confrontos(), atacam = new Set(lados.map(d => d.atk)), defendem = new Set(lados.flatMap(d => d.defs));
  for (const t of V.tokens) {
    vivos.add(t.id); let e = els.get(t.id); if (!e) { e = document.createElement('div'); e.dataset.token = t.id; els.set(t.id, e); $('#tokens').append(e); }
    e.className = `token ${t.tipo}${t.capanga ? ' capanga' : ''}${t.chefe ? ' chefe' : ''}${t.oculto ? ' oculto' : ''}${t.id === A.sel ? ' sel' : ''}${t.id === vez ? ' vez' : ''}${t.est ? ' caiu' : ''}${A.mira?.alvos.has(t.id) || defendem.has(t.id) ? ' alvo' : ''}${atacam.has(t.id) ? ' atacante' : ''}${t.ficha ? ' meu' : ''}${t.livre && t.img ? ' livre' : ''}`; for (const [k, v] of [['--rot', (t.rot || 0) + 'deg'], ['--fx', t.fx ? -1 : 1], ['--fy', t.fy ? -1 : 1]]) e.style.setProperty(k, v);
    e.tabIndex = 0; e.setAttribute('role', 'button'); e.setAttribute('aria-label', t.nome);
    if (arr?.alca && arr.b.id === t.id) continue; e.style.width = c.cel * t.tam + 'px'; e.style.fontSize = `max(${c.cel * .15}px, calc(10.5px / var(--z)))`; if (arr?.id !== t.id) por(e, t.x, t.y, c); e._xy = [t.x, t.y];
    const tags = [...t.cond.map(x => R.COND[x]?.n), t.sangra ? `Sangrando ${t.sangra}` : ''].filter(Boolean);
    html(e, `${atacam.has(t.id) ? '<div class="papel a">Ataca</div>' : defendem.has(t.id) ? '<div class="papel d">Defende</div>' : ''}<div class="disco">${foto(t.img, t.nome)}${t.est ? `<em>${t.est}</em>` : ''}</div>${tags.length ? `<div class="tags">${esc(tags.slice(0, 2).join(', '))}${tags.length > 2 ? ` +${tags.length - 2}` : ''}</div>` : ''}<div class="placa"><span class="tn">${esc(t.nome)}</span>${(t.capanga ? ['vit'] : Object.keys(R.EN)).map(k => barra(k, ...t.en[k], t.num ? t.en[k].join('/') : t.en[k][0] + '%')).join('')}</div>`);
  }
  for (const [i, e] of els) if (!vivos.has(i)) { e.remove(); els.delete(i); }
  if (A.sel && !vivos.has(A.sel)) A.sel = '';
}
function por(e, x, y, c = A.V.cena) { e.style.transform = `translate(${c.ox + x * c.cel}px,${c.oy + y * c.cel}px)`; }
function moverEl(id, x, y) { const e = els.get(id), t = A.V?.tokens.find(t => t.id === id); if (t) { t.x = x; t.y = y; } if (e && arr?.id !== id) por(e, x, y); if (t) desenharLinhas(); }
function aplicar() { const v = A.vista; $('#palco').style.transform = `translate(${v.x}px,${v.y}px) scale(${v.z})`; $('#palco').style.setProperty('--z', Math.max(.35, v.z)); $('#alcas').style.setProperty('--zr', v.z); }
function enquadrar() { const q = $('#quadro').getBoundingClientRect(), c = A.V.cena, b = Math.max(62, $('#acoes').offsetHeight); if (!q.width) return; const z = Math.min(q.width / c.w, (q.height - b) / c.h) * .97; A.vista = { z, x: (q.width - c.w * z) / 2, y: (q.height - b - c.h * z) / 2 }; aplicar(); }
function zoom(f, px, py) { const v = A.vista, q = $('#quadro').getBoundingClientRect(); px ??= q.width / 2; py ??= q.height / 2; const z = Math.min(4, Math.max(.12, v.z * f)); v.x = px - (px - v.x) * z / v.z; v.y = py - (py - v.y) * z / v.z; v.z = z; aplicar(); }

let arr = null; const dedos = new Map(); let pinca = 0, ultEnvio = 0;
const quadro = $('#quadro');
quadro.addEventListener('wheel', e => { if (e.target.closest('#acoes,#duelo,#barra-nevoa')) return; e.preventDefault(); const q = quadro.getBoundingClientRect(); zoom(Math.exp(-Math.max(-100, Math.min(100, e.deltaY)) * .0022), e.clientX - q.left, e.clientY - q.top); }, { passive: false });
quadro.addEventListener('pointerdown', e => {
  if (e.target.closest('#acoes,#zoom,#aviso-mira,#barra-nevoa,#duelo,#dados,#convite') || e.button > 1 || !A.V) return;
  dedos.set(e.pointerId, [e.clientX, e.clientY]); quadro.setPointerCapture(e.pointerId);
  if (dedos.size === 2) { if (arr?.t) por(els.get(arr.id), ...els.get(arr.id)._xy); arr = null; const [a, b] = [...dedos.values()]; pinca = Math.hypot(a[0] - b[0], a[1] - b[1]); return; }
  if (A.nv && A.V.cena.fog?.on && e.button === 0) { arr = { pinta: 1, ini: noMapa(e) }; return pintar(e); }
  const al = e.button === 0 && e.target.closest('[data-alca]'); if (al) { const o = A.V.objs.find(o => o.id === A.selO), t = A.V.tokens.find(t => t.id === A.sel); arr = { alca: al.dataset.alca, b: caixa(o || t, !!o), p0: emQuadros(e) }; return; }
  const el = e.button === 0 && e.target.closest('.token'), oe = e.button === 0 && !el && !A.mira && e.target.closest('.objeto'), ob = oe && A.V.objs.find(o => o.id === oe.dataset.obj), t = el && A.V.tokens.find(t => t.id === el.dataset.token);
  arr = { sx: e.clientX, sy: e.clientY, vx: A.vista.x, vy: A.vista.y, id: t?.id, t: t && t.ficha && !A.mira ? t : null, tok: t, ob, o: null, mexeO: ob && gm() && !ob.preso, andou: false, x: t?.x, y: t?.y };
});
quadro.addEventListener('pointermove', e => {
  if (!dedos.has(e.pointerId)) return; dedos.set(e.pointerId, [e.clientX, e.clientY]);
  if (dedos.size === 2) { const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), q = quadro.getBoundingClientRect(); if (pinca) zoom(d / pinca, (a[0] + b[0]) / 2 - q.left, (a[1] + b[1]) / 2 - q.top); pinca = d; return; }
  if (!arr) return; if (arr.pinta) return pintar(e); if (arr.alca) return puxarAlca(e); const dx = e.clientX - arr.sx, dy = e.clientY - arr.sy; if (!arr.andou && Math.hypot(dx, dy) < 5) return; arr.andou = true;
  if (arr.mexeO) { const c = A.V.cena, el = elsO.get(arr.ob.id); if (!el) { arr = null; return; } arr.o = arr.ob; arr.x = arr.ob.x + dx / A.vista.z / c.cel; arr.y = arr.ob.y + dy / A.vista.z / c.cel; el.style.transform = `translate(${c.ox + arr.x * c.cel}px,${c.oy + arr.y * c.cel}px)`; if (arr.ob.id === A.selO) porAlcas({ ...caixa(arr.ob, true), x: arr.x, y: arr.y }); }
  else if (arr.t) { const c = A.V.cena; arr.x = arr.t.x + dx / A.vista.z / c.cel; arr.y = arr.t.y + dy / A.vista.z / c.cel; if (!arr.o) { arr.o = [arr.t.x, arr.t.y]; arr.t = { ...arr.t }; } const el = els.get(arr.id); if (!el) { arr = null; return; } el.classList.add('indo'); por(el, arr.x, arr.y); if (arr.id === A.sel && gm()) porAlcas({ ...caixa(arr.t, false), x: arr.x, y: arr.y });
    el.dataset.dist = `${Math.round(Math.max(Math.abs(Math.round(arr.x) - arr.o[0]), Math.abs(Math.round(arr.y) - arr.o[1])) * c.metro * 10) / 10} m`;
    if (Date.now() - ultEnvio > 60) { ultEnvio = Date.now(); enviar({ t: 'mover', id: arr.id, x: +arr.x.toFixed(2), y: +arr.y.toFixed(2) }); } }
  else { A.vista.x = arr.vx + dx; A.vista.y = arr.vy + dy; aplicar(); }
});
const solta = e => {
  dedos.delete(e.pointerId); if (dedos.size < 2) pinca = 0; const a = arr; if (a?.pinta) { pintar(e, true); arr = null; return; } arr = null; if (!a) return;
  if (a.alca) { const n = a.n; if (!n || e.type !== 'pointerup') return desenhar(); return enviar(n.obj ? { t: 'objForma', id: n.id, x: n.x, y: n.y, w: n.w, h: n.h, rot: n.rot, estica: n.estica } : { t: 'token', id: n.id, tam: n.w, rot: n.rot }); }
  if (a.mexeO && a.andou) { const g = e.altKey || a.ob.w % 1 || a.ob.h % 1 ? 4 : 2; return enviar({ t: 'objMover', id: a.ob.id, x: Math.round(a.x * g) / g, y: Math.round(a.y * g) / g }); }
  if (a.andou && a.t) { const el = els.get(a.id), c = A.V.cena, x = Math.max(0, Math.min(Math.ceil(c.w / c.cel) - 1, Math.round(a.x))), y = Math.max(0, Math.min(Math.ceil(c.h / c.cel) - 1, Math.round(a.y))); if (el) { el.classList.remove('indo'); delete el.dataset.dist; } moverEl(a.id, x, y); enviar({ t: 'mover', id: a.id, x, y, fim: 1 }); }
  else if (!a.andou && e.type === 'pointerup') a.ob && (gm() || a.ob.tipo === 'item') ? tocarObj(a.ob.id) : tocar(a.tok);
};
quadro.addEventListener('pointerup', solta); quadro.addEventListener('pointercancel', solta);
quadro.addEventListener('keydown', e => { const oe = e.target.closest?.('.objeto'); if (oe && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return tocarObj(oe.dataset.obj); } const el = e.target.closest?.('.token'); if (!el) return; const t = A.V.tokens.find(t => t.id === el.dataset.token), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tocar(t); } else if (d && t.ficha) { e.preventDefault(); enviar({ t: 'mover', id: t.id, x: Math.max(0, t.x + d[0]), y: Math.max(0, t.y + d[1]), fim: 1 }); } });
function tocarObj(id) { A.selO = A.selO === id ? '' : id; A.sel = ''; A.acSel = ''; desenhar(); }
let puxando = null;
document.addEventListener('dragstart', e => { const x = e.target.closest?.('[data-arrasta]'); if (!x) return; puxando = { q: x.dataset.arrasta, id: x.dataset.id }; e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData('text/plain', x.querySelector('b')?.textContent || ''); });
document.addEventListener('dragend', () => { puxando = null; quadro.classList.remove('solte'); });
quadro.addEventListener('dragover', e => { if (puxando) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; quadro.classList.add('solte'); } }); quadro.addEventListener('dragleave', () => quadro.classList.remove('solte'));
quadro.addEventListener('drop', e => { if (!puxando) return; e.preventDefault(); quadro.classList.remove('solte'); const c = A.V.cena, [mx, my] = noMapa(e), x = Math.max(0, Math.floor((mx - c.ox) / c.cel)), y = Math.max(0, Math.floor((my - c.oy) / c.cel)); enviar(puxando.q === 'besta' ? { t: 'puxar', ficha: puxando.id, x, y } : { t: 'objPor', id: puxando.id, x, y }); puxando = null; });
function tocar(t) {
  if (A.mira) { if (!t) return; if (A.mira.area) { A.mira.alvos.has(t.id) ? A.mira.alvos.delete(t.id) : A.mira.alvos.add(t.id); desenharMira(); desenhar(); } else { A.mira.alvos.add(t.id); disparar(); } return; }
  A.selO = ''; A.sel = t && A.sel !== t.id ? t.id : t ? A.sel : ''; if (t && gm() && t.ficha) { A.doca = 'fichas'; A.abertas.add(t.ficha); A.rolarPara = t.ficha; } desenhar();
}
function mirar(fid, aid) { const f = A.V.fichas[fid], a = f && R.ataquesDe(f).find(x => x.id === aid); if (!a) return; if (A.V.off) return torrada('Só dá para atacar com a mesa aberta.'); A.mira = { ficha: fid, ataque: aid, nome: a.nome, quem: f.nome, area: a.area, alvos: new Set(), mod: 0 }; $('#mesa').dataset.painel = 'quadro'; desenharMira(); desenhar(); }
function desenharMira() { const m = A.mira, e = $('#aviso-mira'); e.hidden = !m; quadro.classList.toggle('mirando', !!m); if (!m) return; e.innerHTML = `<p><b>${esc(m.quem)}: ${esc(m.nome)}.</b> ${m.area ? `Toque em cada alvo (${m.alvos.size} marcados).` : 'Toque no alvo.'}</p><label class="cp n"><span>Modificador</span><input type="number" id="mira-mod" value="${m.mod}"></label><label class="ck"><input type="checkbox" id="mira-sim" ${m.sim ? 'checked' : ''}><span>Simular 8 (só contra capangas)</span></label>${m.area ? `<button class="bt forte" data-do="disparar" ${m.alvos.size ? '' : 'disabled'}>Rolar ataque</button>` : ''}<button class="bt" data-do="largar">Cancelar</button>`; }
function disparar() { const m = A.mira; if (!m?.alvos.size) return; enviar({ t: 'atacar', ficha: m.ficha, ataque: m.ataque, alvos: [...m.alvos], mod: +$('#mira-mod').value || 0, simular: $('#mira-sim').checked }); A.mira = null; desenharMira(); desenhar(); }

const elsO = new Map();
function desenharObjs() {
  const V = A.V, c = V.cena, vivos = new Set(); let z = 0;
  for (const o of V.objs) {
    vivos.add(o.id); let e = elsO.get(o.id); if (!e) { e = document.createElement('div'); e.dataset.obj = o.id; elsO.set(o.id, e); $('#objetos').append(e); }
    e.className = `objeto ${o.tipo}${o.oculto ? ' oculto' : ''}${o.trancado ? ' trancado' : ''}${o.id === A.selO ? ' sel' : ''}${o.estica ? ' estica' : ''}`; e.style.zIndex = ++z; e.style.setProperty('--fx', o.fx ? -1 : 1); e.style.setProperty('--fy', o.fy ? -1 : 1); if (arr?.alca && arr.b.id === o.id) continue; e.style.width = o.w * c.cel + 'px'; e.style.height = o.h * c.cel + 'px'; e.style.setProperty('--rot', o.rot + 'deg'); e.style.setProperty('--em', Math.min(o.w, o.h) * c.cel * .78 + 'px'); if (o.tipo === 'item') { e.tabIndex = 0; e.setAttribute('role', 'button'); e.setAttribute('aria-label', o.nome + (o.trancado ? ', trancado' : '')); }
    if (arr?.o?.id !== o.id) e.style.transform = `translate(${c.ox + o.x * c.cel}px,${c.oy + o.y * c.cel}px)`;
    html(e, `<div class="gira">${P.figura(o, verImg)}</div>${o.trancado ? '<span class="cadeado">🔒</span>' : ''}${o.tipo === 'item' ? `<span class="on">${esc(o.nome)}</span>` : ''}`);
  }
  for (const [i, e] of elsO) if (!vivos.has(i)) { e.remove(); elsO.delete(i); } if (A.selO && !vivos.has(A.selO)) A.selO = '';
  desenharAlcas();
}
/** Alças de tamanho e giro em volta do que está selecionado. Só o mestre. */
function desenharAlcas() {
  const V = A.V, k = $('#alcas'), o = gm() && !A.nv && !A.mira && V.objs.find(o => o.id === A.selO && !o.preso), t = gm() && !A.nv && !A.mira && !o && V.tokens.find(t => t.id === A.sel); k.hidden = !o && !t; if (k.hidden || arr?.alca) return;
  const b = caixa(o || t, !!o); html(k, (o ? ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] : ['se']).map(a => `<i data-alca="${a}"></i>`).join('') + '<i data-alca="r" title="Girar"></i>'); k.className = o ? '' : 'de-token'; porAlcas(b);
}
const caixa = (o, obj) => ({ id: o.id, obj, x: o.x, y: o.y, w: obj ? o.w : o.tam, h: obj ? o.h : o.tam, rot: o.rot || 0 });
function porAlcas(b) { const c = A.V.cena, s = $('#alcas').style; s.width = b.w * c.cel + 'px'; s.height = b.h * c.cel + 'px'; s.transform = `translate(${c.ox + b.x * c.cel}px,${c.oy + b.y * c.cel}px) rotate(${b.obj ? b.rot : 0}deg)`; }
/** Nova forma da caixa `b` quando a alça vai de `p0` até `p` (em quadrados). O lado oposto fica parado, mesmo girado. */
export function moldar(b, alca, p0, p, { livre, fino } = {}) {
  if (alca === 'r') { let g = Math.atan2(p[1] - b.y - b.h / 2, p[0] - b.x - b.w / 2) * 180 / Math.PI + 90; const q = Math.round(g / 45) * 45; g = livre ? Math.round(g / 15) * 15 : Math.abs(g - q) < 4 ? q : Math.round(g); return { ...b, rot: (g % 360 + 360) % 360 }; }
  const r = b.obj ? b.rot * Math.PI / 180 : 0, dx = p[0] - p0[0], dy = p[1] - p0[1], lx = dx * Math.cos(r) + dy * Math.sin(r), ly = dy * Math.cos(r) - dx * Math.sin(r), n2 = v => Math.round(v * 100) / 100;
  if (!b.obj) { let t = Math.max(.5, Math.min(20, b.w + Math.max(lx, ly))); t = fino ? n2(t) : Math.round(t * 4) / 4; return { ...b, w: t, h: t }; }
  const sx = alca.includes('e') ? 1 : alca.includes('w') ? -1 : 0, sy = alca.includes('s') ? 1 : alca.includes('n') ? -1 : 0, L = v => Math.max(.25, Math.min(60, v)); let w = L(b.w + sx * lx), h = L(b.h + sy * ly);
  if (sx && sy && !livre) { const k = Math.min(60 / b.w, 60 / b.h, Math.max(.25 / b.w, .25 / b.h, w / b.w, h / b.h)); w = b.w * k; h = b.h * k; }
  w = n2(w); h = n2(h); const mx = sx * (w - b.w) / 2, my = sy * (h - b.h) / 2, cx = b.x + b.w / 2 + mx * Math.cos(r) - my * Math.sin(r), cy = b.y + b.h / 2 + mx * Math.sin(r) + my * Math.cos(r);
  return { ...b, w, h, x: n2(cx - w / 2), y: n2(cy - h / 2), estica: !sx || !sy || !!livre };
}
const emQuadros = e => { const [x, y] = noMapa(e), c = A.V.cena; return [(x - c.ox) / c.cel, (y - c.oy) / c.cel]; };
function puxarAlca(e) {
  const c = A.V.cena, n = arr.n = moldar(arr.b, arr.alca, arr.p0, emQuadros(e), { livre: e.shiftKey, fino: e.altKey }), el = (n.obj ? elsO : els).get(n.id); if (!el) return;
  arr.andou = true; el.style.width = n.w * c.cel + 'px'; if (n.obj) { el.style.height = n.h * c.cel + 'px'; el.style.setProperty('--em', Math.min(n.w, n.h) * c.cel * .78 + 'px'); el.classList.toggle('estica', !!(n.estica || el.classList.contains('estica'))); por(el, n.x, n.y); } el.style.setProperty('--rot', n.rot + 'deg'); porAlcas(n);
}
function desenharNevoa() {
  const c = A.V.cena, f = c.fog, k = $('#nevoa'); k.hidden = !f?.on;
  if (f?.on) { const ch = f.n + 'x' + f.d; if (k._c !== ch) { k._c = ch; k.width = f.n; k.height = f.m; const x = k.getContext('2d'), im = x.createImageData(f.n, f.m); for (let i = 0; i < f.d.length; i++) if (f.d[i] === '0') { im.data[i * 4] = 11; im.data[i * 4 + 1] = 16; im.data[i * 4 + 2] = 30; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); } k.style.width = f.n * f.t + 'px'; k.style.height = f.m * f.t + 'px'; }
  const b = $('#barra-nevoa'); b.hidden = !A.nv || !gm(); quadro.classList.toggle('pintando', !!A.nv && !!f?.on); if (b.hidden) return; const n = A.nv, op = (g, v, t) => `<button class="bt mini ${n[g] === v ? 'ativo' : ''}" data-do="nvOp" data-g="${g}" data-v="${v}">${t}</button>`;
  html(b, `<label class="ck"><input type="checkbox" id="nv-on" ${f?.on ? 'checked' : ''}><span>Névoa ligada</span></label>${f?.on ? `<div class="grupo">${op('modo', 'revelar', 'Revelar')}${op('modo', 'cobrir', 'Cobrir')}</div><div class="grupo">${op('forma', 'pincel', 'Pincel')}${op('forma', 'area', 'Retângulo')}</div>${n.forma === 'pincel' ? `<label class="ck"><span>Tamanho</span><input type="range" id="nv-tam" min="1" max="10" value="${n.tam}"></label>` : ''}<button class="bt mini" data-do="nvTudo" data-v="1">Revelar tudo</button><button class="bt mini" data-do="nvTudo" data-v="">Cobrir tudo</button>` : '<span class="nota">Ligue para esconder o mapa dos jogadores.</span>'}<button class="bt mini" data-do="nevoa">Pronto</button>`);
}
const noMapa = e => { const q = quadro.getBoundingClientRect(), v = A.vista; return [(e.clientX - q.left - v.x) / v.z, (e.clientY - q.top - v.y) / v.z]; };
function pintar(e, fim) {
  const f = A.V.cena.fog, n = A.nv, [x, y] = noMapa(e); if (!f?.on) return; const v = n.modo === 'revelar' ? 1 : 0;
  if (n.forma === 'area') { const [a, b] = arr.ini, r = $('#nv-area'); r.hidden = !!fim; r.style.cssText = `left:${Math.min(a, x)}px;top:${Math.min(b, y)}px;width:${Math.abs(x - a)}px;height:${Math.abs(y - b)}px`; if (fim) enviar({ t: 'fog', op: 'area', v, x0: Math.floor(Math.min(a, x) / f.t), y0: Math.floor(Math.min(b, y) / f.t), x1: Math.floor(Math.max(a, x) / f.t), y1: Math.floor(Math.max(b, y) / f.t) }); return; }
  const r = n.tam * A.V.cena.cel / 2 / f.t, [ax, ay] = arr.ult || [x, y], pas = Math.max(1, Math.ceil(Math.hypot(x - ax, y - ay) / f.t / Math.max(1, r / 2))), cs = new Set(); arr.ult = [x, y];
  for (let s = 0; s <= pas; s++) { const px = (ax + (x - ax) * s / pas) / f.t, py = (ay + (y - ay) * s / pas) / f.t; for (let j = Math.floor(py - r); j <= py + r; j++) for (let i = Math.floor(px - r); i <= px + r; i++) if (i >= 0 && j >= 0 && i < f.n && j < f.m && Math.hypot(i + .5 - px, j + .5 - py) <= r) cs.add(j * f.n + i); }
  if (cs.size) enviar({ t: 'fog', op: 'pintar', v, cels: [...cs] });
}
function desenharDadoGM() {
  const e = $('#dado-gm'); e.hidden = !gm(); if (!gm()) return; const u = A.V.log.filter(l => l.sec && l.t === 'livre').at(-1);
  html(e, `<p><b>Dado do mestre</b> <small>${u ? `último: ${esc(u.exp)} = <strong>${u.total}</strong>` : 'ninguém mais vê'}</small></p><div>${['2d8', 'd4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100'].map(d => `<button class="bt mini" data-do="dadoGM" data-d="${d}">${d}</button>`).join('')}</div>`);
}
function desenharAcoes() {
  const ob = A.V.objs.find(o => o.id === A.selO), eu = !gm() && Object.values(A.V.fichas)[0];
  if (ob) return html($('#acoes'), `<div class="ac-quem ac-obj">${P.figura(ob, verImg)}<div><b>${esc(ob.nome)}</b><small>${ob.item ? esc([R.CATS[ob.item.cat], ob.item.qtd > 1 ? `${ob.item.qtd} unidades` : '', R.resumoItem(ob.item, eu || undefined)].filter(Boolean).join('. ')) : ob.trancado ? 'Trancado' : ''}</small>${ob.item?.desc ? `<p>${esc(ob.item.desc)}</p>` : ''}</div></div>
    ${gm() ? `<div class="ac-gm">${ob.item ? `<button class="bt ${ob.trancado ? 'forte' : ''}" data-do="objVira" data-p="trancado">${ob.trancado ? 'Destrancar' : 'Trancar'}</button><button class="bt mini" data-do="entregar">Entregar a…</button>` : ''}<button class="bt mini" data-do="objVira" data-p="oculto">${ob.oculto ? 'Mostrar' : 'Ocultar'}</button><button class="bt mini" data-do="objVira" data-p="preso">${ob.preso ? 'Soltar' : 'Prender'}</button><button class="bt mini" data-do="objTam" data-n="0.8">Menor</button><button class="bt mini" data-do="objTam" data-n="1.25">Maior</button><button class="bt mini" data-do="objGira">Girar</button><button class="bt mini ${ob.fx ? 'ativo' : ''}" data-do="objVira" data-p="fx">Espelhar</button><button class="bt mini ${ob.fy ? 'ativo' : ''}" data-do="objVira" data-p="fy">Inverter</button><button class="bt mini" data-do="objOrdem" data-frente="1">Para a frente</button><button class="bt mini" data-do="objOrdem">Para trás</button><button class="bt mini" data-do="objDuplicar">Duplicar</button><button class="bt mini" data-do="objEditar">Editar</button><button class="bt mini" data-do="objTirar">Tirar</button></div>` : `<div class="ac-gm"><button class="bt forte" data-do="pegar" ${ob.trancado ? 'disabled' : ''}>${ob.trancado ? 'Trancado' : 'Pegar'}</button></div>`}`);
  const V = A.V, t = V.tokens.find(t => t.id === A.sel), meu = Object.values(V.fichas)[0], f = gm() ? V.fichas[t?.ficha] : meu;
  if (V.off || !f) return html($('#acoes'), gm() ? '<p class="dica">Toque em um token e escolha se ele vai atacar ou defender. Arraste o fundo para mover o mapa e use a roda para dar zoom.</p>' : '');
  html($('#acoes'), `<div class="ac-quem">${t && !gm() ? foto(t.img, t.nome) : foto(f.img, f.nome)}<b>${esc(t && !gm() ? t.nome : f.nome)}</b></div>${t ? `<div class="ac-duelo">${t.ficha ? A.duelo.atk === t.id ? '<button class="bt" data-do="dueloSai" data-q="atk">Cancelar ataque</button>' : '<button class="bt forte" data-do="dueloAtk">Atacar</button>' : ''}${A.duelo.defs.includes(t.id) ? '<button class="bt" data-do="dueloSai" data-q="def">Cancelar defesa</button>' : '<button class="bt defende" data-do="dueloDef">Defender</button>'}</div>` : ''}<div class="ac-atq">${R.ataquesDe(f).map(a => `<button class="bt" data-do="mirar" data-f="${f.id}" data-id="${a.id}">${esc(a.nome)}${a.cha ? ` <small>${a.cha} chakra</small>` : ''}${a.sta ? ` <small>${a.sta} stamina</small>` : ''}</button>`).join('') || '<span class="dica">Sem ataques na ficha.</span>'}</div>
  ${gm() && t ? `<div class="ac-gm"><button class="bt mini" data-do="condicoes">Condições</button><button class="bt mini" data-do="tamanho" data-n="-1" aria-label="Diminuir token">Menor</button><button class="bt mini" data-do="tamanho" data-n="1" aria-label="Aumentar token">Maior</button><button class="bt mini" data-do="tkGira">Girar</button><button class="bt mini ${t.fx ? 'ativo' : ''}" data-do="tkVira" data-p="fx">Espelhar</button><button class="bt mini ${t.fy ? 'ativo' : ''}" data-do="tkVira" data-p="fy">Inverter</button>${t.img ? `<button class="bt mini ${t.livre ? 'ativo' : ''}" data-do="tkVira" data-p="livre" title="Tira o círculo e o fundo, para imagens transparentes">Sem moldura</button>` : ''}<button class="bt mini" data-do="ocultar">${t.oculto ? 'Mostrar' : 'Ocultar'}</button>${f.dono ? '' : '<button class="bt mini" data-do="sortear">Sortear ficha</button>'}<button class="bt mini" data-do="tirarToken">Tirar do mapa</button>${!f.dono && R.estado(f) ? `<button class="bt mini perigo" data-do="descartar" data-f="${f.id}">Descartar</button>` : ''}</div>` : ''}`);
}
/** O que eu marquei mais o que os outros estão preparando. */
const meuDuelo = () => A.mira ? { atk: A.V.tokens.find(t => t.ficha === A.mira.ficha)?.id || '', defs: [...A.mira.alvos], ataque: A.mira.ataque, mod: A.mira.mod } : A.duelo;
const confrontos = () => { const D = meuDuelo(); return [...(A.V.duelos || []).filter(d => !d.meu), ...(D.atk || D.defs.length ? [{ ...D, meu: true }] : [])]; };
function contarDuelo() {
  if (A.V.off || !gm() && !A.dentro) return; const D = meuDuelo(), a = D.atk || D.defs.length ? { atk: D.atk, defs: D.defs, ataque: D.ataque, mod: D.mod, def: D.def || '' } : { atk: '', defs: [] }, s = a.atk || a.defs.length ? JSON.stringify(a) : '';
  if (s === (A.duEnv || '')) return; A.duEnv = s; enviar({ t: 'preparar', ...a });
}
function desenharLinhas() {
  const V = A.V, c = V?.cena, s = $('#linhas'); if (!c) return; const tk = i => V.tokens.find(t => t.id === i), m = t => [c.ox + (t.x + t.tam / 2) * c.cel, c.oy + (t.y + t.tam / 2) * c.cel];
  s.style.width = c.w + 'px'; s.style.height = c.h + 'px';
  html(s, confrontos().flatMap(d => { const a = tk(d.atk); return !a ? [] : d.defs.map(tk).filter(t => t && t !== a).map(t => { const [x, y] = m(a), [u, v] = m(t), L = Math.hypot(u - x, v - y) || 1, r = t.tam * c.cel * .55, q = a.tam * c.cel * .5; if (L < r + q) return ''; const ex = (u - x) / L, ey = (v - y) / L, w = c.cel * .16, px = u - ex * r, py = v - ey * r, bx = px - ex * w * 2, by = py - ey * w * 2; return `<path d="M${x + ex * q} ${y + ey * q}L${bx} ${by}" stroke-width="${w * .55}"/><path class="ponta" d="M${px} ${py}L${bx - ey * w} ${by + ex * w}L${bx + ey * w} ${by - ex * w}Z"/>`; }); }).join(''));
}
function desenharPreparos() {
  const V = A.V, e = $('#preparos'), l = (V.duelos || []).filter(d => !d.meu && !d.pend), n = i => V.tokens.find(t => t.id === i)?.nome || ''; e.hidden = !l.length;
  html(e, l.map(d => { const f = V.fichas[V.tokens.find(t => t.id === d.atk)?.ficha], alvo = d.defs.map(n).join(', ');
    return `<div class="preparo"><small>${esc(d.quem)} está preparando</small><p><b class="q">${esc(n(d.atk) || 'Alguém')}</b> ataca <b class="d">${esc(alvo || '…')}</b>${d.golpe ? ` com ${esc(d.golpe)}` : ''}</p>${gm() && d.de !== 'gm' ? `<div class="fila">${f && alvo && d.golpe ? `<button class="bt mini forte" data-do="rolarPor" data-de="${esc(d.de)}">Rolar por ${esc(d.quem)}</button>` : ''}<button class="bt mini" data-do="largarDuelo" data-de="${esc(d.de)}">Cancelar</button></div>` : ''}</div>`; }).join(''));
}
function desenharDuelo() {
  const V = A.V, D = A.duelo, e = $('#duelo'), tk = i => V.tokens.find(t => t.id === i);
  if (D.atk && !tk(D.atk)?.ficha) D.atk = ''; D.defs = D.defs.filter(tk);
  if (V.off || A.mira || !D.atk && !D.defs.length) { e.hidden = true; e._h = ''; return; } e.hidden = false;
  const ta = tk(D.atk), f = ta && V.fichas[ta.ficha]; const fa = f ? R.ataquesDe(f) : []; let a = fa.find(x => x.id === D.ataque) || fa[0]; D.ataque = a?.id || '';
  if (a && !a.area && D.defs.length > 1) { D.defs = D.defs.slice(-1); return desenhar(); }
  const alvos = D.defs.map(tk), td = alvos[0], fd = gm() && alvos.length === 1 ? V.fichas[td.ficha] : null, ops = a && fd ? R.defesasValidas(fd, a) : [], perg = fd?.defesa === 'perguntar';
  if (D.def && D.def !== 'auto' && !ops.includes(D.def)) D.def = '';
  const lado = (t, rot) => t ? `<div class="lutador">${foto(t.img, t.nome)}<div><small>${rot}</small><b>${esc(t.nome)}</b></div></div>` : `<div class="lutador falta"><div><small>${rot}</small><b>Escolha no mapa</b></div></div>`;
  html(e, `<div class="lados"><div>${lado(ta, 'Ataca')}${f ? a ? `<label class="cp"><span>Com o quê</span><select id="du-atq">${fa.map(x => `<option value="${x.id}" ${x.id === a.id ? 'selected' : ''}>${esc(x.nome)}</option>`).join('')}</select></label>` : '<p class="nota">Adicione um ataque na ficha.</p>' : '<p class="nota">Toque em um token e em Atacar.</p>'}</div>
  <div>${alvos.length > 1 ? `<div class="lutador"><div><small>Defendem</small><b>${esc(alvos.map(t => t.nome).join(', '))}</b></div></div>` : lado(td, 'Defende')}${td ? fd && a ? `<label class="cp"><span>Como</span><select id="du-def"><option value="">${perg ? 'O jogador escolhe' : 'Melhor defesa'}</option>${perg ? `<option value="auto" ${D.def === 'auto' ? 'selected' : ''}>Melhor defesa</option>` : ''}${ops.map(d => `<option value="${d}" ${D.def === d ? 'selected' : ''}>${R.DEFESAS[d]} (${R.precDefesa(fd, d, a)})</option>`).join('')}</select></label>` : '' : '<p class="nota">Toque em outro token e em Defender.</p>'}</div></div>
  <p id="du-conta"></p><div class="fila"><label class="cp n"><span>Modificador</span><input type="number" id="du-mod" value="${D.mod}"></label><button class="bt forte" data-do="dueloRolar" ${a && td ? '' : 'disabled'}>Rolar dados</button>${gm() && td && ta && alvos.length === 1 ? '<button class="bt" data-do="dueloTrocar">Inverter</button>' : ''}<button class="bt" data-do="dueloFim">Cancelar</button></div>`);
  contaDuelo();
}
function contaDuelo() {
  const V = A.V, D = A.duelo, e = $('#du-conta'), tk = i => V.tokens.find(t => t.id === i), f = V.fichas[tk(D.atk)?.ficha], a = f && R.ataquesDe(f).find(x => x.id === D.ataque); if (!e) return; if (!a || !D.defs.length) return e.textContent = '';
  const col = gm() && mesa.colado(f, a) ? -3 : 0, p = R.precAtaque(f, a, col) + D.mod, soma = `Rola 2d8 ${sinal(p)}${col ? ' (inimigo colado)' : ''}`, dano = `Dano base ${R.danoBase(f, a)}.`, fd = gm() && D.defs.length === 1 && V.fichas[tk(D.defs[0]).ficha];
  if (!fd) return e.textContent = `${soma}. ${dano}`;
  const d = D.def && D.def !== 'auto' ? D.def : fd.defesa === 'perguntar' && !D.def ? '' : R.escolherDefesa(fd, a), pd = d && R.precDefesa(fd, d, a);
  e.textContent = R.aberto(fd) ? `${soma}. Acerto garantido: o alvo está indefeso. ${dano}` : !d ? `${soma}. O número para acertar depende da defesa que o jogador escolher. ${dano}` : d === 'esq' ? `${soma}. Precisa de ${9 + pd}: ${R.precisaDados(9 + pd, p, a.crit, !(f.capanga && !fd.capanga))}. ${dano}` : `${soma}. Precisa superar a defesa, que rola 2d8 ${sinal(pd)}. ${dano}`;
}
function desenharIni() {
  const V = A.V, i = V.ini; if (!i.ativa) return html($('#ini'), gm() ? '<button class="bt larga" data-do="i" data-t="iniRolar">Rolar iniciativa de todos</button>' : '');
  html($('#ini'), `<h2>Rodada ${i.rodada}</h2><ol>${i.ordem.map(o => { const t = V.tokens.find(t => t.id === o.token); return t ? `<li class="${o.token === i.daVez ? 'vez' : ''}"><button data-do="focar" data-id="${t.id}">${foto(t.img, t.nome)}<span>${esc(t.nome)}</span></button><b>${o.valor}</b></li>` : ''; }).join('')}</ol>${gm() ? '<div class="fila"><button class="bt" data-do="i" data-t="iniProximo" data-volta="1">Voltar</button><button class="bt forte" data-do="i" data-t="iniProximo">Próximo turno</button><button class="bt fantasma" data-do="i" data-t="iniFim">Encerrar</button></div>' : ''}`);
}
const dd = d => `<span class="dds">${d.map(n => `<i>${n}</i>`).join('')}</span>`, sinal = n => n < 0 ? `− ${-n}` : `+ ${n}`;
function linhaRes(r) {
  const como = r.def === 'esq' && r.dif != null ? `precisava de ${r.dif}${r.nosDados ? `, ${r.nosDados}` : ''}` : r.totalDef != null ? `contra ${{ cc: 'bloqueio', lm: 'leitura', tec: 'técnica' }[r.def]} ${r.totalDef}, precisava de ${r.precisa}` : '';
  return `<div class="res ${r.acerto ? 'ok' : 'no'}"><b>${r.acerto ? `${r.dano} de dano` : 'Errou'}</b> ${r.acerto ? 'em' : ''} ${esc(r.alvo)} <small>${como}${r.motivo ? ` (${r.motivo})` : ''}${r.acerto ? `. ${r.base}${r.dureza ? ` − ${r.dureza} de dureza` : ''} × grau ${r.grau}` : ''}${r.abs ? `. Armadura absorveu ${-r.abs}` : ''}${r.sangra ? `. Sangramento +${r.sangra}` : ''}${vidaTxt(r) ? `. ${vidaTxt(r)}` : ''}</small>${r.estado ? ` <b class="est">${esc(r.estado)}</b>` : ''}</div>`;
}
function linhaLog(e) {
  const q = `<b class="q">${esc(e.quem)}</b>`, s = e.sec ? '<small class="seg">só o mestre vê</small>' : '';
  if (e.t === 'sis') return `<p class="sis">${esc(e.txt)}</p>`; if (e.t === 'fala') return `<p>${q} ${esc(e.txt)} ${s}</p>`;
  if (e.t === 'livre') return `<div>${q} rolou ${esc(e.exp)} ${s}<div class="conta">${dd(e.d)} = <strong>${e.total}</strong></div></div>`;
  if (e.t === 'teste') return `<div>${q} testou ${esc(e.nome)} ${s}<div class="conta">${dd(e.d)} ${sinal(e.prec)} = <strong>${e.total}</strong> ${e.ok === null ? '' : `<span class="${e.ok ? 'ok' : 'no'}">${e.ok ? 'Sucesso' : 'Falha'}${e.dif ? ` (dif ${e.dif})` : ''}</span>`}</div></div>`;
  if (e.t === 'atq') { const r = e.res[0]; return `<div class="${e.desfeito ? 'desfeito' : ''}">${q} usou ${esc(e.golpe)} ${s}<div class="conta">${dd(r.d)}${e.simular ? ' simulado: 8' : ''} ${sinal(r.prec)} = <strong>${r.total}</strong>${e.colado ? ' <small>inimigo colado −3</small>' : ''}</div>${e.res.map(linhaRes).join('')}${e.desfaz ? `<button class="bt mini fantasma" data-do="desfazer" data-id="${esc(e.id)}">Desfazer</button>` : e.desfeito ? '<small>Desfeito pelo mestre</small>' : ''}</div>`; }
  return '';
}
function desenharLog() { const l = $('#log'), fim = l.scrollHeight - l.scrollTop - l.clientHeight < 60; const pend = A.V.pend.map(p => { const f = p.alvos.filter(x => !x.ops || gm()); return f.length ? `<div class="espera"><b>${esc(p.nome)}</b> usou ${esc(p.golpe)}. Esperando a defesa de ${esc(f.map(x => x.nome).join(', '))}.${gm() ? `<div class="fila">${f.map(x => `<button class="bt mini" data-do="forcar" data-id="${p.id + x.token}">Defender por ${esc(x.nome)}</button>`).join('')}<button class="bt mini" data-do="cancelar" data-id="${p.id}">Cancelar ataque</button></div>` : ''}</div>` : ''; }).join(''); if (html(l, A.V.log.map(e => `<div class="ent">${linhaLog(e)}</div>`).join('') + pend || '<p class="vazio">As rolagens da mesa aparecem aqui.</p>') && fim) l.scrollTop = l.scrollHeight; }

// ---------- defesa ----------
const donoOn = tk => { const f = A.V.fichas[A.V.tokens.find(t => t.id === tk)?.ficha]; return !!f?.dono && A.V.jogadores.some(j => j.key === f.dono && j.on); };
let defAtual = ''; const fecharDefesa = () => { $('#defesa').hidden = true; defAtual = ''; };
function desenharDefesa() {
  let achado; for (const p of A.V.pend) for (const x of p.alvos) if (x.ops && !achado && (!gm() || A.forcar === p.id + x.token || !donoOn(x.token))) achado = [p, x]; if (!achado) return fecharDefesa();
  const [p, x] = achado, k = p.id + x.token; if (defAtual === k) return; defAtual = k; const n = { esq: v => `dif ${9 + v} para acertar`, cc: v => `2d8 + ${v}`, lm: v => `2d8 + ${v}`, tec: v => `2d8 + ${v}` };
  const e = $('#defesa'); e.dataset.id = p.id; e.dataset.token = x.token; e.hidden = false;
  e.innerHTML = `<h2>${esc(p.nome)} ataca ${esc(x.nome)}</h2><p>${esc(p.golpe)}. Como ${gm() ? esc(x.nome) : 'você'} se defende?</p><div class="defs">${x.ops.map(([d, v]) => `<button class="bt" data-do="defender" data-def="${d}">${R.DEFESAS[d]}<small>${n[d](v)}</small></button>`).join('')}</div><div class="fila"><label class="cp n"><span>Modificador</span><input type="number" id="def-mod" value="0"></label><label class="cp n"><span>Chakra da técnica</span><input type="number" id="def-cha" min="0" value="0"></label></div>`;
  navigator.vibrate?.(80);
}

// ---------- efeitos ----------
const vidaTxt = r => r.vida && r.vida[0] !== r.vida[1] ? `Vida ${r.vida[0]} → ${r.vida[1]}` : '';
function placar(e) {
  return `<div class="placar">${e.res.map(r => `<div class="${r.acerto ? 'ok' : 'no'}"><h3>${r.crit ? 'Acerto crítico' : r.acerto ? 'Acertou' : 'Errou'} ${esc(r.alvo)}</h3><dl><div><dt>Rolagem</dt><dd>${e.simular ? '8' : r.soma} ${sinal(r.prec)} = ${r.total}</dd></div><div><dt>Precisava</dt><dd>${r.precisa ?? 'Nada'}</dd></div><div><dt>Dano</dt><dd>${r.acerto ? r.dano : 0}</dd></div></dl><p>${[r.nosDados || r.motivo, r.acerto ? `${r.liquido} × grau ${r.grau}` : '', vidaTxt(r), r.estado].filter(Boolean).map(esc).join('. ')}</p></div>`).join('')}</div>`;
}
let tDado; const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
function mostrarFx(e) {
  if (e.t === 'num') { const el = els.get(e.token); if (!el) return; const n = document.createElement('span'); n.className = 'flutua ' + e.k; n.textContent = e.k === 'erro' ? 'Errou' : (e.n > 0 ? '+' : '−') + Math.abs(e.n); el.append(n); setTimeout(() => n.remove(), 1500); if (e.k === 'vit' && e.n < 0) { el.classList.remove('dor'); void el.offsetWidth; el.classList.add('dor'); } return; }
  if (e.t !== 'dados') return; const b = $('#dados'); clearTimeout(tDado); clearInterval(b._i); const d = e.d.slice(0, 8);
  b.className = ''; b.hidden = false; b.style.bottom = $('#acoes').offsetHeight + ($('#duelo').parentNode === quadro ? $('#duelo').offsetHeight : 0) + 14 + 'px'; b.innerHTML = `<p>${esc(e.quem)}: ${esc(e.titulo)}${e.sec ? ' <small>só você vê</small>' : ''}</p><div class="rol">${d.map(() => '<span class="d8"><i></i></span>').join('')}<strong></strong></div><p class="txt"></p>`;
  const f = () => $$('.d8 i', b).forEach((x, i) => x.textContent = d[i]), fim = () => { clearInterval(b._i); f(); b.classList.add('parou', e.ok === true ? 'ok' : e.ok === false ? 'no' : 'neutro'); if (e.crit) b.classList.add('crit'); b.querySelector('strong').textContent = e.total; const tx = b.querySelector('.txt'); if (e.res) tx.outerHTML = placar(e); else tx.textContent = e.txt; tDado = setTimeout(() => b.hidden = true, e.res ? 9000 : 4200); };
  if (calmo) return fim(); let n = 0; b._i = setInterval(() => { if (++n > 9) return fim(); $$('.d8 i', b).forEach(x => x.textContent = 1 + Math.floor(Math.random() * e.faces)); }, 65);
}
function torrada(t) { const e = document.createElement('div'); e.textContent = t; $('#torradas').append(e); setTimeout(() => e.remove(), 5500); }

// ---------- janelas ----------
const J = $('#janela'); let aoOk = null;
function janela(titulo, miolo, ok, fn, x = {}) { aoOk = fn; J.innerHTML = `<form method="dialog"><h2>${titulo}</h2>${miolo}<div class="fila fim"><button class="bt" value="nao" formnovalidate>${ok ? 'Cancelar' : 'Fechar'}</button>${ok ? `<button class="bt ${x.perigo ? 'perigo' : 'forte'}" value="sim">${ok}</button>` : ''}</div></form>`; J.returnValue = ''; J.showModal(); (J.querySelector('[autofocus]') || J.querySelector('button[value=sim]') || J.querySelector('button'))?.focus(); }
J.addEventListener('close', () => { const f = aoOk; aoOk = null; if (J.returnValue === 'sim' && f) f(Object.fromEntries(new FormData(J.querySelector('form')))); });
const pedirFoto = (lado, fn) => pedirArquivo('image/*', async a => { try { fn(await lerImagem(a, lado, .84, gm() ? 9e6 : 2.2e6)); } catch (e) { torrada(ERRO_IMG(e)); } });
const qualObj = b => { const e = b.closest('[data-obj],[data-acervo]'); return e.dataset.obj ? { onde: 'obj', id: e.dataset.obj } : { onde: 'ac', id: e.dataset.acervo }; };
function pedirArquivo(tipos, fn) { const i = $('#arquivo'); i.accept = tipos; i.value = ''; i.onchange = () => i.files[0] && fn(i.files[0]); i.click(); }
async function carregarArquivo(file) {
  let r; try { r = lerArquivo(JSON.parse(await file.text())); } catch (e) { return torrada(e instanceof SyntaxError ? 'Esse arquivo não é um .json válido.' : e.message); }
  const n = Object.keys(r.estado.fichas).length;
  const gravarEm = async k => { const cs = local.ler('mestres', {}); if (r.estado.codigo === 'AAAAAA') r.estado.codigo = cs[k].cod; cs[k].cod = r.estado.codigo; await salvarMesa(r.estado.codigo, r); local.gravar('mestres', cs); sessao({ papel: 'mestre', k }); location.reload(); };
  if (gm() && mesa) return janela('Carregar esta mesa?', `<p>${esc(r.estado.nome)}, com ${n} fichas e ${r.estado.cenas.length} cenas. A mesa aberta agora será trocada por ela. Se quiser guardar a atual, cancele e baixe o .json antes.</p>`, 'Carregar mesa', async () => { const m = mesa; mesa = null; clearTimeout(tSalvar); clearTimeout(tMax); host.fechar(); try { await gravarEm(A.key); } catch { mesa = m; torrada('Não consegui salvar essa mesa no navegador.'); } });
  janela('Abrir mesa salva', `<p>${esc(r.estado.nome)}, com ${n} fichas. Escolha o nome e a senha de mestre para usar neste navegador.</p><label class="cp"><span>Nome</span><input name="nome" required maxlength="30" value="${esc(r.estado.mestre)}"></label><label class="cp"><span>Senha</span><input name="senha" type="password" required minlength="3"></label>`, 'Abrir mesa', async d => { const k = chave(d.nome), cs = local.ler('mestres', {}), h = await resumo(d.nome, d.senha); if (Object.hasOwn(cs, k) && cs[k].hash !== h) return telaEntrada('Já existe um mestre com esse nome aqui, e a senha não bate.', 'mestre'); cs[k] ||= { nome: d.nome.trim(), hash: h, cod: '' }; local.gravar('mestres', cs); await gravarEm(k); });
}
const data = () => new Date().toLocaleDateString('sv').replaceAll('/', '-'), limpo = s => s.normalize('NFD').replace(/[^\w -]/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'mesa';

const FAZ = {
  criador: () => { $('#entrada').hidden = true; abrirCriador($('#criador'), () => telaEntrada('', 'jogador')); },
  modo: b => telaEntrada('', b.dataset.modo), painel: b => { $('#mesa').dataset.painel = b.dataset.painel; if (b.dataset.painel === 'quadro' && A.V) requestAnimationFrame(enquadrar); },
  zoom: b => zoom(+b.dataset.n), enquadrar: () => enquadrar(),
  abrir: (b, f) => { A.abertas.has(f) ? A.abertas.delete(f) : A.abertas.add(f); desenhar(); }, aba: (b, f) => { A.aba[f] = b.dataset.aba; desenhar(); },
  add: (b, f) => enviar({ t: 'add', ficha: f, lista: b.dataset.lista }), tirar: (b, f) => enviar({ t: 'tirar', ficha: f, lista: b.dataset.lista, id: b.dataset.id }),
  energia: (b, f) => enviar({ t: 'energia', ficha: f, k: b.dataset.k, n: +b.dataset.n }),
  energiaPedir: (b, f) => janela(R.EN[b.dataset.k], `<label class="cp"><span>Somar ou tirar (use − para tirar)</span><input name="n" type="number" autofocus required></label>`, 'Aplicar', d => enviar({ t: 'energia', ficha: f, k: b.dataset.k, n: +d.n })),
  testar: (b, f) => { const { tipo, k } = b.dataset; janela(`Rolar ${b.textContent}`, `<div class="campos"><label class="cp"><span>Dificuldade (opcional)</span><input name="dif" type="number" min="1" autofocus></label><label class="cp"><span>Modificador</span><input name="mod" type="number" value="0"></label></div>${gm() ? '<label class="ck"><input type="checkbox" name="sec"><span>Rolar em segredo</span></label>' : ''}`, 'Rolar 2d8', d => enviar({ t: 'teste', ficha: f, tipo, k, dif: +d.dif || 0, mod: +d.mod || 0, sec: !!d.sec })); },
  mirar: (b, f) => mirar(b.dataset.f || f, b.dataset.id), disparar, largar: () => { A.mira = null; desenharMira(); desenhar(); },
  defender: b => { const e = $('#defesa'); enviar({ t: 'defender', id: e.dataset.id, token: e.dataset.token, def: b.dataset.def, mod: +$('#def-mod').value || 0, cha: +$('#def-cha').value || 0 }); $('#defesa').hidden = true; setTimeout(() => { defAtual = ''; desenhar(); }, 700); },
  rolarPor: b => { const d = mesa.duelos.get(b.dataset.de), f = d && A.V.tokens.find(t => t.id === d.atk)?.ficha; if (f) enviar({ t: 'atacar', ficha: f, ataque: d.ataque, alvos: d.defs, mod: d.mod, por: b.dataset.de }); }, largarDuelo: b => enviar({ t: 'largarDuelo', de: b.dataset.de }),
  dueloSai: b => { const D = A.duelo; if (b.dataset.q === 'atk') { D.atk = D.ataque = ''; } else D.defs = D.defs.filter(i => i !== A.sel); D.def = ''; desenhar(); },
  dueloAtk: () => { const D = A.duelo; D.atk = A.sel; D.defs = D.defs.filter(i => i !== A.sel); D.ataque = ''; desenhar(); },
  dueloDef: () => { const D = A.duelo, V = A.V, i = A.sel; if (!i) return; if (D.atk === i) D.atk = ''; if (!gm() && !D.atk) D.atk = V.tokens.find(t => t.ficha && t.id !== i)?.id || ''; const f = V.fichas[V.tokens.find(t => t.id === D.atk)?.ficha], fa = f ? R.ataquesDe(f) : [], area = (fa.find(x => x.id === D.ataque) || fa[0])?.area; D.defs = D.defs.includes(i) ? area && D.defs.length > 1 ? D.defs.filter(x => x !== i) : D.defs : area ? [...D.defs, i] : [i]; D.def = ''; desenhar(); },
  dueloTrocar: () => { const D = A.duelo;[D.atk, D.defs] = [D.defs[0], [D.atk]]; D.ataque = D.def = ''; desenhar(); }, dueloFim: () => { A.duelo = { atk: '', defs: [], ataque: '', def: '', mod: 0 }; desenhar(); },
  dueloRolar: b => { const D = A.duelo, f = A.V.tokens.find(t => t.id === D.atk)?.ficha; if (!f || !D.defs.length) return; b.disabled = true; setTimeout(() => { b.disabled = false; }, 900); const n = () => gm() ? mesa.S.log.at(-1)?.id + '|' + mesa.S.pend.length : '', antes = n(); enviar({ t: 'atacar', ficha: f, ataque: D.ataque, alvos: D.defs, mod: D.mod, def: D.def }); if (!gm() || n() !== antes) FAZ.dueloFim(); },
  forcar: b => { A.forcar = b.dataset.id; desenhar(); },
  trocarFoto: (b, f) => pedirArquivo('image/*', async a => { try { const i = await lerImagem(a, 384, .84, gm() ? 9e6 : 2.2e6); enviar({ t: 'foto', ficha: f, data: i.data }); } catch (e) { torrada(ERRO_IMG(e)); } }),
  descansar: (b, f) => enviar({ t: 'descansar', ficha: f }), porNoMapa: (b, f) => enviar({ t: 'porNoMapa', ficha: f }), duplicar: (b, f) => enviar({ t: 'duplicar', ficha: f }),
  novaSenha: (b, f) => enviar({ t: 'novaSenha', key: A.V.fichas[f].dono }),
  descartar: (b, f) => { const id = f || b.dataset.f, n = A.V.fichas[id]?.nome; if (!n) return; enviar({ t: 'descartar', ficha: id }); torrada(`${n} foi descartado. Dá para trazer de volta na lista de NPCs.`); },
  todosNoMapa: () => enviar({ t: 'todosNoMapa' }), voltarJogador: b => { enviar({ t: 'voltarJogador', key: b.dataset.key }); torrada('Voltou com a mesma ficha. O jogador entra com o mesmo nome e senha.'); },
  esquecerJogador: b => { const x = mesa.S.fora.find(x => x.key === b.dataset.key); if (x) janela('Apagar de vez?', `<p>A ficha de ${esc(x.ficha.nome)} não poderá mais voltar.</p>`, 'Apagar', () => enviar({ t: 'esquecerJogador', key: x.key }), { perigo: 1 }); },
  descartarTodos: () => enviar({ t: 'descartar' }), voltarDescarte: () => enviar({ t: 'voltarDescarte' }),
  apagarFicha: (b, f) => janela(A.V.fichas[f].dono ? 'Remover jogador?' : 'Excluir NPC?', `<p>A ficha de ${esc(A.V.fichas[f].nome)} ${A.V.fichas[f].dono ? 'sai da mesa e o jogador é desconectado. Você pode trazer de volta depois, na lista de jogadores.' : 'será apagada da mesa. Não dá para desfazer.'}</p>`, b.textContent, () => enviar({ t: 'apagarFicha', ficha: f }), { perigo: 1 }),
  i: b => enviar({ t: b.dataset.t, volta: !!b.dataset.volta }), desfazer: b => enviar({ t: 'desfazer', id: b.dataset.id }), cancelar: b => enviar({ t: 'cancelar', id: b.dataset.id }),
  focar: b => { const t = A.V.tokens.find(t => t.id === b.dataset.id), c = A.V.cena, q = quadro.getBoundingClientRect(), v = A.vista; if (!t) return; A.sel = t.id; if (gm()) { A.abertas.add(t.ficha); A.rolarPara = t.ficha; } v.x = q.width / 2 - (c.ox + (t.x + t.tam / 2) * c.cel) * v.z; v.y = q.height / 2 - (c.oy + (t.y + t.tam / 2) * c.cel) * v.z; aplicar(); desenhar(); },
  tamanho: b => { const t = A.V.tokens.find(t => t.id === A.sel); if (t) enviar({ t: 'token', id: t.id, tam: Math.max(.5, Math.min(20, t.tam + +b.dataset.n * (t.tam < 1 || t.tam === 1 && +b.dataset.n < 0 ? .25 : 1))) }); },
  tkVira: b => { const t = A.V.tokens.find(t => t.id === A.sel); if (t) enviar({ t: 'token', id: t.id, [b.dataset.p]: !t[b.dataset.p] }); }, tkGira: () => { const t = A.V.tokens.find(t => t.id === A.sel); if (t) enviar({ t: 'token', id: t.id, rot: ((t.rot || 0) + 45) % 360 }); },
  objOrdem: b => enviar({ t: 'objOrdem', id: A.selO, frente: !!b.dataset.frente }), objDuplicar: () => enviar({ t: 'objDuplicar', id: A.selO }),
  ocultar: () => { const t = A.V.tokens.find(t => t.id === A.sel); if (t) enviar({ t: 'token', id: t.id, oculto: !t.oculto }); },
  tirarToken: () => enviar({ t: 'tirarToken', id: A.sel }),
  condicoes: () => { const t = A.V.tokens.find(t => t.id === A.sel), f = A.V.fichas[t?.ficha]; if (f) janela(`Condições de ${esc(f.nome)}`, `<div class="conds">${Object.entries(R.COND).map(([k, c]) => `<label class="cond"><input type="checkbox" name="${k}" ${f.cond[k] ? 'checked' : ''}><span>${c.n}</span></label>`).join('')}</div>`, 'Aplicar', d => { for (const k in R.COND) if (!!d[k] !== !!f.cond[k]) enviar({ t: 'set', ficha: f.id, p: 'cond.' + k, v: !!d[k] }); }); },
  convidar: async () => { const u = `${location.origin}${location.pathname}${linkRegras(mesa.S.cfg) ? '?r=' + linkRegras(mesa.S.cfg) : ''}#${A.cod}`; try { await navigator.clipboard.writeText(u); torrada('Convite copiado. Cole no grupo da mesa.'); } catch { janela('Convite', `<p>Mande este endereço para os jogadores:</p><input readonly value="${esc(u)}" onfocus="this.select()">`); } },
  escolherMapa: () => pedirArquivo('image/*', async a => { try { const i = await lerImagem(a, 2600, .84, gm() ? 9e6 : 2.2e6), e = Math.min(1, 2600 / Math.max(i.w, i.h)), k = Math.max(1, 1400 / Math.max(i.w, i.h)); enviar({ t: 'mapa', data: i.data, w: Math.round(i.w * e * k), h: Math.round(i.h * e * k) }); } catch (e) { torrada(ERRO_IMG(e)); } }),
  ajustarMapa: () => { const c = A.V.cena; janela('Ajustar grade', `<div class="campos"><label class="cp larga"><span>Nome da cena</span><input name="nome" value="${esc(c.nome)}"></label><label class="cp"><span>Tamanho do quadrado (px)</span><input name="cel" type="number" min="16" max="400" value="${c.cel}"></label><label class="cp"><span>Metros por quadrado</span><input name="metro" type="number" min="0.5" step="0.5" value="${c.metro}"></label><label class="cp"><span>Deslocar para o lado</span><input name="ox" type="number" value="${c.ox}"></label><label class="cp"><span>Deslocar para baixo</span><input name="oy" type="number" value="${c.oy}"></label></div><label class="ck"><input type="checkbox" name="grade" ${c.grade ? 'checked' : ''}><span>Mostrar grade</span></label>${A.V.cenas.length > 1 ? '<button class="bt mini perigo" type="button" data-do="cenaApagar">Excluir esta cena</button>' : ''}`, 'Salvar grade', d => enviar({ t: 'cenaSet', nome: d.nome, cel: +d.cel, metro: +d.metro, ox: +d.ox, oy: +d.oy, grade: !!d.grade })); },
  cenaApagar: () => { J.close('nao'); const c = A.V.cena; janela('Excluir cena?', `<p>${esc(c.nome)} e os tokens dela saem do mapa. As fichas continuam na mesa.</p>`, 'Excluir cena', () => enviar({ t: 'cenaApagar', id: c.id }), { perigo: 1 }); },
  doca: b => { A.doca = b.dataset.aba; $('#doca').scrollTop = 0; desenhar(); }, dadoGM: b => enviar({ t: 'falar', txt: b.dataset.d, sec: true }),
  nevoa: () => { A.nv = A.nv ? null : { modo: 'revelar', forma: 'pincel', tam: 3 }; desenhar(); }, nvOp: b => { A.nv[b.dataset.g] = b.dataset.v; desenhar(); }, nvTudo: b => enviar({ t: 'fog', op: 'tudo', v: !!b.dataset.v }),
  equipar: (b, f) => { const i = A.V.fichas[f].itens.find(i => i.id === b.dataset.id); enviar({ t: 'set', ficha: f, p: `itens.${i.id}.equipado`, v: !i.equipado }); }, usar: (b, f) => enviar({ t: 'usar', ficha: f, id: b.dataset.id }), largar: (b, f) => enviar({ t: 'largar', ficha: f, id: b.dataset.id }),
  fotoItem: (b, f) => pedirFoto(500, i => enviar({ t: 'fotoDe', onde: 'item', ficha: f, id: b.dataset.id, data: i.data })), fotoObj: b => { const o = qualObj(b); pedirFoto(1000, i => enviar({ t: 'fotoDe', ...o, data: i.data, prop: i.h / i.w })); },
  pegar: () => { enviar({ t: 'pegar', id: A.selO, ficha: Object.keys(A.V.fichas)[0] }); }, objEditar: () => { A.doca = 'cena'; A.rolarForm = true; $('#mesa').dataset.painel = 'doca'; desenhar(); },
  objVira: b => { const o = A.V.objs.find(o => o.id === A.selO); enviar({ t: 'objSet', id: o.id, p: b.dataset.p, v: !o[b.dataset.p] }); }, objGira: () => { const o = A.V.objs.find(o => o.id === A.selO); enviar({ t: 'objSet', id: o.id, p: 'rot', v: (o.rot + 45) % 360 }); },
  objTam: b => { const o = A.V.objs.find(o => o.id === A.selO), n = +b.dataset.n; for (const k of ['w', 'h']) enviar({ t: 'objSet', id: o.id, p: k, v: Math.max(.25, Math.round(o[k] * n * 4) / 4 + (n > 1 && o[k] < 1 ? .25 : 0)) }); },
  objTirar: () => enviar({ t: 'objTirar', id: A.selO }), objGuardar: () => enviar({ t: 'objGuardar', id: A.selO }), objPor: b => { enviar({ t: 'objPor', id: A.acSel, trancado: !!b.dataset.trancado }); $('#mesa').dataset.painel = 'quadro'; }, fecharObj: () => { A.selO = A.acSel = ''; desenhar(); }, verAcervo: b => { A.acSel = b.dataset.id; A.selO = ''; A.rolarForm = true; desenhar(); }, acTirar: () => { enviar({ t: 'acTirar', id: A.acSel }); },
  entregar: () => { const o = A.V.objs.find(o => o.id === A.selO), fs = Object.values(A.V.fichas).filter(f => !f.besta); if (!fs.length) return torrada('Não há ninguém na mesa ainda.'); janela(`Entregar ${esc(o.nome)}`, `<label class="cp"><span>Para quem</span><select name="f">${fs.map(f => `<option value="${f.id}">${esc(f.nome)}</option>`).join('')}</select></label>`, 'Entregar item', d => enviar({ t: 'pegar', id: o.id, ficha: d.f })); },
  novoItem: () => janela('Novo item', `<div class="campos"><label class="cp dois"><span>Nome</span><input name="nome" maxlength="80" autofocus placeholder="Usa o nome do modelo"></label><label class="cp"><span>Emoji</span><input name="icone" maxlength="8"></label><label class="cp larga"><span>Começar por</span><select name="m">${P.MODELOS.map((m, i) => `<option value="${i}">${m[0]}</option>`).join('')}</select></label></div><p class="nota">Depois você ajusta dano, defesa, imagem e o resto.</p>`, 'Criar item', d => { const [n, m] = P.MODELOS[d.m], nome = d.nome.trim() || n, icone = d.icone.trim() || m.icone; enviar({ t: 'acNovo', tipo: 'item', nome, icone, de: { item: { ...m, nome, icone } } }); }),
  novoProp: () => janela('Novo prop', `<label class="cp"><span>Nome</span><input name="nome" maxlength="80" autofocus placeholder="Usa o nome do desenho"></label><div class="escolha">${P.PROPS.map(([i, n], k) => `<label title="${n}"><input type="radio" name="p" value="${k}" ${k ? '' : 'checked'}><span>${i}</span></label>`).join('')}</div><p class="nota">Para usar uma imagem sua, crie e depois clique no desenho dele.</p>`, 'Criar prop', d => enviar({ t: 'acNovo', tipo: 'prop', nome: d.nome.trim() || P.PROPS[d.p][1], icone: P.PROPS[d.p][0] })),
  verSet: b => { A.set = b.dataset.id; A.bestaSel = ''; desenhar(); }, verBesta: b => { A.bestaSel = A.bestaSel === b.dataset.id ? '' : b.dataset.id; desenhar(); },
  setNovo: () => janela('Novo set', '<label class="cp"><span>Nome do set</span><input name="nome" maxlength="60" required autofocus placeholder="Labirinto, floresta, chefes…"></label>', 'Criar set', d => enviar({ t: 'setNovo', nome: d.nome })), setNome: b => janela('Renomear set', `<label class="cp"><span>Nome do set</span><input name="nome" maxlength="60" required autofocus value="${esc(A.V.sets.find(s => s.id === b.dataset.id).nome)}"></label>`, 'Salvar nome', d => enviar({ t: 'setNome', id: b.dataset.id, nome: d.nome })),
  setTirar: b => janela('Excluir set?', '<p>As criaturas dele não são apagadas: vão para “Sem set”.</p>', 'Excluir set', () => { A.set = 'geral'; enviar({ t: 'setTirar', id: b.dataset.id }); }, { perigo: 1 }), puxarSet: b => enviar({ t: 'puxar', set: b.dataset.id }),
  puxar: (b, f) => janela(`Puxar ${esc(A.V.fichas[f].nome)}`, `<label class="cp"><span>Quantos</span><input name="q" type="number" min="1" max="12" value="1" autofocus></label><label class="ck"><input type="checkbox" name="o"><span>Começar oculto</span></label><label class="cp"><span>Guardar em outro set?</span><select name="s"><option value="">Manter onde está</option>${[...A.V.sets, { id: 'geral', nome: 'Sem set' }].map(s => `<option value="${s.id}">${esc(s.nome)}</option>`).join('')}</select></label>`, 'Puxar para o mapa', d => { if (d.s) enviar({ t: 'guardarBesta', ficha: f, set: d.s }); enviar({ t: 'puxar', ficha: f, qtd: +d.q, oculto: !!d.o }); }),
  guardarBesta: (b, f) => janela('Guardar no bestiário', `<p>Salva uma cópia de ${esc(A.V.fichas[f].nome)} com energias cheias.</p><label class="cp"><span>Set</span><select name="s">${[...A.V.sets, { id: 'geral', nome: 'Sem set' }].map(s => `<option value="${s.id}">${esc(s.nome)}</option>`).join('')}</select></label>`, 'Guardar', d => enviar({ t: 'guardarBesta', ficha: f, set: d.s })),
  gerarBesta: () => FAZ.gerarNPC(null, null, A.V.sets.some(s => s.id === A.set) ? A.set : A.set || !A.V.sets.length ? 'geral' : A.V.sets[0].id),
  notaNova: () => enviar({ t: 'notaNova' }), notaTirar: b => { const id = b.closest('[data-nota]').dataset.nota; janela('Excluir nota?', '<p>Não dá para desfazer.</p>', 'Excluir nota', () => enviar({ t: 'notaTirar', id }), { perigo: 1 }); },
  sortear: (b, f) => FAZ.gerarNPC(null, null, '', f || A.V.tokens.find(t => t.id === A.sel)?.ficha),
  gerarNPC: (b, f0, besta, refaz) => { const pj = Object.values(A.V.fichas).filter(f => f.dono), nc = pj.length ? Math.round(pj.reduce((a, f) => a + f.nc, 0) / pj.length) : A.V.cfg.nc, op = (o, s) => Object.entries(o).map(([k, n]) => `<option value="${k}" ${k === s ? 'selected' : ''}>${n}</option>`).join('');
    const g = local.ler('gerador', {}), alvo = refaz && A.V.fichas[refaz], v = (k, d) => g[k] ?? d, novo = !alvo;
    janela(alvo ? `Sortear ${esc(alvo.nome)} de novo` : besta ? 'Nova criatura' : 'Criar NPC', `${alvo ? '<p>Troca atributos, perícias, ataques, itens e vida. Nome, foto e história ficam.</p>' : ''}<div class="campos"><label class="cp"><span>Nível de combate (NC)</span><input name="nc" type="number" min="4" max="20" value="${alvo ? Math.min(20, Math.max(4, alvo.nc)) : Math.min(20, Math.max(4, nc))}" required autofocus></label><label class="cp"><span>Tipo</span><select name="papel">${op(PAPEIS, v('papel'))}</select></label><label class="cp"><span>Estilo</span><select name="estilo"><option value="aleatorio">Aleatório</option>${op(ESTILOS, v('estilo'))}</select></label>
    <label class="cp"><span>Distribuição</span><select name="dist">${op(DISTRIB, v('dist'))}</select></label><label class="cp"><span>Vida</span><select name="vida">${op(VIDAS, v('vida'))}</select></label><label class="cp"><span>Valor da vida</span><input name="vidaN" type="number" min="1" max="9999" placeholder="Só se escolher valor" value="${esc(v('vidaN', ''))}"></label>
    ${novo ? '<label class="cp dois"><span>Nome (vazio sorteia)</span><input name="nome" maxlength="60"></label><label class="cp"><span>Quantidade</span><input name="qtd" type="number" min="1" max="12" value="1"></label>' : ''}</div>
    <details class="mais"><summary>Escolher atributos e elemento</summary><p class="nota">O que ficar vazio é sorteado com os pontos que sobrarem.</p><div class="atrs">${Object.entries(R.ATR).map(([k, n]) => `<label class="cp"><span>${n}</span><input type="number" name="x_${k}" min="0" max="60"></label>`).join('')}<label class="cp"><span>Elemento</span><select name="elem"><option value="">Aleatório</option>${ELEMENTOS.map(e => `<option>${e}</option>`).join('')}</select></label></div></details>
    <p class="nota">Capanga usa 75% dos pontos do NC. Chefe ganha 50% de vida.${novo ? ` Para este grupo, o livro sugere chefe de NC ${Math.min(20, nc + Math.min(4, Math.max(1, pj.length)))}.` : ''}</p><div class="cks">${novo && !besta ? '<label class="ck"><input type="checkbox" name="mapa" checked><span>Colocar no mapa</span></label><label class="ck"><input type="checkbox" name="oculto"><span>Começar oculto</span></label>' : ''}${novo ? '<label class="ck"><input type="checkbox" name="branco"><span>Ficha em branco</span></label>' : ''}<label class="ck"><input type="checkbox" name="livro"><span>Capanga descartável do livro (1 de vida)</span></label></div>`, alvo ? 'Sortear ficha' : 'Criar NPC', d => {
      local.gravar('gerador', { papel: d.papel, estilo: d.estilo, dist: d.dist, vida: d.vida, vidaN: d.vidaN }); const fixos = {}; for (const k in R.ATR) if (d['x_' + k] !== '') fixos[k] = +d['x_' + k];
      enviar({ t: 'npc', ficha: refaz, nc: +d.nc, papel: d.papel, estilo: d.estilo, dist: d.dist, vida: d.vida, vidaN: +d.vidaN, elem: d.elem, fixos, livro: !!d.livro, qtd: +d.qtd || 1, nome: (d.nome || '').trim(), mapa: !!d.mapa, oculto: !!d.oculto, branco: !!d.branco, besta }); if (alvo) torrada(`Ficha de ${alvo.nome} sorteada de novo.`);
    }); },
  config: () => { const c = A.V.cfg; janela('Opções da mesa', `<div class="campos"><label class="cp larga"><span>Nome da mesa</span><input name="nome" maxlength="80" value="${esc(A.V.nome)}"></label><label class="cp"><span>NC de fichas novas</span><input name="nc" type="number" min="1" max="60" value="${c.nc}"></label></div><details class="mais" ${Object.keys(R.EXTRA).some(k => c.extra[k]) || c.extra.ryos !== 100 ? 'open' : ''}><summary>Começar com mais do que o NC dá</summary><p class="nota">Some aos pontos do NC. Vale para quem entrar e vai junto no convite, para a ficha criada antes da mesa.</p><div class="campos">${Object.entries(R.EXTRA).map(([k, n]) => `<label class="cp"><span>${n} (+)</span><input name="x_${k}" type="number" value="${c.extra[k]}"></label>`).join('')}<label class="cp"><span>Ryos iniciais</span><input name="x_ryos" type="number" min="0" value="${c.extra.ryos}"></label></div><label class="ck"><input type="checkbox" name="todos" checked><span>Dar a diferença a quem já está na mesa</span></label></details><div class="cks coluna"><label class="ck"><input type="checkbox" name="numeros" ${c.numeros ? 'checked' : ''}><span>Jogadores veem os números de vida dos NPCs</span></label><label class="ck"><input type="checkbox" name="colado" ${c.colado ? 'checked' : ''}><span>Atacar à distância com inimigo colado dá −3</span></label></div><button class="bt mini" type="button" data-do="limparLog">Limpar rolagens</button>`, 'Salvar opções', d => enviar({ t: 'cfg', nome: d.nome, nc: +d.nc, numeros: !!d.numeros, colado: !!d.colado, todos: !!d.todos, extra: Object.fromEntries([...Object.keys(R.EXTRA), 'ryos'].map(k => [k, +d['x_' + k]])) })); },
  dar: (b, f) => abrirDar({ V: A.V, J, janela, enviar, para: f }),
  limparLog: () => { enviar({ t: 'limparLog' }); J.close('nao'); },
  salvarArquivo: () => { baixar(`${limpo(mesa.S.nome)}-${data()}.json`, mesa.exportar()); torrada('Mesa baixada, com fichas, NPCs, mapas e fotos.'); },
  salvarFicha: () => { const f = Object.values(A.V.fichas)[0]; if (f) baixar(`ficha-${limpo(f.nome)}-${data()}.json`, { app: 'mesa-shinobi-ficha', versao: 1, ficha: f, imagem: A.img.get(f.img) || '' }); },
  abrirArquivo: () => pedirArquivo('.json,application/json', carregarArquivo),
  sair: async () => { sessao(null); if (gm()) { await persistir(); host.fechar(); } else guest?.fechar(); location.reload(); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; if (b.closest('summary')) e.preventDefault(); FAZ[b.dataset.do]?.(b, b.closest('[data-ficha]')?.dataset.ficha); });

/** A quem pertence o campo editado: ficha, item do acervo, objeto no mapa ou nota. */
function alvoDe(i) { const e = i.dataset.p && i.closest('[data-ficha],[data-acervo],[data-obj],[data-nota]'); if (!e) return null; const d = e.dataset; return d.ficha ? { t: 'set', ficha: d.ficha } : d.acervo ? { t: 'acSet', id: d.acervo } : d.obj ? { t: 'objSet', id: d.obj } : { t: 'notaSet', id: d.nota }; }
const fila = new Map();
function descarregar(k) { const x = fila.get(k); if (!x) return; clearTimeout(x.t); fila.delete(k); enviar(x.a); }
document.addEventListener('input', e => {
  const i = e.target; if (i.id === 'mira-mod') A.mira.mod = +i.value || 0; if (i.id === 'du-mod') { A.duelo.mod = +i.value || 0; contaDuelo(); } if (i.id === 'mira-sim') A.mira.sim = i.checked;
  if (i.id === 'nv-tam') A.nv.tam = +i.value;
  const al = alvoDe(i); if (!al) return; const p = i.dataset.p, k = (al.ficha || al.id) + p, v = i.type === 'checkbox' ? i.checked : i.type === 'number' ? (i.value === '' || i.value === '-' ? null : +i.value) : i.value; if (v === null) return;
  recentes.set(k, Date.now()); clearTimeout(fila.get(k)?.t); fila.set(k, { a: { ...al, p, v }, t: setTimeout(() => descarregar(k), 250) }); if (i.type === 'checkbox' || i.tagName === 'SELECT') descarregar(k);
});
document.addEventListener('change', e => { const i = e.target; if (i.id === 'du-atq') { A.duelo.ataque = i.value; A.duelo.def = ''; return desenhar(); } if (i.id === 'du-def') { A.duelo.def = i.value; return desenhar(); } if (i.id === 'cena-sel') { const v = i.value; $('#topo')._h = ''; return enviar(v === '+' ? { t: 'cenaNova' } : { t: 'cenaIr', id: v }); } if (i.id === 'nv-on') return enviar({ t: 'fog', op: 'on', v: i.checked }); const al = alvoDe(i); if (al) { descarregar((al.ficha || al.id) + i.dataset.p); setTimeout(() => desenhar(), 950); } });
document.addEventListener('submit', e => { if (e.target.id === 'login') entrar(e); if (e.target.id === 'fala') { e.preventDefault(); const t = $('#fala-txt'); if (t.value.trim()) { enviar({ t: 'falar', txt: t.value, sec: $('#secreto').checked }); t.value = ''; $('#log').scrollTop = 1e9; } } });
document.addEventListener('keydown', e => { if (e.key !== 'Escape' || $('#janela').open) return; if (A.mira) FAZ.largar(); else if (A.duelo.atk || A.duelo.defs.length) FAZ.dueloFim(); else if (A.V && (A.selO || A.sel) && !e.target.matches('input,textarea,select')) { A.selO = A.sel = ''; desenhar(); } });
{ const m = matchMedia('(max-width:820px)'), f = () => m.matches ? $('#quadro').append($('#duelo')) : $('#preparos').after($('#duelo')); m.addEventListener('change', f); f(); new ResizeObserver(() => $('#duelo').style.bottom = $('#acoes').offsetHeight + 'px').observe($('#acoes')); }
{ const p = $('#puxador'); const por = w => { w = Math.max(300, Math.min(innerWidth * .6, w)); $('#mesa').style.setProperty('--doca', w + 'px'); local.gravar('doca', Math.round(w)); }; p.addEventListener('pointerdown', e => { p.setPointerCapture(e.pointerId); p.onpointermove = m => por(m.clientX); }); p.addEventListener('pointerup', () => p.onpointermove = null); p.addEventListener('keydown', e => { const d = { ArrowLeft: -24, ArrowRight: 24 }[e.key]; if (d) por($('#doca').offsetWidth + d); }); }
// o último campo tocado na ficha é o que a aba Livro explica
for (const ev of ['focusin', 'click']) $('#doca').addEventListener(ev, e => { const i = e.target.closest('#d-fichas [data-p],#d-fichas [data-c],#d-fichas [data-do=testar],#d-besta [data-p]'); if (!i) return; const fid = i.closest('[data-ficha]')?.dataset.ficha; A.temaF = fid; A.tema = temaDoCampo(i.dataset.p || i.dataset.c || `${i.dataset.tipo}.${i.dataset.k}`, A.V?.fichas[fid]); });
$('#dados').addEventListener('click', () => { $('#dados').hidden = true; });
addEventListener('pagehide', persistir); document.addEventListener('visibilitychange', () => { if (document.hidden) persistir(); });

const s = local.ler('sessao'), cod = location.hash.slice(1).toUpperCase();
if (s?.papel === 'mestre' && (!/^[A-Z0-9]{6}$/.test(cod) || cod === local.ler('mestres', {})[s.k]?.cod)) abrirMestre(s.k);
else if (s?.papel === 'jogador' && (!cod || cod === s.cod)) { telaEntrada('', 'jogador'); $('#login button').disabled = true; abrirJogador(s.cod, s.nome, s.hash, true); }
else telaEntrada();
