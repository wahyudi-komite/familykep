import {
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';

@Component({
  selector: 'app-pdf-canvas-viewer',
  template: `
    <div class="grid gap-2">
      @if (pageCount() > 0) {
        <div class="flex items-center justify-between px-1 text-[11px] font-medium text-[#5C636A]">
          <span>Pratinjau PDF</span>
          <span class="font-mono-tabular">{{ pageCount() }} halaman</span>
        </div>
      }

      <div
        class="max-h-[65vh] overflow-y-auto rounded-xl border border-black/10 bg-[#F7F8F5] p-2 sm:p-3 lg:max-h-none lg:overflow-visible"
      >
        @if (rendering()) {
          <div class="flex h-40 items-center justify-center text-xs text-[#5C636A]">
            Merender halaman PDF...
          </div>
        }
        @if (renderError()) {
          <p class="rounded-lg border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-3 py-2 text-xs text-[#B3121D]">
            {{ renderError() }}
          </p>
        }
        <div #canvasHost class="grid gap-2.5"></div>
      </div>
    </div>
  `,
})
export class PdfCanvasViewerComponent {
  readonly blob = input.required<Blob>();
  private readonly canvasHost =
    viewChild<ElementRef<HTMLDivElement>>('canvasHost');
  private readonly destroyRef = inject(DestroyRef);

  readonly rendering = signal<boolean>(false);
  readonly renderError = signal<string | null>(null);
  readonly pageCount = signal<number>(0);

  private renderToken = 0;
  private destroyed = false;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.renderToken++;
    });

    effect(() => {
      const currentBlob = this.blob();
      const host = this.canvasHost()?.nativeElement;
      if (!currentBlob || !host) return;
      void this.renderPdf(currentBlob, host);
    });
  }

  private async renderPdf(blob: Blob, host: HTMLDivElement): Promise<void> {
    const token = ++this.renderToken;
    host.innerHTML = '';
    this.rendering.set(true);
    this.renderError.set(null);
    this.pageCount.set(0);

    try {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = '/assets/pdf.worker.min.mjs';

      const data = new Uint8Array(await blob.arrayBuffer());
      const loadingTask = pdfjs.getDocument({ data });
      const pdf = await loadingTask.promise;

      if (this.destroyed || token !== this.renderToken) {
        await loadingTask.destroy();
        return;
      }

      this.pageCount.set(pdf.numPages);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const containerWidth = Math.max(host.clientWidth || 320, 280);

      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        if (this.destroyed || token !== this.renderToken) break;

        const page = await pdf.getPage(pageNum);
        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = containerWidth / baseViewport.width;
        const renderViewport = page.getViewport({ scale: fitScale * dpr });

        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(renderViewport.width);
        canvas.height = Math.floor(renderViewport.height);
        canvas.className =
          'block w-full h-auto rounded-lg border border-black/10 bg-white shadow-2xs';

        const ctx = canvas.getContext('2d');
        if (ctx) {
          await page.render({
            canvas,
            canvasContext: ctx,
            viewport: renderViewport,
          }).promise;
          if (!this.destroyed && token === this.renderToken) {
            host.appendChild(canvas);
          }
        }
      }

      await loadingTask.destroy();
    } catch (err) {
      console.error('PDF render error:', err);
      if (!this.destroyed && token === this.renderToken) {
        this.renderError.set(
          'Gagal merender pratinjau PDF. Ketuk Buka PDF untuk melihat file.',
        );
      }
    } finally {
      if (!this.destroyed && token === this.renderToken) {
        this.rendering.set(false);
      }
    }
  }
}
