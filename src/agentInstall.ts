// What the agents tree says of an agent the sandbox runs from outside its
// image and does not have yet: "not installed" with an Install action where
// the sandbox can install it, "can't run here" only where it cannot run at all.
import type { AgentState } from 'codeflower-ui/client/workerConnection.ts';

export interface InstallState {
  /** Beside the agent's name. */
  tag: string;
  /** Its tooltip: why, or how the install goes. */
  detail: string;
  /** Install (or try again) is offered. */
  canInstall: boolean;
}

function size(bytes: number): string {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(0)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** How an agent that cannot run shows; undefined for one that can. */
export function installState(agent: AgentState): InstallState | undefined {
  if (!agent.unavailable) return undefined;
  const install = agent.install;
  if (!install) return { tag: "can't run here", detail: agent.unavailable, canInstall: false };
  if (install.state === 'installing') {
    const received = install.received ?? 0;
    const total = install.total ?? 0;
    const percent = total > 0 ? ` ${Math.min(100, Math.round((received / total) * 100))}%` : '';
    const progress = total > 0 ? ` ${size(received)} of ${size(total)}` : received > 0 ? ` ${size(received)}` : '';
    return { tag: `installing${percent}`, detail: `Installing ${agent.name} ${install.version}…${progress}`, canInstall: false };
  }
  if (install.state === 'error') {
    return {
      tag: 'not installed',
      detail: `Could not install ${agent.name}: ${install.message ?? 'unknown error'}`,
      canInstall: install.available
    };
  }
  return {
    tag: 'not installed',
    detail: install.available ? `${agent.name} ${install.version} is not installed in this sandbox yet.` : agent.unavailable,
    canInstall: install.available
  };
}
