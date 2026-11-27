import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../../features/auth/services/auth.service';
import { TRAINING_PROFILES, TrainingVideosService } from '../../services/training-videos.service';

// Aviso de treinamento no topo do painel: aparece a cada login até o usuário clicar em
// "Não mostrar mais" (gravado no usuário pela API — vale em qualquer navegador). "Ver treinamento"
// abre a página pública /treinamento numa nova aba, já filtrada pelo perfil do usuário na empresa.
@Component({
  selector: 'app-training-prompt',
  standalone: true,
  template: `
    @if (authService.showTrainingPrompt()) {
      <aside class="training-prompt" role="status" aria-label="Treinamento da plataforma">
        <span class="training-prompt__icon material-icons" aria-hidden="true">school</span>
        <div class="training-prompt__text">
          <strong>Aprenda a usar a Comanda Única</strong>
          <span>Assista às videoaulas{{ profileLabel() ? ' para ' + profileLabel() : '' }} e coloque tudo para funcionar em poucos minutos.</span>
          @if (error()) {
            <span class="training-prompt__error">{{ error() }}</span>
          }
        </div>
        <div class="training-prompt__actions">
          <a class="btn btn--primary btn--sm" [href]="trainingUrl()" target="_blank" rel="noopener">
            <span class="material-icons" aria-hidden="true">play_circle</span>
            Ver treinamento
          </a>
          <button type="button" class="training-prompt__dismiss" [disabled]="dismissing()" (click)="dismiss()">
            {{ dismissing() ? 'Salvando…' : 'Não mostrar mais' }}
          </button>
        </div>
      </aside>
    }
  `,
  styles: `
    .training-prompt {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-bottom: 24px;
      padding: 16px 20px;
      border-radius: var(--radius-md);
      border: 1px solid rgba(59, 130, 246, 0.35);
      background: linear-gradient(135deg, rgba(59, 130, 246, 0.16), rgba(34, 197, 94, 0.08)), var(--color-bg-elevated);
      box-shadow: var(--shadow-sm);
    }
    .training-prompt__icon {
      flex: none;
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: var(--color-accent-bg);
      color: var(--color-accent-hover);
    }
    .training-prompt__text {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 2px;
      font-size: 0.9375rem;
      color: var(--color-text-muted);
    }
    .training-prompt__text strong {
      color: var(--color-text);
      font-size: 1rem;
    }
    .training-prompt__error {
      color: #f87171;
      font-size: 0.875rem;
    }
    .training-prompt__actions {
      display: flex;
      align-items: center;
      gap: 12px;
      flex: none;
    }
    .training-prompt__actions .btn {
      gap: 6px;
    }
    .training-prompt__actions .material-icons {
      font-size: 18px;
    }
    .training-prompt__dismiss {
      border: 0;
      background: none;
      padding: 8px 4px;
      color: var(--color-gray);
      font: inherit;
      font-size: 0.875rem;
      font-weight: 600;
      text-decoration: underline;
      text-underline-offset: 3px;
      cursor: pointer;
    }
    .training-prompt__dismiss:hover:not(:disabled) {
      color: var(--color-text);
    }
    .training-prompt__dismiss:disabled {
      opacity: 0.6;
      cursor: progress;
    }
    @media (max-width: 720px) {
      .training-prompt {
        flex-wrap: wrap;
      }
      .training-prompt__text {
        flex-basis: calc(100% - 60px);
      }
      .training-prompt__actions {
        width: 100%;
        justify-content: space-between;
      }
    }
  `
})
export class TrainingPromptComponent {
  readonly authService = inject(AuthService);
  private readonly trainingVideosService = inject(TrainingVideosService);

  readonly dismissing = signal(false);
  readonly error = signal<string | null>(null);

  private readonly profileCode = computed(() => {
    const code = this.authService.selectedCompany()?.profileCode ?? '';
    return TRAINING_PROFILES.some((profile) => profile.code === code) ? code : null;
  });
  readonly profileLabel = computed(() => {
    const code = this.profileCode();
    return code ? TRAINING_PROFILES.find((profile) => profile.code === code)!.label.toLowerCase() : null;
  });
  readonly trainingUrl = computed(() => {
    const code = this.profileCode();
    return code ? `/treinamento?perfil=${code}` : '/treinamento';
  });

  dismiss(): void {
    if (this.dismissing()) {
      return;
    }
    this.dismissing.set(true);
    this.error.set(null);
    this.trainingVideosService.dismissPrompt().subscribe({
      next: () => {
        this.dismissing.set(false);
        this.authService.markTrainingPromptDismissed();
      },
      error: (_error: HttpErrorResponse) => {
        this.dismissing.set(false);
        this.error.set('Não foi possível salvar agora. Tente de novo em instantes.');
      }
    });
  }
}
