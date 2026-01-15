

(function () {
    const Core = Packages.arc.Core;
    const Input = Packages.arc.Input;
    const KeyCode = Packages.arc.input.KeyCode;
    const BaseDialog = Packages.mindustry.ui.dialogs.BaseDialog;
    const Styles = Packages.mindustry.ui.Styles;
    const Icon = Packages.mindustry.gen.Icon;
    const Tex = Packages.mindustry.gen.Tex;
    const Align = Packages.arc.util.Align;
    const Table = Packages.arc.scene.ui.layout.Table;
    const SettingsMenuDialog = Packages.mindustry.ui.dialogs.SettingsMenuDialog;
    const Setting = SettingsMenuDialog.SettingsTable.Setting;
    const Slider = Packages.arc.scene.ui.Slider;

    function isModifier(key) {
        return key === KeyCode.shiftLeft || key === KeyCode.shiftRight ||
            key === KeyCode.controlLeft || key === KeyCode.controlRight ||
            key === KeyCode.altLeft || key === KeyCode.altRight;
    }

    function getActiveModifiers() {
        let mods = [];
        if (Core.input.keyDown(KeyCode.shiftLeft) || Core.input.keyDown(KeyCode.shiftRight)) mods.push("Shift");
        if (Core.input.keyDown(KeyCode.controlLeft) || Core.input.keyDown(KeyCode.controlRight)) mods.push("Ctrl");
        if (Core.input.keyDown(KeyCode.altLeft) || Core.input.keyDown(KeyCode.altRight)) mods.push("Alt");
        return mods;
    }

    function formatKeybind(modifiers, key) {
        if (!key) return "None";
        let parts = modifiers.slice();
        parts.push(key.toString());
        return parts.join(" + ");
    }

    // Helper to create a setting that survives rebuilds
    function createSetting(name, builder) {
        return new JavaAdapter(Setting, {
            add: function (table) {
                builder(table);
            }
        }, name);
    }

    // Simple helper - Settings accepts Integer objects, not primitives
    function putInt(name, val) {
        // Just use the Integer object wrapper - Settings.put(String, Object) accepts this
        Core.settings.put(name, new Packages.java.lang.Integer(val | 0));
    }

    exports.addKeybind = function (table, prefName, defaultValue, title) {
        const setting = createSetting(prefName, (t) => {
            const currentVal = Core.settings.getString(prefName, defaultValue);

            t.row();
            t.add(title).left().padRight(40).padLeft(8);

            const btn = t.button(currentVal, Styles.flatTogglet, () => {
                showRebindDialog(prefName, btn);
            }).width(200).height(40).get();

            t.button(Icon.refresh, () => {
                Core.settings.put(prefName, defaultValue);
                btn.setText(defaultValue);
            }).width(40).padLeft(8);

            t.row();
        });

        // Add to the table's setting list so it persists on rebuild
        table.getSettings().add(setting);
        // Add visibly for the first time
        setting.add(table);
    };

    exports.addSlider = function (table, prefName, def, min, max, step, title, fmt) {
        // Set default if not exists
        if (!Core.settings.has(prefName)) {
            putInt(prefName, def);
        }

        const setting = createSetting(prefName, (t) => {
            const currentVal = Core.settings.getInt(prefName, def);

            t.row();
            const label = t.add(title).left().padRight(40).padLeft(8).get();

            const slider = new Slider(min, max, step, false);
            slider.setValue(currentVal);

            const valLabel = t.label(() => fmt(parseInt(slider.getValue()))).padLeft(10).width(160).left().get();

            slider.changed(() => {
                putInt(prefName, parseInt(slider.getValue()));
            });

            t.add(slider).width(200).padLeft(10);

            t.button(Icon.refresh, () => {
                slider.setValue(def);
                putInt(prefName, def);
            }).width(40).padLeft(8);

            t.row();
        });

        table.getSettings().add(setting);
        setting.add(table);
    };

    function showRebindDialog(prefName, updateButton) {
        const dialog = new BaseDialog("Press a key...");
        dialog.addCloseButton();

        const label = dialog.cont.add("Press any key combination...").color(Packages.arc.graphics.Color.lightGray).get();
        dialog.cont.row();
        const sub = dialog.cont.add("Waiting...").get();
        sub.setFontScale(1.5);

        dialog.keyDown(key => {
            if (key === KeyCode.escape) {
                dialog.hide();
                return;
            }

            if (isModifier(key)) {
                const mods = getActiveModifiers();
                sub.setText(mods.join(" + ") + " + ...");
                return;
            }

            const mods = getActiveModifiers();
            const res = formatKeybind(mods, key);

            Core.settings.put(prefName, res);
            Core.settings.forceSave();

            updateButton.setText(res);
            dialog.hide();
        });

        dialog.show();
    }
})();

