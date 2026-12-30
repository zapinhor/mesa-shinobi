# Mesa Shinobi

Mesa de RPG em tempo real para Shinobi no Sho 4.1b. Site estático, sem servidor próprio e sem banco de dados.

**Como funciona:** o navegador do mestre guarda a mesa e é o árbitro das regras. Os jogadores se conectam direto a ele (WebRTC, via [PeerJS](https://peerjs.com)). O mestre precisa estar com o site aberto para a mesa funcionar.

- **Mestre:** entra com nome e senha, clica em *Convidar* e manda o link.
- **Jogador:** abre o link, escolhe nome e senha e ganha uma ficha.
- **Backup:** *Baixar mesa .json* guarda fichas, NPCs, cenas, mapas, fotos, rolagens e o resumo das senhas dos jogadores. Não publique esse arquivo.

- **Névoa:** tokens, props e itens cobertos não são enviados aos jogadores. A imagem do mapa é, só fica pintada por cima.
- **Itens, props, bestiário e notas:** ficam nas abas à esquerda e entram no backup.

**Regras da casa:** Stamina não existe no livro; o máximo padrão é 10 + 3×Vigor e pode ser trocado na ficha.

**Desenvolvimento:** `python3 -m http.server` para abrir e `npm test` para testar as regras.

Regras baseadas em *Naruto: Shinobi no Sho*, de Diego "Fesant" Silva (CC BY-NC-SA 2.5 BR). Projeto de fã, sem fins comerciais. PeerJS é MIT.
