/* =========================================================
   MindMate — script.js
   Features: Dark Mode, Nav Active State, Mobile Nav,
             Chatbot, Mood Tracker, Community Forum
   ========================================================= */

/* -------------------------
   Utilities
--------------------------*/
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function escapeHTML(str = "") {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
}

function nowISO() {
    return new Date().toISOString();
}

function timeAgo(date) {
    const d = new Date(date);
    const seconds = Math.floor((Date.now() - d.getTime()) / 1000);
    const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
    const units = [
        ["year", 31536000],
        ["month", 2592000],
        ["day", 86400],
        ["hour", 3600],
        ["minute", 60],
        ["second", 1],
    ];
    for (const [unit, secs] of units) {
        const value = Math.floor(seconds / secs);
        if (Math.abs(value) >= 1) return rtf.format(-value, unit);
    }
    return "just now";
}

/* -------------------------
   Theme: Dark Mode
--------------------------*/
const Theme = (() => {
    const STORAGE_KEY = "darkMode";

    function apply(enabled) {
        document.body.classList.toggle("dark-mode", !!enabled);
        const btn = $("#darkToggle");
        if (btn) btn.textContent = enabled ? "☀️" : "🌙";
        try {
            localStorage.setItem(STORAGE_KEY, !!enabled);
        } catch (e) { }
        document.documentElement.classList.remove("preload-dark");
    }

    function init() {
        let saved = null;
        try {
            saved = localStorage.getItem(STORAGE_KEY);
        } catch (e) { }
        apply(saved === "true");

        const btn = $("#darkToggle");
        if (btn) {
            btn.addEventListener("click", () => {
                apply(!document.body.classList.contains("dark-mode"));
            });
        }
    }

    return { init };
})();

/* -------------------------
   Navigation: Active Link
--------------------------*/
function initActiveNav() {
    const here = location.pathname.split("/").pop() || "index.html";
    $$(".nav a").forEach((a) => {
        const href = a.getAttribute("href");
        if (!href) return;
        const same = href === here || (here === "" && href === "index.html");
        if (same) a.classList.add("active");
        else a.classList.remove("active");
    });
}

/* -------------------------
   Mobile Nav (Hamburger)
--------------------------*/
function initMobileNav() {
    const nav = $(".nav");
    if (!nav) return;

    const toggleBtn = document.createElement("button");
    toggleBtn.className = "menu-toggle";
    toggleBtn.innerHTML = "☰"; // hamburger icon
    nav.parentElement.insertBefore(toggleBtn, nav);

    toggleBtn.addEventListener("click", () => {
        nav.classList.toggle("open");
        toggleBtn.innerHTML = nav.classList.contains("open") ? "✖" : "☰";
    });
}

/* -------------------------
   Chatbot
--------------------------*/
const Chatbot = (() => {
    const form = $("#chat-form");
    const input = $("#user-input");
    const box = $("#chat-box");

    if (!form || !input || !box) return { init: () => { } };

    const replies = [
        {
            test: /sad|down|low|cry|unhappy/i,
            text: "I’m sorry you’re feeling this way 💙. Want to try a calming breath with me?"
        },
        {
            test: /anxious|panic|stress|worry|overwhelmed/i,
            text: "Anxiety can feel heavy 🌿. Would you like a short grounding exercise (5-4-3-2-1)?"
        },
        {
            test: /angry|frustrated|mad|irritated/i,
            text: "Anger is valid 🔥. Sometimes a walk or journaling can help. Want a 2-minute reset?"
        },
        {
            test: /sleep|insomnia|tired/i,
            text: "Sleep troubles are tough 🌙. A calming routine may help. Want me to share one?"
        },
        {
            test: /happy|good|great|better|ok|fine/i,
            text: "Love to hear that 🎉. What’s making your day brighter?"
        },
        {
            test: /.*/,
            text: "Thanks for sharing 🤗. Want a tip, an exercise, or just to keep talking?"
        },
    ];

    function addMessage(text, type = "bot") {
        const div = document.createElement("div");
        div.className = type === "user" ? "user-msg" : "bot-msg";
        div.innerHTML = escapeHTML(text);
        box.appendChild(div);
        box.scrollTop = box.scrollHeight;
    }

    function typing(on) {
        let el = $(".typing", box);
        if (on && !el) {
            el = document.createElement("div");
            el.className = "bot-msg typing";
            el.textContent = "…";
            box.appendChild(el);
        } else if (!on && el) {
            el.remove();
        }
        box.scrollTop = box.scrollHeight;
    }

    function replyTo(userText) {
        const match = replies.find((r) => r.test.test(userText)) || replies.at(-1);
        typing(true);
        setTimeout(() => {
            typing(false);
            addMessage(match.text, "bot");
        }, Math.min(1500, 400 + userText.length * 20));
    }

    function init() {
        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const text = input.value.trim();
            if (!text) return;
            addMessage(text, "user");
            input.value = "";
            replyTo(text);
        });
    }

    return { init };
})();

/* -------------------------
   Mood Tracker
--------------------------*/
const Tracker = (() => {
    const form = $("#mood-form");
    if (!form) return { init: () => { } };

    const moodSel = $("#mood");
    const noteEl = $("#note");
    const STORAGE_KEY = "moodEntries";

    function getEntries() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        } catch (e) {
            return [];
        }
    }
    function setEntries(arr) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
        } catch (e) { }
    }

    function toast(msg) {
        let t = $("#toast");
        if (!t) {
            t = document.createElement("div");
            t.id = "toast";
            t.style.position = "fixed";
            t.style.left = "50%";
            t.style.bottom = "24px";
            t.style.transform = "translateX(-50%)";
            t.style.padding = "10px 14px";
            t.style.borderRadius = "10px";
            t.style.boxShadow = "0 6px 20px rgba(0,0,0,.15)";
            t.style.background = "var(--white)";
            t.style.color = "var(--text)";
            t.style.zIndex = "9999";
            document.body.appendChild(t);
        }
        t.textContent = msg;
        t.style.opacity = "1";
        setTimeout(() => (t.style.opacity = "0"), 2200);
    }

    function init() {
        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const mood = moodSel?.value || "";
            const note = noteEl?.value?.trim() || "";
            if (!mood) {
                toast("Please select a mood.");
                return;
            }
            const entries = getEntries();
            entries.push({ id: Date.now(), mood, note, createdAt: nowISO() });
            setEntries(entries);
            form.reset();
            toast("Mood saved ✨");

            let holder = $("#last-entry");
            if (!holder) {
                holder = document.createElement("p");
                holder.id = "last-entry";
                holder.style.marginTop = "10px";
                holder.style.fontSize = "0.95rem";
                form.parentElement.appendChild(holder);
            }
            holder.textContent = `Last saved: ${mood} — ${note ? `"${note}" — ` : ""}${timeAgo(entries.at(-1).createdAt)}`;
        });
    }

    return { init };
})();

/* -------------------------
   Community: Posts
--------------------------*/
const Community = (() => {
    const form = $(".new-post-form");
    const list = $(".forum-posts");
    if (!form || !list) return { init: () => { } };

    const STORAGE_KEY = "communityPosts";

    function getPosts() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        } catch (e) {
            return [];
        }
    }
    function setPosts(arr) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
        } catch (e) { }
    }

    function renderPost({ title, body, author, createdAt }) {
        const card = document.createElement("div");
        card.className = "post";
        card.innerHTML = `
          <h3>${escapeHTML(title)}</h3>
          <p>${escapeHTML(body)}</p>
          <span class="post-meta">Posted by @${escapeHTML(author)} · ${escapeHTML(
            timeAgo(createdAt)
        )}</span>
        `;
        list.prepend(card);
    }

    function loadExisting() {
        const posts = getPosts();
        posts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        posts.forEach(renderPost);
    }

    function init() {
        loadExisting();

        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const nameInput = $('input[placeholder="Your Name"]', form);
            const titleInput = $('input[placeholder="Post Title"]', form);
            const bodyInput = $("textarea", form);

            const author = (nameInput?.value || "Anon").trim() || "Anon";
            const title = (titleInput?.value || "").trim();
            const body = (bodyInput?.value || "").trim();

            if (!title || !body) {
                alert("Please provide both a title and a message.");
                return;
            }

            const post = { id: Date.now(), title, body, author, createdAt: nowISO() };

            const posts = getPosts();
            posts.push(post);
            setPosts(posts);

            renderPost(post);
            form.reset();
        });
    }

    return { init };
})();

/* -------------------------
   Init All (on DOM ready)
--------------------------*/
document.addEventListener("DOMContentLoaded", () => {
    Theme.init();
    initActiveNav();
    initMobileNav();
    Chatbot.init();
    Tracker.init();
    Community.init();
});
