import { app } from "/scripts/app.js";
import { injectForgeTheme, fxEl, fxGroupWidgets, fxDOMPanel } from "./js/forge_ui.js";

// Forge UI pass for the Wildcard Processor — ForgeHub palette, rarely-touched
// knobs collapsed into a styled section. Values still serialize into the
// workflow. User/workflow-saved node colours are preserved.

const NODE_THEME = { nodeColor: "#b45309", nodeBgColor: "#451a03", width: 360 };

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

            if (!this.color) this.color = NODE_THEME.nodeColor;
            if (!this.bgcolor) this.bgcolor = NODE_THEME.nodeBgColor;
            this.size = this.size || [NODE_THEME.width, 80];
            this.size[0] = Math.max(this.size[0], NODE_THEME.width);

            const panel = fxEl("div", "fx-panel");
            const refreshes = LAYOUT.map(([title, names]) =>
                fxGroupWidgets(this, panel, title, names)
            );
            fxDOMPanel(this, "forge_settings", panel);
            this.__fxRefresh = () => refreshes.forEach((r) => r());
            return ret;
        };

        const origConfigure = nodeType.prototype.onConfigure;
        nodeType.prototype.onConfigure = function () {
            const ret = origConfigure?.apply(this, arguments);
            this.__fxRefresh?.();
            return ret;
        };
    },
});
