<?php
declare(strict_types=1);

/**
 * Minimal message-catalog i18n for API error strings. The frontend sends
 * its active i18next language as X-App-Locale on every request (see
 * frontend/src/api/client.ts), which is more reliable than Accept-Language
 * since it reflects the user's in-app choice rather than browser/OS locale.
 */

const SUPPORTED_LOCALES = ['en', 'ar'];
const DEFAULT_LOCALE = 'en';

function current_locale(): string
{
    static $locale = null;
    if ($locale !== null) {
        return $locale;
    }

    $requested = $_SERVER['HTTP_X_APP_LOCALE'] ?? '';
    $requested = strtolower(trim(explode(',', $requested)[0] ?? ''));

    $locale = in_array($requested, SUPPORTED_LOCALES, true) ? $requested : DEFAULT_LOCALE;
    return $locale;
}

function load_catalog(string $locale): array
{
    static $catalogs = [];
    if (isset($catalogs[$locale])) {
        return $catalogs[$locale];
    }

    $path = __DIR__ . "/locales/{$locale}.php";
    $catalogs[$locale] = file_exists($path) ? require $path : [];
    return $catalogs[$locale];
}

/** Translate a message key for the current request's locale, with {{param}} interpolation. */
function t(string $key, array $params = []): string
{
    $catalog = load_catalog(current_locale());
    $message = $catalog[$key] ?? load_catalog(DEFAULT_LOCALE)[$key] ?? $key;

    foreach ($params as $name => $value) {
        $message = str_replace('{{' . $name . '}}', (string) $value, $message);
    }

    return $message;
}
