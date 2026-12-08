import { Component, input } from '@angular/core';

@Component({
  selector: 'app-brand-mark',
  template: `
    <div class="flex items-center gap-2.5">
      <div class="voxel-accent-bar shrink-0" aria-hidden="true">
        <span class="bg-[#D91E2A]"></span>
        <span class="bg-[#FACC15]"></span>
        <span class="bg-[#0284C7]"></span>
        <span class="bg-[#3E9A2B]"></span>
      </div>
      @if (!compact()) {
        <div class="min-w-0 leading-tight">
          <span
            class="font-mono-tabular block text-[10px] font-bold uppercase tracking-[0.16em] text-[#D91E2A]"
          >
            DAIHATSU · ADM
          </span>
          <span class="block truncate text-sm font-extrabold tracking-tight text-[#14171A]">
            Family Visit
          </span>
        </div>
      }
    </div>
  `,
})
export class BrandMarkComponent {
  readonly compact = input<boolean>(false);
}
