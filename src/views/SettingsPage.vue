<script setup lang="ts">
import SettingToggle from '@/ui/SettingToggle.vue';
import { useIonRouter } from '@ionic/vue';
import { useI18n } from 'vue-i18n';
import DataSection from '@/ui/DataSection.vue';
import GoogleBackup from '@/ui/GoogleBackup.vue';
import GymsSection from '@/ui/GymsSection.vue';
import PlatesSection from '@/ui/PlatesSection.vue';
import ProfileSection from '@/ui/ProfileSection.vue';
import RepRangeSection from '@/ui/RepRangeSection.vue';
import UpdatesSection from '@/ui/UpdatesSection.vue';
import { NOTIFICATION_KINDS, type NotificationKind } from '@/domain/notifications';
import type { WeightUnit } from '@/domain/units';
import type { LanguagePreference } from '@/i18n';
import type { ThemePreference } from '@/data/repositories/settingsRepository';
import { askNotificationPermission, rescheduleNotifications } from '@/ui/notifications';
import { useFeedbackLink } from '@/ui/feedback';
import { useSession } from '@/ui/session/useSession';
import { useSettings } from '@/ui/useSettings';

const { t } = useI18n();
const router = useIonRouter();
const { settings, updateSettings } = useSettings();
const session = useSession();
const feedback = useFeedbackLink();

const LANGUAGES: LanguagePreference[] = ['system', 'fr-FR', 'en-US'];
const UNITS: WeightUnit[] = ['kg', 'lb'];
const THEMES: ThemePreference[] = ['dark', 'light', 'system'];

const KINDS = NOTIFICATION_KINDS;

async function setNotifications(enabled: boolean): Promise<void> {
  if (!settings.value) return;
  const granted = enabled ? await askNotificationPermission() : false;
  const saved = await updateSettings({
    notifications: { ...settings.value.notifications, enabled: granted },
  });
  await rescheduleNotifications(saved);
}

async function setKind(kind: NotificationKind, on: boolean): Promise<void> {
  if (!settings.value) return;
  const prefs = settings.value.notifications;
  const saved = await updateSettings({
    notifications: { ...prefs, kinds: { ...prefs.kinds, [kind]: on } },
  });
  await rescheduleNotifications(saved);
}

async function setSupersets(on: boolean): Promise<void> {
  await updateSettings({ supersets: on });
  await session.reload();
}

async function redoQuestionnaire(): Promise<void> {
  await updateSettings({ onboarded: false });
  router.navigate('/onboarding', 'root', 'replace');
}
</script>

<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"
          ><ion-back-button default-href="/tabs/today" :text="t('common.back')"
        /></ion-buttons>
        <ion-title>{{ t('settings.title') }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <ion-list v-if="settings">
        <ion-list-header>{{ t('settings.workout') }}</ion-list-header>
        <SettingToggle
          :checked="settings.supersets"
          :label="t('settings.supersets')"
          @change="setSupersets($event)"
        />
        <SettingToggle
          :checked="settings.sessionNotification !== false"
          :label="t('settings.sessionNotification')"
          :help="t('settings.sessionNotificationHelp')"
          @change="updateSettings({ sessionNotification: $event })"
        />
        <SettingToggle
          :checked="settings.guidedWarmup === false"
          :label="t('guidedWarmup.self')"
          :help="t('settings.guidedWarmupHelp')"
          @change="updateSettings({ guidedWarmup: !$event })"
        />
        <SettingToggle
          :checked="settings.restSound !== false"
          :label="t('settings.restSound')"
          :help="t('settings.restSoundHelp')"
          @change="updateSettings({ restSound: $event })"
        />
        <SettingToggle
          :checked="settings.decorations !== false"
          :label="t('settings.decorations')"
          :help="t('settings.decorationsHelp')"
          @change="updateSettings({ decorations: $event })"
        />
        <SettingToggle
          :checked="settings.keepAwake !== false"
          :label="t('settings.keepAwake')"
          :help="t('settings.keepAwakeHelp')"
          @change="updateSettings({ keepAwake: $event })"
        />
        <SettingToggle
          :checked="settings.showRest === true"
          :label="t('settings.showRest')"
          :help="t('settings.showRestHelp')"
          @change="updateSettings({ showRest: $event })"
        />
        <ion-item router-link="/tabs/settings/core" detail>
          <ion-label class="ion-text-wrap">
            {{ t('core.title') }}
            <p>{{ t('core.settingHelp') }}</p>
          </ion-label>
        </ion-item>
        <RepRangeSection />
        <ion-item button @click="redoQuestionnaire">
          <ion-label>{{ t('settings.redo') }}</ion-label>
        </ion-item>

        <ProfileSection />

        <GymsSection />

        <PlatesSection />

        <ion-list-header>{{ t('settings.notifications') }}</ion-list-header>
        <SettingToggle
          :checked="settings.notifications.enabled"
          :label="t('settings.notificationsAll')"
          @change="setNotifications($event)"
        />
        <ion-item v-for="kind in KINDS" :key="kind">
          <ion-toggle
            :checked="settings.notifications.kinds[kind]"
            :disabled="!settings.notifications.enabled"
            @ion-change="setKind(kind, $event.detail.checked)"
          >
            <ion-label class="ion-text-wrap">
              {{ t(`settings.kinds.${kind}`) }}
              <p>{{ t(`settings.kindsHelp.${kind}`) }}</p>
            </ion-label>
          </ion-toggle>
        </ion-item>
        <ion-item lines="none">
          <ion-label class="ion-text-wrap">
            <p>
              {{
                t('settings.quietHours', {
                  start: settings.notifications.quietHours.start,
                  end: settings.notifications.quietHours.end,
                })
              }}
            </p>
          </ion-label>
        </ion-item>

        <ion-list-header>{{ t('settings.language.title') }}</ion-list-header>
        <ion-item>
          <ion-select
            :label="t('settings.language.label')"
            :value="settings.language"
            interface="action-sheet"
            @ion-change="updateSettings({ language: $event.detail.value })"
          >
            <ion-select-option v-for="l in LANGUAGES" :key="l" :value="l">
              {{ t(`settings.language.options.${l}`) }}
            </ion-select-option>
          </ion-select>
        </ion-item>
        <ion-item>
          <ion-select
            :label="t('settings.unit.label')"
            :value="settings.weightUnit"
            interface="action-sheet"
            @ion-change="updateSettings({ weightUnit: $event.detail.value })"
          >
            <ion-select-option v-for="u in UNITS" :key="u" :value="u">
              {{ t(`settings.unit.options.${u}`) }}
            </ion-select-option>
          </ion-select>
        </ion-item>

        <ion-item>
          <ion-select
            :label="t('settings.theme.label')"
            :value="settings.theme ?? 'dark'"
            interface="action-sheet"
            @ion-change="updateSettings({ theme: $event.detail.value })"
          >
            <ion-select-option v-for="th in THEMES" :key="th" :value="th">
              {{ t(`settings.theme.options.${th}`) }}
            </ion-select-option>
          </ion-select>
        </ion-item>

        <UpdatesSection />
        <GoogleBackup variant="setting" />
        <DataSection />

        <ion-list-header>{{ t('settings.content') }}</ion-list-header>
        <ion-item :href="feedback" detail>
          <ion-label class="ion-text-wrap">
            {{ t('feedback.title') }}
            <p>{{ t('feedback.help') }}</p>
          </ion-label>
        </ion-item>
        <ion-item router-link="/tabs/settings/changelog" detail>
          <ion-label class="ion-text-wrap">
            {{ t('changelog.title') }}
            <p>{{ t('changelog.help') }}</p>
          </ion-label>
        </ion-item>
        <ion-item router-link="/tabs/settings/tips" detail>
          <ion-label>{{ t('tips.title') }}</ion-label>
        </ion-item>
        <ion-item router-link="/tabs/settings/about" detail>
          <ion-label>{{ t('about.title') }}</ion-label>
        </ion-item>
        <ion-item router-link="/tabs/settings/credits" detail>
          <ion-label>{{ t('credits.title') }}</ion-label>
        </ion-item>
      </ion-list>
    </ion-content>
  </ion-page>
</template>
