import { BootstrapContext, bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { config } from './app/app.config.server';

/**
 * Entrada usada só no build, para pré-renderizar as páginas públicas (prerender-routes.txt) em HTML
 * pronto. Não existe servidor Node em produção: o nginx serve os .html gerados.
 */
const bootstrap = (context: BootstrapContext) => bootstrapApplication(App, config, context);

export default bootstrap;
