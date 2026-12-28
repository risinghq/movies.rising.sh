<!-- The keys that open the palette, as this keyboard names them. -->
<template>
  <kbd><span class="on-mac">⌘</span><span class="elsewhere">ctrl&nbsp;</span>K</kbd>
</template>

<style scoped>
.on-mac,
html[data-mac] .elsewhere {
  display: none;
}

html[data-mac] .on-mac {
  display: inline;
}
</style>
