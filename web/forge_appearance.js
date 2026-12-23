import { app } from "/scripts/app.js";
import { injectForgeTheme, fxEl, fxGroupWidgets, fxDOMPanel, fxSegBar, fxMirrorWidget, fxHideWidget } from "./js/forge_ui.js";

// Forge UI pass for the Wildcard Processor — ForgeHub palette, rarely-touched
// knobs collapsed into a styled section. Values still serialize into the
// workflow. User/workflow-saved node colours are preserved.

const NODE_THEME = { nodeColor: "#7c5cff", nodeBgColor: "#221c3f", width: 360 };

const LAYOUT = [
    ["Settings", ["deduplicate", "downvote_factor", "base_model"]],
];

app.registerExtension({
    name: "TagForge.ForgeAppearance",

    beforeRegisterNodeDef(nodeType, nodeData) {
        if (nodeData.name !== "WildcardProcessor") return;

        const origCreated = nodeType.prototype.onNodeCreated;
        nodeType.prototype.onNodeCreated = function () {
            const ret = origCreated?.apply(this, arguments);
            injectForgeTheme();

            this.color = NODE_THEME.nodeColor;
            this.bgcolor = NODE_THEME.nodeBgColor;
            this.size = this.size || [NODE_THEME.width, 80];
            this.size[0] = Math.max(this.size[0], NODE_THEME.width);

            const segSyncs = [];
            const buildSegs = (node) => {
                if (node.__fxSegsDone) return;
                const segPanel = fxEl("div", "fx-panel");
                segPanel.style.setProperty("--fx-accent", node.color || NODE_THEME.nodeColor);
                const seedGroup = fxEl("div", "fx-seg-group");
                const seedW = node.widgets?.find((w) => w.name === "seed");
                if (seedW) {
                    fxHideWidget(seedW);
                    const m = fxMirrorWidget(seedW);
                    segSyncs.push(m.sync);
                    seedGroup.append(m.el);
                }
                const ctrlW = node.widgets?.find((w) => w.name === "control_after_generate");
                if (ctrlW?.options?.values) {
                    fxHideWidget(ctrlW);
                    const s = fxSegBar(ctrlW);
                    seedGroup.append(s.el);
                    segSyncs.push(s.sync);
                }
                if (seedGroup.childNodes.length > 1) segPanel.append(seedGroup);
                const modeW = node.widgets?.find((w) => w.name === "mode");
                if (modeW?.options?.values) {
                    fxHideWidget(modeW);
                    const group = fxEl("div", "fx-seg-group");
                    group.append(fxEl("span", "fx-label", "mode"));
                    const s = fxSegBar(modeW);
                    group.append(s.el);
                    segSyncs.push(s.sync);
                    segPanel.append(group);
                }
                if (!segPanel.childNodes.length) return;
                const segWidget = fxDOMPanel(node, "forge_controls", segPanel);
                const wi = node.widgets.indexOf(segWidget);
                node.widgets.splice(wi, 1);
                const seedIdx = node.widgets.findIndex((w) => w.name === "seed");
                node.widgets.splice(seedIdx >= 0 ? seedIdx + 1 : wi, 0, segWidget);
                node.__fxSegsDone = true;
            };
            buildSegs(this);
            this.__fxBuildSegs = buildSegs;

            const panel = fxEl("div", "fx-panel");
            panel.style.setProperty("--fx-accent", this.color || NODE_THEME.nodeColor);
            const refreshes = LAYOUT.map(([title, names]) =>
                fxGroupWidgets(this, panel, title, names)
            );
            fxDOMPanel(this, "forge_settings", panel);
            this.__fxRefresh = () => { refreshes.forEach((r) => r()); segSyncs.forEach((s) => s()); };
            return ret;
        };

        const origConfigure = nodeType.prototype.onConfigure;
        nodeType.prototype.onConfigure = function () {
            const ret = origConfigure?.apply(this, arguments);
            this.color = NODE_THEME.nodeColor;
            this.bgcolor = NODE_THEME.nodeBgColor;
            this.__fxBuildSegs?.(this);
            this.__fxRefresh?.();
            return ret;
        };
    },
});
