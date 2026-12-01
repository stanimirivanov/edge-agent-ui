import { batch, createSignal, onCleanup, onMount } from "solid-js";
import {
  browserSignInPath,
  type GatewayOutcome,
  ResearchPage,
  type ResearchSessionStatus,
} from "../features/research";
import { createResearchGateway } from "./research-gateway";

const sessionCheckIntervalMs = 30_000;

export function createGatewayResearchRoute() {
  const gateway = createResearchGateway();
  const [session, setSession] = createSignal<ResearchSessionStatus>("checking");
  const [mayHaveSession, setMayHaveSession] = createSignal(false);
  const signOutUnconfirmed = () =>
    session() === "signing_out" || session() === "sign_out_failed";

  function recordSession(status: ResearchSessionStatus) {
    batch(() => {
      if (status === "authenticated" || status === "access_denied") {
        setMayHaveSession(true);
      } else if (status === "sign_in_required") {
        setMayHaveSession(false);
      }
      setSession(status);
    });
  }

  async function endSession() {
    setSession("signing_out");
    const ended = await gateway.endSession().catch(() => false);
    recordSession(ended ? "sign_in_required" : "sign_out_failed");
  }

  return function GatewayResearchRoute() {
    const [outcome, setOutcome] = createSignal<GatewayOutcome | "reading">();
    let statusRequest: AbortController | undefined;
    let nextStatusCheck: number | undefined;
    let currentRead: AbortController | undefined;

    function clearOutcome() {
      currentRead?.abort();
      currentRead = undefined;
      setOutcome(undefined);
    }

    function updateSession(status: ResearchSessionStatus) {
      batch(() => {
        if (status !== "authenticated") clearOutcome();
        recordSession(status);
      });
    }

    function stopSessionCheck() {
      window.clearTimeout(nextStatusCheck);
      statusRequest?.abort();
      statusRequest = undefined;
    }

    async function checkSession() {
      if (
        document.visibilityState !== "visible" ||
        statusRequest ||
        signOutUnconfirmed()
      )
        return;
      window.clearTimeout(nextStatusCheck);
      const request = new AbortController();
      statusRequest = request;
      try {
        const { status } = await gateway.readSession(request.signal);
        if (!request.signal.aborted) {
          updateSession(status === "invalid_request" ? "unavailable" : status);
        }
      } catch {
        if (!request.signal.aborted) updateSession("unavailable");
      } finally {
        if (statusRequest === request) {
          statusRequest = undefined;
          if (session() === "authenticated" || session() === "unavailable") {
            nextStatusCheck = window.setTimeout(
              () => void checkSession(),
              sessionCheckIntervalMs,
            );
          }
        }
      }
    }

    function suspendSession() {
      stopSessionCheck();
      if (session() === "authenticated") updateSession("checking");
    }

    function checkVisibleSession() {
      if (document.visibilityState === "visible") {
        void checkSession();
      } else {
        suspendSession();
      }
    }

    onMount(() => {
      window.addEventListener("focus", checkVisibleSession);
      window.addEventListener("pagehide", suspendSession);
      window.addEventListener("pageshow", checkVisibleSession);
      document.addEventListener("visibilitychange", checkVisibleSession);
      checkVisibleSession();
    });

    onCleanup(() => {
      window.removeEventListener("focus", checkVisibleSession);
      window.removeEventListener("pagehide", suspendSession);
      window.removeEventListener("pageshow", checkVisibleSession);
      document.removeEventListener("visibilitychange", checkVisibleSession);
      stopSessionCheck();
      currentRead?.abort();
      if (!signOutUnconfirmed()) setSession("checking");
    });

    function signOut() {
      if (!mayHaveSession() || session() === "signing_out") return;
      stopSessionCheck();
      batch(() => {
        clearOutcome();
        void endSession();
      });
    }

    async function readOutcome(requestId: string) {
      if (session() !== "authenticated") return;
      currentRead?.abort();
      const read = new AbortController();
      currentRead = read;
      setOutcome("reading");

      try {
        const result = await gateway.readOutcome(requestId, read.signal);
        if (read.signal.aborted) return;
        if (result.status === "unauthenticated") {
          stopSessionCheck();
          updateSession("sign_in_required");
        } else {
          setOutcome(result);
        }
      } catch {
        if (!read.signal.aborted) setOutcome({ status: "unavailable" });
      } finally {
        if (currentRead === read) currentRead = undefined;
      }
    }

    return (
      <ResearchPage
        canSignOut={mayHaveSession()}
        outcome={outcome()}
        readOutcome={(requestId) => void readOutcome(requestId)}
        session={session()}
        signInPath={browserSignInPath}
        signOut={signOut}
      />
    );
  };
}
