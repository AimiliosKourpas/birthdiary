import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Row,
  Section,
  Text,
} from '@react-email/components';
import type { CSSProperties, ReactNode } from 'react';

/**
 * Shared look for every BirthDiary email.
 *
 * Email clients are far stricter than browsers, so this file sticks to
 * what works everywhere:
 *  - layout is tables (Container/Section/Row/Column render tables);
 *  - every colour is an inline style, so clients that strip <style>
 *    blocks (some Gmail contexts) still get the full light design;
 *  - gradients always sit on top of a solid background colour, which is
 *    what Outlook on Windows shows instead;
 *  - no web fonts, no images, no box-shadow or fit-content dependencies.
 * The <style> block only adds things that are safe to lose: dark-mode
 * colours and tighter spacing on small screens.
 */

// Set NEXT_PUBLIC_APP_URL once the app has its own domain, so links match the sender.
export const APP_URL = (
  process.env.NEXT_PUBLIC_APP_URL || 'https://yourbirthdiary.vercel.app'
).replace(/\/$/, '');
export const PROFILE_URL = `${APP_URL}/profile`;

export const colors = {
  page: '#f5f1fe',
  card: '#ffffff',
  border: '#e6dcfa',
  heading: '#1f1535',
  text: '#4a4360',
  muted: '#6f6887',
  purple: '#7c3aed',
  purpleDeep: '#6d28d9',
  purpleSoft: '#f3edff',
  pink: '#db2777',
  white: '#ffffff',
};

const dark = {
  page: '#130e1f',
  card: '#1e1731',
  border: '#372b55',
  heading: '#f4f0fd',
  text: '#cbc4de',
  muted: '#9d94b8',
  purple: '#b79cff',
  purpleSoft: '#2a2045',
  pink: '#f58cc0',
};

const fontFamily =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

// Inline styles beat class selectors, so every dark rule needs
// !important. `[data-ogsc]` repeats the rules for Outlook.com and the
// Outlook mobile apps, which do not use the media query.
const darkRules: Record<string, string> = {
  '.bd-body': `background-color: ${dark.page} !important;`,
  '.bd-card': `background-color: ${dark.card} !important; border-color: ${dark.border} !important;`,
  '.bd-heading': `color: ${dark.heading} !important;`,
  '.bd-text': `color: ${dark.text} !important;`,
  '.bd-muted': `color: ${dark.muted} !important;`,
  '.bd-accent': `color: ${dark.purple} !important;`,
  '.bd-pink': `color: ${dark.pink} !important;`,
  '.bd-soft': `background-color: ${dark.purpleSoft} !important; border-color: ${dark.border} !important;`,
  '.bd-pill': `background-color: ${dark.purpleSoft} !important; color: ${dark.purple} !important;`,
  '.bd-hr': `border-color: ${dark.border} !important;`,
};

const responsiveStyles = `
  @media (prefers-color-scheme: dark) {
${Object.entries(darkRules)
  .map(([selector, rule]) => `    ${selector} { ${rule} }`)
  .join('\n')}
  }
${Object.entries(darkRules)
  .map(([selector, rule]) => `  [data-ogsc] ${selector} { ${rule} }`)
  .join('\n')}
  @media only screen and (max-width: 600px) {
    .bd-outer { padding: 20px 12px 28px !important; }
    .bd-pad { padding: 28px 20px !important; }
    .bd-hero { padding: 32px 20px !important; }
    .bd-title { font-size: 24px !important; line-height: 32px !important; }
    .bd-button { display: block !important; }
  }
`;

// ---------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------

type EmailLayoutProps = {
  /** The grey preview line shown next to the subject in the inbox. */
  preview: string;
  /** Optional full-width band at the top of the card (announcements). */
  hero?: ReactNode;
  /** Small print explaining why the person received this email. */
  footerNote?: ReactNode;
  /** Personal link that turns birthday emails off without signing in. */
  unsubscribeUrl?: string;
  children: ReactNode;
};

export function EmailLayout({ preview, hero, footerNote, unsubscribeUrl, children }: EmailLayoutProps) {
  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content="light dark" />
        <meta name="supported-color-schemes" content="light dark" />
        <style>{responsiveStyles}</style>
      </Head>
      <Body style={body} className="bd-body">
        {/* The inbox preview line. React Email's <Preview> pads it with about
            a thousand invisible characters, which looks like hidden text to
            spam filters and is half the size of the email. */}
        <div style={previewLine} data-skip-in-text={true}>
          {preview}
        </div>
        <Container style={outer} className="bd-outer">
          <Text style={wordmark} className="bd-accent">
            🎈 BirthDiary
          </Text>

          <Section style={card} className="bd-card">
            {hero}
            <Section style={cardPadding} className="bd-pad">
              {children}
            </Section>
          </Section>

          <Section style={footer}>
            {footerNote && (
              <Text style={footerText} className="bd-muted">
                {footerNote}
              </Text>
            )}
            <Text style={footerText} className="bd-muted">
              <Link href={APP_URL} style={footerLink} className="bd-muted">
                Open BirthDiary
              </Link>
              {unsubscribeUrl && (
                <>
                  {'  ·  '}
                  <Link href={unsubscribeUrl} style={footerLink} className="bd-muted">
                    Unsubscribe
                  </Link>
                </>
              )}
              {'  ·  '}© {new Date().getFullYear()} BirthDiary. All rights reserved.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

// ---------------------------------------------------------------------
// Building blocks
// ---------------------------------------------------------------------

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <Text style={eyebrowWrap}>
      <span style={eyebrowPill} className="bd-pill">
        {children}
      </span>
    </Text>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return (
    <Heading as="h1" style={title} className="bd-heading bd-title">
      {children}
    </Heading>
  );
}

export function Lead({ children }: { children: ReactNode }) {
  return (
    <Text style={lead} className="bd-text">
      {children}
    </Text>
  );
}

export function Paragraph({ children }: { children: ReactNode }) {
  return (
    <Text style={paragraph} className="bd-text">
      {children}
    </Text>
  );
}

export function PrimaryButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Section style={buttonWrap}>
      <Button href={href} style={primaryButton} className="bd-button">
        {children}
      </Button>
    </Section>
  );
}

export function SignOff({ children }: { children: ReactNode }) {
  return (
    <>
      <Hr style={hr} className="bd-hr" />
      <Text style={signOff} className="bd-accent">
        {children}
      </Text>
    </>
  );
}

/** Purple band used at the top of announcement emails. */
export function HeroBand({
  title: heroTitle,
  subtitle,
  buttonLabel,
  buttonHref,
}: {
  title: string;
  subtitle: ReactNode;
  buttonLabel: string;
  buttonHref: string;
}) {
  return (
    <Section style={heroBand} className="bd-hero">
      <Heading as="h1" style={heroTitleStyle} className="bd-title">
        {heroTitle}
      </Heading>
      <Text style={heroSubtitle}>{subtitle}</Text>
      <Button href={buttonHref} style={heroButton} className="bd-button">
        {buttonLabel}
      </Button>
    </Section>
  );
}

/**
 * A full-width picture at the top of the card. `still` is shown to people
 * who ask their device for less motion (Apple Mail honours this), and the
 * alt text stands in, on purple, wherever pictures are blocked.
 */
export function HeroImage({ src, still, alt }: { src: string; still: string; alt: string }) {
  return (
    <Section style={heroImageWrap}>
      <picture>
        <source media="(prefers-reduced-motion: reduce)" srcSet={still} />
        <Img src={src} alt={alt} width="566" style={heroImage} />
      </picture>
    </Section>
  );
}

/** One row in a "what's new" list: an emoji, a title and a sentence. */
export function Feature({
  icon,
  title: featureTitle,
  children,
}: {
  icon: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <Section style={softPanel} className="bd-soft">
      <Row>
        <Column style={featureIconCell}>
          <Text style={featureIcon}>{icon}</Text>
        </Column>
        <Column style={featureBodyCell}>
          <Text style={featureTitleStyle} className="bd-heading">
            {featureTitle}
          </Text>
          <Text style={featureText} className="bd-text">
            {children}
          </Text>
        </Column>
      </Row>
    </Section>
  );
}

// ---------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------

const previewLine: CSSProperties = {
  display: 'none',
  overflow: 'hidden',
  lineHeight: '1px',
  opacity: 0,
  maxHeight: 0,
  maxWidth: 0,
};

const body: CSSProperties = {
  margin: 0,
  padding: 0,
  backgroundColor: colors.page,
  fontFamily,
};

const outer: CSSProperties = {
  margin: '0 auto',
  width: '100%',
  maxWidth: '600px',
  padding: '32px 16px 40px',
};

const wordmark: CSSProperties = {
  margin: '0 0 20px',
  color: colors.purple,
  fontSize: '20px',
  lineHeight: '28px',
  fontWeight: 800,
  letterSpacing: '-0.2px',
  textAlign: 'center',
};

const card: CSSProperties = {
  backgroundColor: colors.card,
  border: `1px solid ${colors.border}`,
  borderRadius: '20px',
  overflow: 'hidden',
};

const cardPadding: CSSProperties = {
  padding: '36px 36px 32px',
};

const eyebrowWrap: CSSProperties = {
  margin: '0 0 16px',
  textAlign: 'center',
  fontSize: '12px',
  lineHeight: '28px',
};

const eyebrowPill: CSSProperties = {
  display: 'inline-block',
  backgroundColor: colors.purpleSoft,
  color: colors.purpleDeep,
  borderRadius: '999px',
  padding: '0 14px',
  fontSize: '12px',
  lineHeight: '28px',
  fontWeight: 700,
  letterSpacing: '0.6px',
  textTransform: 'uppercase',
};

const title: CSSProperties = {
  margin: 0,
  color: colors.heading,
  fontSize: '28px',
  lineHeight: '36px',
  fontWeight: 800,
  letterSpacing: '-0.4px',
  textAlign: 'center',
};

const lead: CSSProperties = {
  margin: '14px 0 0',
  color: colors.text,
  fontSize: '16px',
  lineHeight: '26px',
  textAlign: 'center',
};

const paragraph: CSSProperties = {
  margin: '16px 0 0',
  color: colors.text,
  fontSize: '16px',
  lineHeight: '26px',
  textAlign: 'center',
};

const buttonWrap: CSSProperties = {
  margin: '28px 0 0',
  textAlign: 'center',
};

const primaryButton: CSSProperties = {
  backgroundColor: colors.purple,
  color: colors.white,
  borderRadius: '12px',
  padding: '14px 28px',
  fontSize: '16px',
  lineHeight: '20px',
  fontWeight: 700,
  textDecoration: 'none',
  textAlign: 'center',
};

const hr: CSSProperties = {
  borderColor: colors.border,
  margin: '32px 0 20px',
};

const signOff: CSSProperties = {
  margin: 0,
  color: colors.purple,
  fontSize: '15px',
  lineHeight: '24px',
  fontWeight: 700,
  textAlign: 'center',
};

const heroBand: CSSProperties = {
  backgroundColor: colors.purple,
  backgroundImage: 'linear-gradient(135deg, #7c3aed 0%, #9333ea 55%, #c026d3 100%)',
  padding: '44px 36px',
  textAlign: 'center',
};

const heroImageWrap: CSSProperties = {
  backgroundColor: colors.purple,
  lineHeight: 0,
};

const heroImage: CSSProperties = {
  display: 'block',
  width: '100%',
  maxWidth: '100%',
  height: 'auto',
  border: 0,
  color: colors.white,
  fontSize: '20px',
  lineHeight: '30px',
  fontWeight: 700,
  textAlign: 'center',
};

const heroTitleStyle: CSSProperties = {
  margin: 0,
  color: colors.white,
  fontSize: '30px',
  lineHeight: '38px',
  fontWeight: 800,
  letterSpacing: '-0.4px',
  textAlign: 'center',
};

const heroSubtitle: CSSProperties = {
  margin: '14px 0 26px',
  color: '#f3e8ff',
  fontSize: '16px',
  lineHeight: '26px',
  textAlign: 'center',
};

const heroButton: CSSProperties = {
  backgroundColor: colors.white,
  color: colors.purpleDeep,
  borderRadius: '12px',
  padding: '14px 28px',
  fontSize: '16px',
  lineHeight: '20px',
  fontWeight: 700,
  textDecoration: 'none',
  textAlign: 'center',
};

export const softPanel: CSSProperties = {
  backgroundColor: colors.purpleSoft,
  border: `1px solid ${colors.border}`,
  borderRadius: '14px',
  padding: '16px 18px',
  margin: '0 0 12px',
};

const featureIconCell: CSSProperties = {
  width: '44px',
  verticalAlign: 'top',
};

const featureBodyCell: CSSProperties = {
  verticalAlign: 'top',
};

const featureIcon: CSSProperties = {
  margin: 0,
  fontSize: '24px',
  lineHeight: '28px',
};

const featureTitleStyle: CSSProperties = {
  margin: 0,
  color: colors.heading,
  fontSize: '16px',
  lineHeight: '24px',
  fontWeight: 700,
};

const featureText: CSSProperties = {
  margin: '2px 0 0',
  color: colors.text,
  fontSize: '15px',
  lineHeight: '23px',
};

const footer: CSSProperties = {
  padding: '20px 12px 0',
};

const footerText: CSSProperties = {
  margin: '0 0 8px',
  color: colors.muted,
  fontSize: '13px',
  lineHeight: '20px',
  textAlign: 'center',
};

export const footerLink: CSSProperties = {
  color: colors.muted,
  textDecoration: 'underline',
};
