import * as R from './regras.js';
import { Mesa, novoEstado, lerArquivo } from './mesa.js';
import { Anfitriao, Convidado } from './rede.js';
import { lerMesa, salvarMesa, local, chave, resumo, novoCodigo, lerImagem, baixar } from './guarda.js';
import { esc, corpo, energias, barra, calc, estrutura } from './ficha.js';
import { ESTILOS, PAPEIS } from './npc.js';

const $ = s => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const A = { papel: '', key: '', cod: '', V: null, img: new Map(), sel: '', abertas: new Set(), aba: {}, mira: null, rede: '', duelo: { atk: '', defs: [], ataque: '', def: '', mod: 0 }, vista: { x: 0, y: 0, z: 1 }, cenaVista: '' };
const gm = () => A.papel === 'mestre';
let mesa, host, guest;

// ---------- entrada ----------
function telaEntrada(erro = '', modo) {
  const cod = (location.hash.slice(1).match(/^[A-Za-z0-9]{6}$/) || [''])[0].toUpperCase();
  modo ||= $('#entrada').dataset.modo || (cod ? 'jogador' : 'mestre'); const m = $('#entrada'); m.dataset.modo = modo; m.hidden = false; $('#mesa').hidden = true;
  const ant = Object.fromEntries($$('input', m).map(i => [i.name, i.value]));
  m.innerHTML = `<div class="ceu" aria-hidden="true"><svg viewBox="0 0 800 900" preserveAspectRatio="xMidYMax slice"><circle cx="520" cy="300" r="170" fill="#f0c24b"/><g fill="#1f2c52"><path d="M0 640 180 470 300 580 430 430 590 600 700 520 800 610V900H0Z"/></g><g fill="#141e38"><path d="M0 760h70v-50l-20-6 80-54 80 54-20 6v50h90v-90l-26-8 116-76 116 76-26 8v90h110v-40l-18-6 74-48 74 48-18 6v40H800V900H0Z"/></g></svg></div>
  <div class="porta"><h1>Mesa Shinobi</h1><p>Fichas, mapa e dados ao vivo para a sua mesa de Shinobi no Sho.</p>
  <div class="quem" role="tablist"><button role="tab" aria-selected="${modo === 'jogador'}" data-do="modo" data-modo="jogador">Sou jogador</button><button role="tab" aria-selected="${modo === 'mestre'}" data-do="modo" data-modo="mestre">Sou o mestre</button></div>
  <form id="login">${modo === 'jogador' ? `<label class="cp"><span>Código da mesa</span><input name="cod" required maxlength="6" minlength="6" autocapitalize="characters" autocomplete="off" value="${esc(ant.cod || cod)}"></label>` : ''}
  <label class="cp"><span>Nome</span><input name="nome" required maxlength="30" autocomplete="username" value="${esc(ant.nome || '')}"></label><label class="cp"><span>Senha</span><input name="senha" type="password" required minlength="3" maxlength="60" autocomplete="current-password"></label>
  <p class="erro" role="alert">${esc(erro)}</p><button class="bt forte">${modo === 'jogador' ? 'Entrar na mesa' : 'Abrir minha mesa'}</button></form>
  <p class="nota">${modo === 'jogador' ? 'Primeira vez? O nome e a senha que você digitar criam a sua ficha. Não use uma senha que você usa em outro lugar.' : 'Primeira vez? O nome e a senha que você digitar criam a mesa. Ela fica salva neste navegador, então abra sempre no mesmo.'}</p>
  ${modo === 'mestre' ? '<button class="bt fantasma" data-do="abrirArquivo">Abrir mesa salva em .json</button>' : ''}</div>`;
}
async function entrar(e) {
  e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), nome = d.nome.trim(); if (!nome) return;
  const b = $('#login button'); b.disabled = true; const h = await resumo(nome, d.senha);
  if ($('#entrada').dataset.modo === 'mestre') {
    const contas = local.ler('mestres', {}), k = chave(nome); if (Object.hasOwn(contas, k) && contas[k].hash !== h) return telaEntrada('Senha errada para esse mestre.');
    if (!Object.hasOwn(contas, k)) { contas[k] = { nome, hash: h, cod: novoCodigo() }; local.gravar('mestres', contas); }
    abrirMestre(k);
  } else abrirJogador(d.cod.toUpperCase(), nome, h, true);
}
function sessao(s) { local.gravar('sessao', s); }
function mostrarMesa() { $('#entrada').hidden = true; $('#entrada').textContent = ''; $('#mesa').hidden = false; $('#mesa').className = gm() ? 'gm' : 'pj'; $('#mesa').dataset.painel = 'quadro'; const w = local.ler('doca'); if (w) $('#mesa').style.setProperty('--doca', w + 'px'); $('#fala-sec').hidden = !gm(); }

// ---------- mestre ----------
async function abrirMestre(k) {
  const c = local.ler('mestres', {})[k]; if (!c) { sessao(null); return telaEntrada(); }
  let s; try { s = await lerMesa(c.cod); } catch (e) { return telaEntrada('Este navegador não deixou abrir o salvamento. Saia do modo anônimo e tente de novo.'); }
  if (s) { try { s = lerArquivo({ app: 'mesa-shinobi', ...s }); } catch { s = null; } } s ||= { estado: novoEstado(c.cod, c.nome), imagens: {} }; s.estado.codigo = c.cod;
  Object.assign(A, { papel: 'mestre', key: k, cod: c.cod, rede: 'ligando' }); sessao({ papel: 'mestre', k }); navigator.storage?.persist?.();
  const visivel = (con, t) => mesa.S.fichas[t.ficha] && (!t.oculto || mesa.S.fichas[t.ficha].dono === con.key);
  mesa = new Mesa(s.estado, s.imagens, {
    mudou() { salvar(); transmitir(); },
    fx(e, chaves) { mostrarFx(e); for (const x of host.conns) if (x.key && (!chaves || chaves.includes(x.key))) host.mandar(x, { t: 'fx', e }); },
    aviso(q, t) { if (q?.mestre) torrada(t); else for (const x of host.conns) if (x.key === q?.key) host.mandar(x, { t: 'av', txt: t }); },
    move(t, q) { moverEl(t.id, t.x, t.y); for (const x of host.conns) if (x.key && x.key !== q.key && visivel(x, t) && t.cena === mesa.S.cena) host.mandar(x, { t: 'mv', id: t.id, x: t.x, y: t.y }); },
    criada(id) { A.abertas.add(id); A.rolarPara = id; const t = mesa.tokenDe(id); if (t) A.sel = t.id; },
    expulsar(key) { for (const x of host.conns) if (x.key === key) { host.mandar(x, { t: 'no', txt: 'O mestre removeu você desta mesa.', fim: 1 }); setTimeout(() => x.close(), 500); } },
  });
  host = new Anfitriao(c.cod, {
    estado(e) { A.rede = e; desenharTopo(); },
    dado(con, d) {
      if (d.t === 'oi') {
        if (typeof d.nome !== 'string' || !d.nome.trim() || typeof d.hash !== 'string' || !/^[0-9a-f]{64}$/.test(d.hash)) return;
        const key = chave(d.nome), agora = Date.now(); con.erros = (con.erros || 0); if (con.erros > 5) return con.close();
        const err = mesa.entrar(key, d.nome.trim(), d.hash, d.copia, !!d.editada); if (err) { con.erros++; return host.mandar(con, { t: 'no', txt: err }); }
        con.key = key; con.imgs = new Set(); host.mandar(con, { t: 'ok' }); transmitir();
      } else if (d.t === 'a' && con.key) mesa.acao({ key: con.key }, d.a);
      else if (d.t === 'img?' && con.key) con.imgs.delete(d.id);
    },
    saiu(con) { if (con.key && ![...host.conns].some(x => x.key === con.key)) { mesa.online.delete(con.key); transmitir(); } },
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
      for (const i of new Set([v.cena.img, ...v.tokens.map(t => t.img), ...Object.values(v.fichas).map(f => f.img)])) if (i && !c.imgs.has(i) && mesa.img[i]) { c.imgs.add(i); host.mandar(c, { t: 'as', id: i, d: mesa.img[i] }); }
    }
  }, 40);
}

// ---------- jogador ----------
const kCopia = () => `copia.${A.cod}.${A.key}`;
function abrirJogador(cod, nome, hash, novo) {
  const key = chave(nome); Object.assign(A, { papel: 'jogador', key, cod, nome, hash, rede: 'ligando', img: new Map(), V: null, dentro: false });
  const s = { papel: 'jogador', cod, nome, hash }; history.replaceState(null, '', location.pathname + location.search + '#' + cod);
  const copia = local.ler(kCopia());
  if (copia && copia.hash === hash) { offline(copia.ficha); mostrarMesa(); desenhar(); } else if (novo) { $('#login button').textContent = 'Procurando a mesa…'; } else { telaEntrada(); }
  guest = new Convidado(cod, {
    aberto() { const c = local.ler(kCopia()), b = c && c.hash === hash ? c : null; guest.mandar({ t: 'oi', nome, hash, copia: b ? { ...b.ficha, imgData: b.img } : null, editada: !!b?.editada }); },
    estado(e, m) {
      A.rede = 'fora'; A.motivo = m; A.dentro = false; fecharDefesa(); if (A.V) { const f = Object.values(A.V.fichas)[0]; if (f) offline(f); desenhar(); }
      else { guest.fechar(); telaEntrada(m === 'ausente' ? 'Não achei essa mesa aberta. Confira o código e veja se o mestre já abriu o site.' : 'Não consegui conectar ao mestre. Tente de novo ou troque de rede (Wi-Fi ou dados móveis).'); }
    },
    dado(d) {
      if (d.t === 'v') { A.V = d.v; if (!A.dentro) return; guardarCopia(false); if ($('#mesa').hidden) mostrarMesa(); desenhar(); }
      else if (d.t === 'as') { if (/^data:image\//.test(d.d)) { A.img.set(d.id, d.d); guardarCopia(false); desenhar(true); } }
      else if (d.t === 'mv') moverEl(d.id, d.x, d.y); else if (d.t === 'fx') mostrarFx(d.e); else if (d.t === 'av') torrada(d.txt);
      else if (d.t === 'ok') { A.rede = 'ok'; A.dentro = true; sessao(s); }
      else if (d.t === 'no') { guest.fechar(); sessao(null); if (d.fim) local.gravar(kCopia(), null); A.V = null; telaEntrada(d.txt, 'jogador'); }
    },
  });
}
function guardarCopia(editada) { const f = Object.values(A.V?.fichas || {})[0]; if (!f) return; const c = { hash: A.hash, ficha: f, editada, img: A.img.get(f.img) || '' }; if (!local.gravar(kCopia(), c)) local.gravar(kCopia(), { ...c, img: '' }); if (c.img) A.img.set(f.img, c.img); }
function offline(f) { const c = local.ler(kCopia()); if (c?.img && f.img) A.img.set(f.img, c.img); A.V = { nome: 'Mesa fechada', codigo: A.cod, cfg: {}, cena: { id: 'off', nome: '', img: '', w: 1400, h: 900, cel: 70, ox: 0, oy: 0, grade: true, metro: 1 }, cenas: [], fichas: { [f.id]: f }, tokens: [], jogadores: [], ini: { ativa: false, ordem: [] }, log: A.V?.log || [], pend: [], off: true }; A.abertas.add(f.id); }

function enviar(a) {
  if (gm()) return mesa.acao({ mestre: true }, a);
  if (A.dentro && guest.mandar({ t: 'a', a })) return;
  const f = A.V?.fichas[a.ficha]; if (!f) return torrada('A mesa está fechada. Espere o mestre abrir.');
  if (!['set', 'add', 'tirar', 'energia'].includes(a.t)) return torrada('Isso só funciona com o mestre conectado. A ficha você pode editar à vontade.');
  const S = { ...novoEstado('OFFLIN', ''), fichas: { [f.id]: f }, jogadores: { [A.key]: { nome: A.nome, ficha: f.id } } }, m = new Mesa(S, {}, { mudou() { }, fx() { }, aviso(q, t) { torrada(t); }, move() { } });
  m.acao({ key: A.key }, a); A.V.fichas = { [f.id]: S.fichas[f.id] }; guardarCopia(true); desenhar();
}

// ---------- desenho ----------
let ped; function desenhar(so) { if (ped) return; ped = requestAnimationFrame(() => { ped = 0; if (!A.V || $('#mesa').hidden) return; desenharTopo(); desenharDoca(); desenharQuadro(); desenharAcoes(); desenharDuelo(); desenharIni(); desenharLog(); desenharDefesa(); }); }
const html = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; return true; } return false; };
const foto = (i, nome, cls = '') => { const u = i && A.img.get(i); return u ? `<img class="foto ${cls}" src="${u}" alt="" draggable="false">` : `<span class="foto letra ${cls}" aria-hidden="true">${esc((nome || '?').trim().slice(0, 1).toUpperCase())}</span>`; };

function desenharTopo() {
  const V = A.V; if (!V) return; const est = { ok: ['ok', 'Ao vivo'], ligando: ['espera', 'Conectando'], religando: ['espera', 'Reconectando'], ocupado: ['ruim', 'Mesa aberta em outra aba ou aparelho'], fora: ['ruim', 'Mestre fora do ar'] }[A.rede] || ['espera', 'Conectando'];
  html($('#topo'), `<strong class="titulo">${esc(V.nome)}</strong><span class="sinal ${est[0]}">${est[1]}</span>
  ${gm() ? `<button class="bt" data-do="convidar">Convidar <b>${esc(V.codigo)}</b></button><label class="cenas"><span class="so-leitor">Cena</span><select id="cena-sel">${V.cenas.map(c => `<option value="${c.id}" ${c.id === V.cena.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}<option value="+">Nova cena…</option></select></label>
  <button class="bt" data-do="escolherMapa">Trocar mapa</button><button class="bt" data-do="ajustarMapa">Ajustar grade</button><button class="bt forte" data-do="gerarNPC">Criar NPC</button><span class="vao"></span><button class="bt" data-do="salvarArquivo">Baixar mesa .json</button><button class="bt" data-do="abrirArquivo">Carregar .json</button><button class="bt" data-do="config">Opções</button>` : `<span class="online">${V.jogadores.filter(j => j.on).map(j => esc(j.nome)).join(', ')}</span><span class="vao"></span><button class="bt" data-do="salvarFicha">Baixar ficha .json</button>`}<button class="bt fantasma" data-do="sair">Sair</button>`);
}

const recentes = new Map();
function desenharDoca() {
  const V = A.V, d = $('#doca'), fs = Object.values(V.fichas), on = new Set(V.jogadores.filter(j => j.on).map(j => j.key));
  const grupos = gm() ? [['Jogadores', fs.filter(f => f.dono), 'Mande o convite para os jogadores. Cada um que entrar aparece aqui com a ficha completa.'], ['NPCs', fs.filter(f => !f.dono), 'Use Criar NPC para gerar inimigos com ficha pronta pelo NC.']] : [['', fs, '']];
  const ids = grupos.map(g => g[0] + g[1].map(f => f.id).join()).join('|');
  if (d._ids !== ids) {
    const vivos = new Map($$('.carta', d).map(e => [e.dataset.ficha, e])); d._ids = ids; const y = d.scrollTop; d.textContent = '';
    for (const [n, l, vazio] of grupos) { if (n) d.insertAdjacentHTML('beforeend', `<h2>${n}</h2>`); if (!l.length && vazio) d.insertAdjacentHTML('beforeend', `<p class="vazio">${vazio}</p>`); for (const f of l) { let e = vivos.get(f.id); if (!e) { e = document.createElement('article'); e.className = 'carta'; e.dataset.ficha = f.id; e.innerHTML = '<div class="capa"></div><div class="ens"></div><div class="corpo"></div>'; } d.append(e); } }
    d.scrollTop = y;
  }
  const selF = V.tokens.find(t => t.id === A.sel)?.ficha;
  for (const e of $$('.carta', d)) {
    const f = V.fichas[e.dataset.ficha], ab = !gm() || A.abertas.has(f.id), aba = A.aba[f.id] || 'combate'; e.classList.toggle('aberta', ab); e.classList.toggle('sel', f.id === selF && gm());
    const capa = e.children[0], u = f.img + (A.img.get(f.img) ? 1 : 0) + ab + f.nome[0];
    if (capa._u !== u) { capa._u = u; capa.innerHTML = `<button class="retrato" data-do="trocarFoto" title="Trocar foto">${foto(f.img, f.nome)}</button><div class="quem-e"><input class="nome" data-p="nome" aria-label="Nome do personagem" value="${esc(f.nome)}"><div class="sub"></div></div>${gm() ? `<button class="bt mini abre" data-do="abrir" aria-expanded="${ab}">${ab ? 'Fechar' : 'Ver ficha'}</button>` : ''}`; }
    const j = f.dono && V.jogadores.find(j => j.key === f.dono);
    html(capa.querySelector('.sub'), `${gm() && f.dono ? `<i class="ponto ${on.has(f.dono) ? 'on' : ''}" title="${on.has(f.dono) ? 'Conectado' : 'Desconectado'}"></i>${esc(j?.nome)}, ` : ''}NC ${f.nc} ${esc(f.capanga ? 'Capanga' : f.chefe ? 'Chefe' : f.nivel)}${R.estado(f) ? ` <b class="est">${R.estado(f)}</b>` : ''}${gm() ? `<span class="hcs">CC ${R.hc(f, 'cc')} &nbsp;CD ${R.hc(f, 'cd')} &nbsp;ESQ ${R.hc(f, 'esq')} &nbsp;LM ${R.hc(f, 'lm')}</span>` : ''}`);
    html(e.children[1], energias(f));
    const c = e.children[2]; if (!ab) { c.textContent = ''; c._e = ''; suave(e, f); continue; }
    const es = estrutura(f, aba) + gm(); if (c._e !== es) { const abertos = $$('details[open]', c).map(x => x.dataset.item), novo = c._a === aba; c._e = es; c._a = aba; c.innerHTML = corpo(f, aba, gm()); if (novo) for (const x of $$('details', c)) if (abertos.includes(x.dataset.item)) x.open = true; }
    suave(e, f);
  }
  if (A.rolarPara) { const e = d.querySelector(`[data-ficha="${CSS.escape(A.rolarPara)}"]`); if (e) { A.rolarPara = ''; d.scrollTo({ top: e.offsetTop - d.offsetTop - 8, behavior: calmo ? 'auto' : 'smooth' }); } }
}
function suave(e, f) {
  for (const i of $$('[data-p]', e)) {
    const p = i.dataset.p, r = recentes.get(f.id + p); if (i === document.activeElement && i.type !== 'checkbox' && i.tagName !== 'SELECT' || r && Date.now() - r < 900) continue;
    let v = R.ler(f, p); if (/^en\.\w+\.max$/.test(p)) { const k = p.split('.')[1]; v = R.maxEn(f, k); i.disabled = f.en[k].auto; }
    if (i.type === 'checkbox') i.checked = !!v; else if (i.value !== String(v ?? '')) i.value = v ?? '';
  }
  for (const i of $$('[data-c]', e)) { const v = String(calc(f, i.dataset.c)); if (i.textContent !== v) i.textContent = v; }
  for (const i of $$('[data-t]', e)) { const v = R.ler(f, i.dataset.t); if (i.textContent !== v) i.textContent = v; }
}

// ---------- mapa ----------
const els = new Map();
function desenharQuadro() {
  const V = A.V, c = V.cena, p = $('#palco'), m = $('#mapa'), g = $('#malha');
  p.style.width = c.w + 'px'; p.style.height = c.h + 'px'; const u = c.img && A.img.get(c.img); m.hidden = !u; if (u && m._i !== c.img) { m._i = c.img; m.src = u; }
  g.style.cssText = `background-size:${c.cel}px ${c.cel}px;background-position:${c.ox}px ${c.oy}px;${c.grade ? '' : 'display:none'}`; p.classList.toggle('sem-mapa', !c.img);
  html($('#convite'), V.off ? '<p><b>A mesa está fechada.</b> Assim que o mestre abrir, você entra sozinho. Enquanto isso, pode editar a sua ficha: as mudanças vão junto.</p>' : ''); $('#convite').hidden = !V.off;
  const k = c.id + c.w + 'x' + c.h; if (A.cenaVista !== k) { A.cenaVista = k; enquadrar(); }
  const vivos = new Set(), vez = V.ini.daVez;
  for (const t of V.tokens) {
    vivos.add(t.id); let e = els.get(t.id); if (!e) { e = document.createElement('div'); e.dataset.token = t.id; els.set(t.id, e); $('#tokens').append(e); }
    e.className = `token ${t.tipo}${t.capanga ? ' capanga' : ''}${t.chefe ? ' chefe' : ''}${t.oculto ? ' oculto' : ''}${t.id === A.sel ? ' sel' : ''}${t.id === vez ? ' vez' : ''}${t.est ? ' caiu' : ''}${A.mira?.alvos.has(t.id) || A.duelo.defs.includes(t.id) ? ' alvo' : ''}${A.duelo.atk === t.id ? ' atacante' : ''}${t.ficha ? ' meu' : ''}`;
    e.tabIndex = 0; e.setAttribute('role', 'button'); e.setAttribute('aria-label', t.nome);
    e.style.width = c.cel * t.tam + 'px'; e.style.fontSize = `max(${c.cel * .15}px, calc(10.5px / var(--z)))`; if (arr?.id !== t.id) por(e, t.x, t.y, c); e._xy = [t.x, t.y];
    const tags = [...t.cond.map(x => R.COND[x]?.n), t.sangra ? `Sangrando ${t.sangra}` : ''].filter(Boolean);
    html(e, `${A.duelo.atk === t.id ? '<div class="papel a">Ataca</div>' : A.duelo.defs.includes(t.id) ? '<div class="papel d">Defende</div>' : ''}<div class="disco">${foto(t.img, t.nome)}${t.est ? `<em>${t.est}</em>` : ''}</div>${tags.length ? `<div class="tags">${esc(tags.slice(0, 2).join(', '))}${tags.length > 2 ? ` +${tags.length - 2}` : ''}</div>` : ''}<div class="placa"><span class="tn">${esc(t.nome)}</span>${(t.capanga ? ['vit'] : Object.keys(R.EN)).map(k => barra(k, ...t.en[k], t.num ? t.en[k].join('/') : t.en[k][0] + '%')).join('')}</div>`);
  }
  for (const [i, e] of els) if (!vivos.has(i)) { e.remove(); els.delete(i); }
  if (A.sel && !vivos.has(A.sel)) A.sel = '';
}
function por(e, x, y, c = A.V.cena) { e.style.transform = `translate(${c.ox + x * c.cel}px,${c.oy + y * c.cel}px)`; }
function moverEl(id, x, y) { const e = els.get(id), t = A.V?.tokens.find(t => t.id === id); if (t) { t.x = x; t.y = y; } if (e && arr?.id !== id) por(e, x, y); }
function aplicar() { const v = A.vista; $('#palco').style.transform = `translate(${v.x}px,${v.y}px) scale(${v.z})`; $('#palco').style.setProperty('--z', Math.max(.35, v.z)); }
function enquadrar() { const q = $('#quadro').getBoundingClientRect(), c = A.V.cena, b = Math.max(62, $('#acoes').offsetHeight); if (!q.width) return; const z = Math.min(q.width / c.w, (q.height - b) / c.h) * .97; A.vista = { z, x: (q.width - c.w * z) / 2, y: (q.height - b - c.h * z) / 2 }; aplicar(); }
function zoom(f, px, py) { const v = A.vista, q = $('#quadro').getBoundingClientRect(); px ??= q.width / 2; py ??= q.height / 2; const z = Math.min(4, Math.max(.12, v.z * f)); v.x = px - (px - v.x) * z / v.z; v.y = py - (py - v.y) * z / v.z; v.z = z; aplicar(); }

let arr = null; const dedos = new Map(); let pinca = 0, ultEnvio = 0;
const quadro = $('#quadro');
quadro.addEventListener('wheel', e => { if (e.target.closest('#acoes,#duelo')) return; e.preventDefault(); const q = quadro.getBoundingClientRect(); zoom(Math.exp(-Math.max(-100, Math.min(100, e.deltaY)) * .0022), e.clientX - q.left, e.clientY - q.top); }, { passive: false });
quadro.addEventListener('pointerdown', e => {
  if (e.target.closest('#acoes,#zoom,#aviso-mira,#duelo,#dados,#convite') || e.button > 1 || !A.V) return;
  dedos.set(e.pointerId, [e.clientX, e.clientY]); quadro.setPointerCapture(e.pointerId);
  if (dedos.size === 2) { if (arr?.t) por(els.get(arr.id), ...els.get(arr.id)._xy); arr = null; const [a, b] = [...dedos.values()]; pinca = Math.hypot(a[0] - b[0], a[1] - b[1]); return; }
  const el = e.button === 0 && e.target.closest('.token'), t = el && A.V.tokens.find(t => t.id === el.dataset.token);
  arr = { sx: e.clientX, sy: e.clientY, vx: A.vista.x, vy: A.vista.y, id: t?.id, t: t && t.ficha && !A.mira ? t : null, tok: t, andou: false, x: t?.x, y: t?.y };
});
quadro.addEventListener('pointermove', e => {
  if (!dedos.has(e.pointerId)) return; dedos.set(e.pointerId, [e.clientX, e.clientY]);
  if (dedos.size === 2) { const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), q = quadro.getBoundingClientRect(); if (pinca) zoom(d / pinca, (a[0] + b[0]) / 2 - q.left, (a[1] + b[1]) / 2 - q.top); pinca = d; return; }
  if (!arr) return; const dx = e.clientX - arr.sx, dy = e.clientY - arr.sy; if (!arr.andou && Math.hypot(dx, dy) < 5) return; arr.andou = true;
  if (arr.t) { const c = A.V.cena; arr.x = arr.t.x + dx / A.vista.z / c.cel; arr.y = arr.t.y + dy / A.vista.z / c.cel; if (!arr.o) { arr.o = [arr.t.x, arr.t.y]; arr.t = { ...arr.t }; } const el = els.get(arr.id); if (!el) { arr = null; return; } el.classList.add('indo'); por(el, arr.x, arr.y);
    el.dataset.dist = `${Math.round(Math.max(Math.abs(Math.round(arr.x) - arr.o[0]), Math.abs(Math.round(arr.y) - arr.o[1])) * c.metro * 10) / 10} m`;
    if (Date.now() - ultEnvio > 60) { ultEnvio = Date.now(); enviar({ t: 'mover', id: arr.id, x: +arr.x.toFixed(2), y: +arr.y.toFixed(2) }); } }
  else { A.vista.x = arr.vx + dx; A.vista.y = arr.vy + dy; aplicar(); }
});
const solta = e => {
  dedos.delete(e.pointerId); if (dedos.size < 2) pinca = 0; const a = arr; arr = null; if (!a) return;
  if (a.andou && a.t) { const el = els.get(a.id), c = A.V.cena, x = Math.max(0, Math.min(Math.ceil(c.w / c.cel) - 1, Math.round(a.x))), y = Math.max(0, Math.min(Math.ceil(c.h / c.cel) - 1, Math.round(a.y))); if (el) { el.classList.remove('indo'); delete el.dataset.dist; } moverEl(a.id, x, y); enviar({ t: 'mover', id: a.id, x, y, fim: 1 }); }
  else if (!a.andou && e.type === 'pointerup') tocar(a.tok);
};
quadro.addEventListener('pointerup', solta); quadro.addEventListener('pointercancel', solta);
quadro.addEventListener('keydown', e => { const el = e.target.closest?.('.token'); if (!el) return; const t = A.V.tokens.find(t => t.id === el.dataset.token), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tocar(t); } else if (d && t.ficha) { e.preventDefault(); enviar({ t: 'mover', id: t.id, x: Math.max(0, t.x + d[0]), y: Math.max(0, t.y + d[1]), fim: 1 }); } });
function tocar(t) {
  if (A.mira) { if (!t) return; if (A.mira.area) { A.mira.alvos.has(t.id) ? A.mira.alvos.delete(t.id) : A.mira.alvos.add(t.id); desenharMira(); desenhar(); } else { A.mira.alvos.add(t.id); disparar(); } return; }
  A.sel = t && A.sel !== t.id ? t.id : t ? A.sel : ''; if (t && gm() && t.ficha) { A.abertas.add(t.ficha); A.rolarPara = t.ficha; } desenhar();
}
function mirar(fid, aid) { const f = A.V.fichas[fid], a = f?.ataques.find(x => x.id === aid); if (!a) return; if (A.V.off) return torrada('Só dá para atacar com a mesa aberta.'); A.mira = { ficha: fid, ataque: aid, nome: a.nome, quem: f.nome, area: a.area, alvos: new Set(), mod: 0 }; $('#mesa').dataset.painel = 'quadro'; desenharMira(); desenhar(); }
function desenharMira() { const m = A.mira, e = $('#aviso-mira'); e.hidden = !m; quadro.classList.toggle('mirando', !!m); if (!m) return; e.innerHTML = `<p><b>${esc(m.quem)}: ${esc(m.nome)}.</b> ${m.area ? `Toque em cada alvo (${m.alvos.size} marcados).` : 'Toque no alvo.'}</p><label class="cp n"><span>Modificador</span><input type="number" id="mira-mod" value="${m.mod}"></label><label class="ck"><input type="checkbox" id="mira-sim" ${m.sim ? 'checked' : ''}><span>Simular 8 (só contra capangas)</span></label>${m.area ? `<button class="bt forte" data-do="disparar" ${m.alvos.size ? '' : 'disabled'}>Rolar ataque</button>` : ''}<button class="bt" data-do="largar">Cancelar</button>`; }
function disparar() { const m = A.mira; if (!m?.alvos.size) return; enviar({ t: 'atacar', ficha: m.ficha, ataque: m.ataque, alvos: [...m.alvos], mod: +$('#mira-mod').value || 0, simular: $('#mira-sim').checked }); A.mira = null; desenharMira(); desenhar(); }

function desenharAcoes() {
  const V = A.V, t = V.tokens.find(t => t.id === A.sel), meu = Object.values(V.fichas)[0], f = gm() ? V.fichas[t?.ficha] : meu;
  if (V.off || !f) return html($('#acoes'), gm() ? '<p class="dica">Toque em um token e escolha se ele vai atacar ou defender. Arraste o fundo para mover o mapa e use a roda para dar zoom.</p>' : '');
  html($('#acoes'), `<div class="ac-quem">${t && !gm() ? foto(t.img, t.nome) : foto(f.img, f.nome)}<b>${esc(t && !gm() ? t.nome : f.nome)}</b></div>${t ? `<div class="ac-duelo">${t.ficha ? '<button class="bt forte" data-do="dueloAtk">Atacar</button>' : ''}<button class="bt defende" data-do="dueloDef">Defender</button></div>` : ''}<div class="ac-atq">${f.ataques.map(a => `<button class="bt" data-do="mirar" data-f="${f.id}" data-id="${a.id}">${esc(a.nome)}${a.cha ? ` <small>${a.cha} chakra</small>` : ''}${a.sta ? ` <small>${a.sta} stamina</small>` : ''}</button>`).join('') || '<span class="dica">Sem ataques na ficha.</span>'}</div>
  ${gm() && t ? `<div class="ac-gm"><button class="bt mini" data-do="condicoes">Condições</button><button class="bt mini" data-do="tamanho" data-n="-1" aria-label="Diminuir token">Menor</button><button class="bt mini" data-do="tamanho" data-n="1" aria-label="Aumentar token">Maior</button><button class="bt mini" data-do="ocultar">${t.oculto ? 'Mostrar' : 'Ocultar'}</button><button class="bt mini" data-do="tirarToken">Tirar do mapa</button></div>` : ''}`);
}
function desenharDuelo() {
  const V = A.V, D = A.duelo, e = $('#duelo'), tk = i => V.tokens.find(t => t.id === i);
  if (D.atk && !tk(D.atk)?.ficha) D.atk = ''; D.defs = D.defs.filter(tk);
  if (V.off || A.mira || !D.atk && !D.defs.length) { e.hidden = true; e._h = ''; return; } e.hidden = false;
  const ta = tk(D.atk), f = ta && V.fichas[ta.ficha]; let a = f && (f.ataques.find(x => x.id === D.ataque) || f.ataques[0]); D.ataque = a?.id || '';
  if (a && !a.area && D.defs.length > 1) { D.defs = D.defs.slice(-1); return desenhar(); }
  const alvos = D.defs.map(tk), td = alvos[0], fd = gm() && alvos.length === 1 ? V.fichas[td.ficha] : null, ops = a && fd ? R.defesasValidas(fd, a) : [], perg = fd?.defesa === 'perguntar';
  if (D.def && D.def !== 'auto' && !ops.includes(D.def)) D.def = '';
  const lado = (t, rot) => t ? `<div class="lutador">${foto(t.img, t.nome)}<div><small>${rot}</small><b>${esc(t.nome)}</b></div></div>` : `<div class="lutador falta"><div><small>${rot}</small><b>Escolha no mapa</b></div></div>`;
  html(e, `<div class="lados"><div>${lado(ta, 'Ataca')}${f ? a ? `<label class="cp"><span>Com o quê</span><select id="du-atq">${f.ataques.map(x => `<option value="${x.id}" ${x.id === a.id ? 'selected' : ''}>${esc(x.nome)}</option>`).join('')}</select></label>` : '<p class="nota">Adicione um ataque na ficha.</p>' : '<p class="nota">Toque em um token e em Atacar.</p>'}</div>
  <div>${alvos.length > 1 ? `<div class="lutador"><div><small>Defendem</small><b>${esc(alvos.map(t => t.nome).join(', '))}</b></div></div>` : lado(td, 'Defende')}${td ? fd && a ? `<label class="cp"><span>Como</span><select id="du-def"><option value="">${perg ? 'O jogador escolhe' : 'Melhor defesa'}</option>${perg ? `<option value="auto" ${D.def === 'auto' ? 'selected' : ''}>Melhor defesa</option>` : ''}${ops.map(d => `<option value="${d}" ${D.def === d ? 'selected' : ''}>${R.DEFESAS[d]} (${R.precDefesa(fd, d, a)})</option>`).join('')}</select></label>` : '' : '<p class="nota">Toque em outro token e em Defender.</p>'}</div></div>
  <p id="du-conta"></p><div class="fila"><label class="cp n"><span>Modificador</span><input type="number" id="du-mod" value="${D.mod}"></label><button class="bt forte" data-do="dueloRolar" ${a && td ? '' : 'disabled'}>Rolar dados</button>${gm() && td && ta && alvos.length === 1 ? '<button class="bt" data-do="dueloTrocar">Inverter</button>' : ''}<button class="bt fantasma" data-do="dueloFim">Fechar</button></div>`);
  contaDuelo();
}
function contaDuelo() {
  const V = A.V, D = A.duelo, e = $('#du-conta'), tk = i => V.tokens.find(t => t.id === i), f = V.fichas[tk(D.atk)?.ficha], a = f?.ataques.find(x => x.id === D.ataque); if (!e) return; if (!a || !D.defs.length) return e.textContent = '';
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
  b.className = ''; b.hidden = false; b.style.bottom = $('#acoes').offsetHeight + ($('#duelo').parentNode === quadro ? $('#duelo').offsetHeight : 0) + 14 + 'px'; b.innerHTML = `<p>${esc(e.quem)}: ${esc(e.titulo)}</p><div class="rol">${d.map(() => '<span class="d8"><i></i></span>').join('')}<strong></strong></div><p class="txt"></p>`;
  const f = () => $$('.d8 i', b).forEach((x, i) => x.textContent = d[i]), fim = () => { clearInterval(b._i); f(); b.classList.add('parou', e.ok === true ? 'ok' : e.ok === false ? 'no' : 'neutro'); if (e.crit) b.classList.add('crit'); b.querySelector('strong').textContent = e.total; const tx = b.querySelector('.txt'); if (e.res) tx.outerHTML = placar(e); else tx.textContent = e.txt; tDado = setTimeout(() => b.hidden = true, e.res ? 9000 : 4200); };
  if (calmo) return fim(); let n = 0; b._i = setInterval(() => { if (++n > 9) return fim(); $$('.d8 i', b).forEach(x => x.textContent = 1 + Math.floor(Math.random() * e.faces)); }, 65);
}
function torrada(t) { const e = document.createElement('div'); e.textContent = t; $('#torradas').append(e); setTimeout(() => e.remove(), 5500); }

// ---------- janelas ----------
const J = $('#janela'); let aoOk = null;
function janela(titulo, miolo, ok, fn, x = {}) { aoOk = fn; J.innerHTML = `<form method="dialog"><h2>${titulo}</h2>${miolo}<div class="fila fim"><button class="bt" value="nao" formnovalidate>${ok ? 'Cancelar' : 'Fechar'}</button>${ok ? `<button class="bt ${x.perigo ? 'perigo' : 'forte'}" value="sim">${ok}</button>` : ''}</div></form>`; J.returnValue = ''; J.showModal(); (J.querySelector('[autofocus]') || J.querySelector('button[value=sim]') || J.querySelector('button'))?.focus(); }
J.addEventListener('close', () => { const f = aoOk; aoOk = null; if (J.returnValue === 'sim' && f) f(Object.fromEntries(new FormData(J.querySelector('form')))); });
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
  modo: b => telaEntrada('', b.dataset.modo), painel: b => { $('#mesa').dataset.painel = b.dataset.painel; if (b.dataset.painel === 'quadro' && A.V) requestAnimationFrame(enquadrar); },
  zoom: b => zoom(+b.dataset.n), enquadrar: () => enquadrar(),
  abrir: (b, f) => { A.abertas.has(f) ? A.abertas.delete(f) : A.abertas.add(f); desenhar(); }, aba: (b, f) => { A.aba[f] = b.dataset.aba; desenhar(); },
  add: (b, f) => enviar({ t: 'add', ficha: f, lista: b.dataset.lista }), tirar: (b, f) => enviar({ t: 'tirar', ficha: f, lista: b.dataset.lista, id: b.dataset.id }),
  energia: (b, f) => enviar({ t: 'energia', ficha: f, k: b.dataset.k, n: +b.dataset.n }),
  energiaPedir: (b, f) => janela(R.EN[b.dataset.k], `<label class="cp"><span>Somar ou tirar (use − para tirar)</span><input name="n" type="number" autofocus required></label>`, 'Aplicar', d => enviar({ t: 'energia', ficha: f, k: b.dataset.k, n: +d.n })),
  testar: (b, f) => { const { tipo, k } = b.dataset; janela(`Rolar ${b.textContent}`, `<div class="campos"><label class="cp"><span>Dificuldade (opcional)</span><input name="dif" type="number" min="1" autofocus></label><label class="cp"><span>Modificador</span><input name="mod" type="number" value="0"></label></div>${gm() ? '<label class="ck"><input type="checkbox" name="sec"><span>Rolar em segredo</span></label>' : ''}`, 'Rolar 2d8', d => enviar({ t: 'teste', ficha: f, tipo, k, dif: +d.dif || 0, mod: +d.mod || 0, sec: !!d.sec })); },
  mirar: (b, f) => mirar(b.dataset.f || f, b.dataset.id), disparar, largar: () => { A.mira = null; desenharMira(); desenhar(); },
  defender: b => { const e = $('#defesa'); enviar({ t: 'defender', id: e.dataset.id, token: e.dataset.token, def: b.dataset.def, mod: +$('#def-mod').value || 0, cha: +$('#def-cha').value || 0 }); $('#defesa').hidden = true; setTimeout(() => { defAtual = ''; desenhar(); }, 700); },
  dueloAtk: () => { const D = A.duelo; D.atk = A.sel; D.defs = D.defs.filter(i => i !== A.sel); D.ataque = ''; desenhar(); },
  dueloDef: () => { const D = A.duelo, V = A.V, i = A.sel; if (!i) return; if (D.atk === i) D.atk = ''; if (!gm() && !D.atk) D.atk = V.tokens.find(t => t.ficha && t.id !== i)?.id || ''; const f = V.fichas[V.tokens.find(t => t.id === D.atk)?.ficha], area = (f?.ataques.find(x => x.id === D.ataque) || f?.ataques[0])?.area; D.defs = D.defs.includes(i) ? area && D.defs.length > 1 ? D.defs.filter(x => x !== i) : D.defs : area ? [...D.defs, i] : [i]; D.def = ''; desenhar(); },
  dueloTrocar: () => { const D = A.duelo;[D.atk, D.defs] = [D.defs[0], [D.atk]]; D.ataque = D.def = ''; desenhar(); }, dueloFim: () => { A.duelo = { atk: '', defs: [], ataque: '', def: '', mod: 0 }; desenhar(); },
  dueloRolar: b => { const D = A.duelo, f = A.V.tokens.find(t => t.id === D.atk)?.ficha; if (!f || !D.defs.length) return; b.disabled = true; setTimeout(() => { b.disabled = false; }, 900); enviar({ t: 'atacar', ficha: f, ataque: D.ataque, alvos: D.defs, mod: D.mod, def: D.def }); },
  forcar: b => { A.forcar = b.dataset.id; desenhar(); },
  trocarFoto: (b, f) => pedirArquivo('image/*', async a => { try { const i = await lerImagem(a, 384); enviar({ t: 'foto', ficha: f, data: i.data }); } catch { torrada('Não consegui abrir essa imagem.'); } }),
  descansar: (b, f) => enviar({ t: 'descansar', ficha: f }), porNoMapa: (b, f) => enviar({ t: 'porNoMapa', ficha: f }), duplicar: (b, f) => enviar({ t: 'duplicar', ficha: f }),
  novaSenha: (b, f) => enviar({ t: 'novaSenha', key: A.V.fichas[f].dono }),
  apagarFicha: (b, f) => janela(A.V.fichas[f].dono ? 'Remover jogador?' : 'Excluir NPC?', `<p>A ficha de ${esc(A.V.fichas[f].nome)} será apagada da mesa. Não dá para desfazer.</p>`, b.textContent, () => enviar({ t: 'apagarFicha', ficha: f }), { perigo: 1 }),
  i: b => enviar({ t: b.dataset.t, volta: !!b.dataset.volta }), desfazer: b => enviar({ t: 'desfazer', id: b.dataset.id }), cancelar: b => enviar({ t: 'cancelar', id: b.dataset.id }),
  focar: b => { const t = A.V.tokens.find(t => t.id === b.dataset.id), c = A.V.cena, q = quadro.getBoundingClientRect(), v = A.vista; if (!t) return; A.sel = t.id; if (gm()) { A.abertas.add(t.ficha); A.rolarPara = t.ficha; } v.x = q.width / 2 - (c.ox + (t.x + t.tam / 2) * c.cel) * v.z; v.y = q.height / 2 - (c.oy + (t.y + t.tam / 2) * c.cel) * v.z; aplicar(); desenhar(); },
  tamanho: b => { const t = A.V.tokens.find(t => t.id === A.sel); if (t) enviar({ t: 'token', id: t.id, tam: Math.max(1, Math.min(8, t.tam + +b.dataset.n)) }); }, ocultar: () => { const t = A.V.tokens.find(t => t.id === A.sel); if (t) enviar({ t: 'token', id: t.id, oculto: !t.oculto }); },
  tirarToken: () => enviar({ t: 'tirarToken', id: A.sel }),
  condicoes: () => { const t = A.V.tokens.find(t => t.id === A.sel), f = A.V.fichas[t?.ficha]; if (f) janela(`Condições de ${esc(f.nome)}`, `<div class="conds">${Object.entries(R.COND).map(([k, c]) => `<label class="cond"><input type="checkbox" name="${k}" ${f.cond[k] ? 'checked' : ''}><span>${c.n}</span></label>`).join('')}</div>`, 'Aplicar', d => { for (const k in R.COND) if (!!d[k] !== !!f.cond[k]) enviar({ t: 'set', ficha: f.id, p: 'cond.' + k, v: !!d[k] }); }); },
  convidar: async () => { const u = `${location.origin}${location.pathname}#${A.cod}`; try { await navigator.clipboard.writeText(u); torrada('Convite copiado. Cole no grupo da mesa.'); } catch { janela('Convite', `<p>Mande este endereço para os jogadores:</p><input readonly value="${esc(u)}" onfocus="this.select()">`); } },
  escolherMapa: () => pedirArquivo('image/*', async a => { try { const i = await lerImagem(a, 2600), e = Math.min(1, 2600 / Math.max(i.w, i.h)), k = Math.max(1, 1400 / Math.max(i.w, i.h)); enviar({ t: 'mapa', data: i.data, w: Math.round(i.w * e * k), h: Math.round(i.h * e * k) }); } catch { torrada('Não consegui abrir essa imagem.'); } }),
  ajustarMapa: () => { const c = A.V.cena; janela('Ajustar grade', `<div class="campos"><label class="cp larga"><span>Nome da cena</span><input name="nome" value="${esc(c.nome)}"></label><label class="cp"><span>Tamanho do quadrado (px)</span><input name="cel" type="number" min="16" max="400" value="${c.cel}"></label><label class="cp"><span>Metros por quadrado</span><input name="metro" type="number" min="0.5" step="0.5" value="${c.metro}"></label><label class="cp"><span>Deslocar para o lado</span><input name="ox" type="number" value="${c.ox}"></label><label class="cp"><span>Deslocar para baixo</span><input name="oy" type="number" value="${c.oy}"></label></div><label class="ck"><input type="checkbox" name="grade" ${c.grade ? 'checked' : ''}><span>Mostrar grade</span></label>${A.V.cenas.length > 1 ? '<button class="bt mini perigo" type="button" data-do="cenaApagar">Excluir esta cena</button>' : ''}`, 'Salvar grade', d => enviar({ t: 'cenaSet', nome: d.nome, cel: +d.cel, metro: +d.metro, ox: +d.ox, oy: +d.oy, grade: !!d.grade })); },
  cenaApagar: () => { J.close('nao'); const c = A.V.cena; janela('Excluir cena?', `<p>${esc(c.nome)} e os tokens dela saem do mapa. As fichas continuam na mesa.</p>`, 'Excluir cena', () => enviar({ t: 'cenaApagar', id: c.id }), { perigo: 1 }); },
  gerarNPC: () => { const pj = Object.values(A.V.fichas).filter(f => f.dono), nc = pj.length ? Math.round(pj.reduce((a, f) => a + f.nc, 0) / pj.length) : A.V.cfg.nc, op = (o, s) => Object.entries(o).map(([k, n]) => `<option value="${k}" ${k === s ? 'selected' : ''}>${n}</option>`).join('');
    janela('Criar NPC', `<div class="campos"><label class="cp"><span>Nível de combate (NC)</span><input name="nc" type="number" min="4" max="20" value="${Math.min(20, Math.max(4, nc))}" required autofocus></label><label class="cp"><span>Tipo</span><select name="papel">${op(PAPEIS)}</select></label><label class="cp"><span>Estilo</span><select name="estilo"><option value="aleatorio">Aleatório</option>${op(ESTILOS)}</select></label><label class="cp"><span>Quantidade</span><input name="qtd" type="number" min="1" max="12" value="1"></label><label class="cp larga"><span>Nome (vazio sorteia)</span><input name="nome" maxlength="60"></label></div><p class="nota">Pelo livro, um chefe para esse grupo teria NC ${Math.min(20, nc + Math.min(4, Math.max(1, pj.length)))}. NC 4 é Genin, 8 Chuunin, 12 Jounin e 20 Kage.</p><div class="cks"><label class="ck"><input type="checkbox" name="mapa" checked><span>Colocar no mapa</span></label><label class="ck"><input type="checkbox" name="oculto"><span>Começar oculto</span></label><label class="ck"><input type="checkbox" name="branco"><span>Ficha em branco</span></label></div>`, 'Criar NPC', d => enviar({ t: 'npc', nc: +d.nc, papel: d.papel, estilo: d.estilo, qtd: +d.qtd, nome: d.nome.trim(), mapa: !!d.mapa, oculto: !!d.oculto, branco: !!d.branco })); },
  config: () => { const c = A.V.cfg; janela('Opções da mesa', `<div class="campos"><label class="cp larga"><span>Nome da mesa</span><input name="nome" maxlength="80" value="${esc(A.V.nome)}"></label><label class="cp"><span>NC de fichas novas</span><input name="nc" type="number" min="1" max="60" value="${c.nc}"></label></div><div class="cks coluna"><label class="ck"><input type="checkbox" name="numeros" ${c.numeros ? 'checked' : ''}><span>Jogadores veem os números de vida dos NPCs</span></label><label class="ck"><input type="checkbox" name="colado" ${c.colado ? 'checked' : ''}><span>Atacar à distância com inimigo colado dá −3</span></label></div><button class="bt mini" type="button" data-do="limparLog">Limpar rolagens</button>`, 'Salvar opções', d => enviar({ t: 'cfg', nome: d.nome, nc: +d.nc, numeros: !!d.numeros, colado: !!d.colado })); },
  limparLog: () => { enviar({ t: 'limparLog' }); J.close('nao'); },
  salvarArquivo: () => { baixar(`${limpo(mesa.S.nome)}-${data()}.json`, mesa.exportar()); torrada('Mesa baixada, com fichas, NPCs, mapas e fotos.'); },
  salvarFicha: () => { const f = Object.values(A.V.fichas)[0]; if (f) baixar(`ficha-${limpo(f.nome)}-${data()}.json`, { app: 'mesa-shinobi-ficha', versao: 1, ficha: f, imagem: A.img.get(f.img) || '' }); },
  abrirArquivo: () => pedirArquivo('.json,application/json', carregarArquivo),
  sair: async () => { sessao(null); if (gm()) { await persistir(); host.fechar(); } else guest?.fechar(); location.reload(); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; if (b.closest('summary')) e.preventDefault(); FAZ[b.dataset.do]?.(b, b.closest('[data-ficha]')?.dataset.ficha); });

const fila = new Map();
function descarregar(k) { const x = fila.get(k); if (!x) return; clearTimeout(x.t); fila.delete(k); enviar(x.a); }
document.addEventListener('input', e => {
  const i = e.target; if (i.id === 'mira-mod') A.mira.mod = +i.value || 0; if (i.id === 'du-mod') { A.duelo.mod = +i.value || 0; contaDuelo(); } if (i.id === 'mira-sim') A.mira.sim = i.checked;
  const f = i.dataset.p && i.closest('[data-ficha]')?.dataset.ficha; if (!f) return; const p = i.dataset.p, k = f + p, v = i.type === 'checkbox' ? i.checked : i.type === 'number' ? (i.value === '' || i.value === '-' ? null : +i.value) : i.value; if (v === null) return;
  recentes.set(k, Date.now()); clearTimeout(fila.get(k)?.t); fila.set(k, { a: { t: 'set', ficha: f, p, v }, t: setTimeout(() => descarregar(k), 250) }); if (i.type === 'checkbox' || i.tagName === 'SELECT') descarregar(k);
});
document.addEventListener('change', e => { const i = e.target; if (i.id === 'du-atq') { A.duelo.ataque = i.value; A.duelo.def = ''; return desenhar(); } if (i.id === 'du-def') { A.duelo.def = i.value; return desenhar(); } if (i.id === 'cena-sel') { const v = i.value; $('#topo')._h = ''; return enviar(v === '+' ? { t: 'cenaNova' } : { t: 'cenaIr', id: v }); } const f = i.dataset.p && i.closest('[data-ficha]')?.dataset.ficha; if (f) { descarregar(f + i.dataset.p); setTimeout(() => desenhar(), 950); } });
document.addEventListener('submit', e => { if (e.target.id === 'login') entrar(e); if (e.target.id === 'fala') { e.preventDefault(); const t = $('#fala-txt'); if (t.value.trim()) { enviar({ t: 'falar', txt: t.value, sec: $('#secreto').checked }); t.value = ''; $('#log').scrollTop = 1e9; } } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && A.mira) FAZ.largar(); });
{ const m = matchMedia('(max-width:820px)'), f = () => m.matches ? $('#quadro').append($('#duelo')) : $('#lado').prepend($('#duelo')); m.addEventListener('change', f); f(); new ResizeObserver(() => $('#duelo').style.bottom = $('#acoes').offsetHeight + 'px').observe($('#acoes')); }
{ const p = $('#puxador'); const por = w => { w = Math.max(300, Math.min(innerWidth * .6, w)); $('#mesa').style.setProperty('--doca', w + 'px'); local.gravar('doca', Math.round(w)); }; p.addEventListener('pointerdown', e => { p.setPointerCapture(e.pointerId); p.onpointermove = m => por(m.clientX); }); p.addEventListener('pointerup', () => p.onpointermove = null); p.addEventListener('keydown', e => { const d = { ArrowLeft: -24, ArrowRight: 24 }[e.key]; if (d) por($('#doca').offsetWidth + d); }); }
$('#dados').addEventListener('click', () => { $('#dados').hidden = true; });
addEventListener('pagehide', persistir); document.addEventListener('visibilitychange', () => { if (document.hidden) persistir(); });

const s = local.ler('sessao'), cod = location.hash.slice(1).toUpperCase();
if (s?.papel === 'mestre' && (!/^[A-Z0-9]{6}$/.test(cod) || cod === local.ler('mestres', {})[s.k]?.cod)) abrirMestre(s.k);
else if (s?.papel === 'jogador' && (!cod || cod === s.cod)) { telaEntrada('', 'jogador'); $('#login button').disabled = true; abrirJogador(s.cod, s.nome, s.hash, true); }
else telaEntrada();
