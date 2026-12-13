import ConfettiBackground from "./ConfettiBackground";

/**
 * Page shell for the form screens (login, sign up, add birthday, profile):
 * the themed page background, an optional heading, and a narrow centred
 * column. The cards themselves are passed in as children.
 */
export default function FormWrapper({
  children,
  title,
  description,
  showConfetti = false,
}: {
  children: React.ReactNode;
  title?: string;
  description?: string;
  showConfetti?: boolean;
}) {
  return (
    <main className="bd-page">
      {showConfetti && <ConfettiBackground />}

      <div className="relative z-10 mx-auto w-full max-w-md">
        {(title || description) && (
          <header className="mb-6 text-center">
            {title && (
              <h1 className="text-3xl font-extrabold tracking-tight text-fg">{title}</h1>
            )}
            {description && <p className="mt-2 text-base text-body">{description}</p>}
          </header>
        )}

        <div className="space-y-5">{children}</div>
      </div>
    </main>
  );
}
