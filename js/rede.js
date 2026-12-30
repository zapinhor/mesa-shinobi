// Conexão direta entre navegadores (WebRTC via PeerJS). O servidor público do PeerJS só apresenta um navegador ao outro.
const PREFIXO = 'mesa-shinobi-sns-';
function opcoes() { // ?peer=host:porta serve só para testes locais
  const p = new URLSearchParams(location.search).get('peer');
  if (p && ['localhost', '127.0.0.1'].includes(location.hostname)) { const [host, port] = p.split(':'); return { host, port: +port, path: '/', secure: false, debug: 0 }; }
  return { debug: 0 };
}
export class Anfitriao {
  constructor(codigo, ev) { this.codigo = codigo; this.ev = ev; this.conns = new Set(); this.fim = false; this.abrir(); this.t = setInterval(() => this.pulso(), 5000); }
  abrir() {
    if (this.fim) return;
    const p = this.peer = new Peer(PREFIXO + this.codigo, opcoes());
    p.on('open', () => this.ev.estado('ok'));
    p.on('connection', c => this.receber(c));
    p.on('disconnected', () => { if (this.fim || p.destroyed) return; this.ev.estado('religando'); setTimeout(() => { if (!this.fim && !p.destroyed && p.disconnected) try { p.reconnect(); } catch { } }, 2500); });
    p.on('error', e => {
      if (e.type === 'peer-unavailable') return;
      this.ev.estado(e.type === 'unavailable-id' ? 'ocupado' : 'religando');
      if (e.type === 'unavailable-id' || p.destroyed) { p.destroy(); clearTimeout(this.r); this.r = setTimeout(() => this.abrir(), 4000); }
    });
  }
  receber(c) {
    c.visto = Date.now(); c.imgs = new Set();
    c.on('open', () => this.conns.add(c));
    c.on('data', d => { c.visto = Date.now(); if (d && typeof d === 'object' && d.t !== 'p') { try { this.ev.dado(c, d); } catch (e) { console.error(e); } } });
    const sair = () => { if (this.conns.delete(c)) this.ev.saiu(c); };
    c.on('close', sair); c.on('error', sair); c.sair = sair;
  }
  pulso() { for (const c of [...this.conns]) { if (Date.now() - c.visto > 25000) { c.close(); c.sair(); } else this.mandar(c, { t: 'p' }); } }
  mandar(c, d) { try { if (c.open) c.send(d); } catch (e) { console.error(e); } }
  fechar() { this.fim = true; clearInterval(this.t); clearTimeout(this.r); this.peer?.destroy(); }
}
export class Convidado {
  constructor(codigo, ev) { this.codigo = codigo; this.ev = ev; this.fim = false; this.visto = 0; this.ligar(); this.t = setInterval(() => this.pulso(), 4000); }
  ligar() {
    if (this.fim) return; clearTimeout(this.r); clearTimeout(this.limite);
    const falhou = m => { if (this.fim) return; clearTimeout(this.limite); this.conn = null; this.ev.estado('fora', m); clearTimeout(this.r); this.r = setTimeout(() => this.ligar(), 5000); };
    const conectar = () => {
      const c = this.conn = this.peer.connect(PREFIXO + this.codigo, { reliable: true });
      this.limite = setTimeout(() => { if (!c.open) { c.close(); falhou('tempo'); } }, 15000);
      c.on('open', () => { clearTimeout(this.limite); this.visto = Date.now(); c.dataChannel?.addEventListener('message', () => { this.visto = Date.now(); }); this.ev.aberto(); }); // pedaço de imagem grande também conta como sinal de vida
      c.on('data', d => { this.visto = Date.now(); if (d?.t === 'p') this.mandar({ t: 'p' }); else this.ev.dado(d); });
      c.on('close', () => { if (this.conn === c) falhou('caiu'); }); c.on('error', () => { if (this.conn === c) falhou('caiu'); });
    };
    if (this.peer && !this.peer.destroyed && this.peer.open) return conectar();
    this.peer?.destroy(); const p = this.peer = new Peer(opcoes());
    p.on('open', () => { if (p === this.peer) conectar(); });
    p.on('error', e => { if (p !== this.peer) return; if (e.type === 'peer-unavailable') falhou('ausente'); else if (!this.conn?.open) { p.destroy(); falhou('rede'); } });
    this.limite = setTimeout(() => { if (!p.open) { p.destroy(); falhou('rede'); } }, 15000);
  }
  pulso() { if (this.conn?.open && Date.now() - this.visto > 20000) { const c = this.conn; this.conn = null; c.close(); this.ev.estado('fora', 'caiu'); this.ligar(); } else this.mandar({ t: 'p' }); }
  mandar(d) { if (!this.conn?.open) return false; try { this.conn.send(d); return true; } catch { return false; } }
  fechar() { this.fim = true; clearInterval(this.t); clearTimeout(this.r); clearTimeout(this.limite); this.peer?.destroy(); }
}
