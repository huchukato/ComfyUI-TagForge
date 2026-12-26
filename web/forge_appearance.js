import { app } from "/scripts/app.js";
import { injectForgeTheme, fxEl, fxGroupWidgets, fxDOMPanel, fxSegBar, fxHideWidget, fxApplyAccent, fxAccentButton } from "./js/forge_ui.js";
import { processWildcards, MODES } from "./wildcard_processor.js";

// Forge face for WildcardProcessor: one styled body replaces the stock widget
// stack — prompt textarea (the tag completer attaches to it like to any other
// widget textarea), seed + control seg, mode seg, result box, settings section.
// Widgets stay alive underneath (hidden) so workflows serialize unchanged.

const NODE_THEME = { nodeColor: "#4D4091", nodeBgColor: "#1A1632", accentColor: "#7c5cff", width: 360 };

// Re-apply the pack colors only while the node still shows what we last
// forced (recorded in properties.fxThemeColors) — a manually picked color wins.
const fxApplyNodeTheme = (node) => {
    const forced = (node.properties?.fxThemeColors || "").split("|");
    if (!node.color || node.color === forced[0] || node.color === NODE_THEME.nodeColor)
        node.color = NODE_THEME.nodeColor;
    if (!node.bgcolor || node.bgcolor === forced[1] || node.bgcolor === NODE_THEME.nodeBgColor)
        node.bgcolor = NODE_THEME.nodeBgColor;
    node.properties = node.properties || {};
    node.properties.fxThemeColors = `${NODE_THEME.nodeColor}|${NODE_THEME.nodeBgColor}`;
};

const findWidget = (node, name) => node.widgets?.find((w) => w.name === name);

function buildFace(node) {
    const syncs = [];
    const root = fxEl("div", "fx-panel fx-face");

    // ── prompt (text) ──────────────────────────────────────────────
    const textW = findWidget(node, "text");
    const idea = fxEl("textarea", "fx-textarea comfy-multiline-input");
    idea.placeholder = "wildcards, __like/this__, plain words…";
    if (textW) {
        fxHideWidget(textW);
        idea.addEventListener("input", () => { textW.value = idea.value; });
        syncs.push(() => {
            if (document.activeElement !== idea && idea.value !== textW.value) idea.value = textW.value ?? "";
        });
        // The completer writes via setRangeText — no input event fires, so
        // serialize straight from the textarea instead.
        textW.serializeValue = () => (textW.value = idea.value);
    }
    root.append(fxEl("div", "fx-face-label", "Prompt"), idea);

    // ── result (populated_text) ────────────────────────────────────
    const modeW = findWidget(node, "mode");
    const popW = findWidget(node, "populated_text");
    let paintResult = null;
    let resultEl = null;
    if (popW) {
        fxHideWidget(popW);
        const result = fxEl("textarea", "fx-textarea comfy-multiline-input");
        result.placeholder = "the expanded result shows here";
        resultEl = result;
        paintResult = () => {
            const mode = modeW?.value;
            const editable = mode === "fixed" || mode === "reproduce";
            result.readOnly = !editable;
            result.classList.toggle("fx-dim", !editable);
            if (document.activeElement !== result && result.value !== popW.value) result.value = popW.value ?? "";
        };
        result.addEventListener("input", () => { popW.value = result.value; popW.callback?.(popW.value); });
        syncs.push(paintResult);
        root.append(fxEl("div", "fx-face-label", "Result"), result);
    }

    // ── mode ───────────────────────────────────────────────────────
    if (modeW?.options?.values) {
        fxHideWidget(modeW);
        const s = fxSegBar(modeW);
        syncs.push(s.sync);
        const origModeCb = modeW.callback;
        modeW.callback = function (v) {
            origModeCb?.call(this, v);
            paintResult?.();
        };
        root.append(fxEl("div", "fx-face-label", "Mode"), s.el);
    }

    // ── seed + control_after_generate ─────────────────────────────
    const seedW = findWidget(node, "seed");
    const ctrlW = findWidget(node, "control_after_generate");
    if (seedW) {
        fxHideWidget(seedW);
        const row = fxEl("div", "fx-face-head");
        row.style.flexWrap = "wrap";
        const seedIn = fxEl("input", "fx-field fx-face-seed");
        seedIn.type = "number";
        seedIn.title = "seed (0 = random)";
        syncs.push(() => {
            if (document.activeElement !== seedIn) seedIn.value = seedW.value ?? 0;
        });
        seedIn.addEventListener("change", () => {
            seedW.value = Number(seedIn.value);
            seedW.callback?.(seedW.value);
        });
        row.append(seedIn);
        if (ctrlW?.options?.values) {
            fxHideWidget(ctrlW);
            const s = fxSegBar(ctrlW);
            syncs.push(s.sync);
            row.append(s.el);
        }
        root.append(fxEl("div", "fx-face-label", "Seed"), row);
    }

    // ── settings ───────────────────────────────────────────────────
    const refresh = fxGroupWidgets(node, root, "Settings", ["deduplicate", "downvote_factor", "base_model"]);
    syncs.push(refresh);
    root.querySelector(".fx-section-head")?.append(fxAccentButton(node, root, NODE_THEME.accentColor));

    // ── generate bar: expand wildcards first, then queue ───────────
    const dedupW = findWidget(node, "deduplicate");
    const factorW = findWidget(node, "downvote_factor");
    const baseModelW = findWidget(node, "base_model");
    const bar = fxEl("div", "fx-bar");
    const statusEl = fxEl("span", "fx-status");
    const genBtn = fxEl("button", "fx-btn primary", "Generate");
    genBtn.type = "button";
    const rerollBtn = fxEl("button", "fx-btn", "Re-roll");
    rerollBtn.type = "button";
    bar.append(genBtn, rerollBtn, statusEl);
    root.append(bar);

    const populateNow = async () => {
        const mode = modeW?.value === MODES.REPRODUCE ? MODES.REPRODUCE : MODES.POPULATE;
        const res = await processWildcards({
            text: textW?.value ?? "",
            seed: seedW?.value ?? 0,
            populated_text: popW?.value ?? "",
            deduplicate: dedupW?.value ?? true,
            downvote_factor: factorW?.value ?? 0.5,
            base_model: baseModelW?.value ?? "Pony",
            mode,
        });
        const processed = res?.processed_text ?? res?.text;
        if (processed !== undefined && popW) popW.value = processed;
        const returnedSeed = res?.seed ?? res?.used_seed;
        if (returnedSeed !== undefined && seedW) seedW.value = returnedSeed;
        // The pre-queue hook must not re-roll over this: the next queued
        // job serializes exactly this populated_text.
        node.__tagforge_prepopulated = true;
        syncs.forEach((s) => s());
    };

    genBtn.onclick = async () => {
        genBtn.disabled = rerollBtn.disabled = true;
        statusEl.textContent = "generating…";
        try {
            await populateNow();
            statusEl.textContent = "";
            app.queuePrompt(0, 1);
        } catch (e) {
            statusEl.textContent = "failed";
            console.error("[TagForge] Generate failed:", e);
        } finally {
            genBtn.disabled = rerollBtn.disabled = false;
        }
    };
    rerollBtn.onclick = async () => {
        rerollBtn.disabled = true;
        statusEl.textContent = "generating…";
        try {
            await populateNow();
            statusEl.textContent = "";
        } catch (e) {
            statusEl.textContent = "failed";
            console.error("[TagForge] Re-roll failed:", e);
        } finally {
            rerollBtn.disabled = false;
        }
    };

    return { root, sync: () => syncs.forEach((s) => s()), result: resultEl };
}

// WildcardProcessor declares no socket inputs — every entry in node.inputs is
// a stale remnant (widget-to-input experiments, older saves). Drop them all;
// outputs are whitelisted and reindexed after removals.
const VALID_OUT = /^(processed_text|negative)$/;
function sweepStaleIO(node) {
    for (let i = (node.inputs ?? []).length - 1; i >= 0; i--) {
        node.removeInput(i);
    }
    let dirty = false;
    for (let i = (node.outputs ?? []).length - 1; i >= 0; i--) {
        if (!VALID_OUT.test(node.outputs[i].name ?? "")) {
            node.removeOutput(i);
            dirty = true;
        }
    }
    if (!dirty) return;
    node.outputs.forEach((o, i) => {
        (o.links ?? []).forEach((id) => {
            const l = node.graph?.links?.[id];
            if (l) l.origin_slot = i;
        });
    });
}

app.registerExtension({
    name: "TagForge.ForgeAppearance",

    beforeRegisterNodeDef(nodeType, nodeData) {
        if (nodeData.name !== "WildcardProcessor") return;
        if (nodeType.prototype._fxFacePatched) return;
        nodeType.prototype._fxFacePatched = true;

        const origConn = nodeType.prototype.onConnectionsChange;
        nodeType.prototype.onConnectionsChange = function () {
            const ret = origConn?.apply(this, arguments);
            if (!app.configuringGraph) sweepStaleIO(this);
            return ret;
        };

        const origCreated = nodeType.prototype.onNodeCreated;
        nodeType.prototype.onNodeCreated = function () {
            const ret = origCreated?.apply(this, arguments);
            injectForgeTheme();

            fxApplyNodeTheme(this);
            this.size = this.size || [NODE_THEME.width, 80];
            this.size[0] = Math.max(this.size[0], NODE_THEME.width);

            sweepStaleIO(this);
            for (const w of this.widgets ?? []) fxHideWidget(w);
            const face = buildFace(this);
            fxApplyAccent(face.root, this.properties?.fxAccent || NODE_THEME.accentColor);
            fxDOMPanel(this, "forge_face", face.root);
            this.__fxFace = face;
            face.sync();
            return ret;
        };

        const origConfigure = nodeType.prototype.onConfigure;
        nodeType.prototype.onConfigure = function () {
            const ret = origConfigure?.apply(this, arguments);
            sweepStaleIO(this);
            fxApplyNodeTheme(this);
            this.__fxFace?.sync();
            return ret;
        };

        const origExecuted = nodeType.prototype.onExecuted;
        nodeType.prototype.onExecuted = function (output) {
            const ret = origExecuted?.apply(this, arguments);
            // ex_tagcomplete's own wrapper has written the expanded result into
            // the widget by now; repaint the face from it.
            this.__fxFace?.sync();
            return ret;
        };
    },

    loadedGraphNode(node) {
        if (node?.comfyClass !== "WildcardProcessor") return;
        if (!app.configuringGraph) return sweepStaleIO(node);
        let tries = 0;
        const t = setInterval(() => {
            if (!app.configuringGraph || ++tries > 600) {
                clearInterval(t);
                if (!app.configuringGraph) sweepStaleIO(node);
            }
        }, 50);
    },
});
