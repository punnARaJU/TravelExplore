import React, { useMemo, useState } from 'react';
import { travelExplore } from "@/api/travelExploreClient";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog";
import {
  UserRound,
  ShieldCheck,
  CheckCircle2,
  LogOut,
  Trash2,
  Phone,
  MapPinned,
  IdCard,
  Sparkles
} from "lucide-react";
import { motion } from "framer-motion";
import ProfileForm from "../components/profile/ProfileForm";

export default function Profile() {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => travelExplore.auth.me()
  });

  const { data: profiles = [] } = useQuery({
    queryKey: ['userProfiles'],
    queryFn: () => travelExplore.entities.UserProfile.filter({ created_by: user?.email }),
    enabled: !!user?.email
  });

  const profile = profiles[0];

  const createMutation = useMutation({
    mutationFn: (data) => travelExplore.entities.UserProfile.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['userProfiles'] })
  });

  const updateMutation = useMutation({
    mutationFn: (data) => travelExplore.entities.UserProfile.update(profile.id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['userProfiles'] })
  });

  const identityStats = useMemo(() => {
    return [
      {
        label: 'Verification',
        value: profile?.profile_complete ? 'Complete' : 'Pending',
        icon: ShieldCheck
      },
      {
        label: 'Primary contact',
        value: profile?.phone || 'Not added',
        icon: Phone
      },
      {
        label: 'Address',
        value: profile?.address || 'Not added',
        icon: MapPinned
      },
      {
        label: 'Document',
        value: profile?.id_type ? profile.id_type.replace('_', ' ') : 'Not added',
        icon: IdCard
      }
    ];
  }, [profile]);

  const handleSave = async (data) => {
    if (profile) {
      await updateMutation.mutateAsync(data);
    } else {
      await createMutation.mutateAsync(data);
    }
  };

  return (
    <div className="space-y-6">
      <section className="v2-panel relative overflow-hidden p-6 sm:p-8">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(251,191,36,0.16),transparent_24%),linear-gradient(135deg,rgba(15,23,42,0.98),rgba(6,78,59,0.92)_46%,rgba(20,184,166,0.82))]" />
        <div className="absolute right-8 top-10 h-32 w-32 rounded-full bg-white/10 blur-3xl" />

        <div className="relative z-10 grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
          <div className="flex items-start gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[28px] bg-white/12 text-white backdrop-blur">
              <UserRound className="h-9 w-9" />
            </div>
            <div>
              <div className="v2-chip w-fit border-white/15 bg-white/10 text-white">
                <Sparkles className="h-3.5 w-3.5" />
                Identity workspace
              </div>
              <h1 className="mt-4 text-4xl font-semibold text-white sm:text-5xl">{user?.full_name || 'Traveler Profile'}</h1>
              <p className="mt-3 max-w-2xl text-base leading-7 text-white/78">
                Secure passenger identity, emergency data, and verification details in a single polished profile center.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Badge className="border-white/20 bg-white/10 text-white">
                  {user?.email || 'No email found'}
                </Badge>
                {profile?.profile_complete && (
                  <Badge className="border-emerald-300/20 bg-emerald-400/15 text-emerald-100">
                    <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                    Verified
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
            {identityStats.slice(0, 2).map((item) => (
              <div key={item.label} className="rounded-[26px] border border-white/15 bg-white/10 p-5 text-white backdrop-blur-sm">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
                  <item.icon className="h-5 w-5" />
                </div>
                <div className="text-xs font-semibold uppercase tracking-[0.22em] text-white/60">{item.label}</div>
                <div className="mt-2 text-lg font-semibold">{item.value}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="v2-panel overflow-hidden border-0">
            <CardHeader className="border-b border-slate-200/70 pb-5 dark:border-white/10">
              <CardTitle className="flex items-center gap-3 text-2xl font-semibold text-slate-900 dark:text-white">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-white dark:bg-white dark:text-slate-950">
                  <ShieldCheck className="h-5 w-5 text-emerald-500 dark:text-emerald-300" />
                </span>
                Identity verification and travel credentials
              </CardTitle>
              <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
                Keep trusted passenger details ready for bookings, check-ins, and compliance-sensitive travel.
              </p>
            </CardHeader>
            <CardContent className="p-6">
              <ProfileForm existingProfile={profile} onSave={handleSave} />
            </CardContent>
          </Card>
        </motion.div>

        <div className="space-y-6">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
            <Card className="v2-panel overflow-hidden border-0">
              <CardHeader className="border-b border-slate-200/70 pb-5 dark:border-white/10">
                <CardTitle className="text-2xl font-semibold text-slate-900 dark:text-white">Identity snapshot</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 p-6">
                {identityStats.map((item) => (
                  <div key={item.label} className="rounded-[22px] border border-slate-200/70 bg-white/70 p-4 dark:border-white/10 dark:bg-slate-950/35">
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-slate-400 dark:text-slate-500">
                      <item.icon className="h-3.5 w-3.5" />
                      {item.label}
                    </div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">{item.value}</div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
            <Card className="v2-panel overflow-hidden border-0 bg-gradient-to-br from-emerald-50/85 to-teal-50/70 dark:from-emerald-950/35 dark:to-teal-950/25">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-semibold text-slate-900 dark:text-white">
                      {profile?.profile_complete ? 'Profile complete' : 'Complete your verification'}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                      {profile?.profile_complete
                        ? 'Your identity information is ready to support bookings and future shared travel workflows.'
                        : 'Add the remaining verification details to unlock a more trustworthy trip-management experience.'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }}>
            <Card className="v2-panel overflow-hidden border-0">
              <CardContent className="space-y-3 p-6">
                <Button
                  variant="outline"
                  onClick={() => travelExplore.auth.logout()}
                  className="h-12 w-full rounded-2xl justify-start border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200 dark:hover:bg-amber-500/15"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </Button>

                <Button
                  variant="outline"
                  onClick={() => setShowDeleteDialog(true)}
                  className="h-12 w-full rounded-2xl justify-start border-red-200 bg-red-50 text-red-600 hover:bg-red-100 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200 dark:hover:bg-red-500/15"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete account
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Account?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete your account and all your journey data. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-500 hover:bg-red-600" onClick={() => travelExplore.auth.logout()}>
              Delete My Account
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

