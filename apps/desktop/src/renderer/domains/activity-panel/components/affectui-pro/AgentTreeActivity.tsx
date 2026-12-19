/* affectUI Pro — licensed under https://www.affectui.com/license, not under this project's open-source license. Don't copy it out of this project. */

import { Button } from "@shared/components/ui/button";
import {
	BackgroundTaskStatusIndicator,
	isBackgroundWorkActive,
	type SubagentWorkViewItem,
} from "@vetta-org/theme-ui/activity";

/**
 * Bounded app-domain adaptation of Affect UI Pro's Agent Tree card treatment.
 *
 * The activity snapshot exposes a flat set of subagents, not parent-child agent
 * links. This adaptation intentionally renders one truthful card per subagent
 * instead of inventing an orchestrator or branch hierarchy. Timing, usage,
 * status, and error text are passed through from the existing view model.
 *
 * The caller mounts these list items inside the existing activity panel list so
 * mixed bash/MCP/subagent activity keeps one toolbar and one scroll region.
 */
export interface AgentTreeActivityProps {
	readonly items: readonly SubagentWorkViewItem[];
	readonly stopLabel: string;
	readonly onStop: (id: string) => void;
	readonly onSelect: (item: SubagentWorkViewItem) => void;
}

export function AgentTreeActivity({ items, stopLabel, onStop, onSelect }: AgentTreeActivityProps): JSX.Element {
	return (
		<>
			{items.map((item) => {
				const active = isBackgroundWorkActive(item);
				return (
					<li key={item.id} className="rounded-2xl border border-border/70 bg-card p-1 shadow-sm" data-affectui-pro="agent-tree">
						<button
							type="button"
							className="block w-full rounded-xl px-3 py-2.5 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-1 focus-visible:ring-ring"
							onClick={() => onSelect(item)}
						>
							<div className="flex min-w-0 items-center gap-2">
								<span className="inline-flex h-6 shrink-0 items-center rounded-lg bg-primary/10 px-1.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-primary">
									{item.agentType}
								</span>
								<span className="min-w-0 flex-1 truncate text-[13px] font-medium text-foreground" title={item.taskName}>
									{item.taskName}
								</span>
								<BackgroundTaskStatusIndicator
									status={item.status}
									label={item.statusLabel}
									className={item.statusClassName}
								/>
							</div>
							<p className="mt-1 truncate text-[11px] text-muted-foreground/70" title={item.taskPreview}>
								{item.taskPreview}
							</p>
							<div className="mt-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[11px] tabular-nums text-muted-foreground/70">
								<span>{item.durationLabel}</span>
								{item.usageLabel ? <span>{item.usageLabel}</span> : null}
								{item.progressLabel ? <span className="rounded-full bg-primary/10 px-1.5 text-primary">{item.progressLabel}</span> : null}
								{item.errorLabel ? (
									<span className="truncate text-destructive" title={item.errorLabel}>
										{item.errorLabel}
									</span>
								) : null}
							</div>
						</button>
						{active ? (
							<div className="flex justify-end px-2 pb-1">
								<Button
									type="button"
									variant="ghost"
									size="xs"
									className="h-6 rounded-md bg-destructive/10 px-2 text-[11px] font-medium text-destructive hover:bg-destructive/15 hover:text-destructive"
									title={stopLabel}
									aria-label={stopLabel}
									onClick={() => onStop(item.id)}
								>
									<span className="icon-[solar--stop-circle-linear] h-3.5 w-3.5" aria-hidden />
									<span>{stopLabel}</span>
								</Button>
							</div>
						) : null}
					</li>
				);
			})}
		</>
	);
}
