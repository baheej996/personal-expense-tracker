import { redirect } from "next/navigation";

// Old URL: the section is now called "Debts".
export default function LoansRedirect() {
  redirect("/debts");
}
