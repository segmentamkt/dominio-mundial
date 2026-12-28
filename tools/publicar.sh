#!/bin/bash
# Publica la web y el cartero en el enlace oficial. Uso: tools/publicar.sh CARPETA_ENLAZADA_A_VERCEL
set -e; cd "$(dirname "$0")/.."; W=$1; mkdir -p "$W/api"; cp www/* "$W/"; cp servidor/package.json vercel.json "$W/"; cp servidor/api/* "$W/api/"
cd "$W" && npx --no-install vercel deploy --prod --yes --scope segmenta 2>&1 | tail -${2:-3}
