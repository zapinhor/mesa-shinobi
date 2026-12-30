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

## Criar a ficha antes da mesa

Na entrada, em "Sou jogador", o botão "Criar minha ficha antes de entrar" abre um criador em passos, com os pontos contados e a ajuda dos livros ao lado. A mesa não precisa estar aberta. O rascunho fica no navegador e também pode ser baixado em .json. Ao entrar na mesa, a ficha vai junto. Dentro da mesa, a aba Livro explica o último campo tocado e procura nos quatro livros.

## Livros e licença

Os PDFs em `livros/` e os textos de `js/indice.js` vêm dos livros de Naruto: Shinobi no Sho 4.1b, de Diego "Fesant" Silva, Ricardo "The Newbie" Oliveira e colaboradores (créditos completos dentro de cada PDF), sob a licença [Creative Commons BY-NC-SA 2.5 BR](https://creativecommons.org/licenses/by-nc-sa/2.5/br/). O uso aqui é sem fins comerciais. Os PDFs só foram reorganizados para abrir mais rápido, sem mudar o conteúdo; `js/indice.js` traz trechos encurtados e segue a mesma licença. Projeto de fã, sem ligação com os donos de Naruto.

## Imagens no tabuleiro

PNG e WebP mantêm o fundo transparente. GIF, WebP animado e APNG entram inteiros, com movimento: até 9 MB para o mestre e 2,2 MB para jogadores. Clique em um prop, item ou token para ver as alças. Nos cantos muda o tamanho, nos lados estica e na bolinha gira. Shift estica pelo canto ou gira de 15 em 15 graus.

## Dar além do NC

O mestre tem "Dar aos jogadores" na lista de fichas (item, poder, jutsu próprio, aptidão, Ryos e pontos). O que ele dá não gasta os pontos da ficha. Em Opções, "Começar com mais do que o NC dá" vale para quem entrar e segue no link do convite, em `?r=`.
