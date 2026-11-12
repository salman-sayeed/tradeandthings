type Props = { tone: "error" | "success"; children: React.ReactNode };

/** General message at the top of the card (AUTH.md section 3). */
export function FormAlert({ tone, children }: Props) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={
        tone === "error"
          ? "rounded-sm bg-danger-subtle px-3 py-2 text-sm text-danger"
          : "rounded-sm bg-success-subtle px-3 py-2 text-sm text-success"
      }
    >
      {children}
    </p>
  );
}
