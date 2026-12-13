# Menu do Rio Restaurante & Bar

Menu digital (PT/EN) com uma página de admin para editar itens, preços e categorias.

- `index.html`: o menu público. Lê o menu de `/api/menu`; se ainda não houver nada gravado, usa `menu.json`.
- `admin.html` (em `/admin`): editar, esconder, adicionar, apagar e reordenar itens e categorias.
- `api/`: funções da Vercel (`menu`, `login`, `history`).
- `menu.json`: o menu inicial. Só é usado até à primeira gravação no admin.

## Configurar na Vercel (uma só vez)

1. **Storage → Create → Blob**, e ligar o Blob store a este projeto. A Vercel cria sozinha a variável `BLOB_READ_WRITE_TOKEN`.
2. **Settings → Environment Variables**: criar `ADMIN_PASSWORD` com a palavra-passe do admin (Production e Preview).
3. Fazer um novo deploy, para as variáveis terem efeito.
4. Abrir `https://<o-seu-site>/admin`, entrar e carregar em **Gravar alterações** uma vez.

Cada gravação guarda uma versão. As últimas 30 ficam no **Histórico** do admin, para se poder voltar atrás.

## Testar no computador

```
npm install
npm run dev
```

Abrir http://localhost:3000 e http://localhost:3000/admin (palavra-passe local: `teste`). Sem `BLOB_READ_WRITE_TOKEN`, o que se grava fica na pasta `.data/` e não vai para o site.

## Nota

Os PDFs (`menu-rio-pt.pdf`, `menu-rio-en.pdf`) são fixos e não mudam quando o menu é editado no admin.
