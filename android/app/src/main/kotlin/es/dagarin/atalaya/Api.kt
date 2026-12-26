package es.dagarin.atalaya

import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URI
import java.net.URL
import java.net.URLDecoder

/** Resultado de intentar conectar con el servidor y canjear el código del dispositivo por una sesión. */
sealed class ApiResult {
    /** [cookie] es la cabecera Set-Cookie completa de la sesión; la WebView la usa tal cual. */
    data class Ok(val cookie: String, val device: String) : ApiResult()
    /** No hay respuesta: sin red, VPN apagada, servidor caído… */
    data class Unreachable(val detail: String) : ApiResult()
    /** Hay respuesta, pero la dirección no es de PVEMon/BCKMon. */
    data class NotApp(val detail: String) : ApiResult()
    /** El servidor rechaza el código (inválido o dispositivo quitado). */
    object Unauthorized : ApiResult()
    object Throttled : ApiResult()
    data class Error(val detail: String) : ApiResult()
}

sealed class WidgetResult {
    data class Ok(val json: String) : WidgetResult()
    object Unreachable : WidgetResult()
    object Unauthorized : WidgetResult()
    /** El servidor es anterior a la 3.6.0 y no tiene /api/widget. */
    object OldServer : WidgetResult()
    data class Error(val detail: String) : WidgetResult()
}

object Api {
    private const val CONNECT_TIMEOUT_MS = 6000
    private const val READ_TIMEOUT_MS = 8000

    /** «192.168.35.63:3000» → «http://192.168.35.63:3000». Devuelve null si no se puede interpretar. */
    fun normalizeUrl(raw: String): String? {
        var u = raw.trim()
        if (u.isEmpty()) return null
        if (!Regex("^https?://", RegexOption.IGNORE_CASE).containsMatchIn(u)) u = "http://$u"
        u = u.trimEnd('/')
        return try {
            val p = URL(u)
            if (p.host.isNullOrEmpty()) null else u
        } catch (e: Exception) {
            null
        }
    }

    /** Enlace de emparejado de la web: atalaya://pair?u=<dirección>&t=<código>. Devuelve (dirección, código). */
    fun parsePair(text: String): Pair<String, String>? {
        val t = text.trim()
        if (!t.startsWith("atalaya://pair", ignoreCase = true)) return null
        val q = try { URI(t).rawQuery } catch (e: Exception) { null } ?: return null
        val m = q.split('&').mapNotNull {
            val i = it.indexOf('=')
            if (i < 0) null else it.substring(0, i) to URLDecoder.decode(it.substring(i + 1), "UTF-8")
        }.toMap()
        val u = m["u"] ?: return null
        val tok = m["t"] ?: return null
        return if (u.isNotBlank() && tok.isNotBlank()) u to tok else null
    }

    /** 1) comprueba que el servidor responde y es PVEMon/BCKMon; 2) canjea el código por una sesión. */
    fun connect(base: String, token: String): ApiResult {
        try {
            val h = request("$base/api/health", "GET", null)
            if (h.code != 200) return ApiResult.NotApp("HTTP ${h.code}")
            val app = try { JSONObject(h.body).optString("app") } catch (e: Exception) { "" }
            if (app != "pvemon" && app != "bckmon") return ApiResult.NotApp(app.ifEmpty { "sin campo app" })

            val r = request("$base/api/auth/device", "POST", JSONObject().put("token", token).toString())
            return when (r.code) {
                200 -> {
                    val cookie = r.setCookie ?: return ApiResult.Error("sin cookie de sesión")
                    val dev = try { JSONObject(r.body).optString("device") } catch (e: Exception) { "" }
                    ApiResult.Ok(cookie, dev)
                }
                401 -> ApiResult.Unauthorized
                429 -> ApiResult.Throttled
                else -> ApiResult.Error(r.code.toString())
            }
        } catch (e: IOException) {
            return ApiResult.Unreachable(e.javaClass.simpleName + (e.message?.let { ": $it" } ?: ""))
        }
    }

    /** Resumen para los widgets. No abre sesión, así que no cierra la de la app. Ok.cookie lleva aquí el JSON. */
    fun widget(base: String, token: String, lang: String): WidgetResult {
        return try {
            val r = request("$base/api/widget", "POST", JSONObject().put("token", token).toString(), lang)
            when (r.code) {
                200 -> if (WidgetData.parse(r.body) != null) WidgetResult.Ok(r.body) else WidgetResult.Error("respuesta no válida")
                401 -> WidgetResult.Unauthorized
                404 -> WidgetResult.OldServer
                else -> WidgetResult.Error("HTTP ${r.code}")
            }
        } catch (e: IOException) {
            WidgetResult.Unreachable
        }
    }

    private class Resp(val code: Int, val body: String, val setCookie: String?)

    private fun request(url: String, method: String, json: String?, lang: String? = null): Resp {
        val c = URL(url).openConnection() as HttpURLConnection
        try {
            c.requestMethod = method
            c.connectTimeout = CONNECT_TIMEOUT_MS
            c.readTimeout = READ_TIMEOUT_MS
            c.setRequestProperty("Accept", "application/json")
            if (lang != null) c.setRequestProperty("X-Lang", lang)
            if (json != null) {
                c.doOutput = true
                c.setRequestProperty("Content-Type", "application/json")
                c.outputStream.use { it.write(json.toByteArray(Charsets.UTF_8)) }
            }
            val code = c.responseCode
            val stream = if (code >= 400) c.errorStream else c.inputStream
            val body = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() } ?: ""
            val cookie = c.headerFields.entries
                .firstOrNull { it.key != null && it.key.equals("Set-Cookie", ignoreCase = true) }
                ?.value?.firstOrNull()
            return Resp(code, body, cookie)
        } finally {
            c.disconnect()
        }
    }
}
