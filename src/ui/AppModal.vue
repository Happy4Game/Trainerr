<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

/**
 * A window over the screen: its title, a button to close it, then the
 * content. `sheet`: opens as a sheet at that height (0.6 = 60 %), which can be
 * pulled up to full screen or down to close. Other attributes (a class, the
 * `did-present` event…) go to the ion-modal.
 */
const props = withDefaults(
  defineProps<{
    open: boolean;
    title?: string;
    /** Text of the close button ("Fermer" when not given). */
    closeLabel?: string;
    sheet?: number;
    /** Padding around the content (on unless turned off, for a full-width list). */
    padded?: boolean;
  }>(),
  { title: '', closeLabel: '', sheet: 0, padded: true },
);
const emit = defineEmits<{ close: [] }>();
const { t } = useI18n();

const sheetProps = computed(() =>
  props.sheet ? { initialBreakpoint: props.sheet, breakpoints: [0, props.sheet, 1] } : {},
);
</script>

<template>
  <ion-modal :is-open="open" v-bind="sheetProps" @did-dismiss="emit('close')">
    <ion-header>
      <ion-toolbar>
        <ion-title>
          <slot name="title">{{ title }}</slot>
        </ion-title>
        <ion-buttons slot="end">
          <ion-button @click="emit('close')">{{ closeLabel || t('common.close') }}</ion-button>
        </ion-buttons>
      </ion-toolbar>
      <slot name="header" />
    </ion-header>
    <ion-content :class="{ 'ion-padding': padded }">
      <slot />
    </ion-content>
  </ion-modal>
</template>
