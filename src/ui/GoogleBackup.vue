<script setup lang="ts">
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonItem,
  IonLabel,
  IonListHeader,
  IonToggle,
} from '@ionic/vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { openAppDatabase } from '@/data/appDatabase';
import { googleBackupSupported, syncProgressFile } from '@/ui/progressBackup';
import { useSettings } from '@/ui/useSettings';

/**
 * The Google backup of the progression: asked once on the Today tab
 * (`card`), changed any time in the settings (`setting`). Off until the user
 * says yes. Android only.
 */
const props = defineProps<{ variant: 'card' | 'setting' }>();

const { t } = useI18n();
const { settings, updateSettings } = useSettings();
const shown = computed(
  () =>
    googleBackupSupported() &&
    settings.value !== undefined &&
    (props.variant === 'setting' || settings.value.googleBackup === undefined),
);

async function choose(on: boolean): Promise<void> {
  const saved = await updateSettings({ googleBackup: on });
  const { db } = await openAppDatabase();
  await syncProgressFile(db, saved).catch(() => undefined);
}
</script>

<template>
  <ion-card v-if="shown && variant === 'card'">
    <ion-card-header>
      <ion-card-title>{{ t('googleBackup.question') }}</ion-card-title>
    </ion-card-header>
    <ion-card-content>
      <p>{{ t('googleBackup.explain') }}</p>
      <ion-button expand="block" @click="choose(true)">{{ t('googleBackup.yes') }}</ion-button>
      <ion-button expand="block" fill="clear" @click="choose(false)">
        {{ t('googleBackup.no') }}
      </ion-button>
    </ion-card-content>
  </ion-card>
  <template v-else-if="shown && settings">
    <ion-list-header>{{ t('googleBackup.title') }}</ion-list-header>
    <ion-item>
      <ion-toggle
        :checked="settings.googleBackup === true"
        @ion-change="choose($event.detail.checked)"
      >
        <ion-label class="ion-text-wrap">
          {{ t('googleBackup.toggle') }}
          <p>{{ t('googleBackup.explain') }}</p>
          <p>{{ t('googleBackup.when') }}</p>
        </ion-label>
      </ion-toggle>
    </ion-item>
  </template>
</template>
