// Admin styling shared by every admin screen (tokens only, DESIGN-TOKENS.md; ADMIN-UI.md section 1).
// Controls are 40 px tall (44 px tap area on phones), radius md.

const control = "inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors duration-[var(--duration-fast)] disabled:cursor-not-allowed disabled:opacity-50 max-sm:min-h-11";

export const inputClass = "min-h-10 w-full rounded-md border border-border bg-bg px-3 py-2 text-base disabled:bg-bg-subtle aria-invalid:border-danger";
export const labelClass = "flex flex-col gap-1 text-sm font-medium";
export const helpClass = "text-xs font-normal text-text-muted";

export const primaryButtonClass = `${control} bg-accent font-semibold text-on-accent hover:bg-primary`;
export const buttonClass = `${control} border border-border bg-bg hover:bg-bg-subtle`;
export const dangerButtonClass = `${control} border border-danger bg-bg text-danger hover:bg-danger-subtle`;
export const dangerSolidButtonClass = `${control} bg-danger font-semibold text-on-price hover:opacity-90`;
export const ghostButtonClass = `${control} px-3 hover:bg-bg-subtle`;
export const smallButtonClass = "inline-flex min-h-8 items-center gap-1.5 rounded-md border border-border bg-bg px-2.5 text-sm hover:bg-bg-subtle disabled:opacity-50 max-sm:min-h-10";
/** A square icon-only button; give it an aria-label. */
export const iconButtonClass = "inline-flex size-10 shrink-0 items-center justify-center rounded-md text-text hover:bg-bg-subtle disabled:cursor-not-allowed disabled:opacity-40 max-sm:size-11";

/** One row in a dropdown menu (MenuButton, MoreMenu). */
export const menuItemClass = "flex min-h-10 items-center gap-3 px-4 text-left text-sm hover:bg-bg-subtle";

/** A white card on the grey page. */
export const cardClass = "rounded-md border border-border bg-bg";
