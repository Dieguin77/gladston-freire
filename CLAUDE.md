# CLAUDE.md

Orientações para o Claude Code ao trabalhar neste repositório.

## O que é

Site estático de várias páginas do Gladston Freire (ministro, escritor, advogado e palestrante), feito pelo Diego Batista para um cliente. Fica no GitHub Pages, publicado a partir da raiz da branch `main`: qualquer merge na `main` vai direto para produção. Não há build, testes automáticos nem linter.

## Comandos

Não existe etapa de build. Para ver o site, sirva a pasta com um servidor estático:

```bash
npx serve -l 4173 .
```

Abrir os arquivos por `file://` não funciona, porque `js/sanityClient.js` é um módulo ES importado de `https://esm.sh`. O `package.json` lista `@sanity/client`, mas o site não usa `node_modules`: o cliente do Sanity vem direto do esm.sh.

Páginas: `index.html`, `sobre.html`, `contato.html`, `post.html?slug=<slug>`, `media-kit.html` e `admin.html`.

## Arquitetura

Tudo roda no navegador, sem servidor próprio. Os dados vêm de três serviços externos, e cada um tem um ponto único no código:

- **Blog (Sanity).** `js/sanityClient.js` cria o cliente (projeto `eat9cs7j`, dataset `production`). As consultas GROQ ficam inline em `index.html` (lista de `*[_type == "post"]`, mais recentes primeiro) e em `post.html` (um post por `slug`). O Sanity só responde às origens liberadas em CORS no projeto dele, então trocar o endereço do site exige liberar a nova origem lá, senão o blog some. O `slug` vem da URL e vai como parâmetro (`$slug`), nunca colado no texto da consulta; todo texto do Sanity passa por `escaparHtml` antes de virar `innerHTML`. Mantenha assim: sem isso, um link montado injeta HTML na página.
- **Agenda de convites (Supabase, EmailJS e WhatsApp).** O modal fica em `index.html` e a lógica em `js/agenda.js`. O envio grava na tabela `convites_ministeriais` pela API REST do Supabase e manda um e-mail pelo EmailJS. No repositório as chaves dos dois são `XXXXX`, então hoje nenhum deles funciona e o convite só chega pelo WhatsApp:
  - Sem os dois configurados, o envio abre o WhatsApp do Gladston na hora, com o convite preenchido. A janela abre dentro do próprio clique, para o navegador não bloqueá-la.
  - A tela final só diz "Solicitação Enviada!" quando o convite foi gravado ou enviado por e-mail. Nos outros casos, pede o envio pelo WhatsApp.
  - O formulário tem `novalidate`, e os campos obrigatórios são conferidos com `checkValidity()` antes do envio.
  - O repositório é público: não coloque chaves reais nele.
- **Painel admin.** `admin.html` e `js/admin.js` listam e atualizam as solicitações no Supabase. O login é pelo Supabase Auth: o e-mail e a senha do administrador ficam só no Supabase, e o painel guarda o token temporário no `sessionStorage` e o envia como Bearer. Quem pode ler e alterar os convites é decidido pelas regras de acesso do banco (RLS), não pelo código: o SQL de exemplo está nos comentários de `js/config.js` e deve ficar restrito ao e-mail do administrador, com o cadastro público de usuários desligado. A tabela é montada com `innerHTML`, por isso todo campo que vem do visitante passa por `esc()`, inclusive os que forem criados depois. Nunca coloque senha em arquivos do repositório, que é público.
- `contato.html` não usa backend: o formulário abre um `mailto:` para o e-mail do Gladston.
- **Analytics.** Os trechos do Google Analytics 4 e do pixel do Facebook em `index.html` estão comentados e com IDs de exemplo. Não há dados de visitas nem de envios de formulário.

`js/main.js` (menu, cabeçalho, botão de topo, scroll reveal) é carregado em `sobre.html` e `contato.html`. A animação de entrada vem das classes `.reveal`, `.reveal-left` e `.reveal-right`, ativadas por `IntersectionObserver`. Todo o CSS está em um `style.css` único, de cerca de 2.700 linhas. O `.btn-outline` tem contorno e texto brancos, feitos para fundo escuro: em fundo claro, como o modal do convite, use uma regra com escopo (por exemplo, `.agenda-success .btn-outline`).

## Como testar

Não há testes automáticos. Antes de abrir um PR, teste no navegador, no celular (390 px) e no computador (1440 px). No formulário de convite, substitua `window.open` antes de enviar: o WhatsApp é o número real do Gladston, e um convite de teste não pode chegar até ele.

## Endereço e contatos

O endereço absoluto do site aparece em muitos lugares: `canonical`, Open Graph, Twitter Card e JSON-LD de cada HTML, `sitemap.xml`, `robots.txt`, `package.json` e os dois READMEs. Ao mudar o endereço, atualize todos de uma vez (procure pelo host antigo com `grep -rn`). O arquivo `CNAME` só existe enquanto houver domínio próprio no Pages. Antes de tirar um domínio do Pages, confirme que o DNS dele deixou de apontar para o GitHub, ou verifique o domínio na conta: um domínio solto pode ser assumido por outra conta do GitHub em minutos.

O e-mail e o número do WhatsApp do Gladston também se repetem: estão em `js/config.js` e em links `mailto:` e `wa.me` de cinco páginas (todas menos `admin.html`). Ao trocar um deles, procure todas as ocorrências.

## Documentação

`MANUAL_ADMINISTRADOR.md` existe em duas cópias idênticas, na raiz e em `docs/`. Edite as duas ou remova uma. O `README_EN.md` espelha o `README.md`.

## Fluxo de trabalho

Toda mudança entra por PR com base `main`. Como o `main` é publicado direto no ar, o merge só acontece com a ordem do Diego. Depois do merge, confira a página no ar: o cache do GitHub Pages dura até 10 minutos.

## Convenções

Textos do site, comentários e documentação são em português do Brasil. Em textos novos, evite travessões (— e –), por preferência do dono do projeto.
