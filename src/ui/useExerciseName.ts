import { useI18n } from 'vue-i18n';
/** What has a name in both languages (an exercise of the catalog). */
interface Named {
  readonly name: string;
  readonly nameEn: string;
}
import { useSession } from '@/ui/session/useSession';

/** Names of the exercises, in the user's language. */
export function useExerciseName() {
  const { locale } = useI18n();
  const session = useSession();
  const nameIn = (e: Named) => (locale.value.startsWith('fr') ? e.name : e.nameEn);
  /** Name of one of the user's exercises; its id when unknown. */
  const nameOf = (id: string) => {
    const e = session.entryOf(id)?.exercise;
    return e ? nameIn(e) : id;
  };
  return { nameIn, nameOf };
}
