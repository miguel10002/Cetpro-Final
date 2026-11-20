import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import {
  InstitutionalVideo,
  buildYouTubeEmbedUrl,
  buildYouTubeWatchUrl,
  extractYouTubeVideoId,
  getYouTubeWebpSrcSet,
  getYouTubeWebpUrl,
} from '../../data/videos.data';

@Component({
  selector: 'app-video-card',
  imports: [CommonModule],
  templateUrl: './video-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideoCardComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly video = input.required<InstitutionalVideo>();
  readonly layout = input<'card' | 'featured'>('card');

  readonly isPlaying = signal(false);
  readonly thumbnailFallbackStep = signal(0);

  readonly youtubeId = computed(() => extractYouTubeVideoId(this.video().youtubeIdOrUrl));

  readonly hasOfficialVideo = computed(() => this.youtubeId() !== null);

  readonly youtubeWatchUrl = computed<string | null>(() => {
    const id = this.youtubeId();
    return id ? buildYouTubeWatchUrl(id) : null;
  });

  readonly safeEmbedUrl = computed<SafeResourceUrl | null>(() => {
    const id = this.youtubeId();
    if (!id || !this.isPlaying()) {
      return null;
    }
    // URL estrictamente construida con dominio youtube-nocookie.com e ID validado de 11 caracteres
    const rawUrl = buildYouTubeEmbedUrl(id);
    return this.sanitizer.bypassSecurityTrustResourceUrl(rawUrl);
  });

  readonly thumbnailUrl = computed<string | null>(() => {
    const custom = this.video().miniatura?.trim();
    if (custom) {
      return custom;
    }
    const id = this.youtubeId();
    if (!id) {
      return null;
    }
    const step = this.thumbnailFallbackStep();
    if (step === 0) return getYouTubeWebpUrl(id, 'maxresdefault');
    if (step === 1) return getYouTubeWebpUrl(id, 'hqdefault');
    return null;
  });

  readonly webpSrcSet = computed<string | null>(() => {
    if (this.video().miniatura?.trim()) {
      return null;
    }
    const id = this.youtubeId();
    if (!id || this.thumbnailFallbackStep() > 0) {
      return null;
    }
    return getYouTubeWebpSrcSet(id);
  });

  playVideo(): void {
    if (!this.hasOfficialVideo()) {
      return;
    }
    this.isPlaying.set(true);
  }

  stopVideo(): void {
    this.isPlaying.set(false);
  }

  onThumbnailError(): void {
    this.thumbnailFallbackStep.update((step) => step + 1);
  }
}
