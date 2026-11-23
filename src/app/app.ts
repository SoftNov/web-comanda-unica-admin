import { Component, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Meta } from '@angular/platform-browser';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';

const SITE_URL = 'https://www.comandaunica.com.br';

/**
 * Páginas que o Google pode indexar, com a descrição de cada uma. Todo o resto (login, recuperar
 * senha, ativação, painel...) recebe "noindex": sem isto essas rotas apareciam na busca com a
 * descrição da home, porque o SPA serve o mesmo index.html para todas.
 */
const PUBLIC_PAGES: Record<string, string> = {
  '/':
    'Comanda digital com QR Code na mesa, pedidos em tempo real, impressão por setor, Pix e caixa para bares, restaurantes e hamburguerias. Grátis até 5 mesas, sem fidelidade.',
  '/criar-conta':
    'Crie grátis a conta do seu bar, restaurante ou hamburgueria na Comanda Única. Grátis até 5 mesas; acima disso, a partir de R$ 150/mês. Sem fidelidade.',
  '/termos-de-uso': 'Termos de Uso da Comanda Única, sistema de comanda digital para bares e restaurantes.',
  '/politica-de-privacidade':
    'Política de Privacidade da Comanda Única: como tratamos os dados de estabelecimentos e clientes, conforme a LGPD.'
};

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  private readonly document = inject(DOCUMENT);
  private readonly meta = inject(Meta);

  constructor() {
    inject(Router)
      .events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.updateSeo(event.urlAfterRedirects));
  }

  private updateSeo(url: string): void {
    const path = url.split(/[?#]/)[0] || '/';
    const description = PUBLIC_PAGES[path];

    // Cada página pública aponta o canonical para si mesma (sem query string nem fragmento).
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', SITE_URL + path);

    if (description) {
      this.meta.updateTag({ name: 'description', content: description });
      // Prévia ao compartilhar o link (WhatsApp, Facebook...) com a URL e o texto da própria página.
      this.meta.updateTag({ property: 'og:url', content: SITE_URL + path });
      this.meta.updateTag({ property: 'og:description', content: description });
      this.meta.updateTag({ name: 'twitter:description', content: description });
      this.meta.updateTag({ name: 'robots', content: 'index, follow' });
    } else {
      this.meta.updateTag({ name: 'robots', content: 'noindex, follow' });
    }
  }
}
