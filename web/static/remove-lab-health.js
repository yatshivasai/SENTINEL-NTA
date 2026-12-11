(() => {
    "use strict";

    function removeLabHealth() {
        const markers = [
            "network at a glance",
            "internal docker network",
            "soc-client",
            "soc-server",
            "soc-dns",
            "soc-scanner",
            "endpoint status is polled from docker"
        ];

        const elements = document.querySelectorAll(
            "body div, body section, body article, body aside"
        );

        const matches = [...elements].filter(element => {
            if (
                element.id === "page-overview" ||
                element.id === "sentinelPages" ||
                element.classList.contains("content") ||
                element.classList.contains("main")
            ) {
                return false;
            }

            const text = (element.innerText || element.textContent || "")
                .replace(/\s+/g, " ")
                .trim()
                .toLowerCase();

            return (
                text.length < 3000 &&
                markers.every(marker => text.includes(marker))
            );
        });

        if (!matches.length) return false;

        // Remove the smallest complete container containing
        // all of the unwanted Lab Health content.
        matches.sort((a, b) =>
            a.textContent.length - b.textContent.length
        );

        const target = matches[0];

        console.log(
            "[SENTINEL] Removing unwanted Lab Health section:",
            target
        );

        target.remove();

        return true;
    }

    let scheduled = false;

    function scheduleCleanup() {
        if (scheduled) return;

        scheduled = true;

        setTimeout(() => {
            scheduled = false;

            // Handle multiple duplicated instances safely.
            while (removeLabHealth()) {}
        }, 100);
    }

    function start() {
        scheduleCleanup();

        const observer = new MutationObserver(scheduleCleanup);

        observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
            characterData: true
        });

        console.log("[SENTINEL] Permanent Lab Health cleanup enabled.");
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start, {
            once: true
        });
    } else {
        start();
    }
})();
