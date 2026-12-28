/** Runs in <head>, since the server cannot know the keyboard. `PaletteKey.vue` reads the mark. */
export const MAC_BOOT_SCRIPT = `if(/mac|iphone|ipad/i.test(navigator.platform))document.documentElement.dataset.mac=""`;
