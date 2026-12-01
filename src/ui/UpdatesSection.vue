<script setup lang="ts">
import SettingToggle from '@/ui/SettingToggle.vue';
import { useI18n } from 'vue-i18n';
import UpdatePanel from '@/ui/UpdatePanel.vue';
import { useUpdates } from '@/ui/updates';
import { useSettings } from '@/ui/useSettings';

const { t } = useI18n();
const { settings, updateSettings } = useSettings();
const { supported, installed, state, check } = useUpdates();
</script>

<template>
  <template v-if="supported && settings">
    <ion-list-header>{{ t('updates.title') }}</ion-list-header>
    <ion-item lines="none">
      <ion-label class="ion-text-wrap">
        <p v-if="installed">
          {{
            t('updates.installed', { version: installed.versionName, code: installed.versionCode })
          }}
        </p>
      </ion-label>
      <ion-button slot="end" :disabled="state.kind === 'checking'" @click="check">
        {{ t('updates.check') }}
      </ion-button>
    </ion-item>
    <ion-item lines="none">
      <UpdatePanel />
    </ion-item>
    <SettingToggle
      :checked="settings.autoUpdateCheck !== false"
      :label="t('updates.auto')"
      :help="t('updates.autoHelp')"
      @change="updateSettings({ autoUpdateCheck: $event })"
    />
  </template>
</template>
