/* affectUI Pro — licensed under https://www.affectui.com/license, not under this project's open-source license. Don't copy it out of this project. */

import type { GenericActionApprovalViewProps } from "../GenericActionApprovalView";
import { Button } from "@shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@shared/components/ui/dialog";
import { ThemeSurface } from "@vetta-org/theme-ui/appearance/ThemeSurface";
import { useState } from "react";

/**
 * Bounded app-domain adaptation of Affect UI Pro's Approval Card treatment.
 *
 * The approval model remains the source of truth for countdowns, errors and
 * response callbacks. This view deliberately omits Pro-only auto-expiry,
 * keyboard shortcuts and persistent-allow controls so the desktop approval
 * contract keeps its existing safety behavior.
 */
export function ApprovalCard({
	confirmLabel,
	countdown,
	error,
	fields,
	inputJson,
	labels,
	onApprove,
	onReject,
	permissionLabel,
	responding,
	summary,
	title,
}: GenericActionApprovalViewProps): JSX.Element {
	const [showTechnical, setShowTechnical] = useState(false);

	return (
		<Dialog open>
			<DialogContent
				className="max-h-[90vh] overflow-y-auto border-border/60 bg-background p-1.5 sm:max-w-[560px]"
				showCloseButton={false}
				onInteractOutside={(event) => event.preventDefault()}
			>
				<div className="relative rounded-xl border border-border/50 bg-card/40 p-4">
					<ThemeSurface slot="root.genericActionApproval.panel" />
					<div className="relative z-10">
						<DialogHeader className="gap-3">
							<div className="flex min-w-0 items-start gap-3">
								<span
									className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
									aria-hidden="true"
								>
									<span className="icon-[solar--shield-check-linear] h-4 w-4" />
								</span>
								<div className="min-w-0 flex-1">
									<DialogTitle className="truncate text-[15px]" title={title}>
										{title}
									</DialogTitle>
									<DialogDescription className="mt-1 text-[12px] leading-5" title={summary}>
										{summary}
									</DialogDescription>
								</div>
							</div>
						</DialogHeader>

					<div className="mt-4 min-h-0 space-y-3 overflow-y-auto">
						{fields.length > 0 ? (
							<div className="rounded-xl border border-border/50 bg-background/50 px-3" data-affectui-pro="approval-card-details">
								{fields.map((field, index) => (
									<div key={`${field.label}-${index}`}>
										{index > 0 ? <div className="h-px bg-border/40" /> : null}
										<div className="flex items-start justify-between gap-4 py-2">
											<span className="shrink-0 text-[11px] text-muted-foreground">{field.label}</span>
											<span className="min-w-0 break-words text-right text-[11px] font-medium text-foreground">
												{field.value}
											</span>
										</div>
									</div>
								))}
							</div>
						) : null}

						<div className="rounded-xl border border-primary/20 bg-primary/5 p-3" data-affectui-pro="approval-card-impact">
							<div className="text-[11px] font-semibold text-foreground">{labels.impactTitle}</div>
							<p className="mt-1 text-[11px] leading-5 text-muted-foreground">{labels.impactDescription}</p>
						</div>

						<div className="text-[11px] text-muted-foreground">{permissionLabel}</div>

						<div>
							<button
								type="button"
								className="text-[11px] font-medium text-primary hover:underline"
								aria-expanded={showTechnical}
								onClick={() => setShowTechnical((value) => !value)}
							>
								{showTechnical ? labels.hideTechnicalDetails : labels.showTechnicalDetails}
							</button>
							{showTechnical ? (
								<pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border/50 bg-background/50 p-3 font-mono text-[10px] leading-4 text-foreground">
									{inputJson}
								</pre>
							) : null}
						</div>

						{error ? <div className="text-[11px] text-destructive" role="alert">{error}</div> : null}
					</div>

					<DialogFooter className="mt-4 gap-2 border-t border-border/40 pt-3 sm:justify-between">
						<span className="text-[11px] tabular-nums text-muted-foreground" aria-live="polite">
							{countdown}
						</span>
						<div className="flex gap-2">
							<Button variant="outline" size="sm" disabled={responding} onClick={onReject}>
								{labels.rejecting}
							</Button>
							<Button size="sm" disabled={responding} onClick={onApprove}>
								{responding ? labels.responding : confirmLabel}
							</Button>
							</div>
						</DialogFooter>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	);
}
