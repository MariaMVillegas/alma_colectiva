import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('./prueba-api.html',import.meta.url));
createServer((req,res) => { res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}); res.end(html); }).listen(5174,'127.0.0.1',() => console.log('Prueba independiente: http://localhost:5174 — ejecuta también npm start en otra terminal.'));
