<script lang="ts">
  // Thin bar along the bottom edge showing how far through the deck the current slide is.
  // Purely presentational: never takes pointer input, so the navigation hover area below
  // it keeps working. Not rendered with `?no-animations` (see Presentomatic.svelte).
  let {
    current,
    total,
    disableAnimations = false
  }: { current: number; total: number; disableAnimations?: boolean } = $props();

  const percent = $derived(total > 0 ? (current / total) * 100 : 0);
</script>

<div
  class="progress-bar"
  role="progressbar"
  aria-label={`Slide ${current} of ${total}`}
  aria-valuemin={1}
  aria-valuemax={total}
  aria-valuenow={current}
  data-disable-animations={disableAnimations}
>
  <div class="progress-bar-fill" style:width={`${percent}%`}></div>
</div>
