import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, EventEmitter, OnInit, Output, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subject, catchError, debounceTime, of, switchMap } from 'rxjs';
import { QrLayoutService, UpdateQrLayoutRequest } from '../../services/qr-layout.service';
import { RippleDirective } from '../../directives/ripple.directive';
import { SocialIconComponent } from '../social-icon/social-icon.component';

// "Personalizar QR Code": textos da plaquinha impressa das mesas e dos passes de consumo — observação
// lado a lado abaixo do QR (ex.: horário de funcionamento e cartões aceitos) e redes sociais embaixo.
// Nome e logo vêm do cadastro da empresa. Aberto pelas telas Mesas e Passes de Consumo; a
// pré-visualização é gerada pelo backend (mesmo desenho do PNG/PDF), sem salvar, a cada edição.
@Component({
  selector: 'app-qr-layout-modal',
  standalone: true,
  imports: [FormsModule, RippleDirective, SocialIconComponent],
  templateUrl: './qr-layout-modal.component.html',
  styleUrl: './qr-layout-modal.component.scss'
})
export class QrLayoutModalComponent implements OnInit {
  private readonly qrLayoutService = inject(QrLayoutService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly previewRequests = new Subject<UpdateQrLayoutRequest>();

  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<void>();

  readonly noteMaxLength = 300;

  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly saveError = signal<string | null>(null);
  readonly companyName = signal('');
  readonly hasLogo = signal(false);
  readonly customized = signal(false);
  readonly businessHoursSuggestion = signal<string | null>(null);
  readonly previewUrl = signal<string | null>(null);
  readonly isPreviewLoading = signal(false);

  readonly leftNote = signal('');
  readonly rightNote = signal('');
  readonly instagram = signal('');
  readonly facebook = signal('');
  readonly whatsapp = signal('');

  ngOnInit(): void {
    this.previewRequests
      .pipe(
        debounceTime(500),
        switchMap((request) => {
          this.isPreviewLoading.set(true);
          return this.qrLayoutService.preview(request).pipe(catchError(() => of(null)));
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((blob) => {
        this.isPreviewLoading.set(false);
        if (blob) {
          this.setPreview(URL.createObjectURL(blob));
        }
      });
    this.destroyRef.onDestroy(() => this.setPreview(null));

    this.qrLayoutService.get().subscribe({
      next: (layout) => {
        this.isLoading.set(false);
        this.companyName.set(layout.companyName ?? '');
        this.hasLogo.set(!!layout.logoUrl);
        this.customized.set(layout.customized);
        this.businessHoursSuggestion.set(layout.businessHoursSuggestion ?? null);
        this.leftNote.set(layout.leftNote ?? '');
        this.rightNote.set(layout.rightNote ?? '');
        this.instagram.set(layout.instagram ? '@' + layout.instagram : '');
        this.facebook.set(layout.facebook ? '@' + layout.facebook : '');
        this.whatsapp.set(layout.whatsapp ?? '');
        this.refreshPreview();
      },
      error: () => {
        this.isLoading.set(false);
        this.loadError.set('Não foi possível carregar o layout do QR Code.');
      }
    });
  }

  // Chamado a cada edição — a pré-visualização espera o usuário parar de digitar (debounce).
  refreshPreview(): void {
    this.previewRequests.next(this.toRequest());
  }

  useBusinessHours(): void {
    const suggestion = this.businessHoursSuggestion();
    if (suggestion) {
      this.leftNote.set(suggestion);
      this.refreshPreview();
    }
  }

  save(): void {
    if (this.isSaving()) {
      return;
    }
    this.isSaving.set(true);
    this.saveError.set(null);
    this.qrLayoutService.update(this.toRequest()).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.saved.emit();
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving.set(false);
        this.saveError.set(error.error?.message ?? 'Não foi possível salvar o layout do QR Code.');
      }
    });
  }

  close(): void {
    this.closed.emit();
  }

  private toRequest(): UpdateQrLayoutRequest {
    return {
      leftNote: this.blankToNull(this.leftNote()),
      rightNote: this.blankToNull(this.rightNote()),
      instagram: this.blankToNull(this.instagram()),
      facebook: this.blankToNull(this.facebook()),
      whatsapp: this.blankToNull(this.whatsapp())
    };
  }

  private blankToNull(value: string): string | null {
    const trimmed = (value ?? '').trim();
    return trimmed ? trimmed : null;
  }

  private setPreview(url: string | null): void {
    const previous = this.previewUrl();
    if (previous) {
      URL.revokeObjectURL(previous);
    }
    this.previewUrl.set(url);
  }
}
