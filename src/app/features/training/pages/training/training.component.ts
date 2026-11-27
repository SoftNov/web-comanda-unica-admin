import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FooterComponent } from '../../../../shared/components/footer/footer.component';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import {
  TRAINING_PROFILES,
  TrainingVideoResponse,
  TrainingVideosService,
  toTrainingEmbed,
  trainingProfileLabel
} from '../../../../shared/services/training-videos.service';

interface Lesson {
  video: TrainingVideoResponse;
  kind: 'iframe' | 'video';
  // iframe: URL de embed do YouTube/Vimeo, montada por toTrainingEmbed (só esses domínios).
  safeSrc: SafeResourceUrl | null;
  src: string;
}

// Página pública de treinamento (/treinamento): videoaulas cadastradas no menu "Videoaulas" do
// painel. ?perfil=WAITER abre já filtrada (link "Ver treinamento" do aviso no painel).
// Fora do prerender: a lista vem da API no navegador.
@Component({
  selector: 'app-training',
  standalone: true,
  imports: [HeaderComponent, FooterComponent, RouterLink],
  templateUrl: './training.component.html',
  styleUrl: './training.component.scss'
})
export class TrainingComponent implements OnInit {
  private readonly trainingVideosService = inject(TrainingVideosService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly profiles = TRAINING_PROFILES;
  readonly profileLabel = trainingProfileLabel;

  private readonly allLessons = signal<Lesson[]>([]);
  readonly isLoading = signal(true);
  readonly error = signal<string | null>(null);
  readonly selectedProfile = signal<string | null>(null);
  readonly currentId = signal<string | null>(null);

  // Perfis que têm ao menos uma aula própria (as de "todos" contam para qualquer perfil).
  readonly availableProfiles = computed(() => {
    const lessons = this.allLessons();
    if (lessons.some((lesson) => lesson.video.profileCodes.length > 0)) {
      return this.profiles.filter((profile) =>
        lessons.some((lesson) => lesson.video.profileCodes.length === 0 || lesson.video.profileCodes.includes(profile.code))
      );
    }
    return [];
  });

  readonly lessons = computed(() => {
    const profile = this.selectedProfile();
    return this.allLessons().filter(
      (lesson) => !profile || lesson.video.profileCodes.length === 0 || lesson.video.profileCodes.includes(profile)
    );
  });

  readonly current = computed(() => {
    const lessons = this.lessons();
    return lessons.find((lesson) => lesson.video.id === this.currentId()) ?? lessons[0] ?? null;
  });

  readonly playingId = computed(() => this.current()?.video.id ?? null);

  readonly currentIndex = computed(() => {
    const current = this.current();
    return current ? this.lessons().indexOf(current) : -1;
  });

  ngOnInit(): void {
    const perfil = this.route.snapshot.queryParamMap.get('perfil')?.toUpperCase() ?? null;
    this.selectedProfile.set(perfil && this.profiles.some((profile) => profile.code === perfil) ? perfil : null);

    this.trainingVideosService.listPublished().subscribe({
      next: (videos) => {
        this.isLoading.set(false);
        this.allLessons.set(videos.map((video) => this.toLesson(video)).filter((lesson): lesson is Lesson => lesson !== null));
      },
      error: (_error: HttpErrorResponse) => {
        this.isLoading.set(false);
        this.error.set('Não foi possível carregar as videoaulas agora. Tente de novo em instantes.');
      }
    });
  }

  selectProfile(code: string | null): void {
    this.selectedProfile.set(code);
    this.currentId.set(null);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { perfil: code ? code : null },
      replaceUrl: true
    });
  }

  play(lesson: Lesson): void {
    this.currentId.set(lesson.video.id);
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches) {
      document.getElementById('player')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  next(): void {
    const lessons = this.lessons();
    const nextLesson = lessons[this.currentIndex() + 1];
    if (nextLesson) {
      this.play(nextLesson);
    }
  }

  private toLesson(video: TrainingVideoResponse): Lesson | null {
    const embed = toTrainingEmbed(video.videoUrl);
    if (!embed) {
      return null;
    }
    return {
      video,
      kind: embed.kind,
      src: embed.src,
      safeSrc: embed.kind === 'iframe' ? this.sanitizer.bypassSecurityTrustResourceUrl(embed.src) : null
    };
  }
}
