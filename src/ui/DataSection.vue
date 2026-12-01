<script setup lang="ts">
import { useTemplateName } from '@/ui/useTemplateName';
import { IonButton, IonInput, IonItem, IonLabel, IonListHeader } from '@ionic/vue';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { openAppDatabase } from '@/data/appDatabase';
import {
  deleteAllUserData,
  exportBackup,
  exportSetsCsv,
  importBackup,
  type Backup,
} from '@/data/repositories/backupRepository';
import { buildCoachReport } from '@/data/content/coachReport';
import {
  decryptText,
  encryptionAvailable,
  encryptText,
  isEncryptedFile,
  type EncryptedFile,
} from '@/data/crypto/backupCrypto';
import { AppError } from '@/domain/appError';
import { errorText, shownErrors } from '@/ui/errorText';
import ImportCsv from '@/ui/ImportCsv.vue';
import { useSession } from '@/ui/session/useSession';
import { deleteProgressFile } from '@/ui/progressBackup';
import { shareOrDownload } from '@/ui/shareFile';
import { useSettings } from '@/ui/useSettings';
import { useUnits } from '@/ui/useUnits';
import { todayIso } from '@/ui/today';

const { t, locale } = useI18n();
const templateLabel = useTemplateName();
const confirming = ref(false);
const message = ref('');
const fileInput = ref<HTMLInputElement>();
const password = ref('');
/** Encrypted file waiting for its password. */
const pending = ref<EncryptedFile>();
const unlockPassword = ref('');
const session = useSession();
const { settings } = useSettings();
const { load } = useUnits();

/** Exports, sharing and deleting say when they fail. */
const guarded = shownErrors((text) => (message.value = text));

async function backupText(): Promise<string> {
  const { db } = await openAppDatabase();
  return JSON.stringify(await exportBackup(db), null, 1);
}

const exportJson = guarded(async (): Promise<void> => {
  const content = new Blob([await backupText()], { type: 'application/json' });
  await shareOrDownload(`trainerr-${todayIso()}.json`, content, t('data.export'));
});

/** Encrypted with a password: can be stored on any cloud (Drive…) through the share menu. */
async function exportEncrypted(): Promise<void> {
  if (password.value.length < 8) {
    message.value = t('data.passwordTooShort');
    return;
  }
  try {
    const file = await encryptText(await backupText(), password.value);
    password.value = '';
    message.value = '';
    const content = new Blob([JSON.stringify(file)], { type: 'application/json' });
    await shareOrDownload(
      `trainerr-${todayIso()}.chiffre.json`,
      content,
      t('data.exportEncrypted'),
    );
  } catch (error) {
    message.value = errorText(error);
  }
}

const exportCsv = guarded(async (): Promise<void> => {
  const { db } = await openAppDatabase();
  const content = new Blob([await exportSetsCsv(db)], { type: 'text/csv;charset=utf-8' });
  await shareOrDownload(`trainerr-series-${todayIso()}.csv`, content, t('data.exportCsv'));
});

const shareWithCoach = guarded(async (): Promise<void> => {
  const s = settings.value;
  if (!s) return;
  const nameOf = (id: string) => {
    const e = session.entryOf(id)?.exercise;
    return e ? (locale.value.startsWith('fr') ? e.name : e.nameEn) : id;
  };
  const html = buildCoachReport({
    generatedOn: todayIso(),
    program: [
      [t('coach.goal'), t(`onboarding.goal.${s.goal}`)],
      [t('planning.model'), t(`models.${s.model}`)],
      [t('planning.sessionsPerWeek'), String(s.sessionsPerWeek)],
      [t('coach.duration'), t(`onboarding.duration.${s.sessionMinutes}`)],
      ...(s.protectedZone
        ? [[t('coach.zone'), t(`zones.${s.protectedZone}`)] as [string, string]]
        : []),
    ],
    sessions: session.history.value,
    exerciseName: nameOf,
    templateName: (id) => templateLabel(id),
    loadLabel: load,
    // Since the single "Set done" button, "Correct" says nothing: only the other feelings show.
    difficultyLabel: (d) => (d === 'ok' ? '' : t(`difficulty.${d}`)),
    texts: {
      title: t('coach.title'),
      program: t('coach.program'),
      history: t('coach.history'),
      warmup: t('session.warmupShort'),
      note: t('coach.note'),
      rest: (time) => t('session.restTaken', { time }),
      averageRest: (time) => t('coach.averageRest', { time }),
    },
    lang: locale.value,
  });
  await shareOrDownload(
    `trainerr-coach-${todayIso()}.html`,
    new Blob([html], { type: 'text/html;charset=utf-8' }),
    t('coach.title'),
  );
});

/** A file that is not JSON at all (a photo, a CSV…) is not a backup. */
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new AppError('notABackup');
  }
}

async function restore(text: string): Promise<void> {
  const backup = parseJson(text) as Backup;
  const { db } = await openAppDatabase();
  await importBackup(db, backup);
  window.location.reload();
}

const onFile = guarded(async (event: Event): Promise<void> => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  // Emptied at once: the same file can be picked again after an error.
  input.value = '';
  if (!file) return;
  const content = parseJson(await file.text());
  if (isEncryptedFile(content)) {
    pending.value = content;
    return;
  }
  await restore(JSON.stringify(content));
});

const unlock = guarded(async (): Promise<void> => {
  if (pending.value) await restore(await decryptText(pending.value, unlockPassword.value));
});

const deleteAll = guarded(async (): Promise<void> => {
  const { db } = await openAppDatabase();
  await deleteAllUserData(db);
  await deleteProgressFile();
  window.location.reload();
});
</script>

<template>
  <ion-list-header>{{ t('data.title') }}</ion-list-header>
  <ion-item lines="none">
    <ion-label class="ion-text-wrap">
      <p>{{ t('data.privacy') }}</p>
    </ion-label>
  </ion-item>
  <div class="actions">
    <ion-button expand="block" fill="outline" @click="exportJson">{{
      t('data.export')
    }}</ion-button>
    <ion-button expand="block" fill="outline" @click="exportCsv">{{
      t('data.exportCsv')
    }}</ion-button>
    <ion-button expand="block" fill="outline" @click="fileInput?.click()">
      {{ t('data.import') }}
    </ion-button>
    <input
      ref="fileInput"
      type="file"
      accept="application/json,.json"
      hidden
      :aria-label="t('data.import')"
      @change="onFile"
    />
    <div v-if="pending" class="confirm">
      <p>{{ t('data.encryptedFile') }}</p>
      <ion-input
        v-model="unlockPassword"
        type="password"
        fill="outline"
        :label="t('data.password')"
        label-placement="stacked"
      />
      <ion-button expand="block" @click="unlock">{{ t('data.unlock') }}</ion-button>
    </div>

    <template v-if="encryptionAvailable()">
      <h3 class="sub">{{ t('data.encryptedTitle') }}</h3>
      <p class="hint">{{ t('data.encryptedHelp') }}</p>
      <ion-input
        v-model="password"
        type="password"
        fill="outline"
        :label="t('data.password')"
        label-placement="stacked"
      />
      <ion-button expand="block" fill="outline" @click="exportEncrypted">
        {{ t('data.exportEncrypted') }}
      </ion-button>
    </template>

    <h3 class="sub">{{ t('coach.section') }}</h3>
    <ion-button expand="block" fill="outline" @click="shareWithCoach">
      {{ t('coach.share') }}
    </ion-button>

    <p v-if="message" role="alert">{{ message }}</p>

    <h3 class="sub">{{ t('importCsv.title') }}</h3>
    <ImportCsv />

    <ion-button
      v-if="!confirming"
      expand="block"
      color="danger"
      fill="outline"
      @click="confirming = true"
    >
      {{ t('data.delete') }}
    </ion-button>
    <div v-else class="confirm" role="alertdialog" :aria-label="t('data.confirmTitle')">
      <p>{{ t('data.confirm') }}</p>
      <ion-button expand="block" color="danger" @click="deleteAll">{{
        t('data.confirmYes')
      }}</ion-button>
      <ion-button expand="block" fill="clear" @click="confirming = false">{{
        t('data.cancel')
      }}</ion-button>
    </div>
  </div>
</template>

<style scoped>
.actions {
  padding-inline: 16px;
  padding-block-end: 24px;
}
.hint {
  font-size: 0.85rem;
  color: var(--ion-color-medium);
}
.sub {
  margin-block: 16px 0;
  font-size: 1rem;
}
.confirm {
  padding: 12px;
  border: 1px solid var(--ion-color-danger);
  border-radius: 12px;
}
</style>
