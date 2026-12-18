"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) router.replace(user ? "/leaves" : "/login");
  }, [loading, user, router]);

  return <p className="p-6 text-gray-500">Loading...</p>;
}