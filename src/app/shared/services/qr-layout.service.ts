import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

// Textos da plaquinha de QR Code das mesas e dos passes de consumo (QrLayoutController no backend).
// Nome e logo vêm do cadastro da empresa; aqui ficam as observações laterais e as redes sociais.
export interface QrLayoutResponse {
  companyName: string;
  logoUrl?: string | null;
  leftNote?: string | null;
  rightNote?: string | null;
  instagram?: string | null;
  facebook?: string | null;
  whatsapp?: string | null;
  // Horário de funcionamento já formatado para a lateral — botão "Usar horário de funcionamento".
  businessHoursSuggestion?: string | null;
  // false = nunca salvo; os campos vêm com os padrões (horário + WhatsApp dos contatos).
  customized: boolean;
}

export interface UpdateQrLayoutRequest {
  leftNote: string | null;
  rightNote: string | null;
  instagram: string | null;
  facebook: string | null;
  whatsapp: string | null;
}

@Injectable({ providedIn: 'root' })
export class QrLayoutService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/api/v1/qr-layout`;

  get(): Observable<QrLayoutResponse> {
    return this.http.get<QrLayoutResponse>(this.baseUrl);
  }

  update(request: UpdateQrLayoutRequest): Observable<QrLayoutResponse> {
    return this.http.put<QrLayoutResponse>(this.baseUrl, request);
  }

  // Plaquinha de exemplo ("Mesa 1") com os textos ainda não salvos.
  preview(request: UpdateQrLayoutRequest): Observable<Blob> {
    return this.http.post(`${this.baseUrl}/preview`, request, { responseType: 'blob' });
  }
}
