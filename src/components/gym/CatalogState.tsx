import { Link, useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Page } from "./format";
import { T } from "@/lib/i18n";

export function CatalogError() {
  const router = useRouter();
  return <Page title={T("This page couldn’t load")}><Button onClick={() => void router.invalidate()}>{T("Try again")}</Button></Page>;
}
export function CatalogNotFound() {
  return <Page title={T("Page not found")}><Button asChild variant="outline"><Link to="/">{T("Back to Home")}</Link></Button></Page>;
}