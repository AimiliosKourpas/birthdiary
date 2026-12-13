'use client';

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import FormWrapper from "@/components/ui/FormWrapper";

const LogoutPage = () => {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => router.push("/"), 2000);
    return () => clearTimeout(timer); 
  }, [router]);

  return (
    <FormWrapper showConfetti={false}>
      <div role="status" className="bd-card p-8 text-center">
        <div aria-hidden="true" className="mb-3 text-5xl">👋</div>
        <h1 className="text-2xl font-extrabold tracking-tight text-fg">Logged Out</h1>
        <p className="mt-2 text-base text-body">
          You have logged out... redirecting in a sec.
        </p>
      </div>
    </FormWrapper>
  );
};

export default LogoutPage;
