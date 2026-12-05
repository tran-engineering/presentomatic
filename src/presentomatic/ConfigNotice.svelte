<script lang="ts">
  // Non-blocking notice over the slides for front-matter problems the deck recovers
  // from (unknown theme, missing CSS file). Never takes focus, so the window keydown
  // handlers keep navigating the slides while it is shown.
  let { title, messages }: { title: string; messages: string[] } = $props();

  let dismissed = $state(false);
</script>

{#if messages.length > 0 && !dismissed}
  <div class="config-notice" role="status">
    <div class="config-notice-header">
      <strong>{title}</strong>
      <button type="button" aria-label="Dismiss" onclick={() => (dismissed = true)}>×</button>
    </div>
    <ul>
      {#each messages as message, index (index)}
        <li>{message}</li>
      {/each}
    </ul>
  </div>
{/if}
