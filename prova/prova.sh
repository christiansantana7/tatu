#!/bin/bash
# Sem prova não sai pacote. bancada.sh e publica-tatu.sh passam por aqui antes de tudo.
# 1) o Lean aceita as provas  2) as promessas continuam por extenso, sem atalho  3) src/core/provado.js e o que o Lean escreve hoje  4) o Tatu, usando esse arquivo, responde igual ao que foi provado
# prova.sh gera: escreve src/core/provado.js de novo, depois de mudar uma definicao
set -uo pipefail; cd "$(dirname "$(readlink -f "$0")")"; for d in "$HOME"/lean-tools/elan/toolchains/*v4.36.0/bin "$HOME/.elan/bin"; do [ ! -x "$d/lake" ] || { export PATH="$d:$PATH"; break; }; done
command -v lake > /dev/null || { echo "prova: PAREI, o Lean não está na máquina"; exit 1; }
R=$(lake build 2>&1) || { echo "prova: PAREI, o Lean recusou"; echo "$R" | grep -E "^error" | head -8 | cut -c1-240; exit 1; }
A=$(lake env lean Audita.lean 2>&1) || { echo "prova: PAREI, uma promessa mudou"; echo "$A" | head -8 | cut -c1-240; exit 1; }
N=$(grep -c "^#print axioms" Audita.lean); BOM=$(echo "$A" | grep -cE "^'Tatu\.[a-z_0-9]+' (does not depend on any axioms|depends on axioms: \[(propext|Classical\.choice|Quot\.sound)(, (propext|Classical\.choice|Quot\.sound))*\])$")
[ "$BOM" = "$N" ] && [ "$(echo "$A" | wc -l)" = "$N" ] || { echo "prova: PAREI, prova incompleta ou com atalho"; echo "$A" | grep -vE "propext|any axioms" | head -5 | cut -c1-240; echo "$A" | grep -E "sorryAx|ofReduce|trustCompiler" | head -5 | cut -c1-240; exit 1; }
SRC="${1:-../src}"; [ "$SRC" = gera ] || { Q=$(grep -rnE "\.sign\(|assinaCrua" "$SRC" --include=*.js | grep -v "/core/cofre.js:"); [ -z "$Q" ] && [ "$(grep -oE "\.sign\(" "$SRC/core/cofre.js" | wc -l)" = 1 ] && [ "$(grep -oE "assinaCrua\(" "$SRC/core/cofre.js" | wc -l)" = 1 ] || { echo "prova: PAREI, existe outro lugar que assina sem passar pelo fiscal"; echo "$Q" | head -3 | cut -c1-200; exit 1; }; }; if [ "$SRC" = gera ]; then SAIDA=../src/core/provado.js lake env lean Gera.lean || exit 1; echo "prova: src/core/provado.js escrito"; SRC=../src; fi
G=$(mktemp); trap 'rm -f "$G"' EXIT; SAIDA="$G" lake env lean Gera.lean > /dev/null 2>&1 || { echo "prova: PAREI, não consegui escrever o JavaScript"; exit 1; }
cmp -s "$G" "$SRC/core/provado.js" || { echo "prova: PAREI, provado.js não é o que o Lean escreve. Mexeram à mão, ou falta rodar: prova.sh gera"; diff "$G" "$SRC/core/provado.js" | head -4 | cut -c1-240; exit 1; }
L=$(node liga.mjs "$SRC" 2>&1) || { echo "prova: PAREI, o Tatu não faz o que foi provado"; echo "$L" | tail -12 | cut -c1-300; exit 1; }
echo "prova: $N teoremas de pé, $(echo "$L" | tail -1)"
