<!-- Runs while the next page loads. `src/shell/page-life.ts` marks the page that leaves. -->
<template>
  <div class="nav-progress" aria-hidden="true" />
</template>

<style scoped>
.nav-progress {
  position: fixed;
  inset: 0 0 auto;
  z-index: 60;
  height: 2px;
  background: var(--accent);
  opacity: 0;
  transform: scaleX(0.08);
  transform-origin: left;
  pointer-events: none;
}

/* A page opened ahead shows within a frame or two, and the wait keeps the bar
   from flashing for it. */
html[data-leaving] .nav-progress {
  opacity: 1;
  transition: opacity 0s 150ms;
  animation: nav-progress-grow 10s cubic-bezier(0.1, 0.7, 0.2, 1) 150ms forwards;
}

@keyframes nav-progress-grow {
  to {
    transform: scaleX(0.9);
  }
}

@media (prefers-reduced-motion: reduce) {
  html[data-leaving] .nav-progress {
    opacity: 0.7;
    transform: none;
    animation: none;
  }
}
</style>
