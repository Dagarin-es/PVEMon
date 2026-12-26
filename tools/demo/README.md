# Datos de demostración para capturas
Todo es ficticio (IPs de documentación 192.0.2.x, 198.51.100.x, 203.0.113.x). Nunca se usa con datos reales.
1. `node tools/demo/mock.mjs` → Proxmox (https :18006, usa /tmp/demo/k.pem y c.pem autofirmados), Docker socket-proxy (:12375) y CrowdSec LAPI (:18088).
2. `DATA_DIR=/tmp/demo/pve PORT=3950 SECRET_KEY=<base64 de 32 bytes> npx tsx src/cli.ts create-admin admin` y arrancar `npx tsx src/server.ts`.
3. `python3 tools/demo/setup.py 3950 <fichero con la clave>` (alta del nodo, Docker, CrowdSec, kiosco) y `npx tsx tools/demo/seed.ts` (histórico, actualizaciones Docker, copias por correo, historial CrowdSec); reiniciar el servidor.
4. `python3 -I tools/demo/shots.py 3950 <clave> <salida>` → capturas de `tools/manual/shots2/`; y `tools/manual/shots.py` (con SHOTS_PW y SHOTS_DB) → `tools/manual/shots/`.
