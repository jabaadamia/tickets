"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Shield, Trash2, User as UserIcon, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { deleteMe, getMe, updateMe } from "@/lib/api/users";
import { getErrorMessage } from "@/lib/api/client";
import { useAuth } from "@/context/AuthContext";
import { UserProfile } from "@/types";
import { formatShortDate } from "@/lib/formatters";
import { AuthGuard } from "@/components/ui/AuthGuard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState, Skeleton } from "@/components/ui/EmptyState";

function ProfileContent() {
  const router = useRouter();
  const { logout } = useAuth();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [username, setUsername] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await getMe();
      setProfile(data);
      setUsername(data.username ?? "");
      setPhoneNumber(data.phoneNumber ?? "");
    } catch (err) {
      setLoadError(getErrorMessage(err, "Could not load your account profile."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaveError(null);

    const trimmedUser = username.trim();
    const trimmedPhone = phoneNumber.trim();

    if (trimmedUser.length < 3 || trimmedUser.length > 20) {
      setSaveError("Username must be between 3 and 20 characters.");
      return;
    }
    if (trimmedPhone && !/^\+\d{12}$/.test(trimmedPhone)) {
      setSaveError("Phone number must follow format +995XXXXXXXXX (12 digits after +).");
      return;
    }

    const usernameChanged = trimmedUser !== profile.username;
    setIsSaving(true);
    try {
      const updated = await updateMe({
        username: trimmedUser,
        phoneNumber: trimmedPhone || undefined,
      });
      setProfile(updated);
      if (usernameChanged) {
        toast.success("Username updated — please sign in again with your new username.");
        logout();
        router.push("/auth/login");
      } else {
        toast.success("Profile updated");
      }
    } catch (err) {
      setSaveError(getErrorMessage(err, "Failed to update profile."));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      await deleteMe();
      logout();
      setShowDeleteModal(false);
      toast.success("Your account has been deleted.");
      router.push("/");
    } catch (err) {
      setShowDeleteModal(false);
      toast.error(getErrorMessage(err, "Could not delete account."));
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-5">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (loadError || !profile) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <EmptyState
          icon={<UserIcon className="h-6 w-6 text-destructive" aria-hidden="true" />}
          title="Could not load profile"
          description={loadError ?? "Please try again."}
          action={
            <Button variant="outline" onClick={loadProfile}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Retry</span>
            </Button>
          }
        />
      </div>
    );
  }

  const initials = (profile.username || profile.email || "U")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Account Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your profile details and account preferences.
        </p>
      </div>

      {/* Account Overview */}
      <div className="riso-card p-5 flex items-center gap-4">
        <div className="h-14 w-14 rounded-full bg-card-dark text-card font-mono font-bold text-lg flex items-center justify-center shrink-0">
          {initials}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-bold text-lg truncate">{profile.username}</p>
            <Badge
              variant={
                profile.role === "ADMIN"
                  ? "primary"
                  : profile.role === "ORGANIZER"
                  ? "secondary"
                  : "default"
              }
            >
              {profile.role}
            </Badge>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              {profile.email}
            </span>
            {profile.createdAt && (
              <span className="inline-flex items-center gap-1 font-mono">
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                Joined {formatShortDate(profile.createdAt)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Edit Form */}
      <form onSubmit={handleSave} className="riso-card p-6 space-y-5">
        <div>
          <h2 className="text-base font-bold">Profile Details</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Changing your username will require signing back in.
          </p>
        </div>

        {saveError && (
          <div
            role="alert"
            className="p-3 rounded-[var(--radius)] border border-destructive/30 bg-destructive/5 text-xs font-medium text-destructive"
          >
            {saveError}
          </div>
        )}

        <Input
          label="Username"
          name="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          hint="3–20 characters"
          required
        />

        <Input
          label="Phone Number"
          name="phoneNumber"
          type="tel"
          placeholder="+995555123456"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
          hint="Optional · format +995XXXXXXXXX"
        />

        <div className="pt-2 flex justify-end">
          <Button
            type="submit"
            variant="primary"
            isLoading={isSaving}
            loadingText="Saving..."
          >
            Save Changes
          </Button>
        </div>
      </form>

      {/* Danger Zone */}
      <div className="riso-card p-6 border-destructive/35 space-y-3">
        <h2 className="text-base font-bold text-destructive">Danger Zone</h2>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Permanently delete your account. Accounts with confirmed orders or active
          organizer events cannot be deleted until resolved.
        </p>
        <div className="pt-1">
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setShowDeleteModal(true)}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete Account</span>
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={showDeleteModal}
        title="Delete your account permanently?"
        description="This action cannot be undone. Any active draft reservations will be cancelled and your account data will be removed."
        confirmLabel="Delete Account"
        cancelLabel="Cancel"
        destructive
        isLoading={isDeleting}
        onConfirm={handleDeleteAccount}
        onCancel={() => setShowDeleteModal(false)}
      />
    </div>
  );
}

export default function ProfilePage() {
  return (
    <AuthGuard>
      <ProfileContent />
    </AuthGuard>
  );
}
