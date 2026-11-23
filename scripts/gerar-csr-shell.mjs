// Gera dist/.../browser/index.csr.html: o "esqueleto" do Angular, sem o conteúdo da home.
//
// Com o pré-render, o index.html passa a ser a home pronta. As rotas que não são pré-renderizadas
// (/entrar, /painel/...) caem no fallback do nginx; se o fallback fosse o index.html, elas mostrariam a
// home por um instante e levariam o canonical, o robots e o FAQ da home. Este script cria o fallback
// certo a partir do index.html gerado. Rodar depois do `ng build` (o Dockerfile já faz isso).
import { readFileSync, writeFileSync } from 'node:fs';

const dir = process.argv[2] ?? 'dist/web-comanda-unica-admin/browser';
const html = readFileSync(`${dir}/index.html`, 'utf8');

const shell = html
  // Conteúdo pré-renderizado da home: o Angular monta a rota certa no navegador.
  .replace(/<app-root[^>]*>[\s\S]*<\/app-root>/, '<app-root></app-root>')
  // Estado e estilos gerados no pré-render da home.
  .replace(/<script id="ng-state"[^>]*>[\s\S]*?<\/script>/, '')
  .replace(/<style ng-app-id="[^"]*">[\s\S]*?<\/style>/g, '')
  // Schema do FAQ é da home (o Organization/WebSite/SoftwareApplication do index.html continuam).
  .replace(/<script[^>]*id="faq-schema"[^>]*>[\s\S]*?<\/script>/, '')
  // Canonical e descrição são definidos por rota no navegador (app.ts); aqui seriam os da home.
  .replace(/<link rel="canonical"[^>]*>/, '')
  // Só rotas não públicas usam este arquivo.
  .replace(/<meta name="robots" content="[^"]*">/, '<meta name="robots" content="noindex, follow">');

if (!shell.includes('<app-root></app-root>')) {
  console.error('gerar-csr-shell: <app-root> não encontrado no index.html');
  process.exit(1);
}

writeFileSync(`${dir}/index.csr.html`, shell);
console.log(`gerar-csr-shell: ${dir}/index.csr.html (${shell.length} bytes)`);
