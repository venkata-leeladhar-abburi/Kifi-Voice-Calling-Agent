"use client";

import { useTransition } from "react";
import Link from "next/link";
import { ChevronDown, Grip, KeyRound, LogOut } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useStaff } from "@/components/staff-provider";
import { ROLE_LABEL, initials } from "@/lib/format";

export function UserMenu({ variant = "default" }: { variant?: "default" | "pill" }) {
  const staff = useStaff();
  const [pending, startTransition] = useTransition();

  return (
    <DropdownMenu>
      {variant === "pill" ? (
        <DropdownMenuTrigger
          className="flex h-11 items-center gap-2.5 rounded-[12px] bg-[var(--forest)] px-3.5 text-sm text-white outline-none transition-colors hover:bg-[#1b3113] focus-visible:ring-3 focus-visible:ring-ring/50"
          aria-label={`Account menu, ${staff.fullName}`}
        >
          <Grip className="size-4 text-white/85" aria-hidden />
          <span className="hidden max-w-40 truncate sm:block">{staff.fullName}</span>
        </DropdownMenuTrigger>
      ) : (
        <DropdownMenuTrigger
          className="flex h-10 items-center gap-2 rounded-lg px-1.5 outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/40 sm:pr-2.5"
          aria-label="Account menu"
        >
          <Avatar className="size-8">
            <AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">{initials(staff.fullName)}</AvatarFallback>
          </Avatar>
          <span className="hidden text-left leading-tight sm:block">
            <span className="block max-w-36 truncate text-sm font-medium">{staff.fullName}</span>
            <span className="block text-xs text-muted-foreground">{ROLE_LABEL[staff.role]}</span>
          </span>
          <ChevronDown className="hidden size-4 text-muted-foreground sm:block" />
        </DropdownMenuTrigger>
      )}
      <DropdownMenuContent align={variant === "pill" ? "start" : "end"} className="w-60">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-sm font-medium">{staff.fullName}</p>
          <p className="truncate text-xs text-muted-foreground">{staff.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/account/password">
            <KeyRound /> Change password
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={pending}
          onSelect={(e) => {
            e.preventDefault();
            startTransition(() => signOut());
          }}
        >
          <LogOut /> {pending ? "Signing out…" : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
