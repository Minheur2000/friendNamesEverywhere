/**
 * @name FriendNamesEverywhere
 * @author Minheur2000
 * @description Define friend names and see them everywhere.
 * @version 0.0.1
 */

module.exports = class YourPlugin {
    start() {
        // Called when the plugin is activated (including after reloads)
        BdApi.UI.alert("Friend Names Everywhere!");
    }

    stop() {
        // Called when the plugin is deactivated
    }
}
