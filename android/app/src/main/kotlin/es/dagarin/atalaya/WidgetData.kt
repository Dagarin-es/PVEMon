package es.dagarin.atalaya

import org.json.JSONArray
import org.json.JSONObject

/** Resumen que devuelve POST /api/widget. */
data class WidgetData(
    val app: String,
    val nodes: Count?,
    val nodeList: List<Node>,
    val guests: Count?,
    val backupsOk: Int,
    val backupsTotal: Int,
    val backupsBad: Int,
    val badList: List<Backup>,
    val alertsTotal: Int,
    val alertList: List<Alert>,
    /** Contenedores Docker (desde el servidor 3.7.0; null en BCKMon). */
    val docker: Count?,
    /** VM, LXC y contenedores Docker parados. */
    val stopped: List<Stopped>,
) {
    data class Count(val up: Int, val total: Int)
    data class Node(val name: String, val up: Boolean, val cpu: Int?, val mem: Int?, val disk: Int?, val temp: Int?)
    data class Stopped(val name: String, val kind: String)
    data class Backup(val name: String, val state: String, val lastOkAt: Long?)
    data class Alert(val critical: Boolean, val where: String, val title: String)

    val brand: String get() = if (app.lowercase() == "bckmon") "BCKMon" else "PVEMon"

    companion object {
        /** La hora se pinta en rojo si los datos tienen más de una hora. */
        const val STALE_MS = 60 * 60 * 1000L

        fun isStale(lastOkMs: Long, nowMs: Long) = nowMs - lastOkMs > STALE_MS

        private fun <T> JSONArray?.items(f: (JSONObject) -> T): List<T> =
            if (this == null) emptyList() else (0 until length()).map { f(getJSONObject(it)) }

        private fun JSONObject.count() = Count(optInt("up"), optInt("total"))

        private fun JSONObject.intOrNull(k: String): Int? = if (!has(k) || isNull(k)) null else optInt(k)

        fun parse(json: String): WidgetData? = try {
            val o = JSONObject(json)
            val n = o.optJSONObject("nodes")
            val b = o.getJSONObject("backups")
            val a = o.getJSONObject("alerts")
            val g = o.optJSONObject("guests")
            val dk = o.optJSONObject("docker")
            fun stopped(j: JSONObject?) = j?.optJSONArray("stopped").items { Stopped(it.optString("name"), it.optString("kind")) }
            WidgetData(
                app = o.getString("app"),
                nodes = n?.count(),
                nodeList = n?.optJSONArray("list").items {
                    Node(it.optString("name"), it.optBoolean("up"), it.intOrNull("cpu"), it.intOrNull("mem"), it.intOrNull("disk"), it.intOrNull("temp"))
                },
                guests = g?.count(),
                backupsOk = b.optInt("ok"),
                backupsTotal = b.optInt("total"),
                backupsBad = b.optInt("bad"),
                badList = b.optJSONArray("list").items {
                    Backup(it.optString("name"), it.optString("state"), if (it.isNull("lastOkAt")) null else it.optLong("lastOkAt"))
                },
                alertsTotal = a.optInt("total"),
                alertList = a.optJSONArray("list").items {
                    Alert(it.optString("severity") == "critical", it.optString("elementName"), it.optString("title"))
                },
                docker = dk?.count(),
                stopped = stopped(g) + stopped(dk),
            )
        } catch (e: Exception) {
            null
        }
    }
}
