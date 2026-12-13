import Link from "next/link";
import FormWrapper from "@/components/ui/FormWrapper";

export default function ErrorPage() {
  return (
    <FormWrapper>
      <div className="bd-card p-8 text-center">
        <div aria-hidden="true" className="mb-3 text-5xl">🎈</div>
        <h1 className="text-2xl font-extrabold tracking-tight text-fg">
          Oops! Something went wrong
        </h1>
        <p className="mt-3 text-base leading-7 text-body">
          We couldn&apos;t verify your login. The link may have expired or is invalid.
        </p>
        <Link href="/login" className="bd-btn bd-btn-primary mt-6 px-6">
          Back to Login
        </Link>
      </div>
    </FormWrapper>
  );
}
