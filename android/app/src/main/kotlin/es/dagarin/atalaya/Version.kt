package es.dagarin.atalaya

import android.content.Context

/** Versión instalada de Atalaya (p. ej. «1.0.1»). */
fun Context.appVersionName(): String =
    runCatching { packageManager.getPackageInfo(packageName, 0).versionName }.getOrNull() ?: ""
