import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RippleDirective } from '../../../../shared/directives/ripple.directive';
import {
  SaveTrainingVideoRequest,
  TRAINING_PROFILES,
  TrainingVideoResponse,
  TrainingVideosService,
  toTrainingEmbed,
  trainingProfileLabel
} from '../../../../shared/services/training-videos.service';
import { autoDismiss } from '../../../../shared/utils/auto-dismiss.util';
import { ApiErrorResponse } from '../../../auth/services/auth.service';

interface VideoForm {
  id: string | null;
  title: string;
  description: string;
  videoUrl: string;
  profileCodes: string[];
  displayOrder: number;
  active: boolean;
}

// Menu "Videoaulas" (só equipe da Comanda Única): cadastro das aulas exibidas na página pública
// /treinamento. Cada aula indica os perfis que ela atende; nenhum marcado = todos os perfis.
@Component({
  selector: 'app-admin-videoaulas',
  standalone: true,
  imports: [FormsModule, RippleDirective],
  templateUrl: './videoaulas.component.html',
  styleUrl: './videoaulas.component.scss'
})
export class VideoaulasComponent implements OnInit {
  private readonly trainingVideosService = inject(TrainingVideosService);

  readonly profiles = TRAINING_PROFILES;
  readonly profileLabel = trainingProfileLabel;

  readonly videos = signal<TrainingVideoResponse[]>([]);
  readonly isLoading = signal(true);
  readonly listError = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  readonly form = signal<VideoForm | null>(null);
  readonly isSaving = signal(false);
  readonly formError = signal<string | null>(null);

  // Diz no formulário se o link vai tocar como YouTube/Vimeo ou como arquivo de vídeo.
  readonly urlStatus = computed(() => {
    const url = this.form()?.videoUrl.trim() ?? '';
    if (!url) {
      return null;
    }
    const embed = toTrainingEmbed(url);
    if (!embed) {
      return { ok: false, text: 'Link inválido: use um endereço https do YouTube, do Vimeo ou de um arquivo .mp4.' };
    }
    return { ok: true, text: embed.kind === 'iframe' ? 'Vídeo do YouTube/Vimeo reconhecido.' : 'Será exibido como arquivo de vídeo.' };
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading.set(true);
    this.listError.set(null);
    this.trainingVideosService.listAll().subscribe({
      next: (videos) => {
        this.isLoading.set(false);
        this.videos.set(videos);
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading.set(false);
        this.listError.set(this.resolveErrorMessage(error, 'Não foi possível carregar as videoaulas.'));
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.form() && !this.isSaving()) {
      this.closeForm();
    }
  }

  openNew(): void {
    const nextOrder = this.videos().reduce((max, video) => Math.max(max, video.displayOrder), 0) + 1;
    this.formError.set(null);
    this.form.set({ id: null, title: '', description: '', videoUrl: '', profileCodes: [], displayOrder: nextOrder, active: true });
  }

  openEdit(video: TrainingVideoResponse): void {
    this.formError.set(null);
    this.form.set({
      id: video.id,
      title: video.title,
      description: video.description ?? '',
      videoUrl: video.videoUrl,
      profileCodes: [...video.profileCodes],
      displayOrder: video.displayOrder,
      active: video.active
    });
  }

  closeForm(): void {
    this.form.set(null);
  }

  updateForm<K extends keyof VideoForm>(key: K, value: VideoForm[K]): void {
    this.form.update((form) => (form ? { ...form, [key]: value } : form));
  }

  toggleProfile(code: string): void {
    this.form.update((form) => {
      if (!form) {
        return form;
      }
      const has = form.profileCodes.includes(code);
      return { ...form, profileCodes: has ? form.profileCodes.filter((item) => item !== code) : [...form.profileCodes, code] };
    });
  }

  save(): void {
    const form = this.form();
    if (!form || this.isSaving()) {
      return;
    }
    if (!form.title.trim()) {
      this.formError.set('Informe o título da aula.');
      return;
    }
    if (!toTrainingEmbed(form.videoUrl.trim())) {
      this.formError.set('Informe um link https do YouTube, do Vimeo ou de um arquivo .mp4.');
      return;
    }
    const request: SaveTrainingVideoRequest = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      videoUrl: form.videoUrl.trim(),
      profileCodes: form.profileCodes,
      active: form.active,
      displayOrder: Number(form.displayOrder) || 0
    };
    this.isSaving.set(true);
    this.formError.set(null);
    const request$ = form.id ? this.trainingVideosService.update(form.id, request) : this.trainingVideosService.create(request);
    request$.subscribe({
      next: (saved) => {
        this.isSaving.set(false);
        this.form.set(null);
        this.flash(form.id ? `"${saved.title}" atualizada.` : `"${saved.title}" cadastrada.`);
        this.load();
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving.set(false);
        this.formError.set(this.resolveErrorMessage(error, 'Não foi possível salvar a videoaula.'));
      }
    });
  }

  toggleActive(video: TrainingVideoResponse): void {
    const request: SaveTrainingVideoRequest = {
      title: video.title,
      description: video.description ?? null,
      videoUrl: video.videoUrl,
      profileCodes: video.profileCodes,
      active: !video.active,
      displayOrder: video.displayOrder
    };
    this.trainingVideosService.update(video.id, request).subscribe({
      next: (saved) => {
        this.flash(`"${saved.title}" ${saved.active ? 'publicada' : 'ocultada'}.`);
        this.load();
      },
      error: (error: HttpErrorResponse) => this.listError.set(this.resolveErrorMessage(error, 'Não foi possível alterar a videoaula.'))
    });
  }

  remove(video: TrainingVideoResponse): void {
    if (!confirm(`Excluir a videoaula "${video.title}"?`)) {
      return;
    }
    this.trainingVideosService.delete(video.id).subscribe({
      next: () => {
        this.flash(`"${video.title}" excluída.`);
        this.load();
      },
      error: (error: HttpErrorResponse) => this.listError.set(this.resolveErrorMessage(error, 'Não foi possível excluir a videoaula.'))
    });
  }

  private flash(message: string): void {
    this.success.set(message);
    autoDismiss(this.success, null);
  }

  private resolveErrorMessage(error: HttpErrorResponse, fallback: string): string {
    const body = error.error as ApiErrorResponse | undefined;
    return body?.mensagemErro || body?.mensagem || body?.titulo || fallback;
  }
}
