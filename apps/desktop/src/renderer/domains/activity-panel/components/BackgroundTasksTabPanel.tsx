import { BackgroundTaskStageView } from "@vetta-org/theme-ui/activity/BackgroundTaskStageView";
import { BackgroundTasksTabPanelView } from "@vetta-org/theme-ui/activity/BackgroundTasksTabPanelView";
import { AgentTreeActivity } from "./affectui-pro/AgentTreeActivity";
import { useBackgroundTasksTabPanelModel } from "../hooks/useBackgroundTasksTabPanelModel";

export function BackgroundTasksTabPanel(): JSX.Element {
	const model = useBackgroundTasksTabPanelModel();

	return (
		<>
			<BackgroundTasksTabPanelView
				items={model.items}
				emptyLabel={model.emptyLabel}
				taskCountLabel={model.taskCountLabel}
				clearFinishedLabel={model.clearFinishedLabel}
				onClearFinished={model.onClearFinished}
				stopLabel={model.stopLabel}
				onStop={model.onStop}
				onSelectItem={model.onSelectItem}
				renderSubagentItem={(item) => (
					<AgentTreeActivity
						items={[item]}
						stopLabel={model.stopLabel}
						onStop={(id) => model.onStop(id, "subagent")}
						onSelect={model.onSelectItem}
					/>
				)}
			/>
			<BackgroundTaskStageView
				item={model.selectedItem}
				outputText={model.selectedOutput}
				outputLoading={model.selectedOutputLoading}
				labels={model.stageLabels}
				onClose={model.onCloseStage}
				onStop={model.onStop}
			/>
		</>
	);
}
