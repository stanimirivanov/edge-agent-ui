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

  return function GatewayResearchRoute() {
    const [session, setSession] =
      createSignal<ResearchSessionStatus>("checking");
    const [outcome, setOutcome] = createSignal<GatewayOutcome | "reading">();
    let statusRequest: AbortController | undefined;
    let nextStatusCheck: number | undefined;
    let currentRead: AbortController | undefined;
    let active = true;

    function clearOutcome() {
      currentRead?.abort();
      currentRead = undefined;
      setOutcome(undefined);
    }

    function updateSession(status: ResearchSessionStatus) {
      batch(() => {
        if (status !== "authenticated") clearOutcome();
        setSession(status);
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
        session() === "signing_out" ||
        session() === "sign_out_failed"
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

    function checkVisibleSession() {
      if (document.visibilityState === "visible") {
        void checkSession();
      } else {
        stopSessionCheck();
      }
    }

    onMount(() => {
      window.addEventListener("focus", checkVisibleSession);
      document.addEventListener("visibilitychange", checkVisibleSession);
      checkVisibleSession();
    });

    onCleanup(() => {
      active = false;
      window.removeEventListener("focus", checkVisibleSession);
      document.removeEventListener("visibilitychange", checkVisibleSession);
      stopSessionCheck();
      currentRead?.abort();
    });

    async function signOut() {
      if (session() === "signing_out") return;
      stopSessionCheck();
      updateSession("signing_out");
      try {
        const ended = await gateway.endSession();
        if (active)
          updateSession(ended ? "sign_in_required" : "sign_out_failed");
      } catch {
        if (active) updateSession("sign_out_failed");
      }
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
        outcome={outcome()}
        readOutcome={(requestId) => void readOutcome(requestId)}
        session={session()}
        signInPath={browserSignInPath}
        signOut={() => void signOut()}
      />
    );
  };
}
