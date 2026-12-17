import { redirect } from "next/navigation";

// Public self-signup has been removed — stores are created by the admin only.
// Any old link to /signup sends visitors to the marketing contact section.
export default function SignupRedirect() {
  redirect("/#contact");
}
