import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/travelExploreClient";
import { useQuery } from "@tanstack/react-query";
import { Moon, Sun, Shield, Trash2, LogOut, ChevronRight, Palette, Globe, Info } from "lucide-react";
import NotificationPreferences from "../components/notifications/NotificationPreferences";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import { motion } from "framer-motion";

export default function Settings() {
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('darkMode') === 'true');
  const [notifications, setNotifications] = useState(() => localStorage.getItem('notifications') !== 'false');
  const [compactView, setCompactView] = useState(() => localStorage.getItem('compactView') === 'true');

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me()
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('darkMode', darkMode);
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('notifications', notifications);
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem('compactView', compactView);
  }, [compactView]);

  const handleLogout = () => base44.auth.logout('/Login');

  const Section = ({ title, children }) => (
    <div className="mb-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2 px-1">{title}</p>
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden divide-y divide-slate-100 dark:divide-slate-700">
        {children}
      </div>
    </div>
  );

  const Row = ({ icon: Icon, label, description, right, onClick }) => (
    <div
      className={`flex items-center gap-4 px-4 py-3.5 ${onClick ? 'cursor-pointer active:bg-slate-50 dark:active:bg-slate-700' : ''}`}
      onClick={onClick}
    >
      <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-900/40 flex items-center justify-center flex-shrink-0">
        <Icon className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400 h-5 w-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{label}</p>
        {description && <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{description}</p>}
      </div>
      {right}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      {/* Header */}
      <div className="bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 text-white px-4 pt-6 pb-10">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl font-bold">Settings</h1>
          {user && (
            <p className="text-emerald-100 text-sm mt-1">{user.full_name} · {user.email}</p>
          )}
        </motion.div>
      </div>

      <div className="max-w-lg mx-auto px-4 -mt-4">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>

          <Section title="Appearance">
            <Row
              icon={darkMode ? Moon : Sun}
              label="Dark Mode"
              description="Switch between light and dark theme"
              right={<Switch checked={darkMode} onCheckedChange={setDarkMode} />}
            />
            <Row
              icon={Palette}
              label="Compact View"
              description="Show smaller journey cards"
              right={<Switch checked={compactView} onCheckedChange={setCompactView} />}
            />
          </Section>

          <div className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2 px-1">Notifications</p>
            <NotificationPreferences />
          </div>

          <Section title="Account">
            <Row
              icon={Shield}
              label="Privacy & Security"
              description="Manage your data and privacy"
              right={<ChevronRight className="h-4 w-4 text-slate-300" />}
            />
            <Row
              icon={Globe}
              label="Language"
              description="English"
              right={<ChevronRight className="h-4 w-4 text-slate-300" />}
            />
          </Section>

          <Section title="About">
            <Row
              icon={Info}
              label="App Version"
              description="TravelBag v1.0.0"
            />
          </Section>

          {/* Logout */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden mb-4">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-4 px-4 py-3.5 text-left active:bg-slate-50 dark:active:bg-slate-700"
            >
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center">
                <LogOut className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <span className="text-sm font-medium text-amber-600 dark:text-amber-400">Sign Out</span>
            </button>
          </div>

          {/* Delete Account */}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-red-100 dark:border-red-900/40 overflow-hidden mb-8 cursor-pointer">
                <div className="flex items-center gap-4 px-4 py-3.5">
                  <div className="w-9 h-9 rounded-xl bg-red-50 dark:bg-red-900/30 flex items-center justify-center">
                    <Trash2 className="h-5 w-5 text-red-500" />
                  </div>
                  <span className="text-sm font-medium text-red-500">Delete Account</span>
                </div>
              </div>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Account?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently delete your account and all your journey data. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction className="bg-red-600 hover:bg-red-700">Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

        </motion.div>
      </div>
    </div>
  );
}
