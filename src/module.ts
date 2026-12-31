import { registerHighlightPrerequisites } from "./feat-sheet";
import { hookBrowser } from "./monitor";
import { preprocessPredicate } from "./predicates";
import { getExtendedRollOptions } from "./roll-options";
import {
    ActorPF2e,
    CharacterPF2e,
    CharacterSheetPF2e,
    CompendiumBrowserFeatTab,
    FeatPF2e,
    ItemPF2e,
    PickAThingPrompt,
    Predicate,
    PredicateStatement,
} from "@7h3laughingman/pf2e-types";
import {
    downloadAutoPrereqsForPackage,
    downloadPrerequisitesForPackage,
    getAllFeatPrerequisitesDev,
} from "./exporter";
import { PredicateGuesser } from "./guesser";

export const MODULE_ID = "pf2e-feat-filter";

export type ModuleConfig = {
    predicates: Record<ItemUUID, (Predicate | null)[]>;
};

export type ActorTracker = {
    id: string | null;
    rollOptions: string[] | null;
    maxedFeats: Set<ItemUUID> | null;
};

const currentActor: ActorTracker = {
    id: null,
    rollOptions: null,
    maxedFeats: null,
};

type ModuleFlags = {
    files?: string[];
};

async function loadPredicates() {
    const files =
        (
            game.modules.get(MODULE_ID)?.flags?.[MODULE_ID] as
                | ModuleFlags
                | undefined
        )?.files ?? [];
    const otherSystem = game.system.id == "pf2e" ? "sf2e" : "pf2e";
    const anachronism = `${otherSystem}-anachronism`;
    const data = await Promise.all(
        files
            .filter(
                (f) =>
                    game.system.id === f ||
                    game.modules.get(f)?.active ||
                    (f == otherSystem && game.modules.get(anachronism)?.active),
            )
            .map(
                (f) =>
                    foundry.utils.fetchJsonWithTimeout(
                        `modules/pf2e-feat-filter/data/${f}.json`,
                    ) as Promise<
                        Record<ItemUUID, (PredicateStatement[] | null)[]>
                    >,
            ),
    );

    const predicates = (CONFIG[MODULE_ID].predicates ??= {});
    for (const d of data) {
        let uuid: keyof typeof d;
        for (uuid in d) {
            const predicate = d[uuid as ItemUUID].map(
                preprocessPredicate,
            ) as (Predicate | null)[];
            if (predicate.some(Boolean)) {
                predicates[
                    (foundry.utils.parseUuid(uuid)?.uuid as ItemUUID) ?? uuid
                ] = predicate;
            }
        }
    }
    console.log(`${MODULE_ID} | Loaded prerequisites`);
    Hooks.call(`${MODULE_ID}.prerequisitesReady`);
}
async function refreshList() {
    const list = document.querySelector(
        'div#compendium-browser div.browser-tab[data-tab-name="feat"] ul.result-list',
    );
    if (!list) return;
    game.pf2e.compendiumBrowser.tabs.feat.filterData.checkboxes.skills.selected =
        game.pf2e.compendiumBrowser.tabs.feat.filterData.checkboxes.skills.selected.map(
            (e) => e,
        );
}

function patchCompendium() {
    if (!libWrapper) return ui.notifications.error("Need libwrapper active");

    if (game.settings.get(MODULE_ID, "guess-unmapped-prerequisites")) {
        const isCompendiumCollection = (
            pack:
                | fd.abstract.DocumentCollection<fd.abstract.ClientDocument>
                | undefined,
        ): pack is CompendiumCollection =>
            pack?.constructor.name === "CompendiumCollection";

        libWrapper.register(
            MODULE_ID,
            "game.pf2e.compendiumBrowser.tabs.feat.loadData",
            async function (
                this: CompendiumBrowserFeatTab,
                wrapped: CompendiumBrowserFeatTab["loadData"],
            ) {
                await wrapped();
                const feats = this.indexData;
                const packs = Array.from(
                    new Set(
                        feats.map(
                            (f) => foundry.utils.parseUuid(f.uuid)?.collection,
                        ),
                    ),
                );
                for await (const p of packs) {
                    if (!p) continue;
                    if (isCompendiumCollection(p)) {
                        await p.getIndex({ fields: ["system.prerequisites"] });
                    }
                }
                for (const entry of this.indexData) {
                    const prerequisites = ((
                        foundry.utils.fromUuidSync(
                            entry.uuid as ItemUUID,
                        ) as FeatPF2e
                    )?.system.prerequisites?.value ?? []) as {
                        value: string;
                    }[];
                    entry.prerequisites = prerequisites.map((p) => p.value);
                    const predicates = CONFIG[MODULE_ID].predicates[entry.uuid];
                    if (predicates) {
                        prerequisites.map((p, i) =>
                            PredicateGuesser.add(p.value, predicates[i]),
                        );
                    }
                }
                for (const entry of this.indexData) {
                    if (entry.prerequisites.length == 0) continue;
                    const predicates = CONFIG[MODULE_ID].predicates;
                    if (predicates[entry.uuid]) continue;
                    predicates[entry.uuid] = (
                        entry.prerequisites as string[]
                    ).map((p) => PredicateGuesser.get(p));
                }
            },
        );
    }
}

function assignCharacter(character?: CharacterPF2e) {
    const actor =
        character ??
        (() => {
            const defaultToCharacter = game.settings.get(
                MODULE_ID,
                "defaults-to-character",
            );
            const mustHaveSheetOpen = game.settings.get(
                MODULE_ID,
                "must-have-sheet-open",
            );
            return [
                ...canvas.tokens.controlled
                    .filter((t) => t)
                    .map((t) => t.actor),
                ...(defaultToCharacter && game.user.character
                    ? [game.user.character]
                    : []),
            ]
                .filter((a) => a?.isOfType("character"))
                .find(
                    (a) =>
                        a!.isOwner &&
                        (!mustHaveSheetOpen || a!.sheet?.rendered),
                );
        })();
    if (!actor || !actor.isOfType?.("character")) {
        DEV: console.debug("PF2e Feat Filter | Filter reset");
        currentActor.id = null;
        currentActor.rollOptions = null;
        currentActor.maxedFeats = null;
        Hooks.callAll("pf2e-feat-filter.characterAssigned", currentActor);
        refreshList();
        return;
    }
    const newRollOptions = getExtendedRollOptions(actor);
    if (
        actor.id == currentActor.id &&
        currentActor.rollOptions?.every((o, i) => o === newRollOptions[i])
    )
        return;
    DEV: console.debug(`PF2e Feat Filter | Filter for: ${actor.name}`);
    currentActor.id = actor.id;
    currentActor.rollOptions = newRollOptions;
    currentActor.maxedFeats = maxedFeats(actor);
    Hooks.callAll("pf2e-feat-filter.characterAssigned", currentActor);
    refreshList();
}

Hooks.on("ready", async () => {
    registerSettings();

    const manifest = game.modules.get(
        MODULE_ID,
    ) as (typeof game.modules.contents)[0] & {
        api: { [id: string]: Function };
    };
    CONFIG[MODULE_ID] = { predicates: {} };

    await loadPredicates();

    manifest.api = {
        getAllFeatPrerequisitesDev,
        getExtendedRollOptions,
        downloadPrerequisitesForPackage,
        downloadAutoPrereqsForPackage,
    };

    // Debounce so it doesn't reset to default when selecting a new token
    const debouncedAssign = foundry.utils.debounce(
        (character?: CharacterPF2e) => assignCharacter(character),
        50,
    );

    Hooks.on("updateActor", ((actor: ActorPF2e) => {
        if (actor.id == currentActor.id) {
            debouncedAssign();
        }
    }) as UnknownHookCallback);

    [
        "controlToken",
        "renderCharacterSheetPF2e",
        "closeCharacterSheetPF2e",
    ].forEach((hook) => Hooks.on(hook, () => debouncedAssign()));
    ["createItem", "deleteItem", "updateItem"].forEach((hook) =>
        Hooks.on(hook, ((item: ItemPF2e) => {
            if (
                item.parent?.type === "character" &&
                item.parent.id === currentActor.id
            ) {
                debouncedAssign();
            }
        }) as UnknownHookCallback),
    );

    libWrapper.register(
        MODULE_ID,
        "foundry.appv1.api.Application.prototype.bringToFront",
        function (
            this:
                | CharacterSheetPF2e<CharacterPF2e>
                | foundry.appv1.api.Application,
            wrapped: () => void,
        ) {
            wrapped();
            if (
                this.constructor.name == "CharacterSheetPF2e" &&
                "document" in this &&
                this.document.isOfType("character") &&
                this.document.isOwner
            )
                debouncedAssign(this.document);
        },
        "MIXED",
    );

    registerHighlightPrerequisites(currentActor);
    patchCompendium();

    hookBrowser(currentActor);
});

function registerSettings() {
    game.settings.register(MODULE_ID, "filter-mode", {
        name: "pf2e-feat-filter.settings.filter-mode.name",
        hint: "pf2e-feat-filter.settings.filter-mode.hint",
        scope: "user",
        type: new foundry.data.fields.StringField({
            choices: {
                mark: "pf2e-feat-filter.settings.filter-mode.mark",
                hide: "pf2e-feat-filter.settings.filter-mode.hide",
            },
            nullable: false,
            blank: false,
            initial: "mark",
            required: true,
        }),
        config: true,
        requiresReload: false,
        onChange: () => assignCharacter(),
    });

    game.settings.register(MODULE_ID, "choice-set-filter-mode", {
        name: "pf2e-feat-filter.settings.choice-set-filter-mode.name",
        hint: "pf2e-feat-filter.settings.choice-set-filter-mode.hint",
        scope: "user",
        type: new foundry.data.fields.StringField({
            choices: {
                none: "pf2e-feat-filter.settings.choice-set-filter-mode.none",
                same: "pf2e-feat-filter.settings.choice-set-filter-mode.same",
                mark: "pf2e-feat-filter.settings.choice-set-filter-mode.mark",
                hide: "pf2e-feat-filter.settings.choice-set-filter-mode.hide",
            },
            nullable: false,
            blank: false,
            initial: "mark",
            required: true,
        }),
        config: true,
        requiresReload: false,
    });

    game.settings.register(MODULE_ID, "highlight-on-feat-sheet", {
        name: "pf2e-feat-filter.settings.highlight-on-feat-sheet.name",
        hint: "pf2e-feat-filter.settings.highlight-on-feat-sheet.hint",
        scope: "user",
        type: Boolean,
        config: true,
        default: true,
        requiresReload: false,
        onChange: () => assignCharacter(),
    });

    game.settings.register(MODULE_ID, "defaults-to-character", {
        name: "pf2e-feat-filter.settings.defaults-to-character.name",
        hint: "pf2e-feat-filter.settings.defaults-to-character.hint",
        scope: "user",
        type: Boolean,
        config: true,
        default: false,
        requiresReload: false,
        onChange: () => assignCharacter(),
    });

    game.settings.register(MODULE_ID, "must-have-sheet-open", {
        name: "pf2e-feat-filter.settings.must-have-sheet-open.name",
        hint: "pf2e-feat-filter.settings.must-have-sheet-open.hint",
        scope: "user",
        type: Boolean,
        config: true,
        default: false,
        requiresReload: false,
        onChange: () => assignCharacter(),
    });

    game.settings.register(MODULE_ID, "use-extended-predicates", {
        name: "pf2e-feat-filter.settings.use-extended-predicates.name",
        hint: "pf2e-feat-filter.settings.use-extended-predicates.hint",
        scope: "user",
        type: Boolean,
        config: true,
        default: true,
        requiresReload: true,
    });

    game.settings.register(MODULE_ID, "ignore-specific-lores", {
        name: "pf2e-feat-filter.settings.ignore-specific-lores.name",
        hint: "pf2e-feat-filter.settings.ignore-specific-lores.hint",
        scope: "user",
        type: Boolean,
        config: true,
        default: false,
        requiresReload: true,
    });

    game.settings.register(MODULE_ID, "guess-unmapped-prerequisites", {
        name: "pf2e-feat-filter.settings.guess-unmapped-prerequisites.name",
        hint: "pf2e-feat-filter.settings.guess-unmapped-prerequisites.hint",
        scope: "user",
        type: Boolean,
        config: true,
        default: false,
        requiresReload: true,
    });
}

Hooks.on("renderPickAThingPrompt", (<T extends string | number | object>(
    app: PickAThingPrompt<T>,
    window: HTMLElement,
) => {
    const s = game.settings.get(MODULE_ID, "choice-set-filter-mode");
    if (s == "none") return;

    const actor = app.item?.parent;
    if (!actor || !actor.isOfType("character")) return;
    let actorRollOptions;

    const allowMask = app.choices.map((choice) => {
        if (typeof choice.value !== "string") return true;
        if (!choice.value.startsWith("Compendium.")) return true;
        const uuid = choice.value as ItemUUID;
        const rollOptions = (actorRollOptions ??=
            getExtendedRollOptions(actor));
        const predicates = CONFIG[MODULE_ID].predicates[uuid];
        if (!predicates) return true;
        return predicates.every((p) => p == null || p.test(rollOptions));
    });

    if (allowMask.every(Boolean)) return;

    const mode = ((m) => {
        if (m == "same") return game.settings.get(MODULE_ID, "filter-mode");
        return m;
    })(s);

    const buttons = window.querySelector("section.choice-buttons");
    if (buttons) {
        if (mode === "mark") {
            buttons.querySelectorAll("button.select-button").forEach((b, i) => {
                if (!allowMask[i])
                    b.classList.add("ff-stripes-choiceset-button");
            });
        } else if (mode === "hide") {
            buttons.querySelectorAll("div.choice").forEach((d, i) => {
                if (!allowMask[i]) d.classList.add("ff-hidden");
            });
        }
    } else {
        // Its a drop-down menu, and the contents haven't loaded fully.
        // We need to wait for the contents to be there before we can modify the style
        const style =
            mode == "mark" ? "ff-stripes-choiceset-dropdown" : "ff-hidden";

        const mut = new MutationObserver((_mutations, observer) => {
            if (!document.querySelector(`div[id="${window.id}"]`)) {
                observer.disconnect();
            }
            if (window.querySelector("div.sv-dropdown-scroll")) {
                observer.disconnect();

                app.choices.forEach((choice, i) => {
                    if (typeof choice.value !== "string") return;
                    if (!choice.value.startsWith("Compendium.")) return;
                    const uuid = choice.value as ItemUUID;
                    const rollOptions = (actorRollOptions ??=
                        getExtendedRollOptions(actor));
                    const predicates = CONFIG[MODULE_ID].predicates[uuid];
                    if (!predicates) return;
                    if (
                        !predicates.every(
                            (p) => p == null || p.test(rollOptions),
                        )
                    ) {
                        const el = window.querySelector(`div[data-pos="${i}"]`);

                        el?.classList.add(style);
                    }
                });
            }
        });

        mut.observe(window, { childList: true, subtree: true });
    }
}) as UnknownHookCallback);

function maxedFeats(actor: CharacterPF2e): Set<ItemUUID> {
    const feats = actor.itemTypes.feat;
    const maxed = new Set<ItemUUID>();
    const skipped = new Set<ItemUUID>();
    for (const feat of feats) {
        const maxTakable = feat.system.maxTakable as number | null;
        if (maxTakable == null) continue;
        const uuid = feat._stats.compendiumSource;
        if (!uuid || maxed.has(uuid) || skipped.has(uuid)) continue;
        if (
            feats.filter((f) => f._stats.compendiumSource === uuid).length >=
            maxTakable
        ) {
            maxed.add(uuid);
        } else {
            skipped.add(uuid);
        }
    }
    return maxed;
}
