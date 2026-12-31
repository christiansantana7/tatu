// O endereco da moeda que a pagina mostra, tirado do caminho dela. Um lugar so, para o painel e para o encaixe no Axiom lerem igual.
// Axiom: /meme/<par>, /token/<moeda>, /t/<moeda>. DexScreener: /solana/<par>. GMGN: /sol/token/<moeda>, as vezes com prefixo de indicacao (/sol/token/<indicacao>_<moeda>).
// Endereco 0x (outras redes) tambem sai daqui: quem chama decide o que faz com ele. Pagina de carteira (/address/...) nao e moeda.
const SOLANA = /\/(?:meme|token|t|solana)\/(?:solana\/)?(?:[A-Za-z0-9]{1,16}_)?([1-9A-HJ-NP-Za-km-z]{32,44})/; const OUTRA_REDE = /\/(?:[A-Za-z0-9]{1,16}_)?(0x[a-fA-F0-9]{40})(?:\/|$)/;
export const achaMoeda = (caminho) => (caminho.match(SOLANA) || caminho.match(OUTRA_REDE))?.[1] || null;
