"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/utils/supabase/server";
import { adminSupabase } from "@/utils/supabase/adminClient";
import { normalizeBirthday } from "@/lib/birthdays";

export async function login(formData: FormData) {
  const supabase = await createClient();  // <== await here!

  const data = {
    email: formData.get("email") as string,
    password: formData.get("password") as string,
  };

  const { error } = await supabase.auth.signInWithPassword(data);

  if (error) {
    return { error: error.message }; 
  }
      
  revalidatePath("/", "layout");
  redirect("/");
}

export async function signup(formData: FormData) {
  const supabase = await createClient();  // <== await here!

  const full_name = formData.get("full_name") as string;
  const birthdate = normalizeBirthday(formData.get("birthdate"));

  if (!birthdate) {
    return { error: "Please enter a real date of birth that isn’t in the future." };
  }

  const data = {
    email: formData.get("email") as string,
    password: formData.get("password") as string,
    options: {
      data: {
        full_name,
        email: formData.get("email") as string,
        birthdate,
      },
    },
  };

  const { error, data: signUpData } = await supabase.auth.signUp(data);

  if (error || !signUpData.user) {
    return { error: error?.message ?? "Something went wrong. Please try again." };
  }

  // A database trigger has already created the profile row. This only fills
  // in a birth date it may have left out. It never inserts: for an address
  // that is already registered, signUp() returns a made-up user id.
  const { error: profileError } = await adminSupabase
    .from("profiles")
    .update({ full_name, birthdate })
    .eq("id", signUpData.user.id)
    .is("birthdate", null);

  if (profileError) {
    console.error("Failed to complete new profile:", profileError.message);
  }

  revalidatePath("/", "layout");

  // signUp() only returns a session when email confirmation is not
  // required. When it is required, there's no session yet, so redirect
  // to the public landing page with a flag instead of "/" (which would
  // just silently bounce back here anyway) so the user learns they need
  // to confirm their email before they can log in.
  if (!signUpData.session) {
    redirect("/about?confirmEmail=1");
  }

  redirect("/");
}

export async function signout() {
  const supabase = await createClient();  // <== await here!
  const { error } = await supabase.auth.signOut();
  if (error) {
    console.log(error);
    redirect("/error");
  }

  redirect("/logout");
}

export async function signInWithGoogle() {
  const supabase = await createClient();  // <== await here!
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      queryParams: {
        access_type: "offline",
        prompt: "consent",
      },
    },
  });

  if (error) {
    console.log(error);
    redirect("/error");
  }

  redirect(data.url);
}
