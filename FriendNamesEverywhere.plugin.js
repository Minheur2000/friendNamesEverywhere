/**
 * @name FriendNamesEverywhere
 * @author Minheur2000
 * @description Define friend names and see them everywhere.
 * @version 0.0.1
 * @invite Hvr5Pa22NW
 * @authorId 1095678128195653772
 * @source https://github.com/Minheur2000/friendNamesEverywhere
 */

module.exports = class {
    constructor(meta) {
        // setup before loading
    }

    start() {
        // Called when the plugin is activated (including after reloads)
        BdApi.UI.alert("Friend Names Everywhere!");
    }

    stop() {
        // Called when the plugin is deactivated
    }
}
