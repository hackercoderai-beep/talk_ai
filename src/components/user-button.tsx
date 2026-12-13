/** biome-ignore-all lint/suspicious/noEmptyBlockStatements: I know what I'm doing */
/** biome-ignore-all lint/performance/noJsxPropsBind: I know what I'm doing */
"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  BookOpenCheckIcon,
  ChevronDownIcon,
  CreditCardIcon,
  HammerIcon,
  LogOutIcon,
  Trash2Icon,
  UsersIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useCallback } from "react";
import { GeneratedAvatar } from "@/components/generated-avatar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { useIsMobile } from "@/hooks/use-mobile";
import { authClient } from "@/lib/auth-client";
import { useDashboardWelcome } from "@/modules/dashboard/ui/components/dashboard-welcome-context";
import { DashboardWelcomeDialog } from "@/modules/dashboard/ui/components/dashboard-welcome-dialog";

export function UserButton() {
  const router = useRouter();
  const { state } = useSidebar();
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const { setOpen } = useDashboardWelcome();
  const { data: session, isPending } = authClient.useSession();
  const handleShowOnboarding = useCallback(() => setOpen(true), [setOpen]);

  /** Clear the cached data before returning a signed-out user to the auth screen. */
  const handleSignOut = useCallback(async () => {
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          queryClient.clear();
          router.push("/sign-in");
          toast.add({
            title: "Signed out successfully",
            type: "success",
          });
        },
      },
    });
  }, [queryClient, router]);

  if (isPending) {
    return <UserButtonSkeleton />;
  }

  if (session === null) {
    return null;
  }

  return (
    <>
      <UserMenu
        email={session.user.email}
        image={session.user.image}
        isCollapsed={state === "collapsed"}
        isMobile={isMobile}
        name={session.user.name}
        onShowOnboarding={handleShowOnboarding}
        onSignOut={handleSignOut}
      />
      <DashboardWelcomeDialog
        initiallyOpen={false}
        userId={session.user.id}
        userName={session.user.name}
      />
    </>
  );
}

type UserMenuProps = {
  email: string;
  image?: string | null;
  isCollapsed: boolean;
  name: string;
  onSignOut: () => Promise<void>;
  onShowOnboarding: () => void;
};

type UserIdentityProps = Pick<UserMenuProps, "image" | "name">;

function UserButtonSkeleton() {
  return (
    <SidebarMenuButton
      aria-hidden="true"
      className="w-full justify-between"
      disabled
      size="lg"
      style={{ paddingInline: "1rem" }}
    >
      <Skeleton className="size-8 shrink-0 rounded-full" />
      <Skeleton className="h-4 flex-1 group-data-[collapsible=icon]:hidden" />
      <Skeleton className="size-5 group-data-[collapsible=icon]:hidden" />
    </SidebarMenuButton>
  );
}

function UserMenu({
  isMobile,
  ...props
}: UserMenuProps & { isMobile: boolean }) {
  return (
    <SidebarMenuItem className="w-full">
      {isMobile ? (
        <MobileUserMenu {...props} />
      ) : (
        <DesktopUserMenu {...props} />
      )}
    </SidebarMenuItem>
  );
}

function DesktopUserMenu({
  email,
  image,
  isCollapsed,
  name,
  onSignOut,
  onShowOnboarding,
}: UserMenuProps) {
  const { data, isPending } = authClient.useSession();

  if (isPending) {
    return <Spinner />;
  }

  if (data === null) {
    return <Spinner />;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <SidebarMenuButton
            className="w-full justify-between"
            size="lg"
            style={{ paddingInline: "1rem" }}
          />
        }
      >
        <UserButtonLabel image={image} name={name} />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={isCollapsed ? "start" : "end"}
        className={isCollapsed ? "w-56" : undefined}
        side={isCollapsed ? "right" : "top"}
        sideOffset={isCollapsed ? 8 : 4}
      >
        <DesktopUserDetails email={email} name={name} />
        <DropdownMenuSeparator />
        <DesktopUserActions
          email={data.user.email}
          onShowOnboarding={onShowOnboarding}
          onSignOut={onSignOut}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function DesktopUserDetails({
  email,
  name,
}: Pick<UserMenuProps, "email" | "name">) {
  const isAdmin = email === "hacker.coder.ai@gmail.com";
  return (
    <DropdownMenuGroup>
      <DropdownMenuLabel>
        <div className="flex flex-col gap-1">
          <span className="flex items-center gap-2 font-medium">
            {name}
            {isAdmin && <Badge variant="destructive">Admin</Badge>}
          </span>
          <span className="text-muted-foreground text-xs">{email}</span>
        </div>
      </DropdownMenuLabel>
    </DropdownMenuGroup>
  );
}

function DesktopUserActions({
  onShowOnboarding,
  onSignOut,
  email,
}: Pick<UserMenuProps, "onShowOnboarding" | "onSignOut" | "email">) {
  const isAdmin = email === "hacker.coder.ai@gmail.com";
  return (
    <DropdownMenuGroup className="space-y-2">
      <DropdownMenuItem onClick={onShowOnboarding}>
        <BookOpenCheckIcon />
        Onboarding
      </DropdownMenuItem>
      <DropdownMenuItem>
        <CreditCardIcon />
        Billing
      </DropdownMenuItem>
      {isAdmin && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <HammerIcon className="mr-2" />
              Developer Tools
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem onClick={() => {}}>
                {" "}
                <UsersIcon className="mr-2" />
                Create multiple dummy agents
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => {}}>
                {" "}
                <Trash2Icon className="mr-2" />
                Clear all agents
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </>
      )}
      <DropdownMenuItem onClick={onSignOut} variant="destructive">
        <LogOutIcon />
        Sign out
      </DropdownMenuItem>
    </DropdownMenuGroup>
  );
}

function MobileUserMenu({
  email,
  image,
  name,
  onSignOut,
  onShowOnboarding,
}: UserMenuProps) {
  return (
    <Drawer showSwipeHandle>
      <DrawerTrigger
        render={
          <SidebarMenuButton
            className="w-full justify-between"
            size="lg"
            style={{ paddingInline: "1rem" }}
          />
        }
      >
        <UserButtonLabel image={image} name={name} />
      </DrawerTrigger>
      <DrawerContent>
        <MobileUserDetails email={email} image={image} name={name} />
        <MobileUserActions
          email={email}
          onShowOnboarding={onShowOnboarding}
          onSignOut={onSignOut}
        />
      </DrawerContent>
    </Drawer>
  );
}

function MobileUserDetails({
  email,
  image,
  name,
}: Pick<UserMenuProps, "email" | "image" | "name">) {
  return (
    <DrawerHeader className="flex-row items-center gap-3 p-6 pb-4 text-left">
      <UserAvatar className="size-8" image={image} name={name} />
      <div className="min-w-0">
        <DrawerTitle className="truncate">{name}</DrawerTitle>
        <DrawerDescription className="truncate">{email}</DrawerDescription>
      </div>
    </DrawerHeader>
  );
}

function MobileUserActions({
  onShowOnboarding,
  onSignOut,
  email,
}: Pick<UserMenuProps, "onShowOnboarding" | "onSignOut" | "email">) {
  const isAdmin = email === "hacker.coder.ai@gmail.com";
  return (
    <>
      <div className="flex flex-col gap-2 p-4">
        <DrawerAction
          icon={<BookOpenCheckIcon />}
          label="Onboarding"
          onClick={onShowOnboarding}
        />
        <DrawerAction icon={<CreditCardIcon />} label="Billing" />
        <DrawerAction icon={<span>📝</span>} label="Scratch list" />
        {isAdmin && (
          <>
            <div className="mt-2 font-bold text-muted-foreground text-xs">
              Developer Tools
            </div>
            <DrawerAction
              icon={<span>👾</span>}
              label="Create multiple dummy agents"
              onClick={() => console.log("Create multiple dummy agents")}
            />
            <DrawerAction
              icon={<span>🧹</span>}
              label="Clear all agents"
              onClick={() => console.log("Clear all agents")}
            />
          </>
        )}
      </div>
      <DrawerFooter>
        <DrawerAction
          icon={<LogOutIcon />}
          label="Sign out"
          onClick={onSignOut}
          variant="destructive"
        />
      </DrawerFooter>
    </>
  );
}

function DrawerAction({
  icon,
  label,
  onClick,
  variant = "ghost",
}: {
  icon: ReactNode;
  label: string;
  onClick?: () => void | Promise<void>;
  variant?: "ghost" | "destructive";
}) {
  return (
    <DrawerClose
      render={
        <Button
          className="h-12 w-full justify-start"
          onClick={onClick}
          variant={variant}
        />
      }
    >
      {icon}
      {label}
    </DrawerClose>
  );
}

function UserButtonLabel({ image, name }: UserIdentityProps) {
  return (
    <>
      <UserAvatar image={image} name={name} />
      <span className="flex-1 truncate text-left group-data-[collapsible=icon]:hidden">
        {name}
      </span>
      <div className="flex items-center justify-end text-muted-foreground">
        <ChevronDownIcon className="size-5" />
      </div>
    </>
  );
}

type UserAvatarProps = UserIdentityProps & {
  className?: string;
};

function UserAvatar({ image, name, className }: UserAvatarProps) {
  if (!image) {
    return (
      <GeneratedAvatar
        className={className ?? "mr-3 size-6"}
        seed={name}
        variant="botttsNeutral"
      />
    );
  }

  return (
    <Avatar className={className}>
      <AvatarImage alt={name} src={image} />
      <AvatarFallback>{name.charAt(0).toUpperCase()}</AvatarFallback>
    </Avatar>
  );
}
