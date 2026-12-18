
document.addEventListener('DOMContentLoaded', function () {
    const banner = document.getElementById('cookieBanner');
    const acceptButton = document.getElementById('acceptCookies');
    const rejectButton = document.getElementById('rejectCookies');
    const saveButton = document.getElementById('saveCookiePreferences');
    const rejectOptionalButton = document.getElementById('rejectOptionalCookies');
    const acceptAllButton = document.getElementById('acceptAllOptionalCookies');

    const analyticsSwitch = document.getElementById('analyticsSwitch');
    const necessarySwitch = document.getElementById('necessarySwitch');

    const status = document.getElementById('cookiePreferencesStatus');
    const policyAccordion = document.getElementById('handle25');

    const GA_ID = 'G-QN34FFRZ06';
    const CONSENT_COOKIE = 'cookiesAccepted';
    const OLD_PREFERENCES_COOKIE = 'cookiePreferences';

    const analyticsLabel = document.querySelector(
        'label[for="analyticsSwitch"]'
    );

    if (!banner || !acceptButton || !rejectButton || !analyticsSwitch) return;

    // --------------------------------------------------
    // GALLETES
    // --------------------------------------------------

    function setCookie(name, value, days) {
        const expires = new Date(Date.now() + days * 864e5).toUTCString();

        document.cookie =
            `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
    }

    function getCookie(name) {
        const prefix = `${name}=`;

        const item = document.cookie
            .split('; ')
            .find(row => row.startsWith(prefix));

        return item
            ? decodeURIComponent(item.substring(prefix.length))
            : null;
    }

    function deleteCookie(name) {
        const host = window.location.hostname;

        // Dominis possibles: host actual i domini principal de producció.
        const domains = [
            '',
            `; domain=${host}`,
            `; domain=.${host}`
        ];

        if (host === 'dipta.cat' || host.endsWith('.dipta.cat')) {
            domains.push('; domain=dipta.cat');
            domains.push('; domain=.dipta.cat');
        }

        // Rutes possibles de les cookies.
        const paths = [
            '/',
            '/estudiarartidisseny',
            '/estudiarartidisseny/'
        ];

        // Prova totes les combinacions de domini i ruta.
        domains.forEach(domain => {
            paths.forEach(path => {
                document.cookie =
                    `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=${path}${domain}; SameSite=Lax`;
            });
        });
    }

    // --------------------------------------------------
    // PREFERÈNCIES
    // --------------------------------------------------

    function defaultPreferences() {
        return {
            necessary: true,
            analytics: false
        };
    }

    function readPreferences() {
        const storedConsent = getCookie(CONSENT_COOKIE);

        if (storedConsent) {
            try {
                const parsed = JSON.parse(storedConsent);

                if (parsed && typeof parsed === 'object') {
                    return {
                        necessary: true,
                        analytics: parsed.analytics === true
                    };
                }

                if (parsed === true) {
                    return {
                        necessary: true,
                        analytics: true
                    };
                }

                if (parsed === false) {
                    return defaultPreferences();
                }
            } catch (error) {
                console.warn(
                    'No s’han pogut llegir les preferències de galetes.',
                    error
                );
            }
        }

        // Migració de la galeta intermèdia de versions anteriors.
        const oldPreferences = getCookie(OLD_PREFERENCES_COOKIE);

        if (oldPreferences) {
            try {
                const parsed = JSON.parse(oldPreferences);

                return {
                    necessary: true,
                    analytics: parsed.analytics === true
                };
            } catch (error) {
                console.warn(
                    'No s’han pogut migrar les preferències anteriors.',
                    error
                );
            }
        }

        return null;
    }

    function storePreferences(preferences) {
        const normalized = {
            necessary: true,
            analytics: preferences.analytics === true
        };

        // Una sola galeta pròpia, amb una durada d'un any.
        setCookie(
            CONSENT_COOKIE,
            JSON.stringify(normalized),
            365
        );

        // Elimina la galeta intermèdia de versions anteriors.
        deleteCookie(OLD_PREFERENCES_COOKIE);

        return normalized;
    }

    // --------------------------------------------------
    // ETIQUETA DE L'INTERRUPTOR
    // --------------------------------------------------

    function updateSwitchLabels() {
        if (analyticsLabel) {
            analyticsLabel.textContent = analyticsSwitch.checked
                ? 'Desactivar'
                : 'Activar';
        }
    }

    // Canviar l'interruptor només modifica la selecció visual.
    // Les preferències no es desen ni s'apliquen fins que
    // l'usuari prem un dels botons corresponents.
    analyticsSwitch.addEventListener('change', updateSwitchLabels);

    function updateControls(preferences) {
        if (necessarySwitch) {
            necessarySwitch.checked = true;
        }

        analyticsSwitch.checked = preferences.analytics;

        updateSwitchLabels();
    }

    // --------------------------------------------------
    // GOOGLE ANALYTICS
    // --------------------------------------------------

    function loadGoogleAnalytics() {
        // Autoritza Google Analytics després del consentiment.
        window[`ga-disable-${GA_ID}`] = false;

        if (document.getElementById('ga-script')) return;

        window.dataLayer = window.dataLayer || [];

        window.gtag = window.gtag || function () {
            window.dataLayer.push(arguments);
        };

        window.gtag('js', new Date());
        window.gtag('config', GA_ID);

        const script = document.createElement('script');

        script.id = 'ga-script';
        script.async = true;
        script.src =
            `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;

        script.onerror = function () {
            console.error('No s’ha pogut carregar Google Analytics.');
        };

        document.head.appendChild(script);
    }

    function unloadGoogleAnalytics() {
        // Desactiva l'enviament de dades abans de retirar el script.
        window[`ga-disable-${GA_ID}`] = true;

        const script = document.getElementById('ga-script');

        if (script) {
            script.remove();
        }

        // Elimina les cookies conegudes de Google Analytics.
        [
            '_ga',
            '_gid',
            '_gat',
            '_ga_QN34FFRZ06',
            '_gat_gtag_UA_112997138_15'
        ].forEach(deleteCookie);
    }

    function applyPreferences(preferences) {
        if (preferences.analytics) {
            loadGoogleAnalytics();
        } else {
            unloadGoogleAnalytics();
        }
    }

    // --------------------------------------------------
    // BANNER
    // --------------------------------------------------

    function closeBanner() {
        banner.classList.remove('active');
        banner.classList.add('hidden');
        banner.setAttribute('hidden', '');
    }

    function openBanner() {
        banner.classList.remove('hidden');
        banner.classList.add('active');
        banner.removeAttribute('hidden');
    }

    // --------------------------------------------------
    // DESAR PREFERÈNCIES
    // --------------------------------------------------

    function saveCurrentPreferences() {
        const preferences = storePreferences({
            analytics: analyticsSwitch.checked
        });

        updateControls(preferences);
        applyPreferences(preferences);
        closeBanner();

        if (status) {
            status.textContent =
                'Les preferències de galetes s’han desat.';
        }
    }

    // --------------------------------------------------
    // INICIALITZACIÓ
    // --------------------------------------------------

    const initialPreferences = readPreferences();

    if (initialPreferences) {
        const saved = storePreferences(initialPreferences);

        updateControls(saved);
        applyPreferences(saved);
        closeBanner();
    } else {
        updateControls(defaultPreferences());
        unloadGoogleAnalytics();
        openBanner();
    }

    // --------------------------------------------------
    // BOTONS DEL BANNER
    // --------------------------------------------------

    acceptButton.addEventListener('click', function () {
        analyticsSwitch.checked = true;
        updateSwitchLabels();
        saveCurrentPreferences();
    });

    rejectButton.addEventListener('click', function () {
        analyticsSwitch.checked = false;
        updateSwitchLabels();
        saveCurrentPreferences();
    });

    // --------------------------------------------------
    // BOTONS DE CONFIGURACIÓ
    // --------------------------------------------------

    if (saveButton) {
        saveButton.addEventListener('click', saveCurrentPreferences);
    }

    if (rejectOptionalButton) {
        rejectOptionalButton.addEventListener('click', function () {
            analyticsSwitch.checked = false;
            updateSwitchLabels();
            saveCurrentPreferences();
        });
    }

    if (acceptAllButton) {
        acceptAllButton.addEventListener('click', function () {
            analyticsSwitch.checked = true;
            updateSwitchLabels();
            saveCurrentPreferences();
        });
    }

    // --------------------------------------------------
    // ENLLAÇ A LA CONFIGURACIÓ DE GALETES
    // --------------------------------------------------

    document.querySelectorAll(
        '.cookie-settings-link, a[href="#cookies-settings"]'
    ).forEach(link => {
        link.addEventListener('click', function (event) {
            const settingsPanel =
                document.getElementById('cookies-settings');

            if (!settingsPanel || !policyAccordion) return;

            event.preventDefault();

            const wasClosed = !policyAccordion.checked;

            policyAccordion.checked = true;

            const scrollToSettings = function () {
                settingsPanel.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            };

            // L'acordió té una transició CSS de 300 ms.
            if (wasClosed) {
                window.setTimeout(scrollToSettings, 350);
            } else {
                scrollToSettings();
            }
        });
    });
});
