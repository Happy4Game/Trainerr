<script setup lang="ts">
import { IonTextarea } from '@ionic/vue';
import { ref, watch } from 'vue';

/**
 * A note saved while typing. The field keeps what is typed: the saved value
 * (trimmed) only comes back into it while the user is not typing, so that a
 * space at the end is never eaten and the next word never sticks to the last.
 */
const props = defineProps<{
  value: string | undefined;
  label: string;
  placeholder?: string;
}>();
const emit = defineEmits<{ save: [note: string] }>();

const draft = ref(props.value ?? '');
const typing = ref(false);
watch(
  () => props.value,
  (saved) => {
    if (!typing.value) draft.value = saved ?? '';
  },
);

function typed(value: string | null | undefined): void {
  draft.value = value ?? '';
  emit('save', draft.value);
}
</script>

<template>
  <ion-textarea
    :value="draft"
    :label="label"
    label-placement="stacked"
    :placeholder="placeholder ?? ''"
    auto-grow
    :debounce="500"
    @ion-focus="typing = true"
    @ion-blur="typing = false"
    @ion-input="typed($event.detail.value)"
  />
</template>
