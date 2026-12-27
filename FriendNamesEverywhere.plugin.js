/**
 * @name FriendNamesEverywhere
 * @author Minheur2000
 * @description Affiche les pseudos d'amis Discord partout dans l'interface.
 * @version 0.1.0
 * @invite Hvr5Pa22NW
 * @authorId 1095678128195653772
 * @source https://github.com/Minheur2000/friendNamesEverywhere
 */

module.exports = class FriendNamesEverywhere {
    constructor() {
        this.api = new BdApi("FriendNamesEverywhere");
        this.relationshipStore = null;
        this.guildMemberStore = null;
        this.userStore = null;
        this.changeListener = null;
        this.nicknameRevision = 0;
        this.memberCache = new WeakMap();
        this.membersCache = new WeakMap();
    }

    start() {
        const {Webpack, Patcher} = this.api;
        this.relationshipStore = Webpack.getStore("RelationshipStore");
        this.guildMemberStore = Webpack.getStore("GuildMemberStore");
        this.userStore = Webpack.getStore("UserStore");

        if (!this.relationshipStore || typeof this.relationshipStore.getNickname !== "function") {
            console.warn("[FriendNamesEverywhere] RelationshipStore.getNickname is unavailable; friend nicknames cannot be read.");
            return;
        }

        let patchCount = 0;
        const patch = (target, method, callback) => {
            if (!target || typeof target[method] !== "function") {
                console.warn(`[FriendNamesEverywhere] ${method} is unavailable; some names may remain unchanged.`);
                return;
            }
            if (Patcher.after(target, method, callback)) patchCount++;
        };
        const getFriendNickname = userId => {
            if (userId == null) return null;
            const nickname = this.relationshipStore.getNickname(userId);
            return typeof nickname === "string" && nickname.length > 0 ? nickname : null;
        };

        const usernameUtils = Webpack.getModule(module =>
            typeof module?.getName === "function" && typeof module?.useName === "function"
        );
        if (usernameUtils) {
            patch(usernameUtils, "getName", (_this, args, result) =>
                getFriendNickname(args[0]?.id ?? args[0]) ?? result
            );
            patch(usernameUtils, "useName", (_this, args, result) =>
                getFriendNickname(args[0]?.id ?? args[0]) ?? result
            );
        }
        else {
            console.warn("[FriendNamesEverywhere] UsernameUtils was not found; some name surfaces may remain unchanged.");
        }

        patch(this.guildMemberStore, "getNick", (_this, args, result) =>
            getFriendNickname(args[1]) ?? result
        );
        patch(this.guildMemberStore, "getMember", (_this, args, member) => {
            if (!member || typeof member !== "object") return member;
            const nickname = getFriendNickname(args[1] ?? member.userId);
            if (!nickname) return member;

            const cached = this.memberCache.get(member);
            if (cached?.nickname === nickname) return cached.copy;

            const copy = {...member, nick: nickname};
            this.memberCache.set(member, {nickname, copy});
            return copy;
        });
        patch(this.guildMemberStore, "getMembers", (_this, _args, members) => {
            if (!Array.isArray(members)) return members;

            const cached = this.membersCache.get(members);
            if (cached?.revision === this.nicknameRevision) return cached.result;

            let result = members;
            for (let index = 0; index < members.length; index++) {
                const member = members[index];
                const nickname = getFriendNickname(member?.userId);
                if (!nickname || !member || typeof member !== "object") continue;
                if (result === members) result = members.slice();
                const memberCache = this.memberCache.get(member);
                result[index] = memberCache?.nickname === nickname
                    ? memberCache.copy
                    : {...member, nick: nickname};
                this.memberCache.set(member, {nickname, copy: result[index]});
            }

            this.membersCache.set(members, {revision: this.nicknameRevision, result});
            return result;
        });

        if (typeof this.relationshipStore.addChangeListener === "function") {
            this.changeListener = () => {
                this.nicknameRevision++;
            };
            this.relationshipStore.addChangeListener(this.changeListener);
        }

        if (patchCount === 0) {
            console.warn("[FriendNamesEverywhere] No Discord name methods could be patched.");
        }
        this.refreshNameSurfaces();
    }

    refreshNameSurfaces() {
        for (const store of [this.userStore, this.relationshipStore, this.guildMemberStore]) {
            if (typeof store?.emitChange === "function") store.emitChange();
        }
    }

    stop() {
        if (this.changeListener && typeof this.relationshipStore?.removeChangeListener === "function") {
            this.relationshipStore.removeChangeListener(this.changeListener);
        }

        this.api.Patcher.unpatchAll();
        this.nicknameRevision++;
        this.refreshNameSurfaces();
        this.relationshipStore = null;
        this.guildMemberStore = null;
        this.userStore = null;
        this.changeListener = null;
        this.memberCache = new WeakMap();
        this.membersCache = new WeakMap();
    }
};
