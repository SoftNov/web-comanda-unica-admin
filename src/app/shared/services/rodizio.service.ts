import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

// Tipos de rodízio (RodizioTypeController na api-comanda-unica-admin). O tipo é atribuído pelo
// atendente na entrega do Passe de Consumo — ver StaffOrderService#checkInRodizio.
export interface RodizioTypeResponse {
  id: string;
  name: string;
  description?: string | null;
  adultPrice: number;
  childPrice: number;
  active: boolean;
  displayOrder: number;
}

export interface SaveRodizioTypeRequest {
  name: string;
  description: string | null;
  adultPrice: number;
  childPrice: number;
  active: boolean;
  displayOrder: number;
}

@Injectable({ providedIn: 'root' })
export class RodizioService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/api/v1/rodizio-types`;

  list(activeOnly = false): Observable<RodizioTypeResponse[]> {
    const params = new HttpParams().set('activeOnly', String(activeOnly));
    return this.http.get<RodizioTypeResponse[]>(this.baseUrl, { params });
  }

  create(request: SaveRodizioTypeRequest): Observable<RodizioTypeResponse> {
    return this.http.post<RodizioTypeResponse>(this.baseUrl, request);
  }

  update(id: string, request: SaveRodizioTypeRequest): Observable<RodizioTypeResponse> {
    return this.http.put<RodizioTypeResponse>(`${this.baseUrl}/${id}`, request);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
