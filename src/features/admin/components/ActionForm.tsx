"use client";

import { useRouter } from "next/navigation";
import { Fragment, useRef, useState } from "react";
import { ConfirmDialog, type ConfirmOptions } from "./ConfirmDialog";
import { FormMessage } from "./FormMessage";
import { SaveBar } from "./SaveBar";
import { useToast } from "./Toaster";
import { useUnsavedForm } from "./UnsavedChanges";
import { useActionForm, type FormResult } from "./useActionForm";

type Props = {
  action: (prev: FormResult, formData: FormData) => Promise<FormResult>;
  /** Clear the fields after a successful save (forms that add a new row). */
  resetOnSave?: boolean;
  /** Ask before submitting (deletes, risky moves). A string is the dialog's title. */
  confirm?: string | ConfirmOptions;
  /** An edit form: sticky Save bar and the unsaved-changes warning (ADMIN-UI.md 3.6). */
  saveBar?: { label?: string; summary?: React.ReactNode };
  /** Go here after a successful save (close a side panel). */
  afterSave?: string;
  className?: string;
  children: React.ReactNode;
};

/**
 * An admin form around a server action: keeps what was typed when the save fails, shows the
 * error next to the form and the success as a toast, and (resetOnSave) starts fresh after a
 * save. Its fields can be plain server-rendered inputs; client fields inside are reset too.
 */
export function ActionForm({ action, resetOnSave = false, confirm, saveBar, afterSave, className = "flex flex-col gap-3", children }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [generation, setGeneration] = useState(0);
  const [asking, setAsking] = useState(false);
  const pendingSubmit = useRef<HTMLFormElement | null>(null);
  const submitter = useRef<HTMLElement | null>(null);
  const confirmed = useRef(false);

  const { state, pending, formRef, onSubmit } = useActionForm(action, { error: null }, {
    reset: false,
    onSaved: (result) => {
      markClean();
      if (result.done && toast) toast({ text: result.done });
      if (resetOnSave) setGeneration((g) => g + 1);
      if (afterSave) router.replace(afterSave, { scroll: false });
    },
  });
  const { dirty, markClean } = useUnsavedForm(formRef, !!saveBar);
  const options: ConfirmOptions | null = typeof confirm === "string" ? { title: confirm, tone: "danger" } : (confirm ?? null);

  return (
    <form
      ref={formRef}
      onSubmit={(event) => {
        if (options && !confirmed.current) {
          event.preventDefault();
          pendingSubmit.current = event.currentTarget;
          submitter.current = (event.nativeEvent as SubmitEvent).submitter;
          setAsking(true);
          return;
        }
        confirmed.current = false;
        onSubmit(event);
      }}
      className={className}
    >
      <fieldset disabled={pending} className="contents">
        <Fragment key={generation}>{children}</Fragment>
      </fieldset>
      <FormMessage state={state} hideDone={!!toast} />
      {saveBar ? (
        <SaveBar dirty={dirty} pending={pending} saveLabel={saveBar.label} summary={saveBar.summary}
          onDiscard={() => { formRef.current?.reset(); setGeneration((g) => g + 1); markClean(); }} />
      ) : null}
      {options ? (
        <ConfirmDialog
          {...options}
          open={asking}
          onCancel={() => setAsking(false)}
          onConfirm={() => {
            setAsking(false);
            confirmed.current = true;
            pendingSubmit.current?.requestSubmit(submitter.current as HTMLButtonElement | null);
          }}
        />
      ) : null}
    </form>
  );
}
