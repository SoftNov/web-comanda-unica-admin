import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

// Videoaulas de treinamento (TrainingVideoController / PlatformTrainingVideoController na
// api-comanda-unica-admin). profileCodes vazio = aula para todos os perfis.
export interface TrainingVideoResponse {
  id: string;
  title: string;
  description?: string | null;
  videoUrl: string;
  profileCodes: string[];
  active: boolean;
  displayOrder: number;
}

export interface SaveTrainingVideoRequest {
  title: string;
  description: string | null;
  videoUrl: string;
  profileCodes: string[];
  active: boolean;
  displayOrder: number;
}

// Perfis de cliente que uma aula pode atender (mesma lista de TrainingVideoServiceImpl.ALLOWED_PROFILES).
export const TRAINING_PROFILES: { code: string; label: string }[] = [
  { code: 'OWNER', label: 'Proprietário' },
  { code: 'ADMIN', label: 'Administrador' },
  { code: 'MANAGER', label: 'Gerente' },
  { code: 'CASHIER', label: 'Caixa' },
  { code: 'WAITER', label: 'Garçom' },
  { code: 'KITCHEN', label: 'Cozinha' }
];

export function trainingProfileLabel(code: string): string {
  return TRAINING_PROFILES.find((profile) => profile.code === code)?.label ?? code;
}

export type TrainingEmbed = { kind: 'iframe'; src: string } | { kind: 'video'; src: string };

// YouTube (watch, youtu.be, shorts, embed) e Vimeo viram iframe; qualquer outro link https
// (ex.: .mp4 num storage) toca num <video>. Link fora do padrão devolve null.
export function toTrainingEmbed(url: string): TrainingEmbed | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') {
    return null;
  }
  const host = parsed.hostname.replace(/^www\.|^m\./, '');
  if (host === 'youtu.be') {
    const id = parsed.pathname.slice(1).split('/')[0];
    return id ? youtube(id) : null;
  }
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const fromQuery = parsed.searchParams.get('v');
    const match = parsed.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/);
    const id = fromQuery ?? match?.[1];
    return id ? youtube(id) : null;
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = parsed.pathname.match(/(\d+)/)?.[1];
    return id ? { kind: 'iframe', src: `https://player.vimeo.com/video/${id}` } : null;
  }
  return { kind: 'video', src: parsed.toString() };
}

function youtube(id: string): TrainingEmbed {
  return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0` };
}

@Injectable({ providedIn: 'root' })
export class TrainingVideosService {
  private readonly http = inject(HttpClient);
  private readonly publicUrl = `${environment.apiBaseUrl}/api/v1/training-videos`;
  private readonly platformUrl = `${environment.apiBaseUrl}/api/v1/platform/training-videos`;

  // Página pública /treinamento — sem login.
  listPublished(profile?: string | null): Observable<TrainingVideoResponse[]> {
    const params = profile ? new HttpParams().set('profile', profile) : undefined;
    return this.http.get<TrainingVideoResponse[]>(this.publicUrl, { params });
  }

  dismissPrompt(): Observable<void> {
    return this.http.post<void>(`${this.publicUrl}/prompt/dismiss`, {});
  }

  // Cadastro — só equipe da Comanda Única (platform admin).
  listAll(): Observable<TrainingVideoResponse[]> {
    return this.http.get<TrainingVideoResponse[]>(this.platformUrl);
  }

  create(request: SaveTrainingVideoRequest): Observable<TrainingVideoResponse> {
    return this.http.post<TrainingVideoResponse>(this.platformUrl, request);
  }

  update(id: string, request: SaveTrainingVideoRequest): Observable<TrainingVideoResponse> {
    return this.http.put<TrainingVideoResponse>(`${this.platformUrl}/${id}`, request);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.platformUrl}/${id}`);
  }
}
