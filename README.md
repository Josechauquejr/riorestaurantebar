# Menu do Rio Restaurante & Bar

Menu digital (PT/EN) com um admin, pensado para o telemóvel, para editar itens, preços, categorias e o que está esgotado.

- `index.html`: o menu público. Lê o menu de `/api/menu`; se ainda não houver nada gravado, usa `menu.json`.
- `admin-app/`: o admin em React + Vite, servido em `/admin`. Cada alteração é publicada logo, com "Desfazer" no aviso.
- `api/` e `lib/`: funções da Vercel (`menu`, `login`, `history`) e o sítio onde o menu é guardado (Supabase).
- `scripts/build.mjs`: o build. Compila o admin para `dist/admin` e copia o site público para `dist/`.
- `menu.json`: o menu inicial. Só é usado até à primeira gravação no admin.

## Configurar na Vercel (uma só vez)

1. No Supabase, correr `supabase.sql` no SQL Editor. Na Vercel, criar `SUPABASE_URL` e `SUPABASE_SECRET_KEY` (Supabase → Project Settings → API Keys → Secret key). Sem elas, usa-se o Vercel Blob, como antes.
2. **Settings → Environment Variables**: criar `ADMIN_PASSWORD` com a palavra-passe do admin (Production e Preview).
3. Fazer um novo deploy. O `vercel.json` já diz à Vercel para correr `npm run build` e publicar a pasta `dist`.
4. Abrir `https://<o-seu-site>/admin` e entrar.

Cada publicação guarda uma versão. As últimas 60 ficam no **Histórico** do admin, para se poder voltar atrás.

## Menu.json e admin juntos

O menu pode ser mudado em dois sítios: no ficheiro `menu.json` (pelo código) e no admin. Não é preciso importar nada:

- quando um deploy traz um `menu.json` diferente, o servidor junta as mudanças do ficheiro ao menu do admin (merge a três vias, `lib/merge.js` e `lib/sync.js`);
- o que o ficheiro mudou entra; o que foi feito só no admin fica; se os dois mudaram o mesmo campo do mesmo item, vence o ficheiro;
- os esgotados vêm sempre do admin;
- se duas pessoas gravarem ao mesmo tempo (por exemplo, um garçom e o administrador), as duas mudanças são juntadas.

## Menu da festa de Final do Ano

- Página: `/final-do-ano`. Menu em PDF para os clientes: `/final-do-ano/menu.pdf`. Os dois são feitos no momento, com os preços gravados.
- No admin, o botão **Menu normal / Final do ano** no topo escolhe o menu que se está a gerir. Cada um tem os seus itens, esgotados e histórico.
- **Baixar PDF das alterações** (só administrador): preço normal, preço da festa e diferença de cada item, os que saem e os que são novos, para atualizar o sistema de gestão.
- `final-do-ano/menu.json` é o menu inicial da festa. O campo `ref` liga cada item ao do menu normal (`categoria|nome|porção`), para comparar os preços.
- `rio-final-do-ano.vercel.app`, o endereço antigo, encaminha para aqui (`vercel.json`).

## Armazenamento

Os menus ficam no Supabase, na tabela `rio_menus` (`lib/store.js`). Antes ficavam no Vercel Blob, que parou em dezembro de 2026 por passar o limite do plano gratuito. Se a base de dados falhar, o site mostra os `menu.json` e o admin não grava. O menu fica na cache da Vercel até à gravação seguinte (`lib/cache.js`), para a ler poucas vezes.

## App no telemóvel

O admin é uma app instalável (PWA):

- **Android (Chrome):** abrir `/admin` e tocar em **Instalar** no cartão do Menu (ou em Mais → Instalar a app). O ícone do Rio fica no ecrã do telemóvel.
- **iPhone (Safari):** Partilhar → Adicionar ao ecrã principal (a app mostra estes passos).

Cache e memória do aparelho:

- Os ficheiros da app ficam guardados no telemóvel: abre logo, mesmo sem rede.
- O menu vem sempre da rede primeiro; sem rede, usa a última cópia guardada.
- Uma alteração feita sem rede fica guardada no aparelho e é publicada sozinha quando a rede voltar, mesmo que a app seja fechada pelo meio.
- Quando há uma versão nova da app, aparece "Há uma versão nova → Atualizar".
- Entrar sem rede: depois da primeira entrada com internet, o mesmo aparelho aceita a palavra-passe sem rede (guarda só uma impressão SHA-256, nunca a palavra-passe em texto). Só o Histórico precisa de internet.

O service worker só existe na versão compilada. Para testar a app instalável no computador: `npm run preview`.

## Garçons

Há dois acessos, cada um com a sua palavra-passe:

| Acesso | Variável na Vercel | O que pode fazer |
|---|---|---|
| Administrador | `ADMIN_PASSWORD` | Tudo: preços, itens, categorias, grupos, histórico |
| Garçom | `WAITER_PASSWORD` | Ver o menu e marcar esgotado/disponível |

O servidor garante isto: quando um garçom grava, só o interruptor esgotado/disponível é aceite; preços e itens ficam como estavam.

Para instalar nos telemóveis dos garçons: no admin, **Mais → Cartaz com QR code** (`/admin/qr.html`), imprimir e afixar. O garçom lê o QR, instala a app e entra com a palavra-passe dos garçons.

Localmente, a palavra-passe de garçom é `garcom`.

## Menu do cliente no tablet

`/tablet` é o menu normal dos clientes como app instalável, para os garçons mostrarem à mesa. Não pede palavra-passe e não permite alterar nada.

- Abrir `https://<o-seu-site>/tablet` no tablet e tocar em **Instalar app** (no iPad: Safari → Partilhar → Adicionar ao ecrã principal).
- As mudanças feitas no admin aparecem sozinhas em cerca de um minuto, quando ninguém está a mexer no tablet.
- Sem rede, mostra o último menu guardado.
- A página é gerada a partir do `index.html` (`scripts/tablet.mjs`): o que se muda no site muda também no tablet. O resto está em `tablet/`.

## IA para descrições e traduções (Gemini)

No formulário de um item, o botão **Sugerir descrição e inglês com IA** preenche, nos campos que estiverem vazios, a descrição em português, o nome e a descrição em inglês e a porção em inglês. Nada é guardado até carregar em Guardar. Só o administrador pode usar.

Para ligar:

1. Criar uma chave em https://aistudio.google.com/apikey.
2. Na Vercel, em **Settings → Environment Variables**, criar `GEMINI_API_KEY` com a chave e fazer **Redeploy**.
3. Opcional: `GEMINI_MODEL` (por omissão `gemini-3.5-flash-lite`).

A chave fica só no servidor (`api/ai.js`, `lib/gemini.js`) e nunca vai para o telemóvel. Localmente: `$env:GEMINI_API_KEY="..."; npm run dev`.

## Testar no computador

```
npm install
npm run dev
```

Abrir http://localhost:3000 (site) e http://localhost:3000/admin (admin, palavra-passe local: `teste`).
O admin recarrega sozinho quando se muda o código em `admin-app/`.
Sem base de dados configurada, o que se grava fica na pasta `.data/` e não vai para o site.

Para ver o build final: `npm run build` (o resultado fica em `dist/`).

## Nota

Os PDFs (`menu-rio-pt.pdf`, `menu-rio-en.pdf`) são fixos e não mudam quando o menu é editado no admin.
