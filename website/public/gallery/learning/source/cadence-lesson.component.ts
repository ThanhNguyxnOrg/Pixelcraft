import { Component, computed, signal } from "@angular/core";

/**
 * Cadence Rhythm Lab — Angular 19 Standalone Component with Signals
 * Polyrhythm 3-over-2 practice pad with accessible tempo controls
 * and zero Zone.js polling overhead.
 */
@Component({
  selector: "app-cadence-lesson",
  standalone: true,
  template: `
    <main aria-labelledby="cadence-title">
      <p>LESSON 04 · SYNCOPATION &amp; 3-OVER-2 POLYRHYTHM</p>
      <h1 id="cadence-title">Cadence Rhythm Lab</h1>

      <label for="tempo-slider">Tempo: {{ bpm() }} BPM ({{ beatMs() }} ms/beat)</label>
      <input
        id="tempo-slider"
        type="range"
        min="60"
        max="160"
        [value]="bpm()"
        (input)="setBpm($event)"
      />

      <button
        type="button"
        [attr.aria-pressed]="playing()"
        (click)="togglePlayback()"
      >
        {{ playing() ? "Stop metronome" : "Start 3-over-2 pulse" }}
      </button>
    </main>
  `,
})
export class CadenceLessonComponent {
  readonly bpm = signal(96);
  readonly playing = signal(false);
  readonly beatMs = computed(() => Math.round(60000 / this.bpm()));

  setBpm(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.bpm.set(Number(target.value) || 96);
  }

  togglePlayback(): void {
    this.playing.update((active) => !active);
  }
}
