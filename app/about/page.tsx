import { createClient } from '@/utils/supabase/server';
import ClientOnly from '@/components/ClientOnly';
import CookieConsentBanner from '@/components/CookieConsentBanner';
import AuthButtons from '@/components/AuthButtons';
import ConfettiBackground from '@/components/ui/ConfettiBackground';

export default async function AboutPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  const isLoggedIn = !!user && !userError;
  const showConfirmEmailNotice = (await searchParams).confirmEmail === '1';

  return (
    <>
      <ClientOnly>
        <CookieConsentBanner />
      </ClientOnly>

      <main className="bd-page">
        <ConfettiBackground />

        <div aria-hidden="true" className="absolute left-6 top-8 hidden text-4xl md:block">🎈</div>
        <div aria-hidden="true" className="absolute right-8 top-10 hidden text-4xl md:block">🎉</div>

        <section className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center pt-6 text-center sm:pt-12">
          <div aria-hidden="true" className="mb-5 text-6xl sm:text-7xl">🎂</div>

          <div className="bd-eyebrow mb-6 px-4 py-1.5">✨ Birthday Magic Starts Here</div>

          <h1 className="max-w-4xl text-4xl font-extrabold leading-[1.1] tracking-tight text-fg sm:text-6xl">
            Never Forget
            <br />
            <span className="bd-gradient-text">A Birthday Again</span> 🎉
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-body">
            Birthdays are tiny celebrations of the people we love.
            <br />
            Keep them all in one happy place. 🎈
          </p>

          {showConfirmEmailNotice && (
            <div role="status" className="bd-notice bd-notice-success mx-auto mt-8 max-w-xl px-6 py-4 text-center">
              <p className="font-bold">
                🎉 Account created! Check your email and click the confirmation link to activate it.
              </p>
              <p className="mt-1 font-medium">
                Once confirmed, come back here and sign in.
              </p>
            </div>
          )}

          <div className="mt-9 w-full">
            <AuthButtons isLoggedIn={isLoggedIn} />
          </div>

          <div className="mt-14 grid w-full gap-4 text-left sm:grid-cols-3 sm:gap-5">
            {[
              {
                emoji: '🎂',
                title: 'Save Birthdays',
                text: 'Add your favourite people and keep every special date close.',
              },
              {
                emoji: '🎁',
                title: 'Never Miss One',
                text: 'Get an email reminder on the day, so no birthday sneaks past you.',
              },
              {
                emoji: '💖',
                title: 'Make People Smile',
                text: 'Remember the little moments that make people feel loved.',
              },
            ].map((feature) => (
              <div key={feature.title} className="bd-card p-6">
                <div
                  aria-hidden="true"
                  className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-soft text-2xl"
                >
                  {feature.emoji}
                </div>
                <h2 className="text-lg font-bold text-fg">{feature.title}</h2>
                <p className="mt-2 text-sm leading-6 text-body">{feature.text}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
