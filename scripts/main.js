// Interface Overhaul - Main Entry Point
// Modular mod structure for interface improvements

const Core = Packages.arc.Core;
const Vars = Packages.mindustry.Vars;
const Events = Packages.arc.Events;
const ClientLoadEvent = Packages.mindustry.game.EventType.ClientLoadEvent;

// Import modules
// Import modules
const resourceRate = require("modules/resource-rate");
const turretRange = require("modules/turret-range");
const uiUtils = require("modules/ui-utils");

Events.on(ClientLoadEvent, e => {
    // Safety check: Ensure UI and HUD are initialized
    if (!Vars.ui || !Vars.ui.hudfrag || !Vars.ui.hudfrag.coreItems) {
        print("Interface Overhaul: HUD not found. Mod disabled.");
        return;
    }

    // Add custom settings category with icon
    // Try using region name string instead of Drawable
    Vars.ui.settings.addCategory(Core.bundle.get("io.category"), "io-mod-io-settings", t => {
        // Resource Rate Display Settings - Custom Slider with Reset
        uiUtils.addSlider(t, "io-rate-unit", 1, 0, 2, 1, Core.bundle.get("setting.io-rate-unit.name"), i => {
            if (i == 0) return Core.bundle.get("io.unit.minute");
            if (i == 1) return Core.bundle.get("io.unit.second");
            return Core.bundle.get("io.unit.disabled");
        });

        // Turret Range Settings
        uiUtils.addKeybind(t, "io-turret-range-hotkey", "H", Core.bundle.get("setting.io-turret-range-hotkey.name"));
    });

    // Initialize modules
    resourceRate.init();
    turretRange.init();

    print("Interface Overhaul loaded successfully!");
});
