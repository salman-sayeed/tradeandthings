import { PackageSearch } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { CartButton } from "../CartButton";
import { SearchForm } from "../SearchForm";
import { AccountMenu } from "./AccountMenu";
import { ActionButton } from "./ActionButton";
import { MoreMenu } from "./MoreMenu";

/** Desktop row 1: logo, wide search, Track Order / Cart / Account / More (NAVBAR.md section 3). */
export function MainBar() {
  return (
    <div className="container-page flex h-[72px] items-center gap-6">
      <Logo size="header" followsNavbar priority />
      <SearchForm className="mx-auto w-full max-w-[560px] flex-1" />
      <div className="flex items-center gap-4">
        <ActionButton href="/track-order" label="Track Order" icon={<PackageSearch aria-hidden size={22} strokeWidth={1.75} />} />
        <CartButton showLabel />
        <AccountMenu />
        <MoreMenu />
      </div>
    </div>
  );
}
