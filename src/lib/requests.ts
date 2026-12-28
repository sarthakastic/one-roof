import { apiFetch } from "@/lib/api";
import type { PersonRef } from "@/lib/chores";

export type RequestInput = {
  title: string;
  notes: string | null;
  /** YYYY-MM-DD */
  needed_by: string | null;
  /** HH:MM at the flat, only together with a date. */
  needed_time: string | null;
  /** Null asks everyone. */
  asked_id: string | null;
};

export type FavorRequest = Omit<RequestInput, "asked_id"> & {
  id: string;
  status: "open" | "accepted" | "done" | "cancelled";
  requester: PersonRef;
  asked: PersonRef | null;
  helper: PersonRef | null;
  created_at: string;
  closed_at: string | null;
};

/** `today` is in the flat's timezone, which may differ from the phone's. */
export type RequestList = { today: string; requests: FavorRequest[] };

export type RequestAction = "accept" | "decline" | "release" | "done" | "cancel" | "reopen";

const send = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) });

export const listRequests = (flatId: string) => apiFetch<RequestList>(`/workspaces/${flatId}/requests`);
export const createRequest = (flatId: string, data: RequestInput) =>
  apiFetch<FavorRequest>(`/workspaces/${flatId}/requests`, send("POST", data));
export const changeRequest = (flatId: string, id: string, action: RequestAction) =>
  apiFetch<FavorRequest>(`/workspaces/${flatId}/requests/${id}`, send("PATCH", { action }));

/** Sorts requests by what they mean to the reader. Each one lands in a single group. */
export function groupRequests(requests: FavorRequest[], myId: string) {
  const groups = {
    askedOfMe: [] as FavorRequest[],
    helping: [] as FavorRequest[],
    needSomeone: [] as FavorRequest[],
    mine: [] as FavorRequest[],
    takenByOthers: [] as FavorRequest[],
    closed: [] as FavorRequest[],
  };
  for (const r of requests) {
    if (r.status === "done" || r.status === "cancelled") groups.closed.push(r);
    else if (r.requester.user_id === myId) groups.mine.push(r);
    else if (r.helper?.user_id === myId) groups.helping.push(r);
    else if (r.helper) groups.takenByOthers.push(r);
    else if (r.asked?.user_id === myId) groups.askedOfMe.push(r);
    else groups.needSomeone.push(r);
  }
  groups.closed.sort((a, b) => b.closed_at!.localeCompare(a.closed_at!));
  return groups;
}

/** What the reader can do with a request, main action first. The server checks the same rules. */
export function actionsFor(request: FavorRequest, myId: string): RequestAction[] {
  const isMine = request.requester.user_id === myId;
  const isHelping = request.helper?.user_id === myId;
  switch (request.status) {
    case "open":
      if (isMine) return ["cancel"];
      return request.asked?.user_id === myId ? ["accept", "decline"] : ["accept"];
    case "accepted":
      if (isMine) return ["done", "cancel"];
      return isHelping ? ["done", "release"] : [];
    case "done":
      return isMine || isHelping ? ["reopen"] : [];
    case "cancelled":
      return isMine ? ["reopen"] : [];
  }
}
