import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';

export interface CookieOptions {
  maxAgeSeconds?: number;
  path?: string;
  sameSite?: 'Strict' | 'Lax' | 'None';
  secure?: boolean;
}

/**
 * Cookies só existem no navegador. No pré-render (build das páginas públicas) não há sessão:
 * get() devolve null e set()/delete() não fazem nada.
 */
@Injectable({ providedIn: 'root' })
export class CookieService {
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  set(name: string, value: string, options: CookieOptions = {}): void {
    if (!this.isBrowser) {
      return;
    }

    const {
      maxAgeSeconds,
      path = '/',
      sameSite = 'Strict',
      secure = this.document.location.protocol === 'https:'
    } = options;

    let cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; path=${path}; SameSite=${sameSite}`;

    if (maxAgeSeconds !== undefined) {
      cookie += `; max-age=${maxAgeSeconds}`;
    }
    if (secure) {
      cookie += '; Secure';
    }

    this.document.cookie = cookie;
  }

  get(name: string): string | null {
    if (!this.isBrowser) {
      return null;
    }

    const target = `${encodeURIComponent(name)}=`;
    const cookies = this.document.cookie.split(';');

    for (const raw of cookies) {
      const cookie = raw.trim();
      if (cookie.startsWith(target)) {
        return decodeURIComponent(cookie.substring(target.length));
      }
    }

    return null;
  }

  delete(name: string, path = '/'): void {
    if (!this.isBrowser) {
      return;
    }

    this.document.cookie = `${encodeURIComponent(name)}=; path=${path}; max-age=0; SameSite=Strict`;
  }
}
