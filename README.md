# Tatu

Extensão de Chrome. Você aperta o Buy e o Sell do próprio Axiom, e a ordem sai por outra rota, sem a taxa de 1% dele.

O Axiom não autoriza programas que mudam o site dele e pode suspender contas. Use por sua conta e risco.

## A chave é sua, e só sua

- A chave privada entra no seu Chrome e nunca vai para o servidor. Ele só recebe a ordem já assinada.
- `src/ext/chaveiro.js`: a chave de operar é guardada pelo Chrome e só assina. Pedir para exportar dá erro, até para este código.
- `src/core/cofre.js`: a cópia que você pode ver fica cifrada. Se você pôs senha, só ela abre.
- `src/ext/custodia.js`: todo pedido da extensão à internet passa por aqui. Se levar uma chave, não sai.

O que isto não protege: operar não pede senha, então quem usar o seu Chrome consegue comprar e vender, e um vírus que leia os arquivos do Chrome alcança a chave. Use uma carteira só para operar.

## O que tem aqui

- `src/core`: mercados, montagem da ordem e cofre.
- `src/ext`: a extensão.
- `testes/cofre-dentro.mjs`: prova o cofre por dentro. Roda com `node testes/cofre-dentro.mjs`, sem instalar nada.

Para montar: `npm install` e `SERVIDOR=... ACESSO=... DEMO=... node constroi.mjs`. O servidor que entrega a ordem à rede não está aqui, e o endereço dele também não. A busca pela moeda original e pelo criador usa código de outro repositório (`lucasmsdev/ext-search-lore`), que precisa estar ao lado para o `node constroi.mjs` completar.
