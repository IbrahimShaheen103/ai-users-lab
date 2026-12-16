import { Suspense } from "react";
import { CompanyListLink, CompanyListLinkWithQuery } from "../company-list-link";

export default function CompanyLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<CompanyListLink />}>
        <CompanyListLinkWithQuery />
      </Suspense>
      {children}
    </>
  );
}
