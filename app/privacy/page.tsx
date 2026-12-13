export default function PrivacyPage() {
  return (
    <main className="bd-page">
      <article className="bd-card relative z-10 mx-auto max-w-2xl p-6 sm:p-10">
        <p className="bd-eyebrow mb-4">Privacy</p>

        <h1 className="text-3xl font-extrabold tracking-tight text-fg">Privacy Policy</h1>

        <div className="mt-6 space-y-4 text-base leading-7 text-body">
          <p>
            We respect your privacy. This website uses cookies only to improve your experience. We do not use cookies for
            tracking or advertising.
          </p>
          <p>
            If you choose to accept cookies, we may load analytics to understand how the site is used. You can decline cookies
            and continue using the site without tracking.
          </p>
          <p>
            For more information, contact us at{' '}
            <a href="mailto:aimiliosk2002@gmail.com" className="bd-link break-words">
              aimiliosk2002@gmail.com
            </a>
            .
          </p>
        </div>
      </article>
    </main>
  );
}
