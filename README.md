# Pac-Man

Um clone simples de Pac-Man feito em HTML, CSS e JavaScript puros, sem
dependências externas e sem bundler. Toda a lógica do jogo fica em módulos
ES2020 e o desenho acontece em um Canvas2D.

## Como jogar

| Tecla             | Ação                              |
| ----------------- | --------------------------------- |
| Setas direcionais | Mover o Pac-Man                   |
| W / A / S / D     | Mover o Pac-Man (alternativa)     |
| P                 | Pausar e despausar a partida      |
| R                 | Reiniciar a partida do zero       |

Coma todas as pastilhas para vencer. As pastilhas grandes nos cantos deixam os
fantasmas vulneráveis por alguns segundos: enquanto eles estiverem azuis você
pode comer cada um deles e ganhar 200 pontos. Se um fantasma encostar em você
fora desse período você perde uma vida. São 3 vidas no total.

## Como executar

Você não precisa instalar nada. Existem duas formas de abrir o jogo:

1. Abrir `index.html` diretamente no navegador (clique duplo no arquivo).
2. Servir os arquivos com um servidor estático, por exemplo:

   ```bash
   python3 -m http.server 8000
   ```

   e acessar `http://localhost:8000/` no navegador.

A segunda opção é recomendada porque alguns navegadores aplicam restrições
extras a módulos ES carregados pelo protocolo `file://`.

## Como rodar os testes

A lógica pura do jogo é coberta por testes do runner nativo do Node
(`node:test`). Com o Node.js 20 ou superior instalado, rode na raiz do projeto:

```bash
node --test 'tests/**/*.test.js'
```

ou, equivalentemente:

```bash
npm test
```

Os testes não acessam DOM nem Canvas, portanto rodam offline em qualquer
ambiente Node.

## Estrutura do projeto

```
.
|-- index.html            Página principal com o canvas e o HUD
|-- README.md             Este arquivo
|-- package.json          Configuração Node (type=module, script de teste)
|-- src/
|   |-- maze.js           Layout do labirinto e parser
|   |-- grid.js           Consultas e atualizações imutáveis sobre o grid
|   |-- entities.js       Pac-Man, fantasmas e regras de movimento
|   |-- ghost-ai.js       IA dos fantasmas (chase, scatter, frightened)
|   |-- game.js           Estado do jogo, tick, pontuação e vidas
|   |-- input.js          Leitura do teclado (setas, WASD, P, R)
|   |-- render.js         Desenho no Canvas2D e atualização do HUD
|   |-- main.js           Bootstrap: instancia tudo e roda o loop
|   |-- style.css         Estilos da página
|-- tests/                Testes node:test cobrindo a lógica pura
```
