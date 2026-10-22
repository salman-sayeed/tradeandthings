import { cardClass } from "./classes";

type Props = { title: string; help?: React.ReactNode; id?: string; children: React.ReactNode };

/** A titled white card inside an edit page or a settings tab (ADMIN-UI.md 3.6). */
export function FormSection({ title, help, id, children }: Props) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-title` : undefined} className={`${cardClass} flex flex-col gap-4 p-4 md:p-5`}>
      <div className="flex flex-col gap-1">
        <h2 id={id ? `${id}-title` : undefined} className="text-base font-semibold">{title}</h2>
        {help ? <p className="text-sm text-text-muted">{help}</p> : null}
      </div>
      {children}
    </section>
  );
}
