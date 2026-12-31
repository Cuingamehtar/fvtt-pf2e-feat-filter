import { CompendiumBrowserIndexData } from "@7h3laughingman/pf2e-types";
import { ActorTracker, MODULE_ID } from "./module";

let currentActor: ActorTracker;

function paintBrowserElements() {
    if (game.pf2e.compendiumBrowser.activeTab.tabName !== "feat") return;
    const filterResults = game.pf2e.compendiumBrowser.tabs.feat
        .results as CompendiumBrowserIndexData;
    const hide = game.settings.get(MODULE_ID, "filter-mode") === "hide";
    const disabledStyle = hide ? "ff-hidden" : "ff-stripes-bad";
    const maxedStyle = hide ? "ff-hidden" : "ff-stripes-maxed";
    const elements = document.querySelectorAll(
        "div#compendium-browser ul.result-list li",
    );

    /* console.log(
        `filter: ${filterResults.length}, elements: ${elements.length}`
    );*/
    for (let i = 0; i < elements.length; i++) {
        const feat = filterResults[i];
        const isMaxed = currentActor.maxedFeats?.has(feat.uuid);
        const isAllowed =
            currentActor.rollOptions == null ||
            (CONFIG[MODULE_ID].predicates[feat.uuid]?.every(
                (p) => p == null || p.test(currentActor.rollOptions!),
            ) ??
                true);
        const element = elements[i];
        if (!isAllowed) {
            element.classList.remove("ff-stripes-maxed", "ff-hidden");
            element.classList.add("ff", disabledStyle);
        } else if (isMaxed) {
            element.classList.remove("ff-stripes-bad", "ff-hidden");
            element.classList.add("ff", maxedStyle);
        } else {
            element.classList.remove(
                "ff-stripes-bad",
                "ff-hidden",
                "ff-stripes-maxed",
            );
        }
    }
}

const debouncedPaint = foundry.utils.debounce(paintBrowserElements, 20);

const browserObserver = new MutationObserver((_record, observer) => {
    const list = document.querySelector(
        "div#compendium-browser ul.result-list",
    );
    if (list) {
        observer.disconnect();
        DEV: console.log(`${MODULE_ID} | Browser observer disconnected`);
        listObserver.observe(list, { childList: true });
        DEV: console.log(`${MODULE_ID} | List observer connected`);
        debouncedPaint();
    }
});

Hooks.on("pf2e-feat-filter.characterAssigned", () => debouncedPaint());

const listObserver = new MutationObserver(() => {
    debouncedPaint();
});

export function hookBrowser(ca: ActorTracker) {
    currentActor = ca;
    Hooks.on("renderCompendiumBrowser", ((_browser: any, html: HTMLElement) => {
        const list = html.querySelector("ul.result-list");
        if (!list) {
            browserObserver.observe(html, {
                childList: true,
                subtree: true,
            });
            DEV: console.log(`${MODULE_ID} | Browser observer connected`);
        } else {
            setTimeout(paintBrowserElements, 50);
            listObserver.observe(list, { childList: true });
            DEV: console.log(`${MODULE_ID} | List observer connected`);
        }
    }) as UnknownHookCallback);

    Hooks.on("closeCompendiumBrowser", () => {
        browserObserver.disconnect();
        DEV: console.log(`${MODULE_ID} | Browser observer disconnected`);
        listObserver.disconnect();
        DEV: console.log(`${MODULE_ID} | List observer disconnected`);
    });
}
