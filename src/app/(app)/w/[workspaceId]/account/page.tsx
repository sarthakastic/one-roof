"use client";

import { MyAccount } from "@/components/account/my-account";
import { useMe } from "@/components/auth/use-me";
import { LoadingRows } from "@/components/layout/states";

export default function MyAccountPage() {
  const { me, setMe, error } = useMe();
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">My account</h1>
      {error ? <p className="text-sm text-destructive">{error}</p> : me ? <MyAccount me={me} setMe={setMe} /> : <LoadingRows />}
    </>
  );
}
