import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import UpdateProfileForm from '@/components/UpdateProfileForm'
import FormWrapper from '@/components/ui/FormWrapper'
import NotificationToggle from '@/components/NotificationToggle'
import { AppearanceSettings, DangerZone } from '@/components/ProfileSections'
export default async function ProfilePage() {
  const supabase = await createClient()
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    redirect('/about')
  }

  const { data: profileData, error: profileError } = await supabase
    .from('profiles')
    .select('full_name, birthdate')
    .eq('id', user.id)
    .single()

  if (profileError) {
    return (
      <FormWrapper title="Your profile">
        <p role="alert" className="bd-notice bd-notice-error text-center">
          Error loading profile data.
        </p>
      </FormWrapper>
    )
  }

  return (
    <FormWrapper
      title="Your profile"
      description="Edit your details and choose how BirthDiary looks and reminds you."
    >
      <UpdateProfileForm
        initialName={profileData?.full_name || ''}
        initialBirthdate={profileData?.birthdate || ''}
      />
      <NotificationToggle />
      <AppearanceSettings />
      <DangerZone />
    </FormWrapper>
  )
}
