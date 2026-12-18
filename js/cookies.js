document.addEventListener('DOMContentLoaded', function () {
    const banner = document.getElementById('cookieBanner');
    const acceptButton = document.getElementById('acceptCookies');
    const rejectButton = document.getElementById('rejectCookies');
    const saveButton = document.getElementById('saveCookiePreferences');
    const rejectOptionalButton = document.getElementById('rejectOptionalCookies');
    const acceptAllButton = document.getElementById('acceptAllOptionalCookies');
    const analyticsSwitch = document.getElementById('analyticsSwitch');
    const personalizationSwitch = document.getElementById('personalizationSwitch');
    const necessarySwitch = document.getElementById('necessarySwitch');
    const status = document.getElementById('cookiePreferencesStatus');
    const policyAccordion = document.getElementById('handle25');
    const GA_ID = 'G-QN34FFRZ06';
    const CONSENT_COOKIE = 'cookiesAccepted';
    const OLD_PREFERENCES_COOKIE = 'cookiePreferences';
    const analyticsLabel = document.querySelector('label[for="analyticsSwitch"]');
    const personalizationLabel = document.querySelector('label[for="personalizationSwitch"]');

    if (!banner || !acceptButton || !rejectButton || !analyticsSwitch || !personalizationSwitch) return;

    function setCookie(name, value, days) {
        const expires = new Date(Date.now() + days * 864e5).toUTCString();
        document.cookie =`${name}=${value}; expires=${expires}; path=/; SameSite=Lax`;
    }

    function getCookie(name) {
        const prefix = `${name}=`;
        const item = document.cookie.split('; ').find(row => row.startsWith(prefix));
        return item ? decodeURIComponent(item.substring(prefix.length)) : null;
    }

    function deleteCookie(name) {
        const host = window.location.hostname;

        const domains = [
            '',
            `; domain=${host}`,
            `; domain=.${host}`
        ];

        // També contemplem el domini principal en producció.
        if (host === 'dipta.cat' || host.endsWith('.dipta.cat')) {
            domains.push('; domain=.dipta.cat');
            domains.push('; domain=dipta.cat');
        }

        domains.forEach(domain => {
            document.cookie =
                `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}; SameSite=Lax`;
        });
    }

    function defaultPreferences() {
        return { necessary: true, analytics: false, personalization: false };
    }

    function readPreferences() {
        const storedConsent = getCookie(CONSENT_COOKIE);

        if (storedConsent) {
            // Format actual: les tres preferències dins d'una única galeta.
            try {
                const parsed = JSON.parse(storedConsent);
                if (parsed && typeof parsed === 'object') {
                    return {
                        necessary: true,
                        analytics: parsed.analytics === true,
                        personalization: parsed.personalization === true
                    };
                }
                if (parsed === true) return { necessary: true, analytics: true, personalization: false };
                if (parsed === false) return defaultPreferences();
            } catch (error) {
                // Compatibilitat amb el format antic: "true" o "false".
                console.warn('No s’han pogut llegir les preferències de galetes.', error);
            }
        }

        // Migració de la galeta intermèdia, si encara existeix al navegador.
        const oldPreferences = getCookie(OLD_PREFERENCES_COOKIE);
        if (oldPreferences) {
            try {
                const parsed = JSON.parse(oldPreferences);
                return {
                    necessary: true,
                    analytics: parsed.analytics === true,
                    personalization: parsed.personalization === true
                };
            } catch (error) {
                console.warn('No s’han pogut migrar les preferències anteriors.', error);
            }
        }

        return null;
    }

    function storePreferences(preferences) {
        const normalized = {
            necessary: true,
            analytics: preferences.analytics === true,
            personalization: preferences.personalization === true
        };
        // Una sola galeta pròpia, amb una durada d'un any, tal com consta a la política.
        setCookie(CONSENT_COOKIE, JSON.stringify(normalized), 365);
        // Elimina la galeta intermèdia de versions anteriors després de migrar-ne les dades.
        deleteCookie(OLD_PREFERENCES_COOKIE);
        return normalized;
    }

    function updateSwitchLabels() {
        if (analyticsLabel) {
            analyticsLabel.textContent = analyticsSwitch.checked
                ? 'Desactivar'
                : 'Activar';
        }

        if (personalizationLabel) {
            personalizationLabel.textContent = personalizationSwitch.checked
                ? 'Desactivar'
                : 'Activar';
        }
    }

    analyticsSwitch.addEventListener('change', updateSwitchLabels);
    personalizationSwitch.addEventListener('change', updateSwitchLabels);

    function updateControls(preferences) {
        necessarySwitch.checked = true;
        analyticsSwitch.checked = preferences.analytics;
        personalizationSwitch.checked = preferences.personalization;

        updateSwitchLabels();
    }

    function loadGoogleAnalytics() {
        window[`ga-disable-${GA_ID}`] = false;
        if (document.getElementById('ga-script')) return;

        window.dataLayer = window.dataLayer || [];
        window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
        window.gtag('js', new Date());
        window.gtag('config', GA_ID);

        const script = document.createElement('script');
        script.id = 'ga-script';
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
        script.onerror = function () {
            console.error('No s’ha pogut carregar Google Analytics.');
        };
        document.head.appendChild(script);
    }

    function unloadGoogleAnalytics() {
        window[`ga-disable-${GA_ID}`] = true;
        const script = document.getElementById('ga-script');
        if (script) script.remove();
        ['_ga', '_gid', '_gat', '_ga_QN34FFRZ06', '_gat_gtag_UA_112997138_15'].forEach(deleteCookie);
    }

    function applyPreferences(preferences) {
        if (preferences.analytics) loadGoogleAnalytics();
        else unloadGoogleAnalytics();
        // No hi ha cap servei de personalització identificat actualment al web.
    }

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

    function saveCurrentPreferences() {
        const preferences = storePreferences({
            analytics: analyticsSwitch.checked,
            personalization: personalizationSwitch.checked
        });
        updateControls(preferences);
        applyPreferences(preferences);
        closeBanner();
        if (status) status.textContent = 'Les preferències de galetes s’han desat.';
    }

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

    acceptButton.addEventListener('click', function () {
        analyticsSwitch.checked = true;
        personalizationSwitch.checked = true;
        saveCurrentPreferences();
    });

    rejectButton.addEventListener('click', function () {
        analyticsSwitch.checked = false;
        personalizationSwitch.checked = false;
        saveCurrentPreferences();
    });

    if (saveButton) saveButton.addEventListener('click', saveCurrentPreferences);
    if (rejectOptionalButton) rejectOptionalButton.addEventListener('click', function () {
        analyticsSwitch.checked = false;
        personalizationSwitch.checked = false;
        saveCurrentPreferences();
    });
    if (acceptAllButton) acceptAllButton.addEventListener('click', function () {
        analyticsSwitch.checked = true;
        personalizationSwitch.checked = true;
        saveCurrentPreferences();
    });

    // Obre primer l'acordió i després desplaça fins al panell de configuració.
    // Si fem el scroll abans que acabi l'obertura, l'ancoratge queda desplaçat.
    document.querySelectorAll('.cookie-settings-link, a[href="#cookies-settings"]').forEach(link => {
        link.addEventListener('click', function (event) {
            const settingsPanel = document.getElementById('cookies-settings');
            if (!settingsPanel || !policyAccordion) return;

            event.preventDefault();
            const wasClosed = !policyAccordion.checked;
            policyAccordion.checked = true;

            const scrollToSettings = function () {
                settingsPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
