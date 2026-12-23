import type { FailureKind, Manifest } from "./manifest";

/**
 * The page-side handle on the Lean worker. It owns the lifecycle the UI shows:
 *
 *   idle → manifest (size known, waiting for the learner) → downloading → starting → ready
 *                                                                     ↘ failed (retryable)
 *
 * `check` returns the run's report; the caller matches problem id and revision, because an
 * answer edited while checking must never be judged by a result computed for older text.
 */

export type RuntimePhase =
  | "idle"
  | "manifest"
  | "downloading"
  | "starting"
  | "ready"
  | "failed";

export interface RuntimeState {
  phase: RuntimePhase;
  manifest?: Manifest;
  received: number;
  total: number;
  failure?: { kind: FailureKind; message: string };
}

export interface Diagnostic {
  severity: "error" | "warning" | "info";
  span: { line: number; column: number; endLine: number; endColumn: number };
  text: string;
}

export interface Hole {
  span: { line: number; column: number; endLine: number; endColumn: number };
  goal: string;
}

export type Verdict =
  | "accepted"
  | "method"
  | "axioms"
  | "incomplete"
  | "rejected"
  | "syntax"
  | "indeterminate";

export interface Report {
  verdict: Verdict;
  diagnostics: Diagnostic[];
  holes: Hole[];
  axioms: string[];
  disallowedAxioms: string[];
  method: string[];
  detail: string;
}

export interface CheckRequest {
  declaration: string;
  answer: string;
  permittedAxioms: string[];
  allowTactics: boolean;
  forbiddenConstants: string[];
  maxHeartbeats: number;
}

export const emptyReport = (detail: string): Report => ({
  verdict: "indeterminate",
  diagnostics: [],
  holes: [],
  axioms: [],
  disallowedAxioms: [],
  method: [],
  detail,
});

type OutMessage =
  | { type: "manifest"; manifest: Manifest }
  | { type: "progress"; phase: "downloading" | "starting"; received: number; total: number }
  | { type: "ready"; manifest: Manifest }
  | { type: "failed"; kind: FailureKind; message: string }
  | { type: "result"; id: number; report: Report }
  | { type: "cleared" }
  | { type: "pong" };

/**
 * @param makeWorker creates the worker (an indirection so tests can pass a fake).
 */
export class LeanAdapter {
  state: RuntimeState = { phase: "idle", received: 0, total: 0 };
  private worker: Worker;
  private listeners = new Set<(state: RuntimeState) => void>();
  private pending = new Map<number, { resolve: (r: Report) => void; reject: (e: unknown) => void }>();
  private nextId = 1;
  private manifestUrl: string;
  private exited = false;

  constructor(
    private makeWorker: () => Worker,
    manifestUrl: string,
  ) {
    this.manifestUrl = manifestUrl;
    this.worker = makeWorker();
    this.worker.onmessage = (event: MessageEvent<OutMessage>) => this.onMessage(event.data);
    this.worker.onerror = () => {
      this.setState({
        ...this.state,
        phase: "failed",
        failure: { kind: "startup", message: "the Lean worker stopped" },
      });
      this.failPending(new Error("the Lean worker stopped"));
    };
  }

  onState(listener: (state: RuntimeState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  /** Fetch the manifest only, so the UI can show the download size before anything else moves. */
  prepare(): void {
    if (this.state.phase === "manifest" || this.state.phase === "downloading" || this.state.phase === "starting" || this.state.phase === "ready") return;
    this.setState({ phase: "manifest", received: 0, total: 0 });
    this.worker.postMessage({ type: "init", manifestUrl: this.manifestUrl });
  }

  /** The learner agreed to the transfer: download, verify, unpack, start. */
  begin(): void {
    this.worker.postMessage({ type: "begin" });
  }

  /** Terminate and recreate the worker in place (after a timeout or a trapped module). */
  restart(): void {
    this.worker.terminate();
    this.failPending(new Error("the Lean worker was restarted"));
    this.worker = this.makeWorker();
    this.worker.onmessage = (event: MessageEvent<OutMessage>) => this.onMessage(event.data);
    this.worker.onerror = () => {
      this.setState({
        ...this.state,
        phase: "failed",
        failure: { kind: "startup", message: "the Lean worker stopped" },
      });
      this.failPending(new Error("the Lean worker stopped"));
    };
    this.setState({ phase: "idle", received: 0, total: 0 });
    this.prepare();
  }

  async clearCache(): Promise<void> {
    this.worker.postMessage({ type: "clearCache" });
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, 3000);
      const handler = () => {
        clearTimeout(timer);
        resolve();
      };
      this.clearedWaiters.add(handler);
    });
    this.restart();
  }

  private clearedWaiters = new Set<() => void>();

  check(request: CheckRequest): Promise<Report> {
    if (this.exited) return Promise.reject(new Error("disposed"));
    const id = this.nextId++;
    return new Promise<Report>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.worker.postMessage({ type: "check", id, request: JSON.stringify(request) });
    });
  }

  dispose(): void {
    this.exited = true;
    this.worker.terminate();
    this.failPending(new Error("disposed"));
    this.listeners.clear();
  }

  private failPending(error: Error): void {
    for (const { reject } of this.pending.values()) reject(error);
    this.pending.clear();
  }

  private setState(state: RuntimeState): void {
    this.state = state;
    for (const listener of this.listeners) listener(state);
  }

  private onMessage(message: OutMessage): void {
    switch (message.type) {
      case "manifest":
        this.setState({
          phase: "manifest",
          manifest: message.manifest,
          received: 0,
          total: message.manifest.transferBytes,
        });
        break;
      case "progress":
        this.setState({
          ...this.state,
          phase: message.phase === "starting" ? "starting" : "downloading",
          received: message.received,
          total: message.total || this.state.total,
        });
        break;
      case "ready":
        this.setState({
          phase: "ready",
          manifest: message.manifest,
          received: message.manifest.transferBytes,
          total: message.manifest.transferBytes,
        });
        break;
      case "failed": {
        this.setState({
          ...this.state,
          phase: "failed",
          failure: { kind: message.kind, message: message.message },
        });
        if (message.kind === "memory") {
          // A module that trapped on memory is replaced wholesale, then the manifest is re-read.
          this.restart();
        }
        break;
      }
      case "result": {
        const pending = this.pending.get(message.id);
        if (pending) {
          this.pending.delete(message.id);
          pending.resolve({ ...emptyReport(""), ...message.report });
        }
        break;
      }
      case "cleared":
        for (const waiter of this.clearedWaiters) waiter();
        this.clearedWaiters.clear();
        break;
      case "pong":
        break;
    }
  }
}
