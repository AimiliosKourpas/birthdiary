import Link from "next/link";
import FormWrapper from "@/components/ui/FormWrapper";

export default function NotFound() {
  return (
    <FormWrapper>
      <div className="bd-card p-8 text-center">
        <div aria-hidden="true" className="mb-3 text-5xl">🔎</div>
        <h1 className="text-2xl font-extrabold tracking-tight text-fg">
          We can&apos;t find that page
        </h1>
        <p className="mt-3 text-base leading-7 text-body">
          The link may be old, or the address may have a typo.
        </p>
        <Link href="/" className="bd-btn bd-btn-primary mt-6 px-6">
          Back to BirthDiary
        </Link>
      </div>
    </FormWrapper>
  );
}
