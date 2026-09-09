# Passo a passo — app

Biblioteca de tutoriais de tecnologia para pessoas idosas. Vite + React + TypeScript, Tailwind v4 e shadcn/ui.

## Rodar

```bash
pnpm install
cp .env.example .env.local   # aponte VITE_API_URL para a sua API
pnpm dev
```

A API precisa estar no ar. Veja o repositório `api` e o `FIREBASE_SETUP.md`.

| Comando | O que faz |
| --- | --- |
| `pnpm dev` | Servidor de desenvolvimento em http://localhost:5173 |
| `pnpm build` | Checagem de tipos e build de produção em `dist/` |
| `pnpm preview` | Serve o `dist/` já construído |
| `pnpm lint` | oxlint |

## Rotas

| Rota | Quem acessa |
| --- | --- |
| `/` | Todos. Catálogo de tutoriais e o leitor. |
| `/admin/entrar` | Todos. Login do painel. |
| `/admin/tutoriais` | Sessão válida (usuário ou administrador). |
| `/admin/tutoriais/novo`, `/admin/tutoriais/:id` | Sessão válida. |
| `/admin/senha` | Sessão válida. |
| `/admin/usuarios` | Só administrador. |

O painel não tem atalho na tela inicial: o endereço existe, mas quem chega nele sem sessão vai para o login. As guardas do front são navegação, não segurança — a API recusa por conta própria toda chamada sem sessão ou sem cargo.

## Decisões de acessibilidade

O público principal tem 60 anos ou mais, e isso muda a escala do projeto inteiro:

- **A raiz do documento é 18px, não 16.** Todo o layout mede em `rem`, então o controle "Tamanho da letra" no cabeçalho (18 / 21 / 24px) aumenta texto, botões e espaçamentos juntos, sem quebrar nada. A escolha fica salva no navegador.
- **Componentes shadcn recalibrados.** Botão padrão de 49px (o padrão do kit era 36), `size="xl"` de 64px para "Anterior" e "Próximo", campos de 48px com borda de 2px. Alvo de toque abaixo de ~48px erra muito em mão trêmula.
- **Foco sempre visível**, contorno de 3px. Navegação por teclado é comum nesse público.
- **Texto sobre foto é evitado.** Os blocos do catálogo põem o título numa faixa branca abaixo da capa, não sobre ela.
- **No leitor, a imagem cede altura para o texto.** A explicação do passo tem que estar visível junto com a foto, sem rolagem, inclusive num celular pequeno.
- **Setas do teclado** navegam as folhas, e a folha seguinte é pré-carregada — numa internet lenta, a espera entre passos é o que mais desanima.
- **Reordenar folhas no painel** funciona por arraste (dnd-kit) e também por botões de mover, para quem usa teclado ou leitor de tela.

## Design

A paleta e a tipografia vêm de uma referência concreta: a apostila fotocopiada de curso de informática para terceira idade. Papel azulado frio (`#e9eef2`), tinta azul-escura (`#16232f`), azul-caneta (`#14568c`) para ação e amarelo marca-texto (`#ffd23f`) reservado a uma única função — mostrar onde você está no tutorial. Títulos em **Bitter** (slab serif), corpo e interface em **Source Sans 3**.

Dois elementos estruturais carregam informação em vez de decorar: a régua colorida na lateral do bloco codifica a área do tutorial, e a banda segmentada de marca-texto no leitor mostra o progresso.

Tokens em `src/index.css`. Para mudar a paleta, mexa nas variáveis em `:root`.

## Estrutura

```
src/
  components/
    ui/                    shadcn (código nosso, editado à vontade)
    admin/                 uploader de folhas, diálogos de usuário
    tutorial-card.tsx      bloco 9:16 do catálogo
    tutorial-viewer.tsx    leitor folha por folha
  context/auth.tsx         sessão e cargo
  hooks/use-text-size.ts   controle de tamanho de letra
  lib/
    api.ts                 cliente HTTP, erros por campo
    areas.ts               áreas do catálogo (espelha a lista da API)
    image.ts               compressão no navegador antes do upload
  pages/
    home.tsx               tela inicial
    admin/                 login, tutoriais, editor, usuários, senha
```

Só a tela pública entra no pacote principal (~95 KB comprimido); o painel carrega sob demanda com `lazy()`.

### Imagens

O navegador redimensiona para 1440px e recomprime em WebP antes de enviar. Uma foto de tela de celular chega com 4–6 MB e a folha de um tutorial não precisa disso — assim a API não precisa processar imagem, e o upload cabe folgado no limite da função.

## Adicionar uma área nova

1. Acrescente em `src/lib/areas.ts` (id, rótulo, cor).
2. Acrescente o mesmo id em `src/lib/areas.ts` do repositório `api` — o backend recusa qualquer valor fora da lista.
