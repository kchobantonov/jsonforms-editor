<script lang="ts">
  import Maximize from "@lucide/svelte/icons/maximize";
  import Minimize from "@lucide/svelte/icons/minimize";
  import * as Select from "@jsonforms-svelte-shadcn-ui/select/index.js";
  import Languages from "@lucide/svelte/icons/languages";
  import IconAction from "../shared/IconAction.svelte";
  import * as Dialog from "@jsonforms-svelte-shadcn-ui/dialog/index.js";
  import { Button } from "@jsonforms-svelte-shadcn-ui/button/index.js";
  import Input from "@jsonforms-svelte-shadcn-ui/input/input.svelte";
  import Textarea from "@jsonforms-svelte-shadcn-ui/textarea/textarea.svelte";
  import Label from "@jsonforms-svelte-shadcn-ui/label/label.svelte";
  import { getContext } from "svelte";
  import { editorPortalTarget } from "../../portal-context.js";
  import { useEditorI18n } from "../../i18n/context.js";
  import { formLanguages } from "../../i18n/form-languages.js";
  import {
    translationKeys,
    translationValue,
  } from "../../inspector/translations.js";
  import type { EditorSession } from "../../document/history-store.svelte.js";

  let { session }: { session: EditorSession } = $props();
  let open = $state(false);
  let maximized = $state(false);
  let base = $state("");
  let targets = $state<string[]>();

  let locale = $state("");
  let filter = $state("");
  let pendingRemoval = $state("");
  let error = $state("");
  let status = $state("");
  const id = $props.id();
  const i18n = useEditorI18n();
  const target = getContext<() => HTMLElement | undefined>(editorPortalTarget);
  const locales = $derived(formLanguages(session.document.translations));
  const baseLanguage = $derived(locales.includes(base) ? base : locales[0]);
  const availableTargets = $derived(
    locales.filter((language) => language !== baseLanguage),
  );
  const targetLanguages = $derived(
    availableTargets.filter((language) =>
      targets ? targets.includes(language) : language === availableTargets[0],
    ),
  );
  const columns = $derived(
    baseLanguage ? [baseLanguage, ...targetLanguages] : [],
  );

  function changeBase(language: string) {
    const remaining = targetLanguages.filter((item) => item !== language);
    targets =
      remaining.length || !targetLanguages.length ? remaining : [baseLanguage];
    base = language;
  }

  function removeLanguage(language: string) {
    const nextBase =
      language === baseLanguage
        ? (locales.find((item) => item !== language) ?? "")
        : baseLanguage;
    const remaining = targetLanguages.filter(
      (item) => item !== language && item !== nextBase,
    );
    session.removeLanguage(language);
    base = nextBase;
    targets = remaining.length || targets?.length === 0 ? remaining : undefined;
    pendingRemoval = "";
  }

  const keys = $derived(open ? translationKeys(session.document) : []);
  const rows = $derived(
    keys.filter((key) =>
      key.toLowerCase().includes(filter.trim().toLowerCase()),
    ),
  );

  function apply(action: () => void) {
    status = error = "";
    try {
      action();
    } catch (reason) {
      error = i18n.t(
        reason instanceof RangeError
          ? "Enter a valid language code."
          : reason instanceof Error
            ? reason.message
            : String(reason),
      );
    }
  }
</script>

{#snippet localeOptions(options: string[])}
  <Select.Content portalProps={{ to: target?.() }}>
    {#each options as language (language)}
      <Select.Item value={language} label={language}>{language}</Select.Item>
    {/each}
  </Select.Content>
{/snippet}

<IconAction
  label={i18n.t("Manage form languages")}
  disabled={session.locked}
  onclick={() => {
    locale = filter = error = pendingRemoval = status = "";
    open = true;
  }}><Languages size={16} /></IconAction
>
<Dialog.Root bind:open>
  <Dialog.Content
    portalProps={{ to: target?.() }}
    class={`grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden ${
      maximized
        ? "h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-none sm:max-w-none"
        : "max-h-[85dvh] w-[calc(100vw-2rem)] sm:max-w-5xl"
    }`}
    showCloseButton={false}
  >
    <Dialog.Header
      class="grid grid-cols-[minmax(0,1fr)_auto] items-start text-left"
    >
      <div class="space-y-1">
        <Dialog.Title>{i18n.t("Manage form languages")}</Dialog.Title>
        <Dialog.Description
          >{i18n.t(
            "Manage supported languages and edit translations for the whole form.",
          )}</Dialog.Description
        >
      </div>
      <IconAction
        label={i18n.t(maximized ? "Restore dialog size" : "Maximize dialog")}
        onclick={() => (maximized = !maximized)}
      >
        {#if maximized}<Minimize size={16} />{:else}<Maximize size={16} />{/if}
      </IconAction>
    </Dialog.Header>
    <div class="flex min-h-0 min-w-0 flex-col gap-4 overflow-auto">
      <section class="shrink-0 space-y-2" aria-label={i18n.t("Form languages")}>
        <ul class="flex max-h-24 flex-wrap gap-2 overflow-auto">
          {#each locales as language (language)}
            <li>
              <Button
                variant="outline"
                size="sm"
                disabled={session.locked}
                aria-label={`${i18n.t("Remove language")}: ${language}`}
                onclick={() => (pendingRemoval = language)}>{language} ×</Button
              >
            </li>
          {:else}
            <li class="muted">{i18n.t("No form languages yet.")}</li>
          {/each}
        </ul>
        {#if pendingRemoval && locales.includes(pendingRemoval)}
          <div class="flex flex-wrap items-center gap-2">
            <p>
              {i18n.t("Remove this language and all its translations?")}
              <strong>{pendingRemoval}</strong>
            </p>
            <Button
              variant="destructive"
              size="sm"
              disabled={session.locked}
              onclick={() => apply(() => removeLanguage(pendingRemoval))}
              >{i18n.t("Remove language")}</Button
            >
            <Button
              variant="outline"
              size="sm"
              onclick={() => (pendingRemoval = "")}>{i18n.t("Cancel")}</Button
            >
          </div>
        {/if}
        <form
          class="flex flex-wrap items-end gap-2"
          onsubmit={(event) => {
            event.preventDefault();
            apply(() => {
              session.addLanguage(locale);
              locale = "";
            });
          }}
        >
          <div class="editor-dialog-field">
            <Label for={id}>{i18n.t("Language code")}</Label>
            <Input
              {id}
              bind:value={locale}
              placeholder="fr-CA"
              required
              disabled={session.locked}
            />
          </div>
          <Button type="submit" disabled={session.locked}
            >{i18n.t("Add language")}</Button
          >
        </form>
        <Button
          variant="outline"
          disabled={session.locked}
          onclick={() =>
            apply(() => {
              const changed = session.seedTranslations();
              if (changed) {
                const english = locales.find(
                  (language) => language.toLowerCase() === "en",
                );
                if (english && english !== baseLanguage) changeBase(english);
                filter = "";
              }
              status = changed
                ? "Added missing translation keys and English text."
                : "No missing translation keys or English text to add.";
            })}>{i18n.t("Add missing English translations")}</Button
        >
        {#if status}<p role="status" class="muted">{i18n.t(status)}</p>{/if}
        {#if error}<p role="alert" class="text-destructive">{error}</p>{/if}
      </section>
      <section
        class="flex min-h-0 min-w-0 flex-col gap-2"
        aria-label={i18n.t("Translations")}
      >
        {#if columns.length && keys.length}
          <div class="flex flex-wrap items-end gap-2">
            <div class="editor-dialog-field min-w-0 max-w-full">
              <Label for={id + "-base"}>{i18n.t("Base language")}</Label>
              <Select.Root
                type="single"
                value={baseLanguage}
                onValueChange={changeBase}
              >
                <Select.Trigger
                  id={id + "-base"}
                  aria-label={i18n.t("Base language")}
                >
                  <span class="truncate">{baseLanguage}</span>
                </Select.Trigger>
                {@render localeOptions(locales)}
              </Select.Root>
            </div>
            {#if availableTargets.length}
              <div class="editor-dialog-field min-w-0 max-w-full">
                <Label for={id + "-targets"}>{i18n.t("Target languages")}</Label
                >
                <Select.Root
                  type="multiple"
                  value={targetLanguages}
                  onValueChange={(values) => (targets = values)}
                >
                  <Select.Trigger
                    id={id + "-targets"}
                    aria-label={i18n.t("Target languages")}
                    class="w-48 max-w-full"
                  >
                    <span class="truncate"
                      >{targetLanguages.join(", ") || i18n.t("None")}</span
                    >
                  </Select.Trigger>
                  {@render localeOptions(availableTargets)}
                </Select.Root>
              </div>
            {/if}
          </div>
          <Input
            aria-label={i18n.t("Filter translation keys")}
            placeholder={i18n.t("Filter translation keys")}
            bind:value={filter}
          />
          <div
            class="min-h-32 min-w-0 overflow-auto rounded-md border"
            role="region"
            aria-label={i18n.t("Translation table")}
          >
            <table
              class="w-full border-collapse text-left"
              aria-label={i18n.t("Translations")}
            >
              <thead class="sticky top-0 z-10 bg-muted">
                <tr>
                  <th scope="col" class="p-2">{i18n.t("Translation key")}</th>
                  {#each columns as language (language)}<th
                      scope="col"
                      class="p-2">{language}</th
                    >{/each}
                </tr>
              </thead>
              <tbody>
                {#each rows as key (key)}
                  <tr class="border-t">
                    <th
                      scope="row"
                      class="min-w-32 p-2 font-medium wrap-anywhere">{key}</th
                    >
                    {#each columns as language (language)}
                      {@const value = translationValue(
                        session.document,
                        language,
                        key,
                      )}
                      <td class="min-w-40 p-2">
                        <Textarea
                          aria-label={`${key} · ${language}`}
                          lang={language}
                          rows={2}
                          class="min-h-12 resize-y"
                          value={typeof value === "string" ? value : ""}
                          disabled={session.locked ||
                            (value !== undefined && typeof value !== "string")}
                          onchange={(event) => {
                            const input = event.currentTarget;
                            apply(() =>
                              session.setTranslation(
                                language,
                                key,
                                input.value,
                              ),
                            );
                            if (error)
                              input.value =
                                typeof value === "string" ? value : "";
                          }}
                        />
                      </td>
                    {/each}
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
          {#if !rows.length}<p class="muted">
              {i18n.t("No translation keys match.")}
            </p>{/if}
        {:else}
          <p class="muted">
            {i18n.t(
              "Add a language and assign translation keys to form elements to start translating.",
            )}
          </p>
        {/if}
      </section>
    </div>
    <Dialog.Footer>
      <Button variant="outline" onclick={() => (open = false)}
        >{i18n.t("Close")}</Button
      >
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
