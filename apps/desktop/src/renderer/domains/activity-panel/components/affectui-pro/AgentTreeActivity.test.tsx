/* affectUI Pro — licensed under https://www.affectui.com/license, not under this project's open-source license. Don't copy it out of this project. */

// @vitest-environment jsdom

import type { SubagentWorkViewItem } from "@vetta-org/theme-ui/activity";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentTreeActivity } from "./AgentTreeActivity";

const item: SubagentWorkViewItem = {
	kind: "subagent",
	id: "subagent-1",
	agentType: "explorer",
	taskName: "audit_api",
	path: "/repo/audit_api",
	status: "running",
	taskPreview: "Inspect the public API boundaries.",
	usageLabel: "1.3K tokens · $0.004",
	statusIcon: "icon-[solar--refresh-linear] animate-spin",
	statusLabel: "Running",
	statusClassName: "text-emerald-400",
	durationLabel: "12s",
	progressLabel: "2/3",
};

afterEach(cleanup);

describe("AgentTreeActivity", () => {
	it("renders live subagent data without inventing hierarchy or timing", () => {
		render(
			<AgentTreeActivity
				items={[item]}
				stopLabel="Stop"
					onStop={vi.fn()}
					onSelect={vi.fn()}

			/>,
		);

		expect(screen.getByRole("listitem")).toBeTruthy();
		expect(screen.getByRole("button", { name: /audit_api Running/u })).toBeTruthy();
		expect(screen.getByText("Inspect the public API boundaries.")).toBeTruthy();
		expect(screen.getByText("12s")).toBeTruthy();
		expect(screen.getByText("1.3K tokens · $0.004")).toBeTruthy();
		expect(screen.getByText("2/3")).toBeTruthy();
		expect(screen.queryByText("Orchestrator")).toBeNull();
	});

	it("keeps selection and stop actions connected to the existing activity model", () => {
		const events: string[] = [];
		render(
			<AgentTreeActivity
				items={[item]}
				stopLabel="Stop"
				onStop={() => events.push("stop:subagent-1")}
				onSelect={() => events.push("select:subagent-1")}
			/>,
		);

		fireEvent.click(screen.getByRole("button", { name: /audit_api/u }));
		fireEvent.click(screen.getByRole("button", { name: "Stop" }));

		expect(events).toEqual(["select:subagent-1", "stop:subagent-1"]);
	});
});
