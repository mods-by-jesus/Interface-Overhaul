// Interface Overhaul - Turret Range Overlay Module
// Displays range circles for all allied turrets

function initTurretRange() {
    const Core = Packages.arc.Core;
    const Events = Packages.arc.Events;
    const Lines = Packages.arc.graphics.g2d.Lines;
    const Draw = Packages.arc.graphics.g2d.Draw;
    const Color = Packages.arc.graphics.Color;
    const KeyCode = Packages.arc.input.KeyCode;
    const Groups = Packages.mindustry.gen.Groups;
    const Vars = Packages.mindustry.Vars;
    const Trigger = Packages.mindustry.game.EventType.Trigger;

    // Mindustry/Arc Trigger enum might be in a wrapper
    // We'll use "draw" event via string if enum fails, or look for specific draw triggers
    // Actually, Events.run(Trigger.draw, ...)

    // Check if we can access Trigger.draw
    // In JS, we might need to find where Trigger is defined.
    // Usually Packages.arc.Events.Trigger.draw

    let enabled = false;
    let currentKey = KeyCode.h;
    let requiredModifiers = []; // List of string: "Shift", "Ctrl", "Alt"
    let lastKeyString = "H";

    function parseKeyString(str) {
        const parts = str.split(" + ");
        const keyPart = parts[parts.length - 1];
        const mods = parts.slice(0, parts.length - 1);

        requiredModifiers = mods; // e.g. ["Shift", "Ctrl"]

        try {
            const values = KeyCode.values();
            let found = false;
            for (let i = 0; i < values.length; i++) {
                if (values[i].toString().equalsIgnoreCase(keyPart)) {
                    currentKey = values[i];
                    found = true;
                    break;
                }
            }
            if (!found) currentKey = KeyCode.h;
        } catch (e) {
            currentKey = KeyCode.h;
        }
    }

    function checkModifiers() {
        for (let i = 0; i < requiredModifiers.length; i++) {
            let mod = requiredModifiers[i];
            let pressed = false;
            if (mod === "Shift" && (Core.input.keyDown(KeyCode.shiftLeft) || Core.input.keyDown(KeyCode.shiftRight))) pressed = true;
            if (mod === "Ctrl" && (Core.input.keyDown(KeyCode.controlLeft) || Core.input.keyDown(KeyCode.controlRight))) pressed = true;
            if (mod === "Alt" && (Core.input.keyDown(KeyCode.altLeft) || Core.input.keyDown(KeyCode.altRight))) pressed = true;
            if (!pressed) return false;
        }
        return true;
    }

    // Update key binding from settings
    function updateKey() {
        const keyName = Core.settings.getString("io-turret-range-hotkey", "H");
        if (keyName === lastKeyString) return;

        lastKeyString = keyName;
        parseKeyString(keyName);
    }

    // Initial load
    updateKey();

    // Listen for update to check key press
    Events.run(Trigger.update, () => {
        updateKey(); // Check for setting changes

        // Logic: Check key tap first, then verify modifiers are held
        if (Core.input.keyTap(currentKey)) {
            if (checkModifiers()) {
                enabled = !enabled;
            }
        }
    });

    // Draw overlay
    Events.run(Trigger.draw, () => {
        if (!enabled) return;
        if (!Vars.state.isGame()) return;

        Draw.draw(Packages.mindustry.graphics.Layer.overlayUI, () => {
            const team = Vars.player.team();

            // Iterate all buildings
            // Groups.build is Iterable
            Groups.build.each(b => {
                if (b.team === team && b.block instanceof Packages.mindustry.world.blocks.defense.turrets.Turret) {
                    // Check if block has range
                    // In JS, 'b' is a Building. 'b.range()' might avail if it casts to TurretBuild ??
                    // Actually, Turret block has 'range'. Building logic handles efficiency.

                    const range = b.block.range;

                    Lines.stroke(1);
                    Draw.color(Color.green); // or team color
                    Draw.alpha(0.3);
                    Lines.circle(b.x, b.y, range);
                    Draw.reset();
                }
            });
        });
    });
}

exports.init = initTurretRange;
