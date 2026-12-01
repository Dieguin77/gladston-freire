# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## O que é

Site estático de várias páginas do Gladston Freire (ministro, escritor, advogado e palestrante), feito pelo Diego Batista para um cliente. Fica no GitHub Pages, publicado a partir da raiz da branch `main`: qualquer merge na `main` vai direto para produção. Não há build, testes nem linter.

## Comandos

Não existe etapa de build. Para ver o site, sirva a pasta com um servidor estático:

```bash
npx serve -l 4173 .
```

Abrir os arquivos por `file://` não funciona, porque `js/sanityClient.js` é um módulo ES importado de `https://esm.sh`. O `package.json` lista `@sanity/client`, mas o site não usa `node_modules`: o cliente do Sanity vem direto do esm.sh.

Páginas: `index.html`, `sobre.html`, `contato.html`, `post.html?slug=<slug>`, `media-kit.html` e `admin.html`.

## Arquitetura

Tudo roda no navegador, sem servidor próprio. Os dados vêm de três serviços externos, e cada um tem um ponto único no código:

- **Blog (Sanity).** `js/sanityClient.js` cria o cliente (projeto `eat9cs7j`, dataset `production`). As consultas GROQ ficam inline em `index.html` (lista de `*[_type == "post"]`, mais recentes primeiro) e em `post.html` (um post por `slug`). O Sanity só responde às origens liberadas em CORS no projeto dele, então trocar o endereço do site exige liberar a nova origem lá, senão o blog some. O `slug` da URL entra na consulta GROQ sem tratamento, e os posts são montados com `innerHTML`.
- **Agenda de convites (Supabase + EmailJS + WhatsApp).** O modal fica em `index.html` e a lógica em `js/agenda.js`: grava na tabela `convites_ministeriais` pela API REST do Supabase, envia e-mail pelo EmailJS e sempre monta um link `wa.me` com o número de `js/config.js`. No repositório as chaves do Supabase e do EmailJS são `XXXXX`, então esses dois ficam desligados até alguém preencher. O repositório é público: não coloque chaves reais nele.
- **Painel admin.** `admin.html` e `js/admin.js` listam e atualizam as solicitações no Supabase. O login é pelo Supabase Auth: o e-mail e a senha do administrador ficam só no Supabase, e o painel guarda o token temporário no `sessionStorage` e o envia como Bearer. Quem pode ler e alterar os convites é decidido pelas regras de acesso do banco (RLS), não pelo código: o SQL de exemplo está nos comentários de `js/config.js` e deve ficar restrito ao e-mail do administrador, com o cadastro público de usuários desligado. Nunca coloque senha em arquivos do repositório, que é público.
- `contato.html` não usa backend: o formulário abre um `mailto:`.

`js/main.js` (menu, cabeçalho, botão de topo, scroll reveal) é carregado em `sobre.html` e `contato.html`. A animação de entrada vem das classes `.reveal`, `.reveal-left` e `.reveal-right`, ativadas por `IntersectionObserver`. Todo o CSS está em um `style.css` único, de cerca de 2.700 linhas.

## Endereço do site

O endereço absoluto do site aparece em muitos lugares: `canonical`, Open Graph, Twitter Card e JSON-LD de cada HTML, `sitemap.xml`, `robots.txt`, `package.json` e os dois READMEs. Ao mudar o endereço, atualize todos de uma vez (procure pelo host antigo com `grep -rn`). O arquivo `CNAME` só existe enquanto houver domínio próprio no Pages. Antes de tirar um domínio do Pages, confirme que o DNS dele deixou de apontar para o GitHub, ou verifique o domínio na conta: um domínio solto pode ser assumido por outra conta do GitHub em minutos.

## Documentação

`MANUAL_ADMINISTRADOR.md` existe em duas cópias idênticas, na raiz e em `docs/`. Edite as duas ou remova uma. O `README_EN.md` espelha o `README.md`.

## Convenções

Textos do site, comentários e documentação são em português do Brasil. Em textos novos, evite travessões (— e –), por preferência do dono do projeto.
