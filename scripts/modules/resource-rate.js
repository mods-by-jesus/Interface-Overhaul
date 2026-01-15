// Interface Overhaul - Resource Rate Display Module
// Displays resource production/consumption rates in the HUD

function initResourceRateDisplay() {
    const Vars = Packages.mindustry.Vars;
    const Styles = Packages.mindustry.ui.Styles;
    const UI = Packages.mindustry.core.UI;
    const Time = Packages.arc.util.Time;
    const Core = Packages.arc.Core;
    const Events = Packages.arc.Events;
    const WorldLoadEvent = Packages.mindustry.game.EventType.WorldLoadEvent;

    // State for tracking resource rates
    const history = {}; // Stores arrays of past resource counts for sliding window
    const ratesMap = {}; // Current calculated rates
    const snapshotInterval = 30; // Take a snapshot every 0.5 seconds (30 ticks)
    const windowSize = 6; // Keep 6 snapshots (3 seconds total window)
    let lastUpdate = 0;
    const myUsedItems = new Set(); // Track displayed items

    // Reset state when entering a new world
    Events.on(WorldLoadEvent, e => {
        myUsedItems.clear();
        for (let key in history) delete history[key];
        for (let key in ratesMap) delete ratesMap[key];
    });

    const coreItems = Vars.ui.hudfrag.coreItems;
    if (!coreItems) return;

    // Custom rebuild function
    function myRebuild() {
        coreItems.clear();
        coreItems.background(Styles.black6);
        coreItems.margin(4);

        const core = Vars.player.team().core();
        if (!core) return;

        let i = 0;

        Vars.content.items().each(item => {
            if (myUsedItems.has(item.name)) {
                // Icon
                coreItems.image(item.uiIcon).size(24).padRight(4);

                // Amount Label
                coreItems.label(() => {
                    return core ? UI.formatAmount(core.items.get(item)) : "0";
                }).padRight(4).minWidth(52).left().get();

                // Rate Label
                coreItems.label(() => {
                    const rate = ratesMap[item.name] || 0;
                    if (rate === 0) return "";

                    // 0 = /m (default), 1 = /s, 2 = Disabled
                    const unitVal = Core.settings.getInt("io-rate-unit", 0);
                    if (unitVal == 2) return ""; // Disabled

                    const unit = unitVal == 1 ? Core.bundle.get("io.hud.sec") : Core.bundle.get("io.hud.min");

                    const sign = rate > 0 ? "+" : "";
                    const color = rate > 0 ? "[stat]" : "[red]";
                    return color + sign + rate + unit + "[]";
                }).padRight(8).left();

                if (++i % 4 == 0) coreItems.row();
            }
        });
    }

    // Override update loop with rate tracking logic
    coreItems.update(() => {
        const core = Vars.player.team().core();

        // Update rates
        if (Time.time - lastUpdate >= snapshotInterval) {
            lastUpdate = Time.time;
            if (core) {
                Vars.content.items().each(item => {
                    const current = core.items.get(item);

                    // Initialize history queue for this item if needed
                    if (!history[item.name]) {
                        history[item.name] = [];
                    }

                    const queue = history[item.name];
                    queue.push(current);

                    // Maintain fixed window size
                    if (queue.length > windowSize) {
                        queue.shift();
                    }

                    // Calculate rate based on the oldest value in our window
                    if (queue.length > 1) {
                        const oldest = queue[0];
                        const diff = current - oldest;

                        // Time constant: How many seconds does the queue represent?
                        const seconds = (queue.length - 1) * (snapshotInterval / 60);

                        if (seconds > 0) {
                            const unitVal = Core.settings.getInt("io-rate-unit", 0);

                            if (unitVal == 2) {
                                ratesMap[item.name] = 0; // Disabled
                            } else {
                                const multiplier = unitVal == 1 ? 1 : 60;
                                ratesMap[item.name] = Math.round((diff / seconds) * multiplier);
                            }
                        }
                    } else {
                        ratesMap[item.name] = 0;
                    }
                });
            }
        }

        // Check for new items to add to display
        let changed = false;
        if (core) {
            Vars.content.items().each(item => {
                if (core.items.get(item) > 0 && !myUsedItems.has(item.name)) {
                    myUsedItems.add(item.name);
                    changed = true;
                }
            });
        }

        // Rebuild if layout changed
        if (changed) {
            myRebuild();
        }
    });
}

// Export the initialization function
exports.init = initResourceRateDisplay;
