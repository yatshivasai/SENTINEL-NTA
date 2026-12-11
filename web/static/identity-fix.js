(() => {
    "use strict";

    const mark = "/static/icons/sentinel-nta-mark.png?v=4";
    const fullLogo = "/static/icons/sentinel-nta-logo.png?v=4";

    function fixSidebar() {
        const brand = document.querySelector(".sidebar .brand");
        if (!brand) return;

        const current = brand.querySelector(".brand-sidebar-logo");

        if (
            current &&
            current.getAttribute("src") === mark
        ) return;

        brand.className = "brand brand-lockup";

        brand.innerHTML = `
            <a class="brand-link"
               href="#overview"
               data-route="overview"
               aria-label="SENTINEL NTA home">

                <span class="brand-logo-box">
                    <img
                        class="brand-sidebar-logo"
                        src="${mark}"
                        alt="SENTINEL Orca">
                </span>

                <span class="brand-text">
                    <b>SENTINEL <em>NTA</em></b>
                    <i>NETWORK TRAFFIC ANALYZER</i>
                </span>

            </a>
        `;
    }

    function fixAbout() {
        const hero = document.querySelector(
            "#page-about .about-hero"
        );

        if (!hero) return;

        hero.classList.add("sentinel-about-hero-fixed");

        // Remove oversized background artwork.
        hero.style.setProperty(
            "background-image", "none", "important"
        );

        hero.style.setProperty(
            "background-color", "#FFFFFF", "important"
        );

        // Remove the old placeholder logo.
        hero.querySelectorAll(
            ".about-logo, .logo-big"
        ).forEach(element => element.remove());

        let image = hero.querySelector(".about-hero-logo");

        // Remove duplicate/oversized logo images.
        hero.querySelectorAll("img").forEach(element => {
            if (element !== image) element.remove();
        });

        if (!image) {
            image = document.createElement("img");
            image.className = "about-hero-logo";
            hero.insertBefore(image, hero.firstChild);
        }

        image.src = fullLogo;
        image.alt = "SENTINEL NTA — Network Traffic Analyzer";
        image.style.setProperty("display", "block", "important");
        image.style.setProperty("width", "100%", "important");
        image.style.setProperty("max-width", "720px", "important");
        image.style.setProperty("height", "auto", "important");
        image.style.setProperty("max-height", "240px", "important");
        image.style.setProperty("object-fit", "contain", "important");
        image.style.setProperty("object-position", "left center", "important");
        image.style.setProperty("margin", "0 0 25px", "important");
    }

    function apply() {
        fixSidebar();
        fixAbout();
    }

    // Apply immediately.
    apply();

    // Support dynamic page rendering and navigation.
    const observer = new MutationObserver(() => {
        requestAnimationFrame(apply);
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    window.addEventListener("pageshow", apply);

    console.info("[SENTINEL] Brand identity corrected.");
})();
